// Aba Dados: datasets do relatório à esquerda; à direita, o dataset aberto ou as conexões e variáveis.
use freya::icons::lucide;
use freya::prelude::*;
use ofr_nucleo::model::*;
use ofr_nucleo::sql;

use crate::comum::*;
use crate::doc::{nome_livre, novo_dataset};
use crate::tema::*;

const TIPOS_CONEXAO: &[(Connection, &str)] = &[(Connection::Fd, "FireDAC"), (Connection::Ado, "ADO"), (Connection::Ibx, "IBX"), (Connection::Dbx, "dbExpress"), (Connection::Fib, "FIBPlus")];
const TIPOS_PARAM: &[&str] = &["ftString", "ftInteger", "ftSmallint", "ftLargeint", "ftFloat", "ftCurrency", "ftBCD", "ftDate", "ftTime", "ftDateTime", "ftBoolean", "ftMemo"];
const ROT: f32 = 96.0;

pub fn aba(ui: Ui) -> Rect {
    let n = ui.doc.read().rel.datasets.len();
    let ds = (*ui.ds.read()).filter(|i| *i < n);
    rect()
        .horizontal()
        .width(Size::fill())
        .height(Size::fill())
        .content(Content::flex())
        .child(lista(ui, ds))
        .child(
            rect().width(Size::flex(1.0)).height(Size::fill()).background(t().conteudo).child(
                ScrollView::new().width(Size::fill()).height(Size::fill()).child(
                    rect()
                        .width(Size::fill())
                        .padding(Gaps::new(24.0, 32.0, 32.0, 32.0))
                        .cross_align(Alignment::Center)
                        .child(rect().width(Size::fill()).max_width(Size::px(760.0)).spacing(20.0).children(match ds {
                            Some(i) => detalhe(ui, i),
                            None => conexoes(ui),
                        })),
                ),
            ),
        )
}

fn lista(ui: Ui, ds: Option<usize>) -> Rect {
    let tm = t();
    let doc = ui.doc.read();
    let nomes: Vec<(String, usize)> = doc.rel.datasets.iter().map(|d| (d.name.clone(), d.fields.len())).collect();
    drop(doc);
    let corpo = vec![
        secao(ui, "Datasets", "Datasets", move || {
            if nomes.is_empty() {
                return vec![rect().padding(Gaps::new(0.0, 8.0, 4.0, 8.0)).child(texto2("Nenhum dataset. Use + para criar.").font_size(CALLOUT)).into()];
            }
            nomes
                .into_iter()
                .enumerate()
                .map(|(i, (n, c))| linha_lista(ui, &format!("ds-{i}"), Some(lucide::database), n, 0.0, ds == Some(i), Some(c.to_string())).on_press(move |_| *ui.ds.clone().write() = Some(i)).into())
                .collect()
        }),
        secao(ui, "Relatório-d", "Relatório", move || {
            vec![linha_lista(ui, "conexoes", Some(lucide::plug), "Conexões e variáveis", 0.0, ds.is_none(), None).on_press(move |_| *ui.ds.clone().write() = None).into()]
        }),
    ];
    let rodape = rect()
        .horizontal()
        .width(Size::fill())
        .height(Size::px(32.0))
        .padding(Gaps::new(0.0, 8.0, 0.0, 8.0))
        .spacing(2.0)
        .cross_align(Alignment::Center)
        .border(lados(tm.separador, 1.0, 0.0, 0.0, 0.0))
        .child(botao_icone(ui, "ds-mais", lucide::plus, false, true).on_press(move |_| {
            let nome = nome_livre(&ui.doc.read().rel, "Query");
            let mut n = 0;
            ui.editar("", |r| {
                r.datasets.push(novo_dataset(nome));
                n = r.datasets.len() - 1;
            });
            *ui.ds.clone().write() = Some(n);
        }))
        .child(botao_icone(ui, "ds-menos", lucide::minus, false, ds.is_some()).on_press(move |_| {
            if let Some(i) = ds {
                remover_dataset(ui, i);
            }
        }));
    rect()
        .width(Size::px(232.0))
        .height(Size::fill())
        .background(tm.lateral)
        .border(lados(tm.separador, 0.0, 1.0, 0.0, 0.0))
        .content(Content::flex())
        .child(ScrollView::new().width(Size::fill()).height(Size::flex(1.0)).child(rect().width(Size::fill()).padding(Gaps::new(8.0, 0.0, 8.0, 0.0)).children(corpo)))
        .child(rodape)
}

