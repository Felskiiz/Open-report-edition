//! Execução de queries no banco real para o teste da aba Dados e a prévia.
//! SQL Server via tiberius (TDS puro Rust), PostgreSQL via tokio-postgres.
//! A conexão vem da string ADO do relatório (ou URL postgres://); os `:Nome`
//! do SQL são trocados por literais antes de enviar.

use std::collections::HashMap;
use std::sync::mpsc;
use std::time::{Duration, Instant};

use futures_util::{StreamExt, pin_mut};
use serde::Deserialize;
use serde_json::{Map, Value, json};
use tiberius::{ColumnData, EncryptionLevel, FromSql, SqlBrowser};
use tokio::net::TcpStream;
use tokio_postgres::types::Type;
use tokio_postgres::{NoTls, SimpleQueryMessage};
use tokio_util::compat::{Compat, TokioAsyncWriteCompatExt};

const LIMITE_PADRAO: usize = 500;
const CONECTAR: Duration = Duration::from_secs(10);
const EXECUTAR: Duration = Duration::from_secs(120);

#[derive(Deserialize)]
pub struct Pedido {
    conn: Conexao,
    sql: String,
    #[serde(default)]
    params: Vec<ParamValor>,
    #[serde(default)]
    limit: Option<usize>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Conexao {
    #[serde(default)]
    kind: String,
    #[serde(default)]
    database_name: String,
    #[serde(default)]
    params: Vec<String>,
}

#[derive(Deserialize)]
struct ParamValor {
    name: String,
    #[serde(default)]
    value: Value,
}

enum Cliente {
    Ms(tiberius::Client<Compat<TcpStream>>),
    Pg(tokio_postgres::Client),
}

#[derive(Clone, Copy, PartialEq)]
enum Dialeto {
    Ms,
    Pg,
}

enum Alvo {
    Ms(tiberius::Config),
    Pg(tokio_postgres::Config),
}

/// Fila de execução numa thread própria (a janela não trava), com as conexões em cache.
pub struct Executor {
    tx: mpsc::Sender<(u64, String)>,
}

impl Executor {
    pub fn new(entregar: impl Fn(u64, Result<Vec<u8>, String>) + Send + 'static) -> Self {
        let (tx, rx) = mpsc::channel::<(u64, String)>();
        std::thread::spawn(move || {
            let rt = runtime();
            let mut cache = HashMap::new();
            for (id, body) in rx {
                entregar(id, rt.block_on(atender(&body, &mut cache)));
            }
        });
        Executor { tx }
    }

