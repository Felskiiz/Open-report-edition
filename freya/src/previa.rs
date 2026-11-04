// Aba Prévia: as páginas do relatório como sairiam impressas, sem as faixas do Design, com as páginas
// de diálogo antes. Ainda é uma prévia de layout: o motor que executa script, expressões e dados roda
// só no app web e não foi portado.
use freya::icons::lucide;
use freya::prelude::*;
use ofr_nucleo::model::*;

use crate::comum::*;
use crate::design::dialogo;
use crate::papel::{self, PAPEL, sombra_folha};
use crate::regua::PX_MM;
use crate::tema::*;

fn folha(pg: &Page) -> Element {
    let px = |mm: f64| (mm * PX_MM as f64) as f32;
    let m = &pg.margins;
    let banda = |b: &Band| -> Element {
        rect()
            .width(Size::fill())
            .height(Size::px(b.height as f32))
            .children(b.objects.iter().filter(|o| o.visible).map(|o| papel::objeto(o, o.text.clone(), true).into()))
            .into()
    };
    let visiveis = |f: fn(BandKind) -> bool| pg.bands.iter().filter(move |b| b.visible && f(b.kind));
    rect()
        .width(Size::px(px(pg.paper_width)))
        .height(Size::px(px(pg.paper_height)))
        .background(PAPEL)
        .shadow(sombra_folha())
        .padding(Gaps::new(px(m.top), px(m.right), px(m.bottom), px(m.left)))
        .content(Content::flex())
        .child(
            rect()
                .width(Size::fill())
                .height(Size::flex(1.0))
                .overflow(Overflow::Clip)
                .children(visiveis(|k| !matches!(k, BandKind::PageFooter | BandKind::Overlay)).map(banda)),
        )
        .children(visiveis(|k| k == BandKind::PageFooter).map(banda))
        .into()
}

pub fn aba(ui: Ui) -> Rect {
    let tm = t();
    let doc = ui.doc.read();
    let rel = &doc.rel;
    let relatorios: Vec<usize> = rel.pages.iter().enumerate().filter(|(_, p)| p.kind == PageKind::Report).map(|(i, _)| i).collect();
    let n = relatorios.len();
    let atual = (*ui.pv_pag.read()).min(n.saturating_sub(1));
    let ir = move |i: usize| *ui.pv_pag.clone().write() = i;
    let barra = barra_secundaria(vec![
        botao_icone(ui, "pv-ant", lucide::chevron_left, false, atual > 0).on_press(move |_| ir(atual.saturating_sub(1))).into(),
        mono(if n == 0 { "Sem páginas".to_string() } else { format!("Página {} de {n}", atual + 1) }).into(),
        botao_icone(ui, "pv-prox", lucide::chevron_right, false, atual + 1 < n).on_press(move |_| ir((atual + 1).min(n.saturating_sub(1)))).into(),
        separador_v(20.0).into(),
        texto2("Prévia de layout: script, expressões e dados ainda rodam só no app web.").font_size(CALLOUT).into(),
        espaco().into(),
        botao(ui, "pv-dialogo", "Mostrar diálogo", if rel.pages.iter().any(|p| p.kind == PageKind::Dialog) { Estilo::Normal } else { Estilo::Desabilitado })
            .on_press(move |_| *ui.dialogo.clone().write() = true)
            .into(),
    ]);
    let (conteudo, alt): (Element, f32) = match relatorios.get(atual) {
        Some(&i) => (folha(&rel.pages[i]), (rel.pages[i].paper_height * PX_MM as f64) as f32),
        None => (texto2("O relatório não tem página de relatório.").into(), 40.0),
    };
    let mut area = rect().width(Size::fill()).height(Size::flex(1.0)).background(tm.palco).child(
        ScrollView::new()
            .width(Size::fill())
            .height(Size::fill())
            .child(rect().width(Size::fill()).height(Size::px(alt + 48.0)).padding(Gaps::new(24.0, 24.0, 24.0, 24.0)).cross_align(Alignment::Center).child(conteudo)),
    );
    if *ui.dialogo.read() {
        if let Some(pg) = rel.pages.iter().find(|p| p.kind == PageKind::Dialog) {
            // a página de diálogo roda antes do relatório: folha escurecida, janela modal no alto
            area = area.child(
                rect()
                    .position(Position::new_absolute())
                    .width(Size::fill())
                    .height(Size::fill())
                    .background((0, 0, 0, if tm.escuro { 0.45 } else { 0.25 }))
                    .cross_align(Alignment::Center)
                    .padding(Gaps::new(72.0, 0.0, 0.0, 0.0))
                    .layer(Layer::Overlay)
                    .child(dialogo(ui, pg, false)),
            );
        }
    }
    rect().width(Size::fill()).height(Size::fill()).content(Content::flex()).child(barra).child(area)
}
