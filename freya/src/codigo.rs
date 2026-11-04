// Aba Código: o script PascalScript do relatório num editor de verdade (calha, seleção, desfazer).
use freya::icons::lucide;
use freya::prelude::*;

use crate::comum::*;
use crate::tema::*;

pub fn aba(ui: Ui) -> Rect {
    let tm = t();
    let doc = ui.doc.read();
    let script = doc.rel.script.clone();
    let geracao = doc.geracao;
    drop(doc);
    let procs: Vec<String> = script
        .lines()
        .filter_map(|l| {
            let l = l.trim_start();
            let resto = l.strip_prefix("procedure ").or_else(|| l.strip_prefix("function "))?;
            Some(resto.split(['(', ';', ':']).next().unwrap_or("").trim().to_string())
        })
        .collect();
    let barra = barra_secundaria(vec![
        icone("cod-ic", lucide::braces, 14.0, tm.texto2).into(),
        texto("PascalScript").font_weight(FontWeight::MEDIUM).into(),
        texto2(match procs.len() {
            0 => "nenhum procedimento".to_string(),
            1 => "1 procedimento".to_string(),
            n => format!("{n} procedimentos"),
        })
        .font_size(CALLOUT)
        .into(),
        espaco().into(),
        mono(format!("{} linhas", script.lines().count().max(1))).font_size(CALLOUT).color(tm.texto2).into(),
    ]);
    let editor = EditorTexto::new(format!("script-{geracao}"), script, move |s| ui.editar("script", |r| r.script = s));
    let corpo = rect().width(Size::fill()).height(Size::flex(1.0)).background(tm.campo).child(editor);
    rect().width(Size::fill()).height(Size::fill()).content(Content::flex()).child(barra).child(corpo)
}