    pub fn enviar(&self, id: u64, body: String) {
        let _ = self.tx.send((id, body));
    }
}

/// Execução avulsa (linha de comando): sem cache.
pub fn executar(body: &str) -> Result<Vec<u8>, String> {
    runtime().block_on(atender(body, &mut HashMap::new()))
}

fn runtime() -> tokio::runtime::Runtime {
    tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .expect("runtime tokio")
}

async fn atender(body: &str, cache: &mut HashMap<String, Cliente>) -> Result<Vec<u8>, String> {
    let p: Pedido = serde_json::from_str(body).map_err(|e| e.to_string())?;
    let chave = format!("{}\u{1}{}\u{1}{}", p.conn.kind, p.conn.database_name, p.conn.params.join("\u{1}"));
    let limite = p.limit.unwrap_or(LIMITE_PADRAO).max(1);
    let t0 = Instant::now();
    let mut cliente = match cache.remove(&chave) {
        Some(c) => c,
        None => conectar(&p.conn).await?,
    };
    let r = tokio::time::timeout(EXECUTAR, consultar(&mut cliente, &p, limite))
        .await
        .map_err(|_| format!("a query passou de {} s", EXECUTAR.as_secs()))?;
    let (fields, rows, truncated) = r?;
    // com linhas pendentes no fio a conexão não serve para a próxima query
    if !truncated {
        cache.insert(chave, cliente);
    }
    let out = json!({ "fields": fields, "rows": rows, "truncated": truncated, "ms": t0.elapsed().as_millis() as u64 });
    serde_json::to_vec(&out).map_err(|e| e.to_string())
}

async fn conectar(c: &Conexao) -> Result<Cliente, String> {
    let f = async {
        match alvo(c)? {
            Alvo::Ms(cfg) => {
                let tcp = TcpStream::connect_named(&cfg).await.map_err(|e| format!("conexão: {e}"))?;
                tcp.set_nodelay(true).ok();
                let cli = tiberius::Client::connect(cfg, tcp.compat_write())
                    .await
                    .map_err(|e| format!("login: {e}"))?;
                Ok(Cliente::Ms(cli))
            }
            Alvo::Pg(cfg) => {
                let (cli, conn) = cfg.connect(NoTls).await.map_err(|e| format!("conexão: {e}"))?;
                tokio::spawn(conn);
                Ok(Cliente::Pg(cli))
            }
        }
    };
    tokio::time::timeout(CONECTAR, f)
        .await
        .map_err(|_| format!("sem resposta do servidor em {} s", CONECTAR.as_secs()))?
}

type Linhas = (Vec<String>, Vec<Map<String, Value>>, bool);

async fn consultar(cli: &mut Cliente, p: &Pedido, limite: usize) -> Result<Linhas, String> {
    match cli {
        Cliente::Ms(c) => {
            let sql = inline(&p.sql, &p.params, Dialeto::Ms)?;
            let mut st = c.simple_query(sql).await.map_err(|e| e.to_string())?;
            let fields: Vec<String> = match st.columns().await.map_err(|e| e.to_string())? {
                Some(cols) => cols.iter().map(|c| c.name().to_string()).collect(),
                None => vec![],
            };
            let mut rows = vec![];
            let mut truncated = false;
            let mut s = st.into_row_stream();
            while let Some(row) = s.next().await {
                let row = row.map_err(|e| e.to_string())?;
                // só o primeiro conjunto de resultados
                if row.result_index() > 0 {
                    continue;
                }
                if rows.len() == limite {
                    truncated = true;
                    break;
                }
                let mut m = Map::new();
                for (col, v) in row.cells() {
                    m.insert(col.name().to_string(), valor_ms(v));
                }
                rows.push(m);
            }
            Ok((fields, rows, truncated))
        }
        Cliente::Pg(c) => {
            let sql = inline(&p.sql, &p.params, Dialeto::Pg)?;
            // tipos das colunas pelo prepare; o texto vem da simple query (aceita qualquer tipo)
            let tipos: Vec<Type> = match c.prepare(&sql).await {
                Ok(s) => s.columns().iter().map(|c| c.type_().clone()).collect(),
                Err(_) => vec![],
            };
            let s = c.simple_query_raw(&sql).await.map_err(|e| erro_pg(&e))?;
            pin_mut!(s);
            let mut fields: Option<Vec<String>> = None;
            let mut rows = vec![];
            let mut truncated = false;
            while let Some(msg) = s.next().await {
                match msg.map_err(|e| erro_pg(&e))? {
                    SimpleQueryMessage::RowDescription(cols) if fields.is_none() => {
                        fields = Some(cols.iter().map(|c| c.name().to_string()).collect());
                    }
                    SimpleQueryMessage::Row(r) => {
                        if rows.len() == limite {
                            truncated = true;
                            break;
                        }
                        let mut m = Map::new();
                        for (i, col) in r.columns().iter().enumerate() {
                            m.insert(col.name().to_string(), valor_pg(r.get(i), tipos.get(i)));
                        }
                        rows.push(m);
                    }
                    // fim do primeiro comando que devolveu linhas
                    SimpleQueryMessage::CommandComplete(_) if fields.is_some() => break,
                    _ => {}
                }
            }
            Ok((fields.unwrap_or_default(), rows, truncated))
        }
    }
}

fn erro_pg(e: &tokio_postgres::Error) -> String {
    match e.as_db_error() {
        Some(d) => format!("{}: {}", d.severity(), d.message()),
        None => e.to_string(),
    }
}

fn numero(x: f64) -> Value {
    serde_json::Number::from_f64(x).map_or(Value::Null, Value::Number)
}

fn valor_ms(v: &ColumnData<'static>) -> Value {
    use chrono::{DateTime, FixedOffset, NaiveDate, NaiveDateTime, NaiveTime};
    let data = |fmt: &str| -> Value {
        match v {
            ColumnData::Date(_) => NaiveDate::from_sql(v).ok().flatten().map(|d| d.format(fmt).to_string()),
            ColumnData::Time(_) => NaiveTime::from_sql(v).ok().flatten().map(|d| d.format(fmt).to_string()),
            ColumnData::DateTimeOffset(_) => {
                DateTime::<FixedOffset>::from_sql(v).ok().flatten().map(|d| d.format(fmt).to_string())
            }
            _ => NaiveDateTime::from_sql(v).ok().flatten().map(|d| d.format(fmt).to_string()),
        }
        .map_or(Value::Null, Value::String)
    };
    match v {
        ColumnData::U8(x) => x.map_or(Value::Null, Value::from),
        ColumnData::I16(x) => x.map_or(Value::Null, Value::from),
        ColumnData::I32(x) => x.map_or(Value::Null, Value::from),
        ColumnData::I64(x) => x.map_or(Value::Null, Value::from),
        // via texto: 0.1f32 vira 0.1 e não 0.10000000149
        ColumnData::F32(x) => x.map_or(Value::Null, |x| numero(x.to_string().parse().unwrap_or(0.0))),
        ColumnData::F64(x) => x.map_or(Value::Null, numero),
        ColumnData::Numeric(x) => x.map_or(Value::Null, |x| numero(f64::from(x))),
        ColumnData::Bit(x) => x.map_or(Value::Null, Value::Bool),
        ColumnData::String(x) => x.as_ref().map_or(Value::Null, |s| Value::String(s.to_string())),
        ColumnData::Guid(x) => x.map_or(Value::Null, |g| Value::String(g.to_string())),
        ColumnData::Xml(x) => x.as_ref().map_or(Value::Null, |s| Value::String(s.to_string())),
        ColumnData::Binary(x) => x.as_ref().map_or(Value::Null, |b| Value::String(format!("(binário, {} bytes)", b.len()))),
        ColumnData::Date(_) => data("%Y-%m-%d"),
        ColumnData::Time(_) => data("%H:%M:%S"),
        ColumnData::DateTimeOffset(_) => data("%Y-%m-%dT%H:%M:%S%:z"),
        ColumnData::DateTime(_) | ColumnData::SmallDateTime(_) | ColumnData::DateTime2(_) => data("%Y-%m-%dT%H:%M:%S"),
    }
}

fn valor_pg(v: Option<&str>, t: Option<&Type>) -> Value {
    let Some(s) = v else { return Value::Null };
    let texto = || Value::String(s.to_string());
    match t {
        Some(&Type::INT2 | &Type::INT4 | &Type::INT8 | &Type::OID) => s.parse::<i64>().map_or_else(|_| texto(), Value::from),
        Some(&Type::FLOAT4 | &Type::FLOAT8 | &Type::NUMERIC) => s.parse::<f64>().ok().map_or_else(texto, numero),
        Some(&Type::BOOL) => Value::Bool(s == "t"),
        Some(&Type::TIMESTAMP | &Type::TIMESTAMPTZ) => Value::String(s.replacen(' ', "T", 1)),
        _ => texto(),
    }
}

/// Pares chave=valor de uma string ADO (chaves em minúsculas); `Extended Properties` é aberto.
fn pares(s: &str, out: &mut Vec<(String, String)>) {
    let mut parte = String::new();
    let mut aspas: Option<char> = None;
    let mut partes = vec![];
    for c in s.chars() {
        match (aspas, c) {
            (Some(q), _) if c == q => aspas = None,
            (Some(_), _) => parte.push(c),
            (None, '"' | '\'') => aspas = Some(c),
            (None, ';') => partes.push(std::mem::take(&mut parte)),
            _ => parte.push(c),
        }
    }
    partes.push(parte);
    for p in partes {
        let Some((k, v)) = p.split_once('=') else { continue };
        let k = k.trim().to_ascii_lowercase();
        if k == "extended properties" {
            pares(v, out);
        } else if !k.is_empty() {
            out.push((k, v.trim().to_string()));
        }
    }
}

fn alvo(c: &Conexao) -> Result<Alvo, String> {
    let s = c.database_name.trim();
    let low = s.to_ascii_lowercase();
    if low.starts_with("postgres://") || low.starts_with("postgresql://") {
        return Ok(Alvo::Pg(s.parse().map_err(|e| format!("URL postgres: {e}"))?));
    }
    let mut kv = vec![];
    pares(s, &mut kv);
    for p in &c.params {
        pares(p, &mut kv);
    }
    let get = |ks: &[&str]| kv.iter().find(|(k, _)| ks.contains(&k.as_str())).map(|(_, v)| v.as_str());
    let host = get(&["data source", "server", "host", "hostname", "address", "addr", "network address"]);
    let porta = get(&["port"]);
    let banco = get(&["initial catalog", "database"]);
    let usuario = get(&["user id", "uid", "user", "user_name", "username"]);
    let senha = get(&["password", "pwd"]);
    // MSDASQL/ODBC: o Provider é genérico e o DRIVER de dentro diz o banco
    let pg = kv.iter().filter(|(k, _)| ["provider", "driver", "drivername"].contains(&k.as_str())).any(|(_, v)| {
        let v = v.to_ascii_lowercase();
        ["postgres", "pgnp", "pgoledb"].iter().any(|x| v.contains(x))
    });
    if !pg && matches!(c.kind.as_str(), "Ibx" | "Fib") {
        return Err("Firebird/InterBase (IBX/FIB) ainda não tem driver no teste; use SQL Server ou PostgreSQL.".into());
    }
    let host = host.filter(|h| !h.is_empty()).ok_or("a string de conexão não diz o servidor (Data Source=…)")?;
    if pg {
        let mut cfg = tokio_postgres::Config::new();
        cfg.host(host).port(porta.and_then(|p| p.parse().ok()).unwrap_or(5432));
        cfg.application_name("Open Fast Report");
        if let Some(b) = banco {
            cfg.dbname(b);
        }
        if let Some(u) = usuario {
            cfg.user(u);
        }
        if let Some(p) = senha {
            cfg.password(p);
        }
        return Ok(Alvo::Pg(cfg));
    }
    let integrada = get(&["integrated security", "trusted_connection"])
        .is_some_and(|v| matches!(v.to_ascii_lowercase().as_str(), "sspi" | "true" | "yes"));
    if integrada {
        return Err("autenticação do Windows não funciona aqui; ponha User ID e Password na string de conexão".into());
    }
    let mut cfg = tiberius::Config::new();
    // tcp:host\instância,porta  — "." e "(local)" são a máquina local
    let h = host.trim_start_matches("tcp:");
    let (h, porta_ds) = match h.split_once(',') {
        Some((a, b)) => (a, b.trim().parse().ok()),
        None => (h, None),
    };
    let (h, inst) = match h.split_once('\\') {
        Some((a, b)) => (a, Some(b)),
        None => (h, None),
    };
    cfg.host(if h == "." || h.eq_ignore_ascii_case("(local)") { "localhost" } else { h });
    if let Some(p) = porta_ds.or_else(|| porta.and_then(|p| p.parse().ok())) {
        cfg.port(p);
    } else if let Some(i) = inst {
        cfg.instance_name(i);
    }
    if let Some(b) = banco {
        cfg.database(b);
    }
    cfg.authentication(tiberius::AuthMethod::sql_server(usuario.unwrap_or(""), senha.unwrap_or("")));
    cfg.application_name("Open Fast Report");
    cfg.trust_cert();
    let enc = get(&["encrypt", "use encryption for data"]).map(str::to_ascii_lowercase);
    cfg.encryption(match enc.as_deref() {
        Some("yes" | "true" | "mandatory" | "strict") => EncryptionLevel::Required,
        Some("no" | "false" | "optional") => EncryptionLevel::NotSupported,
        _ => EncryptionLevel::Off,
    });
    Ok(Alvo::Ms(cfg))
}

fn literal(v: &Value, d: Dialeto) -> Result<String, String> {
    Ok(match v {
        Value::Null => "NULL".into(),
        Value::Bool(b) => match (d, b) {
            (Dialeto::Ms, true) => "1".into(),
            (Dialeto::Ms, false) => "0".into(),
            (Dialeto::Pg, b) => b.to_string().to_uppercase(),
        },
        Value::Number(n) => n.to_string(),
        Value::String(s) => format!("{}'{}'", if d == Dialeto::Ms { "N" } else { "" }, s.replace('\'', "''")),
        _ => return Err("valor de parâmetro deve ser texto, número, booleano ou nulo".into()),
    })
}

/// Troca os `:Nome` (fora de aspas e comentários) pelos literais dos valores; `::` e `:=` ficam.
fn inline(sql: &str, params: &[ParamValor], d: Dialeto) -> Result<String, String> {
    let cs: Vec<char> = sql.chars().collect();
    let mut out = String::with_capacity(sql.len());
    let mut i = 0;
    let ident = |c: char| c.is_alphanumeric() || c == '_';
    while i < cs.len() {
        let c = cs[i];
        let fim = match c {
            '\'' | '"' => cs[i + 1..].iter().position(|&x| x == c).map(|p| i + 2 + p),
            '[' if d == Dialeto::Ms => cs[i + 1..].iter().position(|&x| x == ']').map(|p| i + 2 + p),
            '-' if cs.get(i + 1) == Some(&'-') => Some(cs[i..].iter().position(|&x| x == '\n').map_or(cs.len(), |p| i + p)),
            '/' if cs.get(i + 1) == Some(&'*') => Some(
                cs[i + 2..]
                    .windows(2)
                    .position(|w| w == ['*', '/'])
                    .map_or(cs.len(), |p| i + 4 + p),
            ),
            _ => None,
        };
        if let Some(f) = fim {
            let f = f.min(cs.len());
            out.extend(&cs[i..f]);
            i = f;
            continue;
        }
        if c == ':'
            && (i == 0 || cs[i - 1] != ':')
            && cs.get(i + 1).is_some_and(|&n| n.is_alphabetic() || n == '_')
        {
            let ini = i + 1;
            let mut j = ini;
            while j < cs.len() && ident(cs[j]) {
                j += 1;
            }
            let nome: String = cs[ini..j].iter().collect();
            if let Some(p) = params.iter().find(|p| p.name.eq_ignore_ascii_case(&nome)) {
                out.push_str(&literal(&p.value, d)?);
                i = j;
                continue;
            }
        }
        out.push(c);
        i += 1;
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pv(n: &str, v: Value) -> ParamValor {
        ParamValor { name: n.into(), value: v }
    }

    #[test]
    fn troca_params_fora_de_aspas() {
        let ps = [pv("id", json!(5)), pv("nome", json!("D'Ávila")), pv("x", Value::Null)];
        let sql = "select ':id', a::int, [:id] from t -- :id\nwhere id = :ID and n = :nome and y = :x /* :id */ and z = :outro";
        assert_eq!(
            inline(sql, &ps, Dialeto::Ms).unwrap(),
            "select ':id', a::int, [:id] from t -- :id\nwhere id = 5 and n = N'D''Ávila' and y = NULL /* :id */ and z = :outro"
        );
        assert_eq!(inline("a::text = :nome", &ps, Dialeto::Pg).unwrap(), "a::text = 'D''Ávila'");
    }

    #[test]
    fn le_string_ado() {
        let c = Conexao {
            kind: "Ado".into(),
            database_name: "Provider=SQLOLEDB.1;Password=\"a;b\";User ID=sa;Initial Catalog=Loja;Data Source=srv\\SQL2019".into(),
            params: vec![],
        };
        let Alvo::Ms(cfg) = alvo(&c).unwrap() else { panic!() };
        assert_eq!(cfg.get_addr(), "srv:1434");
        let c = Conexao {
            kind: "Ado".into(),
            database_name: "Provider=MSDASQL.1;Extended Properties=\"DRIVER={PostgreSQL Unicode};SERVER=db;PORT=5433;DATABASE=x;UID=u;PWD=p\"".into(),
            params: vec![],
        };
        let Alvo::Pg(cfg) = alvo(&c).unwrap() else { panic!() };
        assert_eq!(cfg.get_ports(), [5433]);
        assert_eq!(cfg.get_dbname(), Some("x"));
    }
}
