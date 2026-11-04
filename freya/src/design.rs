// Aba Design: barra lateral (inserir, campos, estrutura), folha editável com réguas e inspetor.
use freya::icons::lucide;
use freya::prelude::*;
use freya::prelude::Border;
use ofr_nucleo::model::*;

use crate::comum::*;
use crate::doc::{nome_livre, nova_banda, nova_pagina, novo_objeto};
use crate::papel::{self, *};
use crate::regua::{self, PX_MM, RESPIRO};
use crate::tema::*;

const FAIXA: f32 = 20.0;

const FERRAMENTAS: &[(&str, &str, Svg, ObjKind, &str)] = &[
    ("f-texto", "Texto", lucide::text_initial, ObjKind::Memo, "Memo"),
    ("f-imagem", "Imagem", lucide::image, ObjKind::Picture, "Picture"),
    ("f-linha", "Linha", lucide::minus, ObjKind::Line, "Line"),
    ("f-forma", "Forma", lucide::square, ObjKind::Shape, "Shape"),
    ("f-barras", "Barras", lucide::barcode, ObjKind::Barcode, "Barcode"),
    ("f-rich", "Rich text", lucide::file_text, ObjKind::Rich, "Rich"),
    ("f-sub", "Sub-rel.", lucide::file_stack, ObjKind::SubReport, "Subreport"),
    ("f-check", "Seleção", lucide::square_check_big, ObjKind::CheckBox, "CheckBox"),
];

pub const TIPOS_BANDA: &[(BandKind, &str)] = &[
    (BandKind::ReportTitle, "Título do relatório"),
    (BandKind::PageHeader, "Cabeçalho de página"),
    (BandKind::ColumnHeader, "Cabeçalho de coluna"),
    (BandKind::Header, "Cabeçalho"),
    (BandKind::GroupHeader, "Cabeçalho de grupo"),
    (BandKind::MasterData, "Dados mestre"),
    (BandKind::DetailHeader, "Cabeçalho de detalhe"),
    (BandKind::DetailData, "Dados detalhe"),
    (BandKind::DetailFooter, "Rodapé de detalhe"),
    (BandKind::GroupFooter, "Rodapé de grupo"),
    (BandKind::Footer, "Rodapé"),
    (BandKind::ReportSummary, "Resumo do relatório"),
    (BandKind::ColumnFooter, "Rodapé de coluna"),
    (BandKind::PageFooter, "Rodapé de página"),
    (BandKind::Overlay, "Sobreposição"),
    (BandKind::Child, "Filha"),
];

pub fn rotulo_banda(k: BandKind) -> &'static str {
    TIPOS_BANDA.iter().find(|(t, _)| *t == k).map(|(_, r)| *r).unwrap_or("Banda")
}

fn ordem_banda(k: BandKind) -> usize {
    TIPOS_BANDA.iter().position(|(t, _)| *t == k).unwrap_or(99)
}

fn prefixo_banda(k: BandKind) -> String {
    format!("{k:?}")
}

fn e_dados(k: BandKind) -> bool {
    matches!(k, BandKind::MasterData | BandKind::DetailData)
}

// ---------- ações ----------

/// Banda onde um objeto novo entra: a selecionada, a de dados do dataset, a primeira de dados, a primeira.
fn banda_alvo(ui: Ui, ds: Option<&str>) -> Option<usize> {
    let doc = ui.doc.read();
    let pg = doc.rel.pages.get(ui.pagina())?;
    if let Sel::Banda(b) | Sel::Obj(b, _) = ui.sel() {
        if b < pg.bands.len() {
            return Some(b);
        }
    }
    if let Some(d) = ds {
        if let Some(i) = pg.bands.iter().position(|b| b.dataset.as_deref() == Some(d)) {
            return Some(i);
        }
    }
    pg.bands.iter().position(|b| e_dados(b.kind)).or(if pg.bands.is_empty() { None } else { Some(0) })
}

fn inserir_objeto(ui: Ui, tipo: ObjKind, prefixo: &str, texto: String, ds: Option<&str>) {
    let pi = ui.pagina();
    if ui.doc.read().rel.pages.get(pi).is_none_or(|p| p.kind == PageKind::Dialog) {
        return;
    }
    if banda_alvo(ui, ds).is_none() {
        adicionar_banda(ui, BandKind::MasterData);
    }
    let Some(bi) = banda_alvo(ui, ds) else { return };
    let nome = nome_livre(&ui.doc.read().rel, prefixo);
    let mut oi = 0;
    ui.editar("", |r| {
        let b = &mut r.pages[pi].bands[bi];
        let topo = 2.0;
        let esq = 4.0 + 8.0 * (b.objects.len() % 10) as f64;
        b.objects.push(novo_objeto(nome, tipo, esq, topo, &texto));
        oi = b.objects.len() - 1;
    });
    ui.selecionar(Sel::Obj(bi, oi));
}

pub fn adicionar_banda(ui: Ui, tipo: BandKind) {
    let pi = ui.pagina();
    let nome = nome_livre(&ui.doc.read().rel, &prefixo_banda(tipo));
    let mut pos = 0;
    ui.editar("", |r| {
        let Some(pg) = r.pages.get_mut(pi) else { return };
        pos = if tipo == BandKind::Child { pg.bands.len() } else { pg.bands.iter().position(|b| ordem_banda(b.kind) > ordem_banda(tipo)).unwrap_or(pg.bands.len()) };
        pg.bands.insert(pos, nova_banda(nome, tipo));
    });
    ui.selecionar(Sel::Banda(pos));
}

/// Apaga o que está selecionado (objeto, banda ou controle).
pub fn apagar_selecao(ui: Ui) {
    let pi = ui.pagina();
    match ui.sel() {
        Sel::Obj(bi, oi) => {
            ui.editar("", |r| {
                r.pages[pi].bands[bi].objects.remove(oi);
            });
            ui.selecionar(Sel::Banda(bi));
        }
        Sel::Banda(bi) => {
            ui.editar("", |r| {
                r.pages[pi].bands.remove(bi);
            });
            ui.selecionar(Sel::Pagina);
        }
        Sel::Ctrl(ci) => {
            ui.editar("", |r| {
                r.pages[pi].controls.remove(ci);
            });
            ui.selecionar(Sel::Pagina);
        }
        Sel::Pagina => {}
    }
}

