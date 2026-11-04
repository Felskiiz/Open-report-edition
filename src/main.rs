mod db;
mod fr3;
mod fr3_import;
mod heranca;
mod janela;
mod model;
mod sql;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match args.as_slice() {
        [] | [_] => janela::run(),
        [cmd, input, output] if cmd == "export" => {
            if let Err(e) = export(input, output) {
                eprintln!("erro: {e}");
                std::process::exit(1);
            }
        }
        [cmd, input, output] if cmd == "import" => {
            if let Err(e) = import(input, output) {
                eprintln!("erro: {e}");
                std::process::exit(1);
            }
        }
        [cmd, conn, sql] if cmd == "query" => {
            let body = serde_json::json!({ "conn": { "databaseName": conn }, "sql": sql, "limit": 50 });
            match db::executar(&body.to_string()) {
                Ok(out) => println!("{}", String::from_utf8_lossy(&out)),
                Err(e) => {
                    eprintln!("erro: {e}");
                    std::process::exit(1);
                }
            }
        }
        _ => {
            eprintln!(
                "uso: open_fast_report [<relatorio.fr3> | export <entrada.json> <saida.fr3> | import <entrada.fr3> <saida.json> | query <conexão> <sql>]"
            );
            std::process::exit(2);
        }
    }
}

fn export(input: &str, output: &str) -> Result<(), String> {
    let json = std::fs::read_to_string(input).map_err(|e| format!("{input}: {e}"))?;
    let report: model::Report = serde_json::from_str(&json).map_err(|e| format!("{input}: {e}"))?;
    std::fs::write(output, fr3::to_fr3(&report)).map_err(|e| format!("{output}: {e}"))
}

fn import(input: &str, output: &str) -> Result<(), String> {
    let bytes = std::fs::read(input).map_err(|e| format!("{input}: {e}"))?;
    let report = fr3_import::from_fr3(&fr3_import::decode_bytes(&bytes))
        .map_err(|e| format!("{input}: {e}"))?;
    let json = serde_json::to_string_pretty(&report).map_err(|e| e.to_string())?;
    std::fs::write(output, json).map_err(|e| format!("{output}: {e}"))
}
