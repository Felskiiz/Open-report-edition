// Aba Código: o script PascalScript do relatório, com calha de números e realce de sintaxe.
use freya::icons::lucide;
use freya::prelude::*;

use crate::comum::*;
use crate::relatorio::SCRIPT;
use crate::sintaxe;
use crate::tema::*;

const ALTURA_LINHA: f32 = 20.0;

pub fn aba(ui: Ui) -> Rect {
    let tm = t();
    let linhas: Vec<&str> = SCRIPT.lines().collect();
    let procs = linhas.iter().filter(|l| l.trim_start().starts_with("procedure")).count();
    let barra = barra_secundaria(vec![
        icone("cod-ic", lucide::braces, 14.0, tm.texto2).into(),
        texto("PascalScript").font_weight(FontWeight::MEDIUM).into(),
        texto2(format!("{} procedimentos", procs)).font_size(CALLOUT).into(),
        separador_v(20.0).into(),
        popup("cod-ir", "Ir para procedimento", Size::px(200.0)).into(),
        espaco().into(),
        mono(format!("Linha 1, coluna 1 · {} linhas", linhas.len())).font_size(CALLOUT).color(tm.texto2).into(),
        botao(ui, "b-verificar", "Verificar", Estilo::Normal).into(),
    ]);
    let calha = rect()
        .width(Size::px(52.0))
        .padding(Gaps::new(8.0, 12.0, 8.0, 0.0))
        .background(tm.conteudo)
        .border(lados(tm.separador, 0.0, 1.0, 0.0, 0.0))
        .children((1..=linhas.len()).map(|n| {
            rect()
                .width(Size::fill())
                .height(Size::px(ALTURA_LINHA))
                .main_align(Alignment::Center)
                .child(mono(n.to_string()).font_size(CALLOUT).color(if n == 1 { tm.texto } else { tm.texto3 }).width(Size::fill()).text_align(TextAlign::Right))
                .into()
        }));
    let codigo = rect().width(Size::flex(1.0)).padding(Gaps::new(8.0, 0.0, 8.0, 0.0)).children(linhas.iter().enumerate().map(|(i, l)| {
        let mut r = rect().width(Size::fill()).height(Size::px(ALTURA_LINHA)).padding(Gaps::new(0.0, 16.0, 0.0, 16.0)).main_align(Alignment::Center).child(linha_codigo(sintaxe::pascal(l), BODY));
        if i == 0 {
            r = r.background(tm.c_linha_atual);
        }
        r.into()
    }));
    rect().width(Size::fill()).height(Size::fill()).content(Content::flex()).child(barra).child(
        rect().width(Size::fill()).height(Size::flex(1.0)).background(tm.conteudo).child(
            ScrollView::new()
                .width(Size::fill())
                .height(Size::fill())
                .child(rect().horizontal().width(Size::fill()).content(Content::flex()).child(calha).child(codigo)),
        ),
    )
}