/// Remove o dataset e solta as referências a ele (bandas, objetos, mestres).
fn remover_dataset(ui: Ui, i: usize) {
    ui.editar("", |r| {
        let nome = r.datasets.remove(i).name;
        for d in &mut r.datasets {
            if d.master.as_deref() == Some(&nome) {
                d.master = None;
            }
        }
        for p in &mut r.pages {
            for b in &mut p.bands {
                if b.dataset.as_deref() == Some(&nome) {
                    b.dataset = None;
                }
                for o in &mut b.objects {
                    if o.dataset.as_deref() == Some(&nome) {
                        o.dataset = None;
                        o.field = None;
                    }
                }
            }
        }
    });
    let n = ui.doc.read().rel.datasets.len();
    *ui.ds.clone().write() = if n == 0 { None } else { Some(i.min(n - 1)) };
}

/// Renomeia o dataset e tudo que aponta para ele.
fn renomear_dataset(r: &mut Report, i: usize, novo: String) {
    let velho = std::mem::replace(&mut r.datasets[i].name, novo.clone());
    for d in &mut r.datasets {
        if d.master.as_deref() == Some(&velho) {
            d.master = Some(novo.clone());
        }
    }
    for p in &mut r.pages {
        for b in &mut p.bands {
            if b.dataset.as_deref() == Some(&velho) {
                b.dataset = Some(novo.clone());
            }
            for o in &mut b.objects {
                if o.dataset.as_deref() == Some(&velho) {
                    o.dataset = Some(novo.clone());
                }
            }
        }
    }
}

fn titulo(svg: Svg, nome: String, sub: String) -> Element {
    let tm = t();
    rect()
        .horizontal()
        .width(Size::fill())
        .spacing(12.0)
        .cross_align(Alignment::Center)
        .child(
            rect()
                .width(Size::px(40.0))
                .height(Size::px(40.0))
                .corner_radius(R_GRUPO)
                .background(tm.grupo)
                .border(contorno(tm.separador))
                .main_align(Alignment::Center)
                .cross_align(Alignment::Center)
                .child(icone("tit-ic", svg, 20.0, tm.acento)),
        )
        .child(rect().spacing(2.0).child(texto(nome).font_size(15.0).font_weight(FontWeight::BOLD)).child(texto2(sub)))
        .into()
}

fn nota(s: &'static str) -> Element {
    rect().padding(Gaps::new(0.0, 4.0, 0.0, 4.0)).child(label().text(s).color(t().texto2).font_size(CALLOUT)).into()
}

fn bloco(cab: Rect, corpo: Vec<Element>) -> Element {
    rect().width(Size::fill()).spacing(8.0).child(cab).children(corpo).into()
}

