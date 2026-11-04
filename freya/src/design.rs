// Aba Design: barra lateral (inserir, campos, estrutura), folha com réguas e inspetor.
use freya::icons::lucide;
use freya::prelude::*;

use crate::comum::*;
use crate::dados::{BANDAS, Banda, Obj};
use crate::papel::{self, *};
use crate::regua::{self, LARGURA_PAGINA, PX_MM, RESPIRO};
use crate::relatorio::DATASETS;
use crate::tema::*;

const FAIXA: f32 = 20.0;
const ALTURA_UTIL: f32 = 277.0 * PX_MM;

const FERRAMENTAS: &[(&str, Svg)] = &[
    ("Texto", lucide::text_initial),
    ("Imagem", lucide::image),
    ("Linha", lucide::minus),
    ("Forma", lucide::square),
    ("Código de barras", lucide::barcode),
    ("Rich text", lucide::file_text),
    ("Sub-relatório", lucide::file_stack),
    ("Caixa de seleção", lucide::square_check_big),
];

fn rotulo_curto(s: &str) -> &str {
    match s {
        "Código de barras" => "Barras",
        "Sub-relatório" => "Sub-rel.",
        "Caixa de seleção" => "Seleção",
        _ => s,
    }
}

// ---------- barra lateral ----------

pub fn lateral(ui: Ui) -> Rect {
    let tm = t();
    let filhos = vec![
        secao(ui, "Inserir", "Inserir", || {
            vec![
                rect()
                    .width(Size::fill())
                    .padding(Gaps::new(0.0, 4.0, 0.0, 4.0))
                    .content(Content::wrap_spacing(4.0))
                    .horizontal()
                    .spacing(4.0)
                    .children(FERRAMENTAS.iter().map(|(n, s)| ferramenta(ui, n, *s).into()))
                    .into(),
            ]
        }),
        secao(ui, "Campos", "Campos", || {
            let mut v = Vec::new();
            for d in DATASETS {
                v.push(linha_lista(ui, d.nome, Some(lucide::database), d.nome, 0.0, false, Some(d.campos.len().to_string())).into());
                for c in d.campos {
                    v.push(ui.hover(linha_campo(ui, c), c).into());
                }
            }
            v
        }),
        secao(ui, "Estrutura", "Estrutura", || {
            let sel = ui.sel();
            let mut v = vec![
                linha_lista(ui, "t-Page1", Some(lucide::file_text), "Page1", 0.0, sel == Sel::Pagina, None)
                    .on_press(move |_| ui.selecionar(Sel::Pagina))
                    .into(),
            ];
            for (bi, b) in BANDAS.iter().enumerate() {
                v.push(
                    linha_lista(ui, b.nome, Some(lucide::rows_3), b.nome, 12.0, sel == Sel::Banda(bi), None)
                        .on_press(move |_| ui.selecionar(Sel::Banda(bi)))
                        .into(),
                );
                if matches!(sel, Sel::Banda(i) | Sel::Obj(i, _) if i == bi) {
                    for (oi, o) in b.objs.iter().enumerate() {
                        v.push(
                            linha_lista(ui, o.nome, None, o.nome, 34.0, sel == Sel::Obj(bi, oi), None)
                                .on_press(move |_| ui.selecionar(Sel::Obj(bi, oi)))
                                .into(),
                        );
                    }
                }
            }
            v.push(linha_lista(ui, "t-Dialog", Some(lucide::app_window), "DialogPage1", 0.0, false, None).on_press(move |_| *ui.pag.clone().write() = 1).into());
            v
        }),
    ];
    painel(232.0, tm.lateral, lados(tm.separador, 0.0, 1.0, 0.0, 0.0), filhos)
}

fn linha_campo(ui: Ui, c: &'static str) -> Rect {
    let tm = t();
    let mut r = rect()
        .width(Size::fill())
        .height(Size::px(22.0))
        .padding(Gaps::new(0.0, 8.0, 0.0, 30.0))
        .corner_radius(R_CONTROLE)
        .main_align(Alignment::Center)
        .child(mono(c).font_size(CALLOUT).color(tm.texto2));
    if ui.sobre(c) {
        r = r.background(tm.hover);
    }
    r
}