fn iniciar_arrasto(ui: Ui, alvo: Alvo, redim: bool, e: &MouseEventData) {
    let doc = ui.doc.read();
    let pg = &doc.rel.pages[ui.pagina()];
    let orig = match alvo {
        Alvo::Obj(b, o) => {
            let o = &pg.bands[b].objects[o];
            (o.left, o.top, o.width, o.height)
        }
        Alvo::Banda(b) => (0.0, 0.0, 0.0, pg.bands[b].height),
        Alvo::Ctrl(c) => {
            let c = &pg.controls[c];
            (c.left, c.top, c.width, c.height)
        }
    };
    drop(doc);
    ui.doc.clone().write().fechar_passo();
    let mut a = ui.arrasto;
    *a.write() = Some(Arrasto { alvo, redim, x0: e.global_location.x, y0: e.global_location.y, orig });
}

/// Ponteiro em movimento com arrasto ativo: move ou redimensiona (passo de 1 px).
pub fn mover_arrasto(ui: Ui, x: f64, y: f64) {
    let Some(a) = *ui.arrasto.peek() else { return };
    let (dx, dy) = ((x - a.x0).round(), (y - a.y0).round());
    if dx == 0.0 && dy == 0.0 {
        return;
    }
    let pi = ui.pagina();
    let (l, t, w, h) = a.orig;
    ui.editar("arrasto", |r| {
        let pg = &mut r.pages[pi];
        match a.alvo {
            Alvo::Obj(b, o) => {
                let o = &mut pg.bands[b].objects[o];
                if a.redim {
                    o.width = (w + dx).max(4.0);
                    o.height = if o.kind == ObjKind::Line && h == 0.0 { 0.0 } else { (h + dy).max(4.0) };
                } else {
                    o.left = (l + dx).max(0.0);
                    o.top = (t + dy).max(0.0);
                }
            }
            Alvo::Banda(b) => pg.bands[b].height = (h + dy).max(4.0),
            Alvo::Ctrl(c) => {
                let c = &mut pg.controls[c];
                if a.redim {
                    c.width = (w + dx).max(8.0);
                    c.height = (h + dy).max(8.0);
                } else {
                    c.left = (l + dx).max(0.0);
                    c.top = (t + dy).max(0.0);
                }
            }
        }
    });
}

pub fn soltar_arrasto(ui: Ui) {
    if ui.arrasto.peek().is_some() {
        let mut a = ui.arrasto;
        *a.write() = None;
        ui.doc.clone().write().fechar_passo();
    }
}

// ---------- barra lateral ----------

pub fn lateral(ui: Ui) -> Rect {
    let tm = t();
    let doc = ui.doc.read();
    let rel = &doc.rel;
    let pi = ui.pagina();
    let filhos = vec![
        secao(ui, "Inserir", "Inserir", || {
            vec![
                rect()
                    .width(Size::fill())
                    .padding(Gaps::new(0.0, 4.0, 0.0, 4.0))
                    .content(Content::wrap_spacing(4.0))
                    .horizontal()
                    .spacing(4.0)
                    .children(FERRAMENTAS.iter().map(|(id, n, s, k, p)| {
                        let (k, p) = (*k, *p);
                        ferramenta(ui, id, n, *s).on_press(move |_| inserir_objeto(ui, k, p, String::new(), None)).into()
                    }))
                    .into(),
            ]
        }),
        secao(ui, "Campos", "Campos", || {
            let mut v = Vec::new();
            if rel.datasets.is_empty() {
                v.push(rect().padding(Gaps::new(0.0, 8.0, 4.0, 8.0)).child(texto2("Nenhum dataset. Crie um na aba Dados.").font_size(CALLOUT)).into());
            }
            for d in &rel.datasets {
                v.push(linha_lista(ui, &format!("c-{}", d.name), Some(lucide::database), d.name.clone(), 0.0, false, Some(d.fields.len().to_string())).into());
                for c in &d.fields {
                    let (dn, cn) = (d.name.clone(), c.clone());
                    v.push(
                        linha_campo(c.clone())
                            .on_press(move |_| inserir_objeto(ui, ObjKind::Memo, "Memo", format!("[{dn}.\"{cn}\"]"), Some(&dn)))
                            .into(),
                    );
                }
            }
            v
        }),
        secao(ui, "Estrutura", "Estrutura", || {
            let sel = ui.sel();
            let mut v = Vec::new();
            for (i, p) in rel.pages.iter().enumerate() {
                let atual = i == pi;
                let ic = if p.kind == PageKind::Dialog { lucide::app_window } else { lucide::file_text };
                v.push(linha_lista(ui, &format!("e-pag-{i}"), Some(ic), p.name.clone(), 0.0, atual && sel == Sel::Pagina, None).on_press(move |_| ui.ir_para_pagina(i)).into());
                if !atual {
                    continue;
                }
                for (bi, b) in p.bands.iter().enumerate() {
                    v.push(
                        linha_lista(ui, &format!("e-banda-{bi}"), Some(lucide::rows_3), b.name.clone(), 12.0, sel == Sel::Banda(bi), None)
                            .on_press(move |_| ui.selecionar(Sel::Banda(bi)))
                            .into(),
                    );
                    if matches!(sel, Sel::Banda(x) | Sel::Obj(x, _) if x == bi) {
                        for (oi, o) in b.objects.iter().enumerate() {
                            v.push(
                                linha_lista(ui, &format!("e-obj-{bi}-{oi}"), None, o.name.clone(), 34.0, sel == Sel::Obj(bi, oi), None)
                                    .on_press(move |_| ui.selecionar(Sel::Obj(bi, oi)))
                                    .into(),
                            );
                        }
                    }
                }
                for (ci, c) in p.controls.iter().enumerate() {
                    v.push(
                        linha_lista(ui, &format!("e-ctrl-{ci}"), None, c.name.clone(), 12.0, sel == Sel::Ctrl(ci), None)
                            .on_press(move |_| ui.selecionar(Sel::Ctrl(ci)))
                            .into(),
                    );
                }
            }
            v
        }),
    ];
    painel(232.0, tm.lateral, lados(tm.separador, 0.0, 1.0, 0.0, 0.0), filhos)
}