fn detalhe(ui: Ui, i: usize) -> Vec<Element> {
    let tm = t();
    let doc = ui.doc.read();
    let r = &doc.rel;
    let d = &r.datasets[i];
    let geracao = doc.geracao;
    let alvo = acesso(move |r: &mut Report| -> &mut Dataset { &mut r.datasets[i] });
    let k = format!("ds{i}/");
    let tipo_atual = TIPOS_CONEXAO.iter().position(|(c, _)| *c == d.connection).unwrap_or(0);
    let mut conexoes = vec!["(nenhuma)".to_string()];
    conexoes.extend(r.connections.iter().map(|c| c.name.clone()));
    let con_atual = d.database.as_ref().and_then(|n| conexoes.iter().position(|c| c == n)).unwrap_or(0);
    let mut mestres = vec!["(nenhum)".to_string()];
    mestres.extend(r.datasets.iter().filter(|x| x.name != d.name).map(|x| x.name.clone()));
    let mestre_atual = d.master.as_ref().and_then(|n| mestres.iter().position(|c| c == n)).unwrap_or(0);
    let (cn, cc) = (format!("{k}nome"), format!("{k}comp"));
    let (nomes_con, nomes_mestre) = (conexoes.clone(), mestres.clone());
    let geral = caixa_grupo(vec![
        campo("Nome", ROT, Campo::texto(d.name.clone(), move |s| ui.editar(&cn, |r| renomear_dataset(r, i, s))).largura(Size::px(280.0))).into(),
        campo("Tipo", ROT, escolha(TIPOS_CONEXAO.iter().map(|(_, n)| n.to_string()).collect(), tipo_atual, move |j| ui.editar("", |r| alvo(r).connection = TIPOS_CONEXAO[j].0))).into(),
        campo(
            "Componente",
            ROT,
            Campo::texto(d.component.clone().unwrap_or_default(), move |s| ui.editar(&cc, |r| alvo(r).component = if s.trim().is_empty() { None } else { Some(s) }))
                .largura(Size::px(280.0))
                .marcador("padrão pelo tipo")
                .mono(),
        )
        .into(),
        campo(
            "Conexão",
            ROT,
            escolha(conexoes, con_atual, move |j| {
                let v = (j > 0).then(|| nomes_con[j].clone());
                ui.editar("", |r| alvo(r).database = v)
            }),
        )
        .into(),
        campo(
            "Mestre",
            ROT,
            escolha(mestres, mestre_atual, move |j| {
                let v = (j > 0).then(|| nomes_mestre[j].clone());
                ui.editar("", |r| alvo(r).master = v)
            }),
        )
        .into(),
    ]);
    let csql = format!("{k}sql");
    let sql_ed = rect()
        .width(Size::fill())
        .height(Size::px(300.0))
        .corner_radius(R_GRUPO)
        .border(contorno(tm.separador))
        .overflow(Overflow::Clip)
        .child(EditorTexto::new(format!("sql-{i}-{geracao}"), d.sql.clone(), move |s| ui.editar(&csql, |r| alvo(r).sql = s)).tamanho(CALLOUT));
    let detectar = botao(ui, "b-detectar", "Detectar campos", Estilo::Normal).on_press(move |_| {
        ui.editar("", |r| {
            let f = sql::detect_fields(&alvo(r).sql);
            if !f.is_empty() {
                alvo(r).fields = f;
            }
        })
    });
    let sincronizar = botao(ui, "b-sinc", "Sincronizar", Estilo::Normal).on_press(move |_| {
        ui.editar("", |r| {
            let d = alvo(r);
            for n in params_do_sql(&d.sql) {
                if !d.params.iter().any(|p| p.name.eq_ignore_ascii_case(&n)) {
                    d.params.push(Param { name: n, data_type: "ftString".into(), expression: String::new() });
                }
            }
        })
    });
    let mais_param = botao_icone(ui, "p-mais", lucide::plus, false, true).on_press(move |_| {
        ui.editar("", |r| {
            let d = alvo(r);
            let n = (1..).map(|n| format!("Param{n}")).find(|n| !d.params.iter().any(|p| &p.name == n)).unwrap();
            d.params.push(Param { name: n, data_type: "ftString".into(), expression: String::new() });
        })
    });
    let mut linhas_param: Vec<Element> = vec![
        rect()
            .horizontal()
            .width(Size::fill())
            .spacing(8.0)
            .content(Content::flex())
            .child(texto2("Nome").font_size(SUB).font_weight(FontWeight::SEMI_BOLD).width(Size::px(140.0)))
            .child(texto2("Tipo").font_size(SUB).font_weight(FontWeight::SEMI_BOLD).width(Size::px(140.0)))
            .child(texto2("Expressão").font_size(SUB).font_weight(FontWeight::SEMI_BOLD).width(Size::flex(1.0)))
            .child(rect().width(Size::px(28.0)))
            .into(),
    ];
    if d.params.is_empty() {
        linhas_param.push(texto2("Nenhum parâmetro. O SQL usa :nome para cada um.").font_size(CALLOUT).into());
    }
    for (pi, p) in d.params.iter().enumerate() {
        let tipo = TIPOS_PARAM.iter().position(|t| *t == p.data_type).unwrap_or(0);
        let (c1, c2) = (format!("{k}p{pi}n"), format!("{k}p{pi}e"));
        linhas_param.push(
            rect()
                .horizontal()
                .width(Size::fill())
                .spacing(8.0)
                .cross_align(Alignment::Center)
                .content(Content::flex())
                .child(Campo::texto(p.name.clone(), move |s| ui.editar(&c1, |r| alvo(r).params[pi].name = s)).largura(Size::px(140.0)).mono())
                .child(rect().width(Size::px(140.0)).child(escolha(TIPOS_PARAM.iter().map(|s| s.to_string()).collect(), tipo, move |j| ui.editar("", |r| alvo(r).params[pi].data_type = TIPOS_PARAM[j].into()))))
                .child(Campo::texto(p.expression.clone(), move |s| ui.editar(&c2, |r| alvo(r).params[pi].expression = s)).largura(Size::flex(1.0)).marcador("sem expressão").mono())
                .child(botao_icone(ui, &format!("p-menos-{pi}"), lucide::minus, false, true).on_press(move |_| ui.editar("", |r| {
                    alvo(r).params.remove(pi);
                })))
                .into(),
        );
    }
    let ccampos = format!("{k}campos");
    let campos = Campo::texto(d.fields.join(", "), move |s| {
        let v: Vec<String> = s.split(',').map(|x| x.trim().to_string()).filter(|x| !x.is_empty()).collect();
        ui.editar(&ccampos, |r| alvo(r).fields = v)
    })
    .marcador("ex.: ID, NOME, VALOR")
    .mono();
    let sub = format!("{} · {} campos · {} parâmetros", TIPOS_CONEXAO[tipo_atual].1, d.fields.len(), d.params.len());
    let (nome, nl) = (d.name.clone(), d.sql.lines().count());
    vec![
        titulo(lucide::database, nome, sub),
        geral.into(),
        bloco(cabecalho_grupo("SQL", Some(format!("{nl} linhas")), vec![detectar.into()]), vec![sql_ed.into()]),
        bloco(
            cabecalho_grupo("Parâmetros", None, vec![sincronizar.into(), mais_param.into()]),
            vec![caixa_grupo(linhas_param).into(), nota("Use :nome no SQL. A expressão liga o parâmetro ao mestre, ex.: <Mestre.\"ID\">.")],
        ),
        bloco(cabecalho_grupo("Campos", Some(d.fields.len().to_string()), vec![]), vec![campos.into(), nota("Separados por vírgula. \"Detectar campos\" lê a lista do SELECT.")]),
    ]
}

