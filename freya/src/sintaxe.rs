// Realce de sintaxe mínimo para PascalScript e SQL: palavra-chave, texto, comentário, número e
// referência (<Dataset."CAMPO"> no Pascal, :PARAM no SQL).
use crate::tema::{Cor, t};

const PASCAL: &[&str] = &[
    "and", "array", "begin", "case", "const", "div", "do", "downto", "else", "end", "except", "finally", "for", "function", "if", "in", "mod",
    "nil", "not", "of", "or", "procedure", "repeat", "then", "to", "try", "type", "until", "var", "while", "with", "xor", "true", "false",
];

const SQL: &[&str] = &[
    "select", "from", "where", "and", "or", "not", "join", "left", "right", "inner", "on", "as", "group", "by", "order", "with", "declare",
    "set", "nocount", "case", "when", "then", "else", "end", "is", "null", "over", "rows", "unbounded", "preceding", "desc", "asc", "sum",
    "count", "distinct", "cast", "date", "int", "decimal", "isnull", "nullif", "dateadd", "row_number",
];

pub type Parte = (String, Cor, bool);

pub fn pascal(linha: &str) -> Vec<Parte> {
    colorir(linha, PASCAL, "//", '<')
}

pub fn sql(linha: &str) -> Vec<Parte> {
    colorir(linha, SQL, "--", ':')
}

fn colorir(linha: &str, chaves: &[&str], comentario: &str, ref_ini: char) -> Vec<Parte> {
    let tm = t();
    let cs: Vec<char> = linha.chars().collect();
    let mut out: Vec<Parte> = Vec::new();
    let mut solto = String::new();
    let mut i = 0;
    let empurra = |out: &mut Vec<Parte>, solto: &mut String, s: String, c: Cor, b: bool| {
        if !solto.is_empty() {
            out.push((std::mem::take(solto), tm.texto, false));
        }
        out.push((s, c, b));
    };
    while i < cs.len() {
        let resto: String = cs[i..].iter().collect();
        let ch = cs[i];
        if resto.starts_with(comentario) {
            empurra(&mut out, &mut solto, resto, tm.c_comentario, false);
            i = cs.len();
        } else if ch == '\'' {
            let mut j = i + 1;
            while j < cs.len() && cs[j] != '\'' {
                j += 1;
            }
            let fim = (j + 1).min(cs.len());
            empurra(&mut out, &mut solto, cs[i..fim].iter().collect(), tm.c_texto, false);
            i = fim;
        } else if ch == ref_ini && ref_ini == '<' && cs[i + 1..].contains(&'>') && cs.get(i + 1).is_some_and(|c| c.is_alphabetic()) {
            let j = i + cs[i..].iter().position(|c| *c == '>').unwrap();
            empurra(&mut out, &mut solto, cs[i..=j].iter().collect(), tm.c_ref, false);
            i = j + 1;
        } else if ch == ref_ini && ref_ini == ':' && cs.get(i + 1).is_some_and(|c| c.is_alphabetic()) {
            let mut j = i + 1;
            while j < cs.len() && (cs[j].is_alphanumeric() || cs[j] == '_') {
                j += 1;
            }
            empurra(&mut out, &mut solto, cs[i..j].iter().collect(), tm.c_ref, false);
            i = j;
        } else if ch == '@' || ch.is_alphabetic() || ch == '_' {
            let mut j = i + 1;
            while j < cs.len() && (cs[j].is_alphanumeric() || cs[j] == '_') {
                j += 1;
            }
            let w: String = cs[i..j].iter().collect();
            if chaves.contains(&w.to_lowercase().as_str()) {
                empurra(&mut out, &mut solto, w, tm.c_palavra, true);
            } else {
                solto.push_str(&w);
            }
            i = j;
        } else if ch.is_ascii_digit() {
            let mut j = i + 1;
            while j < cs.len() && (cs[j].is_ascii_digit() || cs[j] == '.') {
                j += 1;
            }
            empurra(&mut out, &mut solto, cs[i..j].iter().collect(), tm.c_numero, false);
            i = j;
        } else {
            solto.push(ch);
            i += 1;
        }
    }
    if !solto.is_empty() {
        out.push((solto, tm.texto, false));
    }
    if out.is_empty() {
        out.push((" ".into(), tm.texto, false));
    }
    out
}
