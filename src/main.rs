mod fr3;
mod fr3_import;
mod model;
mod sql;

use serde::Deserialize;
use tiny_http::{Header, Method, Request, Response, Server};

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match args.as_slice() {
        [] => serve(),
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
        _ => {
            eprintln!(
                "uso: open_fast_report [export <entrada.json> <saida.fr3> | import <entrada.fr3> <saida.json>]"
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

fn serve() {
    let port = std::env::var("PORT").unwrap_or_else(|_| "7878".into());
    let addr = format!("127.0.0.1:{port}");
    let server = Server::http(&addr).unwrap_or_else(|e| {
        eprintln!("erro ao abrir {addr}: {e}");
        std::process::exit(1);
    });
    println!("Open Fast Report em http://{addr}");
    for req in server.incoming_requests() {
        handle(req);
    }
}

fn header(k: &str, v: &str) -> Header {
    Header::from_bytes(k.as_bytes(), v.as_bytes()).expect("cabeçalho válido")
}

fn reply(req: Request, code: u16, ctype: &str, body: String, extra: Option<Header>) {
    let mut res = Response::from_string(body)
        .with_status_code(code)
        .with_header(header("Content-Type", ctype));
    if let Some(h) = extra {
        res = res.with_header(h);
    }
    let _ = req.respond(res);
}

#[derive(Deserialize)]
struct FieldsReq {
    sql: String,
}

fn handle(mut req: Request) {
    let url = req.url().split('?').next().unwrap_or("/").to_string();
    let method = req.method().clone();
    const TEXT: &str = "text/plain; charset=utf-8";
    match (&method, url.as_str()) {
        (Method::Get, "/") => reply(
            req,
            200,
            "text/html; charset=utf-8",
            include_str!("../web/index.html").into(),
            None,
        ),
        (Method::Get, "/app.js") => reply(
            req,
            200,
            "text/javascript; charset=utf-8",
            include_str!("../web/app.js").into(),
            None,
        ),
        (Method::Get, "/style.css") => reply(
            req,
            200,
            "text/css; charset=utf-8",
            include_str!("../web/style.css").into(),
            None,
        ),
        (Method::Post, "/api/export") => {
            let mut body = String::new();
            if let Err(e) = req.as_reader().read_to_string(&mut body) {
                return reply(req, 400, TEXT, e.to_string(), None);
            }
            match serde_json::from_str::<model::Report>(&body) {
                Ok(r) => {
                    let file: String = r
                        .name
                        .chars()
                        .map(|c| {
                            if c.is_ascii_alphanumeric() || "-_.".contains(c) {
                                c
                            } else {
                                '_'
                            }
                        })
                        .collect();
                    let file = if file.is_empty() {
                        "relatorio".into()
                    } else {
                        file
                    };
                    let cd = header(
                        "Content-Disposition",
                        &format!("attachment; filename=\"{file}.fr3\""),
                    );
                    reply(
                        req,
                        200,
                        "application/xml; charset=utf-8",
                        fr3::to_fr3(&r),
                        Some(cd),
                    );
                }
                Err(e) => reply(req, 400, TEXT, e.to_string(), None),
            }
        }
        (Method::Post, "/api/import") => {
            let mut raw = Vec::new();
            if let Err(e) = req.as_reader().read_to_end(&mut raw) {
                return reply(req, 400, TEXT, e.to_string(), None);
            }
            match fr3_import::from_fr3(&fr3_import::decode_bytes(&raw)) {
                Ok(r) => {
                    let json = serde_json::to_string(&r).unwrap_or_default();
                    reply(req, 200, "application/json; charset=utf-8", json, None);
                }
                Err(e) => reply(req, 400, TEXT, e, None),
            }
        }
        (Method::Post, "/api/fields") => {
            let mut body = String::new();
            if let Err(e) = req.as_reader().read_to_string(&mut body) {
                return reply(req, 400, TEXT, e.to_string(), None);
            }
            match serde_json::from_str::<FieldsReq>(&body) {
                Ok(q) => {
                    let json =
                        serde_json::to_string(&sql::detect_fields(&q.sql)).unwrap_or_default();
                    reply(req, 200, "application/json; charset=utf-8", json, None);
                }
                Err(e) => reply(req, 400, TEXT, e.to_string(), None),
            }
        }
        _ => reply(req, 404, TEXT, "não encontrado".into(), None),
    }
}