/// Nomes `:param` do SQL, sem repetir, ignorando texto entre aspas e comentários de linha.
fn params_do_sql(sql: &str) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for linha in sql.lines() {
        let linha = linha.split("--").next().unwrap_or("");
        let cs: Vec<char> = linha.chars().collect();
        let mut i = 0;
        let mut aspas = false;
        while i < cs.len() {
            let c = cs[i];
            if c == '\'' {
                aspas = !aspas;
            } else if !aspas && c == ':' && i + 1 < cs.len() && (cs[i + 1].is_alphabetic() || cs[i + 1] == '_') && (i == 0 || cs[i - 1] != ':') {
                let mut j = i + 1;
                while j < cs.len() && (cs[j].is_alphanumeric() || cs[j] == '_') {
                    j += 1;
                }
                let n: String = cs[i + 1..j].iter().collect();
                if !out.iter().any(|x| x.eq_ignore_ascii_case(&n)) {
                    out.push(n);
                }
                i = j;
                continue;
            }
            i += 1;
        }
    }
    out
}

fn conexoes(ui: Ui) -> Vec<Element> {
    let tm = t();
    let doc = ui.doc.read();
    let r = &doc.rel;
    let mut lista_con: Vec<Element> = Vec::new();
    for (ci, c) in r.connections.iter().enumerate() {
        let alvo = acesso(move |r: &mut Report| -> &mut DbConnection { &mut r.connections[ci] });
        let tipo = TIPOS_CONEXAO.iter().position(|(k, _)| *k == c.kind).unwrap_or(0);
        let (c1, c2) = (format!("con{ci}n"), format!("con{ci}d"));
        lista_con.push(
            rect()
                .width(Size::fill())
                .spacing(8.0)
                .child(
                    rect()
                        .horizontal()
                        .width(Size::fill())
                        .spacing(8.0)
                        .cross_align(Alignment::Center)
                        .content(Content::flex())
                        .child(Campo::texto(c.name.clone(), move |s| ui.editar(&c1, |r| alvo(r).name = s)).largura(Size::px(180.0)))
                        .child(rect().width(Size::px(140.0)).child(escolha(TIPOS_CONEXAO.iter().map(|(_, n)| n.to_string()).collect(), tipo, move |j| ui.editar("", |r| alvo(r).kind = TIPOS_CONEXAO[j].0))))
                        .child(espaco())
                        .child(botao_icone(ui, &format!("con-menos-{ci}"), lucide::minus, false, true).on_press(move |_| ui.editar("", |r| {
                            r.connections.remove(ci);
                        }))),
                )
                .child(Campo::texto(c.database_name.clone(), move |s| ui.editar(&c2, |r| alvo(r).database_name = s)).marcador("banco ou string de conexão").mono())
                .into(),
        );
    }
    let conexoes: Element = if lista_con.is_empty() {
        rect()
            .width(Size::fill())
            .padding(Gaps::new(24.0, 16.0, 24.0, 16.0))
            .spacing(8.0)
            .corner_radius(R_GRUPO)
            .background(tm.grupo)
            .border(contorno(tm.separador))
            .cross_align(Alignment::Center)
            .child(icone("vazio-ic", lucide::plug, 24.0, tm.texto3))
            .child(texto("Nenhuma conexão").font_weight(FontWeight::MEDIUM))
            .child(texto2("Adicione uma conexão para os datasets usarem.").font_size(CALLOUT))
            .into()
    } else {
        caixa_grupo(lista_con).into()
    };
    let mut vars: Vec<Element> = Vec::new();
    if r.variables.is_empty() {
        vars.push(texto2("Nenhuma variável.").font_size(CALLOUT).into());
    }
    for (vi, v) in r.variables.iter().enumerate() {
        let (c1, c2) = (format!("var{vi}n"), format!("var{vi}v"));
        vars.push(
            rect()
                .horizontal()
                .width(Size::fill())
                .spacing(8.0)
                .cross_align(Alignment::Center)
                .content(Content::flex())
                .child(Campo::texto(v.name.clone(), move |s| ui.editar(&c1, |r| r.variables[vi].name = s)).largura(Size::px(180.0)).mono())
                .child(Campo::texto(v.value.clone(), move |s| ui.editar(&c2, |r| r.variables[vi].value = s)).largura(Size::flex(1.0)).mono())
                .child(botao_icone(ui, &format!("var-menos-{vi}"), lucide::minus, false, true).on_press(move |_| ui.editar("", |r| {
                    r.variables.remove(vi);
                })))
                .into(),
        );
    }
    let nvars = r.variables.len();
    let mais_con = botao(ui, "b-con", "Adicionar conexão", Estilo::Normal).on_press(move |_| {
        ui.editar("", |r| {
            let n = (1..).map(|n| format!("Database{n}")).find(|n| !r.connections.iter().any(|c| &c.name == n)).unwrap();
            r.connections.push(serde_json::from_value(serde_json::json!({ "name": n, "kind": "Fd" })).expect("conexão"));
        })
    });
    let mais_var = botao_icone(ui, "v-mais", lucide::plus, false, true).on_press(move |_| {
        ui.editar("", |r| {
            let n = (1..).map(|n| format!("Variavel{n}")).find(|n| !r.variables.iter().any(|v| &v.name == n)).unwrap();
            r.variables.push(Variable { name: n, value: "''".into() });
        })
    });
    vec![
        titulo(lucide::plug, "Conexões e variáveis".into(), format!("{} conexões · {nvars} variáveis", r.connections.len())),
        bloco(cabecalho_grupo("Conexões", None, vec![mais_con.into()]), vec![conexoes]),
        bloco(
            cabecalho_grupo("Variáveis", Some(nvars.to_string()), vec![mais_var.into()]),
            vec![caixa_grupo(vars).into(), nota("O valor é uma expressão do FastReport; texto vai entre aspas simples.")],
        ),
    ]
}