fn ferramenta(ui: Ui, nome: &'static str, svg: Svg) -> Rect {
    let tm = t();
    let mut r = rect()
        .width(Size::px(49.0))
        .height(Size::px(48.0))
        .corner_radius(R_CONTROLE)
        .main_align(Alignment::Center)
        .cross_align(Alignment::Center)
        .spacing(4.0)
        .child(icone(nome, svg, 18.0, tm.texto))
        .child(texto(rotulo_curto(nome)).font_size(CAPTION).color(tm.texto2));
    if ui.sobre(nome) {
        r = r.background(tm.hover);
    }
    ui.hover(r, nome)
}

// ---------- centro ----------

pub fn centro(ui: Ui) -> Rect {
    let pag = *ui.pag.read();
    let barra = barra_secundaria(vec![
        segmentado(ui, &[("pg-Page1", "Page1"), ("pg-Dialog", "DialogPage1")], pag, move |i| *ui.pag.clone().write() = i).into(),
        botao_icone(ui, "pg-mais", lucide::plus, false, true).into(),
        separador_v(20.0).into(),
        rect()
            .horizontal()
            .spacing(6.0)
            .cross_align(Alignment::Center)
            .child(botao(ui, "b-banda", "Adicionar banda", Estilo::Normal))
            .into(),
        espaco().into(),
        botao_icone(ui, "z-menos", lucide::minus, false, true).into(),
        popup("z-pop", "100%", Size::px(76.0)).into(),
        botao_icone(ui, "z-mais", lucide::plus, false, true).into(),
    ]);
    rect().width(Size::fill()).height(Size::fill()).content(Content::flex()).child(barra).child(palco(ui))
}

fn palco(ui: Ui) -> Rect {
    let tm = t();
    let bandas_h: f32 = BANDAS.iter().map(|b| FAIXA + b.h + 1.0).sum();
    let pagina_h = bandas_h.max(ALTURA_UTIL);
    let conteudo_h = pagina_h + 2.0 * RESPIRO;
    let area: Element = rect()
        .width(Size::flex(1.0))
        .height(Size::px(conteudo_h))
        .background(tm.palco)
        .padding(Gaps::new(RESPIRO, RESPIRO, RESPIRO, RESPIRO))
        .cross_align(Alignment::Center)
        .child(if *ui.pag.read() == 0 { pagina(ui, pagina_h) } else { dialogo(ui) })
        .into();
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

fn pagina(ui: Ui, altura: f32) -> Element {
    rect()
        .width(Size::px(LARGURA_PAGINA))
        .height(Size::px(altura))
        .background(PAPEL)
        .shadow(sombra_folha())
        .children(BANDAS.iter().enumerate().map(|(bi, b)| banda(ui, bi, b)))
        .into()
}

fn banda(ui: Ui, bi: usize, b: &'static Banda) -> Element {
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
        .child(texto(b.rotulo).font_weight(FontWeight::SEMI_BOLD))
        .child(texto(b.nome).color(sub))
        .on_press(move |_| ui.selecionar(Sel::Banda(bi)));
    if !b.ds.is_empty() {
        faixa = faixa.child(espaco()).child(icone(b.nome, lucide::database, 11.0, sub)).child(mono(b.ds).color(sub));
    }
    let area = rect()
        .width(Size::fill())
        .height(Size::px(b.h))
        .child(canvas(RenderCallback::new(regua::pontos)).position(Position::new_absolute()).width(Size::fill()).height(Size::fill()))
        .children(b.objs.iter().enumerate().map(|(oi, o)| objeto(ui, bi, oi, o)));
    rect().width(Size::fill()).border(lados(P_FILETE, 0.0, 0.0, 1.0, 0.0)).child(faixa).child(area).into()
}

fn objeto(ui: Ui, bi: usize, oi: usize, o: &'static Obj) -> Element {
    let tm = t();
    let sel = ui.sel() == Sel::Obj(bi, oi);
    let mut r = papel::objeto(o, o.texto.to_string(), true).on_press(move |_| ui.selecionar(Sel::Obj(bi, oi)));
    if sel {
        r = r.border(Border::new().fill(tm.acento).width(1.5).alignment(BorderAlignment::Outer));
    } else if ui.sobre(o.nome) {
        r = r.border(Border::new().fill(P_GUIA).width(1.0).alignment(BorderAlignment::Outer));
    }
    ui.hover(r, o.nome).into()
}

/// DialogPage1 do .fr3 (600×399, controles nas posições do arquivo) com controles no padrão do sistema.
pub fn dialogo(ui: Ui) -> Element {
    let tm = t();
    let pos = |x: f32, y: f32| Position::new_absolute().left(x).top(y);
    let data = |id: &'static str, v: &'static str, x: f32| {
        rect()
            .position(pos(x, 16.0))
            .width(Size::px(80.0))
            .horizontal()
            .padding(Gaps::new(2.0, 4.0, 2.0, 5.0))
            .spacing(2.0)
            .corner_radius(R_CONTROLE)
            .background(tm.campo)
            .border(contorno(tm.campo_borda))
            .cross_align(Alignment::Center)
            .content(Content::flex())
            .child(texto(v).font_size(SUB).width(Size::flex(1.0)))
            .child(icone(id, lucide::calendar, 10.0, tm.texto2))
    };
    let corpo = rect()
        .width(Size::px(600.0))
        .height(Size::px(371.0))
        .child(
            rect()
                .position(pos(4.0, 4.0))
                .width(Size::px(193.0))
                .height(Size::px(45.0))
                .corner_radius(R_CONTROLE)
                .background(tm.grupo)
                .border(contorno(tm.separador))
                .child(texto2("Período entre:").font_size(SUB).position(pos(8.0, 2.0)))
                .child(data("dt-ini", "01/10/2026", 8.0))
                .child(texto("e").font_size(SUB).position(pos(92.0, 19.0)))
                .child(data("dt-fim", "31/10/2026", 104.0)),
        )
        .child(rect().position(pos(228.0, 330.0)).child(caixa("chk-zebra", true, "Zebrado?")))
        .child(botao(ui, "dlg-ok", "Confirmar", Estilo::Primario).position(pos(304.0, 322.0)).width(Size::px(135.0)).main_align(Alignment::Center).on_press(move |_| *ui.dialogo.clone().write() = false))
        .child(botao(ui, "dlg-cancelar", "Cancelar", Estilo::Normal).position(pos(443.0, 322.0)).width(Size::px(135.0)).main_align(Alignment::Center).on_press(move |_| *ui.dialogo.clone().write() = false));
    rect()
        .width(Size::px(600.0))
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
                .child(texto("Filtros").font_weight(FontWeight::BOLD)),
        )
        .child(corpo)
        .into()
}

