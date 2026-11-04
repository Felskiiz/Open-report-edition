//! Detecção dos campos de um SELECT.

/// Nomes das colunas do primeiro SELECT (alias, ou último segmento depois do ponto).
pub fn detect_fields(sql: &str) -> Vec<String> {
    let low = sql.to_ascii_lowercase();
    let Some(start) = find_word(&low, "select", 0, false) else {
        return vec![];
    };
    let from = find_word(&low, "from", start + 6, true).unwrap_or(sql.len());
    let mut list = sql[start + 6..from].trim();
    list = skip_word(list, "distinct");
    if let Some(rest) = skip_word_opt(list, "top") {
        let rest = rest.trim_start();
        list = if rest.starts_with('(') {
            rest.find(')').map_or("", |i| &rest[i + 1..])
        } else {
            rest.trim_start_matches(|c: char| c.is_ascii_digit())
        };
        list = skip_word(list.trim_start(), "percent");
    }
    split_top(list, |c| c == ',')
        .iter()
        .filter_map(|col| column_name(col))
        .collect()
}

fn skip_word_opt<'a>(s: &'a str, w: &str) -> Option<&'a str> {
    let head = s.get(..w.len())?;
    let rest = &s[w.len()..];
    let boundary = rest.chars().next().is_none_or(|c| !is_ident(c));
    (head.eq_ignore_ascii_case(w) && boundary).then_some(rest)
}

fn skip_word<'a>(s: &'a str, w: &str) -> &'a str {
    skip_word_opt(s, w).unwrap_or(s).trim_start()
}

fn is_ident(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

/// Posição da palavra `w` (em `low`) fora de aspas; `top_level` exige parênteses zerados.
fn find_word(low: &str, w: &str, from: usize, top_level: bool) -> Option<usize> {
    let b = low.as_bytes();
    let mut depth = 0i32;
    let mut quote: Option<u8> = None;
    let mut i = from;
    while i < b.len() {
        let c = b[i];
        if let Some(q) = quote {
            if c == q {
                quote = None;
            }
        } else {
            match c {
                b'\'' | b'"' | b'`' => quote = Some(c),
                b'[' => quote = Some(b']'),
                b'(' => depth += 1,
                b')' => depth -= 1,
                _ => {}
            }
            let word_start = i == 0 || !is_ident(b[i - 1] as char);
            if word_start
                && (!top_level || depth == 0)
                && low[i..].starts_with(w)
                && low[i + w.len()..]
                    .chars()
                    .next()
                    .is_none_or(|c| !is_ident(c))
            {
                return Some(i);
            }
        }
        i += 1;
    }
    None
}

/// Divide em partes fora de parênteses e aspas, separando onde `sep` casar.
fn split_top(s: &str, sep: impl Fn(char) -> bool) -> Vec<&str> {
    let mut parts = vec![];
    let mut depth = 0i32;
    let mut quote: Option<char> = None;
    let mut last = 0;
    for (i, c) in s.char_indices() {
        if let Some(q) = quote {
            if c == q {
                quote = None;
            }
            continue;
        }
        match c {
            '\'' | '"' | '`' => quote = Some(c),
            '[' => quote = Some(']'),
            '(' => depth += 1,
            ')' => depth -= 1,
            _ if depth == 0 && sep(c) => {
                parts.push(&s[last..i]);
                last = i + c.len_utf8();
            }
            _ => {}
        }
    }
    parts.push(&s[last..]);
    parts
}

fn column_name(col: &str) -> Option<String> {
    let toks: Vec<&str> = split_top(col.trim(), char::is_whitespace)
        .into_iter()
        .filter(|t| !t.is_empty())
        .collect();
    let last = *toks.last()?;
    let is_alias = toks.len() >= 2 && {
        let prev = toks[toks.len() - 2];
        let pl = prev.to_ascii_lowercase();
        let ops = [
            "and", "or", "not", "like", "is", "in", "when", "then", "else", "case", "between", "as",
        ];
        let prev_ok = prev.ends_with(|c: char| is_ident(c) || ")]\"'`".contains(c))
            && !ops.contains(&pl.as_str());
        let last_ok = last.starts_with(|c: char| is_ident(c) || "\"`[".contains(c))
            && !last.eq_ignore_ascii_case("end");
        (prev_ok || pl == "as") && last_ok
    };
    let raw = if is_alias || toks.len() == 1 {
        last
    } else {
        return None;
    };
    let seg = if is_alias {
        raw
    } else {
        split_top(raw, |c| c == '.').last().copied().unwrap_or(raw)
    };
    let name = seg.trim_matches(|c| "\"'`[]".contains(c));
    if name.is_empty() || name.contains(|c| "()*+-/,|<>=".contains(c)) {
        None
    } else {
        Some(name.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exemplo_do_enunciado() {
        let sql = "select a, b as c, t.d, count(*) as total, coalesce(x, 0) e from t";
        assert_eq!(detect_fields(sql), ["a", "c", "d", "total", "e"]);
    }

    #[test]
    fn estrela_vira_vazio() {
        assert!(detect_fields("select * from x").is_empty());
        assert!(detect_fields("select t.* from t").is_empty());
        assert!(detect_fields("").is_empty());
    }

    #[test]
    fn distinct_top_aspas_e_subselect() {
        assert_eq!(
            detect_fields("SELECT DISTINCT TOP 10 [t].[id], \"Nome\" FROM t"),
            ["id", "Nome"]
        );
        assert_eq!(
            detect_fields("Select (select max(z) from y) mx, a\nFROM t where 1=1"),
            ["mx", "a"]
        );
        assert_eq!(detect_fields("select a + b soma, c from t"), ["soma", "c"]);
    }
}