fn linha_campo(c: String) -> Rect {
    let tm = t();
    rect()
        .width(Size::fill())
        .height(Size::px(22.0))
        .padding(Gaps::new(0.0, 8.0, 0.0, 30.0))
        .corner_radius(R_CONTROLE)
        .main_align(Alignment::Center)
        .child(mono(c).font_size(CALLOUT).color(tm.texto2))
}

fn ferramenta(ui: Ui, id: &'static str, nome: &'static str, svg: Svg) -> Rect {
    let tm = t();
    let mut r = rect()
        .width(Size::px(49.0))
        .height(Size::px(48.0))
        .corner_radius(R_CONTROLE)
        .main_align(Alignment::Center)
        .cross_align(Alignment::Center)
        .spacing(4.0)
        .child(icone(id, svg, 18.0, tm.texto))
        .child(texto(nome).font_size(CAPTION).color(tm.texto2));
    if ui.sobre(id) {
        r = r.background(tm.hover);
    }
    ui.hover(r, id)
}

// ---------- centro ----------

pub fn centro(ui: Ui) -> Rect {
    let doc = ui.doc.read();
    let pi = ui.pagina();
    let paginas: Vec<String> = doc.rel.pages.iter().map(|p| p.name.clone()).collect();
    let dialogo = doc.rel.pages.get(pi).is_some_and(|p| p.kind == PageKind::Dialog);
    drop(doc);
    let mut barra = vec![
        abas_paginas(ui, &paginas, pi).into(),
        botao_icone(ui, "pg-mais", lucide::plus, false, true)
            .on_press(move |_| {
                let nome = nome_livre(&ui.doc.read().rel, "Page");
                let mut n = 0;
                ui.editar("", |r| {
                    r.pages.push(nova_pagina(nome));
                    n = r.pages.len() - 1;
                });
                ui.ir_para_pagina(n);
            })
            .into(),
    ];
    if !dialogo {
        barra.push(separador_v(20.0).into());
        barra.push(texto2("Adicionar banda").font_size(CALLOUT).into());
        let opcoes: Vec<String> = TIPOS_BANDA.iter().map(|(_, r)| r.to_string()).collect();
        barra.push(escolha(opcoes, ordem_banda(BandKind::MasterData), move |i| adicionar_banda(ui, TIPOS_BANDA[i].0)).into());
    }
    barra.push(espaco().into());
    rect().width(Size::fill()).height(Size::fill()).content(Content::flex()).child(barra_secundaria(barra)).child(palco(ui))
}

fn abas_paginas(ui: Ui, nomes: &[String], atual: usize) -> Rect {
    let tm = t();
    rect().horizontal().padding(Gaps::new(2.0, 2.0, 2.0, 2.0)).spacing(2.0).corner_radius(R_CONTROLE).background(tm.trilho).children(nomes.iter().enumerate().map(|(i, n)| {
        let mut s = rect()
            .padding(Gaps::new(3.0, 12.0, 3.0, 12.0))
            .corner_radius(R_INTERNO)
            .child(texto(n.clone()).font_size(BODY).font_weight(if i == atual { FontWeight::MEDIUM } else { FontWeight::NORMAL }))
            .on_press(move |_| ui.ir_para_pagina(i));
        if i == atual {
            s = s.background(tm.segmento).shadow(Shadow::new().y(0.5).blur(1.5).color((0, 0, 0, if tm.escuro { 0.4 } else { 0.15 })));
        }
        s.into()
    }))
}

fn palco(ui: Ui) -> Rect {
    let tm = t();
    let doc = ui.doc.read();
    let Some(pg) = doc.rel.pages.get(ui.pagina()) else {
        return rect().expanded().background(tm.palco).main_align(Alignment::Center).cross_align(Alignment::Center).child(texto2("Sem páginas. Use + para criar uma."));
    };
    let (conteudo, alt): (Element, f32) = if pg.kind == PageKind::Dialog {
        let h = pg.height.max(120.0) as f32 + pg.controls.iter().map(|c| (c.top + c.height) as f32).fold(0.0, f32::max);
        regua::definir_folha(pg.width.max(200.0) as f32, 0.0, 0.0);
        (dialogo(ui, pg, true), h)
    } else {
        let larg = (pg.paper_width * PX_MM as f64) as f32;
        let (me, ms) = ((pg.margins.left * PX_MM as f64) as f32, (pg.margins.top * PX_MM as f64) as f32);
        regua::definir_folha(larg, me, ms);
        let bandas_h: f32 = pg.bands.iter().map(|b| FAIXA + b.height as f32 + 1.0).sum();
        let util = ((pg.paper_height - pg.margins.top - pg.margins.bottom) * PX_MM as f64) as f32;
        let h = bandas_h.max(util) + ms + (pg.margins.bottom * PX_MM as f64) as f32;
        (pagina(ui, pg, larg, h), h)
    };
    let conteudo_h = alt + 2.0 * RESPIRO;
    let area = rect()
        .width(Size::flex(1.0))
        .height(Size::px(conteudo_h))
        .background(tm.palco)
        .padding(Gaps::new(RESPIRO, RESPIRO, RESPIRO, RESPIRO))
        .cross_align(Alignment::Center)
        .child(conteudo)
        .on_mouse_down(move |_| {
            ui.focar_palco();
            ui.selecionar(Sel::Pagina);
        });
    rect()
        .width(Size::fill())
        .height(Size::flex(1.0))
        .content(Content::flex())
        .child(
            rect()
                .horizontal()
                .width(Size::fill())
                .height(Size::px(18.0))
                .content(Content::flex())
                .child(rect().width(Size::px(18.0)).height(Size::fill()).background(tm.barra).border(lados(tm.separador, 0.0, 1.0, 1.0, 0.0)))
                .child(rect().width(Size::flex(1.0)).height(Size::fill()).background(tm.barra).child(canvas(RenderCallback::new(regua::horizontal)).width(Size::fill()).height(Size::fill()))),
        )
        .child(
            ScrollView::new().width(Size::fill()).height(Size::flex(1.0)).child(
                rect()
                    .horizontal()
                    .width(Size::fill())
                    .content(Content::flex())
                    .child(rect().width(Size::px(18.0)).height(Size::px(conteudo_h)).background(tm.barra).child(canvas(RenderCallback::new(regua::vertical)).width(Size::fill()).height(Size::fill())))
                    .child(area),
            ),
        )
}