// ---------- inspetor ----------

fn mm(px: f32) -> String {
    format!("{:.1}", px / PX_MM).replace('.', ",")
}

const ROT: f32 = 76.0;

fn par(a: (&'static str, String), b: (&'static str, String)) -> Element {
    let col = |(r, v): (&'static str, String)| {
        rect()
            .width(Size::flex(1.0))
            .spacing(2.0)
            .child(numero(v, "mm", Size::fill()))
            .child(rect().width(Size::fill()).cross_align(Alignment::Center).child(texto2(r).font_size(CAPTION)))
    };
    rect()
        .horizontal()
        .width(Size::fill())
        .spacing(8.0)
        .content(Content::flex())
        .child(rect().width(Size::px(ROT)))
        .child(col(a))
        .child(col(b))
        .into()
}

fn c_txt(r: &'static str, v: impl Into<String>) -> Element {
    campo(r, ROT, entrada(v, "", Size::fill())).into()
}

fn c_pop(r: &'static str, id: &'static str, v: impl Into<String>) -> Element {
    campo(r, ROT, popup(id, v, Size::fill())).into()
}

pub fn inspetor(ui: Ui) -> Rect {
    let tm = t();
    let sel = ui.sel();
    let (titulo, sub, svg): (String, String, Svg) = match sel {
        Sel::Pagina => ("Page1".into(), "Página de relatório".into(), lucide::file_text),
        Sel::Banda(i) => (BANDAS[i].nome.into(), BANDAS[i].rotulo.into(), lucide::rows_3),
        Sel::Obj(bi, oi) => (BANDAS[bi].objs[oi].nome.into(), format!("{} em {}", BANDAS[bi].objs[oi].tipo, BANDAS[bi].nome), lucide::square_dashed),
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
            .child(rect().spacing(2.0).child(texto(titulo).font_weight(FontWeight::BOLD)).child(texto2(sub).font_size(SUB)))
            .into(),
        separador_h().into(),
        rect().height(Size::px(8.0)).into(),
    ];
    match sel {
        Sel::Obj(bi, oi) => {
            let o = &BANDAS[bi].objs[oi];
            filhos.push(secao(ui, "Posição", "Posição e tamanho", || vec![par(("Esquerda", mm(o.x)), ("Topo", mm(o.y))), par(("Largura", mm(o.w)), ("Altura", mm(o.h)))]));
            if o.tipo == "Memo" {
                filhos.push(secao(ui, "Texto", "Texto", || {
                    vec![
                        c_pop("Fonte", "i-fonte", "Arial"),
                        campo("Tamanho", ROT, rect().horizontal().spacing(8.0).child(numero(format!("{:.0}", o.fonte * 0.75), "pt", Size::px(72.0))).child(caixa("i-neg", o.negrito, "Negrito"))).into(),
                        c_pop("Alinhamento", "i-alinh", match o.alinh {
                            'R' => "Direita",
                            'C' => "Centro",
                            _ => "Esquerda",
                        }),
                        campo(
                            "Conteúdo",
                            ROT,
                            rect()
                                .width(Size::fill())
                                .padding(Gaps::new(6.0, 8.0, 6.0, 8.0))
                                .corner_radius(R_CONTROLE)
                                .background(tm.campo)
                                .border(contorno(tm.campo_borda))
                                .child(label().text(if o.texto.is_empty() { "—" } else { o.texto }).font_family(MONO).font_size(SUB)),
                        )
                        .into(),
                    ]
                }));
            }
            filhos.push(secao(ui, "Moldura", "Moldura", || vec![c_pop("Bordas", "i-bordas", if o.moldura == 0 { "Nenhuma".to_string() } else { format!("{} lados", o.moldura.count_ones()) })]));
        }
        Sel::Banda(bi) => {
            let b = &BANDAS[bi];
            filhos.push(secao(ui, "Banda", "Banda", || {
                vec![
                    c_txt("Nome", b.nome),
                    c_pop("Tipo", "i-tipo", b.rotulo),
                    campo("Altura", ROT, numero(mm(b.h), "mm", Size::px(96.0))).into(),
                    c_pop("Dataset", "i-ds", if b.ds.is_empty() { "(nenhum)" } else { b.ds }),
                ]
            }));
            filhos.push(secao(ui, "Conteúdo", "Conteúdo", || vec![campo("Objetos", ROT, mono(b.objs.len().to_string())).into()]));
        }
        Sel::Pagina => {
            filhos.push(secao(ui, "Papel", "Papel", || vec![c_txt("Nome", "Page1"), c_pop("Tamanho", "i-papel", "A4 · 210 × 297 mm"), c_pop("Orientação", "i-orient", "Retrato")]));
            filhos.push(secao(ui, "Margens", "Margens", || vec![par(("Esquerda", "10,0".into()), ("Direita", "10,0".into())), par(("Superior", "10,0".into()), ("Inferior", "10,0".into()))]));
            filhos.push(secao(ui, "Colunas", "Colunas", || vec![campo("Quantidade", ROT, numero("1", "", Size::px(72.0))).into()]));
            filhos.push(secao(ui, "Impressão", "Impressão", || vec![c_pop("Duplex", "i-duplex", "Nenhum"), c_pop("Bandeja", "i-bandeja", "Padrão")]));
            filhos.push(secao(ui, "Fundo", "Fundo", || {
                vec![campo("Imagem", ROT, rect().horizontal().spacing(8.0).cross_align(Alignment::Center).child(botao(ui, "b-png", "Escolher…", Estilo::Normal)).child(texto("Nenhuma").color(tm.texto3))).into()]
            }));
            filhos.push(secao(ui, "Eventos", "Eventos", || vec![c_pop("Antes", "i-ev1", "—"), c_pop("Depois", "i-ev2", "—")]));
        }
    }
    painel(272.0, tm.lateral, lados(tm.separador, 0.0, 0.0, 0.0, 1.0), filhos).font_size(CALLOUT)
}