fn pagina(ui: Ui, pg: &Page, larg: f32, alt: f32) -> Element {
    let m = &pg.margins;
    let px = |mm: f64| (mm * PX_MM as f64) as f32;
    rect()
        .width(Size::px(larg))
        .height(Size::px(alt))
        .background(PAPEL)
        .shadow(sombra_folha())
        .padding(Gaps::new(px(m.top), px(m.right), px(m.bottom), px(m.left)))
        .children(pg.bands.iter().enumerate().map(|(bi, b)| banda(ui, bi, b)))
        .into()
}

fn banda(ui: Ui, bi: usize, b: &Band) -> Element {
    let tm = t();
    let sel = ui.sel();
    let (fundo, cor, sub) = match sel {
        Sel::Banda(i) if i == bi => (tm.acento, tm.acento_texto, tm.acento_texto),
        Sel::Obj(i, _) if i == bi => (P_FAIXA_ATIVA, P_FAIXA_TEXTO, P_APAGADO),
        _ => (P_FAIXA, P_FAIXA_TEXTO, P_APAGADO),
    };
    let mut faixa = rect()
        .horizontal()
        .width(Size::fill())
        .height(Size::px(FAIXA))
        .padding(Gaps::new(0.0, 8.0, 0.0, 8.0))
        .spacing(8.0)
        .cross_align(Alignment::Center)
        .background(fundo)
        .color(cor)
        .font_size(SUB)
        .child(texto(rotulo_banda(b.kind)).font_weight(FontWeight::SEMI_BOLD))
        .child(texto(b.name.clone()).color(sub))
        .on_mouse_down(move |e: Event<MouseEventData>| {
            e.stop_propagation();
            ui.focar_palco();
            ui.selecionar(Sel::Banda(bi));
        });
    if let Some(ds) = &b.dataset {
        faixa = faixa.child(espaco()).child(icone("b-ds", lucide::database, 11.0, sub)).child(mono(ds.clone()).color(sub));
    }
    let area = rect()
        .width(Size::fill())
        .height(Size::px(b.height as f32))
        .child(canvas(RenderCallback::new(regua::pontos)).position(Position::new_absolute()).width(Size::fill()).height(Size::fill()))
        .children(b.objects.iter().enumerate().map(|(oi, o)| objeto(ui, bi, oi, o)))
        .on_mouse_down(move |e: Event<MouseEventData>| {
            e.stop_propagation();
            ui.focar_palco();
            ui.selecionar(Sel::Banda(bi));
        });
    // alça de altura na borda de baixo da banda
    let alca = rect()
        .width(Size::fill())
        .height(Size::px(5.0))
        .position(Position::new_absolute().left(0.0).bottom(-3.0))
        .on_mouse_down(move |e: Event<MouseEventData>| {
            e.stop_propagation();
            ui.selecionar(Sel::Banda(bi));
            iniciar_arrasto(ui, Alvo::Banda(bi), true, &e);
        });
    rect().width(Size::fill()).border(lados(P_FILETE, 0.0, 0.0, 1.0, 0.0)).child(faixa).child(area).child(alca).into()
}

fn objeto(ui: Ui, bi: usize, oi: usize, o: &Obj) -> Element {
    let tm = t();
    let sel = ui.sel() == Sel::Obj(bi, oi);
    let mut r = papel::objeto(o, o.text.clone(), true).on_mouse_down(move |e: Event<MouseEventData>| {
        e.stop_propagation();
        ui.focar_palco();
        ui.selecionar(Sel::Obj(bi, oi));
        iniciar_arrasto(ui, Alvo::Obj(bi, oi), false, &e);
    });
    if sel {
        r = r.border(Border::new().fill(tm.acento).width(1.5).alignment(BorderAlignment::Outer)).child(alca_redim(ui, Alvo::Obj(bi, oi)));
    } else if ui.sobre(&o.name) {
        r = r.border(Border::new().fill(P_GUIA).width(1.0).alignment(BorderAlignment::Outer));
    }
    ui.hover(r, o.name.clone()).into()
}

fn alca_redim(ui: Ui, alvo: Alvo) -> Rect {
    let tm = t();
    rect()
        .position(Position::new_absolute().right(-5.0).bottom(-5.0))
        .width(Size::px(8.0))
        .height(Size::px(8.0))
        .background(PAPEL)
        .border(contorno(tm.acento))
        .layer(Layer::Relative(1))
        .on_mouse_down(move |e: Event<MouseEventData>| {
            e.stop_propagation();
            iniciar_arrasto(ui, alvo, true, &e);
        })
}

// ---------- página de diálogo ----------

/// Página de diálogo com os controles do modelo. Em `editavel`, os controles do primeiro nível
/// são selecionáveis e arrastáveis.
pub fn dialogo(ui: Ui, pg: &Page, editavel: bool) -> Element {
    let tm = t();
    let w = pg.width.max(200.0) as f32;
    // a altura do .fr3 inclui a moldura da janela; os controles mandam se passarem dela
    let fundo_ctrl = pg.controls.iter().map(|c| (c.top + c.height) as f32 + 12.0).fold(0.0, f32::max);
    let h = (pg.height.max(120.0) as f32 - 28.0).max(fundo_ctrl).max(60.0);
    let corpo = rect().width(Size::px(w)).height(Size::px(h)).children(pg.controls.iter().enumerate().map(|(ci, c)| {
        let mut r = controle(c);
        if editavel {
            let sel = ui.sel() == Sel::Ctrl(ci);
            r = r.on_mouse_down(move |e: Event<MouseEventData>| {
                e.stop_propagation();
                ui.focar_palco();
                ui.selecionar(Sel::Ctrl(ci));
                iniciar_arrasto(ui, Alvo::Ctrl(ci), false, &e);
            });
            if sel {
                r = r.border(Border::new().fill(tm.acento).width(1.5).alignment(BorderAlignment::Outer)).child(alca_redim(ui, Alvo::Ctrl(ci)));
            }
        } else if matches!(c.kind, ControlKind::Button | ControlKind::BitBtn) {
            // na prévia, os botões do diálogo fecham o diálogo e mostram o relatório
            r = r.on_press(move |_| *ui.dialogo.clone().write() = false);
        }
        r.into()
    }));
    let titulo = if pg.caption.is_empty() { pg.name.clone() } else { pg.caption.clone() };
    rect()
        .width(Size::px(w))
        .corner_radius(R_GRUPO)
        .background(tm.lateral)
        .border(contorno(tm.separador))
        .shadow(Shadow::new().y(8.0).blur(32.0).color((0, 0, 0, if tm.escuro { 0.55 } else { 0.22 })))
        .overflow(Overflow::Clip)
        .child(
            rect()
                .width(Size::fill())
                .height(Size::px(28.0))
                .main_align(Alignment::Center)
                .cross_align(Alignment::Center)
                .background(tm.barra)
                .border(lados(tm.separador, 0.0, 0.0, 1.0, 0.0))
                .child(texto(titulo).font_weight(FontWeight::BOLD)),
        )
        .child(corpo)
        .into()
}

/// Um controle de diálogo no padrão do sistema, nas coordenadas do .fr3.
pub fn controle(c: &Control) -> Rect {
    let tm = t();
    let base = rect()
        .position(Position::new_absolute().left(c.left as f32).top(c.top as f32))
        .width(Size::px(c.width.max(4.0) as f32))
        .height(Size::px(c.height.max(4.0) as f32));
    let rotulo = if c.caption.is_empty() { c.text.clone() } else { c.caption.clone() };
    let campo_base = |r: Rect| {
        r.horizontal()
            .padding(Gaps::new(0.0, 6.0, 0.0, 6.0))
            .spacing(4.0)
            .corner_radius(R_CONTROLE)
            .background(tm.campo)
            .border(contorno(tm.campo_borda))
            .cross_align(Alignment::Center)
            .content(Content::flex())
    };
    // DateEdit de terceiros (TfrxcxDateEdit, DevExpress) desenha como o DateEdit nativo
    let kind = if c.kind == ControlKind::Custom && c.class.contains("DateEdit") { ControlKind::DateEdit } else { c.kind };
    match kind {
        ControlKind::Label => base.width(Size::auto()).child(texto(rotulo).font_size(SUB)),
        ControlKind::Button | ControlKind::BitBtn => {
            let primario = c.modal_result == 1;
            base.corner_radius(R_CONTROLE)
                .background(if primario { tm.acento } else { tm.controle })
                .border(contorno(if primario { tm.acento } else { tm.controle_borda }))
                .main_align(Alignment::Center)
                .cross_align(Alignment::Center)
                .child(texto(rotulo).color(if primario { tm.acento_texto } else { tm.texto }))
        }
        ControlKind::Edit => campo_base(base).child(texto(c.text.clone()).font_size(SUB).width(Size::flex(1.0))),
        ControlKind::DateEdit => campo_base(base).child(texto(c.text.clone()).font_size(SUB).width(Size::flex(1.0))).child(icone("c-cal", lucide::calendar, 10.0, tm.texto2)),
        ControlKind::ComboBox => campo_base(base)
            .child(texto(if c.text.is_empty() { c.items.first().cloned().unwrap_or_default() } else { c.text.clone() }).font_size(SUB).width(Size::flex(1.0)))
            .child(icone("c-combo", lucide::chevrons_up_down, 10.0, tm.texto2)),
        ControlKind::CheckBox => base.width(Size::auto()).cross_align(Alignment::Center).child(caixa("c-chk", c.checked, rotulo)),
        ControlKind::GroupBox => base
            .corner_radius(R_CONTROLE)
            .background(tm.grupo)
            .border(contorno(tm.separador))
            .child(texto2(rotulo).font_size(SUB).position(Position::new_absolute().left(8.0).top(2.0)))
            .children(c.children.iter().map(|f| controle(f).into())),
        ControlKind::Custom => base
            .corner_radius(R_CONTROLE)
            .border(contorno(tm.campo_borda))
            .main_align(Alignment::Center)
            .cross_align(Alignment::Center)
            .child(mono(if c.class.is_empty() { c.name.clone() } else { c.class.clone() }).font_size(CAPTION).color(tm.texto3))
            .children(c.children.iter().map(|f| controle(f).into())),
    }
}

// ---------- inspetor ----------

const ROT: f32 = 76.0;

fn mm(px: f64) -> f64 {
    px / PX_MM as f64
}

fn px(mm: f64) -> f64 {
    mm * PX_MM as f64
}

/// Dois campos numéricos lado a lado com legenda embaixo.
fn par(a: (&'static str, Campo), b: (&'static str, Campo)) -> Element {
    let col = |(r, c): (&'static str, Campo)| rect().width(Size::flex(1.0)).spacing(2.0).child(c).child(rect().width(Size::fill()).cross_align(Alignment::Center).child(texto2(r).font_size(CAPTION)));
    rect().horizontal().width(Size::fill()).spacing(8.0).content(Content::flex()).child(rect().width(Size::px(ROT))).child(col(a)).child(col(b)).into()
}

fn linha(r: &'static str, c: impl IntoElement) -> Element {
    campo(r, ROT, c).into()
}

fn alternar(ui: Ui, id: &'static str, marcado: bool, rotulo: &'static str, f: impl Fn(&mut Report, bool) + 'static) -> Element {
    ui.hover(rect().child(caixa(id, marcado, rotulo)), id).on_press(move |_| ui.editar("", |r| f(r, !marcado))).into()
}

pub fn inspetor(ui: Ui) -> Rect {
    let tm = t();
    let doc = ui.doc.read();
    let rel = &doc.rel;
    let pi = ui.pagina();
    let Some(pg) = rel.pages.get(pi) else {
        return painel(272.0, tm.lateral, lados(tm.separador, 0.0, 0.0, 0.0, 1.0), vec![]);
    };
    let sel = match ui.sel() {
        Sel::Banda(b) if b >= pg.bands.len() => Sel::Pagina,
        Sel::Obj(b, o) if b >= pg.bands.len() || o >= pg.bands[b].objects.len() => Sel::Pagina,
        Sel::Ctrl(c) if c >= pg.controls.len() => Sel::Pagina,
        s => s,
    };
    let (titulo, sub, svg): (String, String, Svg) = match sel {
        Sel::Pagina if pg.kind == PageKind::Dialog => (pg.name.clone(), "Página de diálogo".into(), lucide::app_window),
        Sel::Pagina => (pg.name.clone(), "Página de relatório".into(), lucide::file_text),
        Sel::Banda(b) => (pg.bands[b].name.clone(), rotulo_banda(pg.bands[b].kind).into(), lucide::rows_3),
        Sel::Obj(b, o) => (pg.bands[b].objects[o].name.clone(), format!("{} em {}", rotulo_tipo(pg.bands[b].objects[o].kind), pg.bands[b].name), lucide::square_dashed),
        Sel::Ctrl(c) => (pg.controls[c].name.clone(), format!("{:?}", pg.controls[c].kind), lucide::rectangle_horizontal),
    };
    let mut filhos: Vec<Element> = vec![
        rect()
            .horizontal()
            .width(Size::fill())
            .padding(Gaps::new(4.0, 16.0, 12.0, 16.0))
            .spacing(10.0)
            .cross_align(Alignment::Center)
            .child(
                rect()
                    .width(Size::px(32.0))
                    .height(Size::px(32.0))
                    .corner_radius(R_CONTROLE)
                    .background(tm.grupo)
                    .border(contorno(tm.separador))
                    .main_align(Alignment::Center)
                    .cross_align(Alignment::Center)
                    .child(icone("insp-ic", svg, 16.0, tm.acento)),
            )
            .child(rect().width(Size::flex(1.0)).spacing(2.0).child(texto(titulo).font_weight(FontWeight::BOLD)).child(texto2(sub).font_size(SUB)))
            .into(),
        separador_h().into(),
        rect().height(Size::px(8.0)).into(),
    ];
    match sel {
        Sel::Obj(bi, oi) => filhos.extend(insp_objeto(ui, rel, pi, bi, oi)),
        Sel::Banda(bi) => filhos.extend(insp_banda(ui, rel, pi, bi)),
        Sel::Ctrl(ci) => filhos.extend(insp_controle(ui, pg, pi, ci)),
        Sel::Pagina => filhos.extend(insp_pagina(ui, rel, pi)),
    }
    if sel != Sel::Pagina {
        filhos.push(rect().padding(Gaps::new(4.0, 16.0, 8.0, 16.0)).child(botao(ui, "b-remover", "Remover", Estilo::Normal).on_press(move |_| apagar_selecao(ui))).into());
    }
    let nome = rel.name.clone();
    let descr = rel.description.clone();
    let autor = rel.author.clone();
    filhos.push(secao(ui, "Relatório", "Relatório", move || {
        vec![
            linha("Nome", Campo::texto(nome, move |v| ui.editar("r-nome", |r| r.name = v))),
            linha("Descrição", Campo::texto(descr, move |v| ui.editar("r-descr", |r| r.description = v))),
            linha("Autor", Campo::texto(autor, move |v| ui.editar("r-autor", |r| r.author = v))),
        ]
    }));
    painel(272.0, tm.lateral, lados(tm.separador, 0.0, 0.0, 0.0, 1.0), filhos).font_size(CALLOUT).on_mouse_down(move |_| {
        let mut f = ui.foco_palco;
        *f.write() = false;
    })
}

fn insp_objeto(ui: Ui, rel: &Report, pi: usize, bi: usize, oi: usize) -> Vec<Element> {
    let o = &rel.pages[pi].bands[bi].objects[oi];
    let k = format!("{pi}/{bi}/{oi}/");
    let chave = move |s: &str| format!("{k}{s}");
    let alvo = acesso(move |r: &mut Report| -> &mut Obj { &mut r.pages[pi].bands[bi].objects[oi] });
    let mut v = Vec::new();
    let (nome, l, tp, w, h) = (o.name.clone(), o.left, o.top, o.width, o.height);
    let ch = chave.clone();
    v.push(secao(ui, "Objeto", "Objeto", move || {
        vec![linha("Nome", Campo::texto(nome, move |s| ui.editar(&ch("nome"), |r| alvo(r).name = s)))]
    }));
    let (c1, c2, c3, c4) = (chave("l"), chave("t"), chave("w"), chave("h"));
    v.push(secao(ui, "Posição", "Posição e tamanho (mm)", move || {
        vec![
            par(("Esquerda", Campo::numero(mm(l), move |n| ui.editar(&c1, |r| alvo(r).left = px(n)))), ("Topo", Campo::numero(mm(tp), move |n| ui.editar(&c2, |r| alvo(r).top = px(n))))),
            par(("Largura", Campo::numero(mm(w), move |n| ui.editar(&c3, |r| alvo(r).width = px(n)))), ("Altura", Campo::numero(mm(h), move |n| ui.editar(&c4, |r| alvo(r).height = px(n))))),
        ]
    }));
    if matches!(o.kind, ObjKind::Memo | ObjKind::SysMemo | ObjKind::Barcode | ObjKind::CheckBox | ObjKind::Rich) {
        let (txt, ct) = (o.text.clone(), chave("texto"));
        let id = chave("ed");
        v.push(secao(ui, "Conteúdo", "Conteúdo", move || {
            vec![
                rect()
                    .width(Size::fill())
                    .height(Size::px(110.0))
                    .corner_radius(R_CONTROLE)
                    .border(contorno(t().campo_borda))
                    .overflow(Overflow::Clip)
                    .child(EditorTexto::new(id, txt, move |s| ui.editar(&ct, |r| alvo(r).text = s)).sem_calha().tamanho(CALLOUT))
                    .into(),
            ]
        }));
    }
    if matches!(o.kind, ObjKind::Memo | ObjKind::SysMemo) {
        let f = o.font.clone();
        let (al, va, ww) = (o.align, o.valign, o.word_wrap);
        let (cf, cs) = (chave("fonte"), chave("tam"));
        v.push(secao(ui, "Texto", "Texto", move || {
            let alinh = [HAlign::Left, HAlign::Center, HAlign::Right, HAlign::Justify];
            let vert = [VAlign::Top, VAlign::Center, VAlign::Bottom];
            vec![
                linha("Fonte", Campo::texto(f.name.clone(), move |s| ui.editar(&cf, |r| alvo(r).font.name = s))),
                linha("Tamanho", rect().horizontal().spacing(8.0).cross_align(Alignment::Center).child(Campo::numero(f.size, move |n| ui.editar(&cs, |r| alvo(r).font.size = n)).largura(Size::px(64.0))).child(texto2("pt"))),
                linha(
                    "Estilo",
                    rect()
                        .horizontal()
                        .spacing(12.0)
                        .child(alternar(ui, "i-neg", f.bold, "Negrito", move |r, b| alvo(r).font.bold = b))
                        .child(alternar(ui, "i-ita", f.italic, "Itálico", move |r, b| alvo(r).font.italic = b)),
                ),
                linha(
                    "Horizontal",
                    escolha(vec!["Esquerda".into(), "Centro".into(), "Direita".into(), "Justificado".into()], alinh.iter().position(|a| *a == al).unwrap_or(0), move |i| {
                        ui.editar("", |r| alvo(r).align = alinh[i])
                    }),
                ),
                linha(
                    "Vertical",
                    escolha(vec!["Topo".into(), "Centro".into(), "Base".into()], vert.iter().position(|a| *a == va).unwrap_or(0), move |i| ui.editar("", |r| alvo(r).valign = vert[i])),
                ),
                linha("Quebra", alternar(ui, "i-quebra", ww, "Quebrar linhas", move |r, b| alvo(r).word_wrap = b)),
            ]
        }));
    }
    let lns = o.border.lines;
    let (bw, bc, fill, vis) = (o.border.width, o.border.color.clone(), o.fill.clone().unwrap_or_default(), o.visible);
    let (cw, cc, cp) = (chave("bw"), chave("bc"), chave("fill"));
    v.push(secao(ui, "Moldura", "Moldura e fundo", move || {
        vec![
            linha(
                "Lados",
                rect()
                    .spacing(6.0)
                    .child(rect().horizontal().spacing(12.0).child(alternar(ui, "m-sup", lns.top, "Cima", move |r, b| alvo(r).border.lines.top = b)).child(alternar(ui, "m-inf", lns.bottom, "Baixo", move |r, b| alvo(r).border.lines.bottom = b)))
                    .child(rect().horizontal().spacing(12.0).child(alternar(ui, "m-esq", lns.left, "Esq.", move |r, b| alvo(r).border.lines.left = b)).child(alternar(ui, "m-dir", lns.right, "Dir.", move |r, b| alvo(r).border.lines.right = b))),
            ),
            linha("Espessura", Campo::numero(bw, move |n| ui.editar(&cw, |r| alvo(r).border.width = n)).largura(Size::px(64.0))),
            linha("Cor", Campo::texto(bc, move |s| ui.editar(&cc, |r| alvo(r).border.color = s)).mono()),
            linha("Fundo", Campo::texto(fill, move |s| ui.editar(&cp, |r| alvo(r).fill = if s.trim().is_empty() { None } else { Some(s) })).mono().marcador("transparente")),
            linha("Visível", alternar(ui, "m-vis", vis, "Imprimir", move |r, b| alvo(r).visible = b)),
        ]
    }));
    v
}

fn insp_banda(ui: Ui, rel: &Report, pi: usize, bi: usize) -> Vec<Element> {
    let b = &rel.pages[pi].bands[bi];
    let alvo = acesso(move |r: &mut Report| -> &mut Band { &mut r.pages[pi].bands[bi] });
    let (nome, alt, kind) = (b.name.clone(), b.height, b.kind);
    let k = format!("{pi}/{bi}/");
    let (cn, ca) = (format!("{k}nome"), format!("{k}alt"));
    let mut v = vec![secao(ui, "Banda", "Banda", move || {
        vec![
            linha("Nome", Campo::texto(nome, move |s| ui.editar(&cn, |r| alvo(r).name = s))),
            linha("Tipo", texto(rotulo_banda(kind))),
            linha("Altura", rect().horizontal().spacing(8.0).cross_align(Alignment::Center).child(Campo::numero(mm(alt), move |n| ui.editar(&ca, |r| alvo(r).height = px(n))).largura(Size::px(80.0))).child(texto2("mm"))),
        ]
    })];
    if e_dados(kind) || kind == BandKind::GroupHeader {
        let mut opcoes = vec!["(nenhum)".to_string()];
        opcoes.extend(rel.datasets.iter().map(|d| d.name.clone()));
        let atual = b.dataset.as_ref().and_then(|d| opcoes.iter().position(|o| o == d)).unwrap_or(0);
        let nomes = opcoes.clone();
        let (cond, filtro) = (b.condition.clone().unwrap_or_default(), b.filter.clone().unwrap_or_default());
        let (cc, cf) = (format!("{k}cond"), format!("{k}filtro"));
        v.push(secao(ui, "Dados", "Dados", move || {
            let mut l = vec![linha(
                "Dataset",
                escolha(opcoes, atual, move |i| {
                    let n = if i == 0 { None } else { Some(nomes[i].clone()) };
                    ui.editar("", |r| alvo(r).dataset = n)
                }),
            )];
            if kind == BandKind::GroupHeader {
                l.push(linha("Condição", Campo::texto(cond, move |s| ui.editar(&cc, |r| alvo(r).condition = Some(s))).mono()));
            } else {
                l.push(linha("Filtro", Campo::texto(filtro, move |s| ui.editar(&cf, |r| alvo(r).filter = if s.is_empty() { None } else { Some(s) })).mono()));
            }
            l
        }));
    }
    let (nova, estica, vis) = (b.start_new_page, b.stretch, b.visible);
    v.push(secao(ui, "Impressão", "Impressão", move || {
        vec![
            linha("Página", alternar(ui, "b-nova", nova, "Começar nova página", move |r, x| alvo(r).start_new_page = x)),
            linha("Altura", alternar(ui, "b-estica", estica, "Esticar", move |r, x| alvo(r).stretch = x)),
            linha("Visível", alternar(ui, "b-vis", vis, "Imprimir a banda", move |r, x| alvo(r).visible = x)),
        ]
    }));
    v
}

fn insp_controle(ui: Ui, pg: &Page, pi: usize, ci: usize) -> Vec<Element> {
    let c = &pg.controls[ci];
    let alvo = acesso(move |r: &mut Report| -> &mut Control { &mut r.pages[pi].controls[ci] });
    let (nome, cap, txt, l, tp, w, h) = (c.name.clone(), c.caption.clone(), c.text.clone(), c.left, c.top, c.width, c.height);
    let k = format!("{pi}/c{ci}/");
    let (cn, cc, ct, c1, c2, c3, c4) = (format!("{k}n"), format!("{k}c"), format!("{k}t"), format!("{k}l"), format!("{k}tp"), format!("{k}w"), format!("{k}h"));
    vec![
        secao(ui, "Controle", "Controle", move || {
            vec![
                linha("Nome", Campo::texto(nome, move |s| ui.editar(&cn, |r| alvo(r).name = s))),
                linha("Legenda", Campo::texto(cap, move |s| ui.editar(&cc, |r| alvo(r).caption = s))),
                linha("Texto", Campo::texto(txt, move |s| ui.editar(&ct, |r| alvo(r).text = s))),
            ]
        }),
        secao(ui, "Posição", "Posição e tamanho (px)", move || {
            vec![
                par(("Esquerda", Campo::numero(l, move |n| ui.editar(&c1, |r| alvo(r).left = n))), ("Topo", Campo::numero(tp, move |n| ui.editar(&c2, |r| alvo(r).top = n)))),
                par(("Largura", Campo::numero(w, move |n| ui.editar(&c3, |r| alvo(r).width = n))), ("Altura", Campo::numero(h, move |n| ui.editar(&c4, |r| alvo(r).height = n)))),
            ]
        }),
    ]
}

fn insp_pagina(ui: Ui, rel: &Report, pi: usize) -> Vec<Element> {
    let pg = &rel.pages[pi];
    let alvo = acesso(move |r: &mut Report| -> &mut Page { &mut r.pages[pi] });
    let nome = pg.name.clone();
    let k = format!("{pi}/");
    let cn = format!("{k}nome");
    let mut v = vec![secao(ui, "Página", "Página", move || vec![linha("Nome", Campo::texto(nome, move |s| ui.editar(&cn, |r| alvo(r).name = s)))])];
    if pg.kind == PageKind::Dialog {
        let (cap, w, h) = (pg.caption.clone(), pg.width, pg.height);
        let (cc, cw, ch) = (format!("{k}cap"), format!("{k}w"), format!("{k}h"));
        v.push(secao(ui, "Janela", "Janela (px)", move || {
            vec![
                linha("Título", Campo::texto(cap, move |s| ui.editar(&cc, |r| alvo(r).caption = s))),
                par(("Largura", Campo::numero(w, move |n| ui.editar(&cw, |r| alvo(r).width = n))), ("Altura", Campo::numero(h, move |n| ui.editar(&ch, |r| alvo(r).height = n)))),
            ]
        }));
        return v;
    }
    let (pw, ph, ori) = (pg.paper_width, pg.paper_height, pg.orientation);
    let m = pg.margins.clone();
    let (cw, ch) = (format!("{k}pw"), format!("{k}ph"));
    v.push(secao(ui, "Papel", "Papel (mm)", move || {
        vec![
            par(("Largura", Campo::numero(pw, move |n| ui.editar(&cw, |r| alvo(r).paper_width = n))), ("Altura", Campo::numero(ph, move |n| ui.editar(&ch, |r| alvo(r).paper_height = n)))),
            linha(
                "Orientação",
                escolha(vec!["Retrato".into(), "Paisagem".into()], if ori == Orientation::Landscape { 1 } else { 0 }, move |i| {
                    let nova = if i == 1 { Orientation::Landscape } else { Orientation::Portrait };
                    ui.editar("", |r| {
                        let p = alvo(r);
                        if p.orientation != nova {
                            p.orientation = nova;
                            std::mem::swap(&mut p.paper_width, &mut p.paper_height);
                        }
                    })
                }),
            ),
        ]
    }));
    let (c1, c2, c3, c4) = (format!("{k}me"), format!("{k}md"), format!("{k}ms"), format!("{k}mi"));
    v.push(secao(ui, "Margens", "Margens (mm)", move || {
        vec![
            par(("Esquerda", Campo::numero(m.left, move |n| ui.editar(&c1, |r| alvo(r).margins.left = n))), ("Direita", Campo::numero(m.right, move |n| ui.editar(&c2, |r| alvo(r).margins.right = n)))),
            par(("Superior", Campo::numero(m.top, move |n| ui.editar(&c3, |r| alvo(r).margins.top = n))), ("Inferior", Campo::numero(m.bottom, move |n| ui.editar(&c4, |r| alvo(r).margins.bottom = n)))),
        ]
    }));
    let (col, cl) = (pg.columns, pg.column_width);
    let (cc, ccl) = (format!("{k}col"), format!("{k}cl"));
    v.push(secao(ui, "Colunas", "Colunas", move || {
        vec![par(
            ("Quantidade", Campo::numero(col as f64, move |n| ui.editar(&cc, |r| alvo(r).columns = n.max(0.0) as u32))),
            ("Largura", Campo::numero(cl, move |n| ui.editar(&ccl, |r| alvo(r).column_width = n))),
        )]
    }));
    v
}
