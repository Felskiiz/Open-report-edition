// Tela de edição (aba Design) da Page1 do Open Fast Report, só o visual, em Freya.
// Cores: tokens Spectrum de web/style.css (estilo Photoshop).
mod dados;
mod regua;

use dados::{BANDAS, Banda, Obj};
use freya::prelude::*;
use regua::{LARGURA_PAGINA, PX_MM, RESPIRO};

type Cor = (u8, u8, u8);
const BG: Cor = (0x25, 0x25, 0x25);
const SURFACE: Cor = (0x32, 0x32, 0x32);
const INPUT: Cor = (0x1E, 0x1E, 0x1E);
const INPUT_BORDER: Cor = (0x4A, 0x4A, 0x4A);
const BUTTON: Cor = (0x3E, 0x3E, 0x3E);
const BUTTON_HOVER: Cor = (0x4A, 0x4A, 0x4A);
const BUTTON_DOWN: Cor = (0x2F, 0x2F, 0x2F);
const DOCK: Cor = (0x28, 0x28, 0x28);
const TEXT: Cor = (0xE3, 0xE3, 0xE3);
const MUTED: Cor = (0xB0, 0xB0, 0xB0);
const BORDER: Cor = (0x1E, 0x1E, 0x1E);
const ACCENT: Cor = (0x26, 0x80, 0xEB);
const ACCENT_TEXT: Cor = (0xFA, 0xFA, 0xFA);
const ACCENT_STRONG: Cor = (0x1A, 0x6F, 0xD8);
const SELECT: Cor = (0x4B, 0x4B, 0x4B);
const SELECT_TEXT: Cor = (0xFA, 0xFA, 0xFA);
const HOVER: (u8, u8, u8, f32) = (255, 255, 255, 0.06);
const DANGER: Cor = (0xF7, 0x99, 0x9D);
const CANVAS: Cor = (0, 0, 0);
const PAPER: Cor = (0xFF, 0xFF, 0xFF);
const INK: Cor = (0, 0, 0);
const PAPER_GUIDE: Cor = (0x8D, 0x9A, 0xA8);
const PAPER_MUTED: Cor = (0x6A, 0x70, 0x78);
const PAPER_SLOT: Cor = (0xF3, 0xF4, 0xF6);
const PAPER_STRIP: Cor = (0xEC, 0xEE, 0xF1);
const PAPER_SELECT: Cor = (0x2F, 0x6F, 0xB3);
const PAPER_STRIP_ACTIVE: Cor = (0xE2, 0xE9, 0xF2);
const PAPER_STRIP_SEL: Cor = (0xCF, 0xE0, 0xF3);
const PAPER_RULE: Cor = (0xC3, 0xC8, 0xCE);
const PAPER_EDGE: Cor = (0xB4, 0xB9, 0xBF);
const PAPER_STRIP_TEXT: Cor = (0x4A, 0x4F, 0x55);
const PAPER_SELECT_TEXT: Cor = (0x1D, 0x4F, 0x87);
const MONO: &str = "SpaceMono Nerd Font Mono";
const FAIXA: f32 = 18.0;
const ALTURA_UTIL: f32 = 277.0 * PX_MM;

const CAMPOS: &[(&str, &[&str])] = &[
    ("qry", &["PRO_CODIGO", "QUANTIDADE", "QTDE_VENDAS", "FATURAMENTO", "CUSTO", "POSICAO", "PRODUTO", "CATEGORIA", "MARGEM", "MARGEM_PERC", "PERC_FAT", "PERC_ACUM", "CLASSE"]),
    ("qryEmpresa", &["emp_razao", "emp_cnpj", "emp_logo", "emp_codigo"]),
    ("qryUsu", &["USU_NOME"]),
];
const FERRAMENTAS: &[&str] = &["Texto", "Imagem", "Linha", "Forma", "Código de barras", "Rich text", "Sub-relatório", "Caixa de seleção"];
const TIPOS_BANDA: &[&str] = &["Título do relatório", "Cabeçalho de página", "Cabeçalho", "Dados mestre", "Dados detalhe", "Rodapé", "Resumo do relatório", "Rodapé de página", "Grupo (cabeçalho)", "Grupo (rodapé)"];

#[derive(Clone, Copy, PartialEq)]
enum Sel {
    Pagina,
    Banda(usize),
    Obj(usize, usize),
}

#[derive(Clone, Copy, PartialEq)]
enum Estilo {
    Normal,
    Primario,
    Desabilitado,
    Perigo,
}

#[derive(Clone, Copy)]
struct Ui {
    sel: State<Sel>,
    hv: State<&'static str>,
    aba: State<usize>,
    pag: State<usize>,
    abertas: State<Vec<&'static str>>,
}

impl Ui {
    fn sel(&self) -> Sel {
        *self.sel.read()
    }
    fn selecionar(mut self, s: Sel) {
        *self.sel.write() = s;
    }
    fn sobre(&self, id: &str) -> bool {
        *self.hv.read() == id
    }
    fn aberta(&self, s: &str) -> bool {
        self.abertas.read().contains(&s)
    }
    fn alternar(mut self, s: &'static str) {
        let mut a = self.abertas.write();
        match a.iter().position(|x| *x == s) {
            Some(i) => {
                a.remove(i);
            }
            None => a.push(s),
        }
    }
    /// Liga o hover do elemento `id` ao estado global de hover.
    fn hover(self, r: Rect, id: &'static str) -> Rect {
        let mut hv = self.hv;
        r.on_pointer_enter(move |_| *hv.write() = id).on_pointer_leave(move |_| {
            if *hv.read() == id {
                *hv.write() = "";
            }
        })
    }
}

fn main() {
    launch(
        LaunchConfig::new().with_default_font("Space Grotesk").with_window(
            WindowConfig::new(app)
                .with_size(1600.0, 900.0)
                .with_title("Open Fast Report — Freya")
                .with_background(BG),
        ),
    )
}

fn app() -> impl IntoElement {
    let ui = Ui {
        sel: use_state(|| Sel::Pagina),
        hv: use_state(|| ""),
        aba: use_state(|| 0),
        pag: use_state(|| 0),
        abertas: use_state(|| vec!["Campos", "Relatório", "Página (mm)", "Fundo", "Objeto", "Banda"]),
    };
    rect()
        .expanded()
        .background(BG)
        .color(TEXT)
        .font_size(13.0)
        .content(Content::flex())
        .child(barra_superior(ui))
        .child(
            rect()
                .horizontal()
                .width(Size::fill())
                .height(Size::flex(1.0))
                .content(Content::flex())
                .child(painel_esquerdo(ui))
                .child(centro(ui))
                .child(painel_direito(ui)),
        )
}

// ---------- peças comuns ----------

fn lados(c: Cor, t: f32, r: f32, b: f32, l: f32) -> Border {
    Border::new()
        .fill(c)
        .width(BorderWidth { top: t, right: r, bottom: b, left: l })
        .alignment(BorderAlignment::Inner)
}

fn texto(s: impl Into<String>) -> Label {
    label().text(s.into()).max_lines(1)
}

fn botao(ui: Ui, id: &'static str, t: &'static str, estilo: Estilo) -> Rect {
    let sobre = estilo != Estilo::Desabilitado && ui.sobre(id);
    let (fundo, cor) = match estilo {
        Estilo::Primario => (if sobre { ACCENT } else { ACCENT_STRONG }, ACCENT_TEXT),
        Estilo::Desabilitado => (SURFACE, MUTED),
        Estilo::Perigo => (if sobre { BUTTON_HOVER } else { BUTTON }, DANGER),
        Estilo::Normal => (if sobre { BUTTON_HOVER } else { BUTTON }, TEXT),
    };
    let r = rect()
        .padding(Gaps::new(3.0, 10.0, 3.0, 10.0))
        .corner_radius(3.0)
        .background(fundo)
        .child(texto(t).color(cor));
    ui.hover(r, id)
}

fn entrada(v: impl Into<String>, largura: Size) -> Rect {
    rect()
        .width(largura)
        .padding(Gaps::new(3.0, 6.0, 3.0, 6.0))
        .background(INPUT)
        .corner_radius(3.0)
        .border(Border::new().fill(INPUT_BORDER).width(1.0).alignment(BorderAlignment::Inner))
        .child(texto(v))
}

fn seletor(v: &'static str) -> Rect {
    rect()
        .horizontal()
        .width(Size::flex(1.0))
        .padding(Gaps::new(3.0, 6.0, 3.0, 6.0))
        .background(INPUT)
        .corner_radius(3.0)
        .border(Border::new().fill(INPUT_BORDER).width(1.0).alignment(BorderAlignment::Inner))
        .content(Content::flex())
        .child(texto(v).width(Size::flex(1.0)))
        .child(texto("▼").color(MUTED).font_size(6.0))
}

fn campo(rotulo: &'static str, valor: impl IntoElement) -> Rect {
    rect()
        .horizontal()
        .width(Size::fill())
        .cross_align(Alignment::Center)
        .spacing(6.0)
        .content(Content::flex())
        .child(texto(rotulo).color(MUTED).font_size(12.0).width(Size::px(84.0)))
        .child(valor)
}

fn campo_texto(rotulo: &'static str, v: impl Into<String>) -> Rect {
    campo(rotulo, entrada(v, Size::flex(1.0)))
}

/// Seção recolhível no estilo dos painéis do Photoshop: faixa escura de borda a borda,
/// filete azul à esquerda quando aberta.
fn secao(ui: Ui, nome: &'static str, titulo: String, corpo: impl FnOnce() -> Vec<Element>) -> Element {
    let aberta = ui.aberta(nome);
    let mut cab = rect()
        .horizontal()
        .width(Size::fill())
        .spacing(6.0)
        .cross_align(Alignment::Center)
        .padding(Gaps::new(4.0, 8.0, 4.0, 8.0))
        .background(if ui.sobre(nome) { BUTTON_DOWN } else { DOCK })
        .border(lados(BORDER, 0.0, 0.0, 1.0, 0.0))
        .child(texto(if aberta { "▼" } else { "▶" }).color(MUTED).font_size(7.0))
        .child(texto(titulo).font_size(12.0).font_weight(FontWeight::SEMI_BOLD))
        .on_press(move |_| ui.alternar(nome));
    if aberta {
        cab = cab.border(lados(ACCENT, 0.0, 0.0, 0.0, 2.0));
    }
    let mut r = rect().width(Size::fill()).padding(Gaps::new(0.0, 0.0, 10.0, 0.0)).child(ui.hover(cab, nome));
    if aberta {
        r = r.child(rect().width(Size::fill()).spacing(4.0).padding(Gaps::new(6.0, 10.0, 0.0, 10.0)).children(corpo()));
    }
    r.into()
}

/// Conteúdo solto no painel, fora de seção, com o mesmo recuo lateral das seções.
fn solto(filho: impl IntoElement) -> Element {
    rect().width(Size::fill()).padding(Gaps::new(0.0, 10.0, 0.0, 10.0)).child(filho).into()
}

fn linha_arvore(ui: Ui, id: &'static str, t: &'static str, recuo: f32, mono: bool, negrito: bool, ativo: bool, ao_clicar: Option<Sel>) -> Element {
    let fundo: Fill = if ativo {
        SELECT.into()
    } else if ui.sobre(id) {
        HOVER.into()
    } else {
        Color::TRANSPARENT.into()
    };
    // terceiro nível (objetos dentro da banda) fica apagado, como no app web
    let cor = if ativo { SELECT_TEXT } else if recuo >= 20.0 { MUTED } else { TEXT };
    let mut l = texto(t).font_size(12.0).color(cor);
    if mono {
        l = l.font_family(MONO);
    }
    if negrito {
        l = l.font_weight(FontWeight::SEMI_BOLD);
    }
    let mut r = rect().width(Size::fill()).padding(Gaps::new(2.0, 6.0, 2.0, 6.0 + recuo)).corner_radius(3.0).background(fundo).child(l);
    if let Some(s) = ao_clicar {
        r = r.on_press(move |_| ui.selecionar(s));
    }
    ui.hover(r, id).into()
}

fn painel(largura: f32, borda: Border, filhos: Vec<Element>) -> Rect {
    rect()
        .width(Size::px(largura))
        .height(Size::fill())
        .background(SURFACE)
        .border(borda)
        .child(
            ScrollView::new()
                .width(Size::fill())
                .height(Size::fill())
                .child(rect().width(Size::fill()).padding(Gaps::new(10.0, 0.0, 10.0, 0.0)).children(filhos)),
        )
}

fn espaco() -> Rect {
    rect().width(Size::flex(1.0))
}

// ---------- barra superior ----------

fn barra_superior(ui: Ui) -> Rect {
    rect()
        .horizontal()
        .width(Size::fill())
        .padding(Gaps::new(6.0, 12.0, 6.0, 12.0))
        .spacing(8.0)
        .cross_align(Alignment::Center)
        .content(Content::flex())
        .background(SURFACE)
        .border(lados(BORDER, 0.0, 0.0, 1.0, 0.0))
        .child(rect().padding(Gaps::new(0.0, 8.0, 0.0, 0.0)).child(texto("Open Fast Report").font_weight(FontWeight::SEMI_BOLD)))
        .child(texto("Relatório").color(MUTED))
        .child(entrada("Curva ABC de produtos", Size::px(220.0)))
        .child(espaco())
        .child(botao(ui, "b-desfazer", "Desfazer", Estilo::Desabilitado))
        .child(botao(ui, "b-refazer", "Refazer", Estilo::Desabilitado))
        .child(botao(ui, "b-exibir", "Exibir", Estilo::Normal))
        .child(botao(ui, "b-arquivo", "Arquivo", Estilo::Normal))
        .child(botao(ui, "b-salvar", "Salvar", Estilo::Primario))
}

// ---------- painel esquerdo ----------

fn painel_esquerdo(ui: Ui) -> Rect {
    let filhos = vec![
        secao(ui, "Objetos", "Objetos".into(), || {
            FERRAMENTAS.chunks(2).map(|par| {
                rect().horizontal().width(Size::fill()).spacing(4.0).content(Content::flex())
                    .children(par.iter().map(|t| botao(ui, t, t, Estilo::Normal).width(Size::flex(1.0)).into()))
                    .into()
            }).collect()
        }),
        secao(ui, "Adicionar banda", "Adicionar banda".into(), || {
            TIPOS_BANDA.iter().map(|t| linha_arvore(ui, t, t, 0.0, false, false, false, None)).collect()
        }),
        secao(ui, "Campos", "Campos".into(), || {
            let mut v = Vec::new();
            for (ds, campos) in CAMPOS {
                v.push(linha_arvore(ui, ds, ds, 0.0, false, true, false, None));
                for c in *campos {
                    v.push(linha_arvore(ui, c, c, 8.0, true, false, false, None));
                }
            }
            v
        }),
        secao(ui, "Relatório", "Relatório".into(), || {
            let sel = ui.sel();
            let mut v = vec![linha_arvore(ui, "t-Page1", "Page1", 0.0, false, true, sel == Sel::Pagina, Some(Sel::Pagina))];
            for (bi, b) in BANDAS.iter().enumerate() {
                v.push(linha_arvore(ui, b.nome, b.nome, 10.0, false, false, sel == Sel::Banda(bi), Some(Sel::Banda(bi))));
                for (oi, o) in b.objs.iter().enumerate() {
                    v.push(linha_arvore(ui, o.nome, o.nome, 22.0, false, false, sel == Sel::Obj(bi, oi), Some(Sel::Obj(bi, oi))));
                }
            }
            v.push(linha_arvore(ui, "t-Dialog", "DialogPage1", 0.0, false, true, false, None));
            v
        }),
    ];
    painel(224.0, lados(BORDER, 0.0, 1.0, 0.0, 0.0), filhos)
}

// ---------- centro ----------

fn centro(ui: Ui) -> Rect {
    let aba = *ui.aba.read();
    let abas = ["Design", "Dados", "Prévia", "Código"].iter().enumerate().map(|(i, t)| {
        let sel = i == aba;
        let mut r = rect()
            .padding(Gaps::new(4.0, 16.0, 4.0, 16.0))
            .corner_radius(CornerRadius { top_left: 4.0, top_right: 4.0, bottom_right: 0.0, bottom_left: 0.0, smoothing: 0.0 })
            .child(texto(*t).color(if sel { TEXT } else { MUTED }))
            .on_press(move |_| *ui.aba.clone().write() = i);
        if sel {
            r = r.background(SURFACE).border(lados(BORDER, 1.0, 1.0, 0.0, 1.0)).border(lados(ACCENT, 2.0, 0.0, 0.0, 0.0));
        } else if ui.sobre(t) {
            r = r.background(HOVER);
        }
        ui.hover(r, t).into()
    });
    let barra_abas = rect()
        .horizontal()
        .width(Size::fill())
        .padding(Gaps::new(6.0, 12.0, 0.0, 12.0))
        .spacing(2.0)
        .background(BG)
        .border(lados(BORDER, 0.0, 0.0, 1.0, 0.0))
        .children(abas);
    let corpo: Element = if aba == 0 {
        rect().width(Size::fill()).height(Size::flex(1.0)).content(Content::flex()).child(barra_paginas(ui)).child(palco(ui)).into()
    } else {
        rect()
            .width(Size::fill())
            .height(Size::flex(1.0))
            .main_align(Alignment::Center)
            .cross_align(Alignment::Center)
            .child(texto("Fora do escopo deste protótipo: só a aba Design foi montada.").color(MUTED))
            .into()
    };
    rect().width(Size::flex(1.0)).height(Size::fill()).content(Content::flex()).child(barra_abas).child(corpo)
}

fn barra_paginas(ui: Ui) -> Rect {
    let pag = *ui.pag.read();
    let aba = |i: usize, nome: &'static str| -> Element {
        let sel = i == pag;
        rect()
            .horizontal()
            .cross_align(Alignment::Center)
            .corner_radius(3.0)
            .background(if sel { SELECT } else { SURFACE })
            .border(Border::new().fill(BORDER).width(1.0).alignment(BorderAlignment::Inner))
            .child(rect().padding(Gaps::new(2.0, 8.0, 2.0, 8.0)).child(texto(nome).color(if sel { SELECT_TEXT } else { TEXT })))
            .child(rect().padding(Gaps::new(2.0, 6.0, 2.0, 6.0)).child(texto("×").color(MUTED)))
            .on_press(move |_| *ui.pag.clone().write() = i)
            .into()
    };
    rect()
        .horizontal()
        .width(Size::fill())
        .padding(Gaps::new(4.0, 12.0, 4.0, 12.0))
        .spacing(8.0)
        .cross_align(Alignment::Center)
        .content(Content::flex())
        .background(BG)
        .child(aba(0, "Page1"))
        .child(aba(1, "DialogPage1"))
        .child(botao(ui, "b-mais", "+", Estilo::Normal))
        .child(espaco())
        .child(texto("Zoom").color(MUTED))
        .child(entrada("100%", Size::px(64.0)))
}

fn palco(ui: Ui) -> Rect {
    let bandas_h: f32 = BANDAS.iter().map(|b| FAIXA + b.h + 1.0).sum();
    let pagina_h = bandas_h.max(ALTURA_UTIL);
    let conteudo_h = pagina_h + 2.0 * RESPIRO;
    let area: Element = if *ui.pag.read() == 0 {
        rect()
            .width(Size::flex(1.0))
            .height(Size::px(conteudo_h))
            .background(CANVAS)
            .padding(Gaps::new(RESPIRO, RESPIRO, RESPIRO, RESPIRO))
            .cross_align(Alignment::Center)
            .child(pagina(ui, pagina_h))
            .into()
    } else {
        rect()
            .width(Size::flex(1.0))
            .height(Size::px(conteudo_h))
            .background(CANVAS)
            .padding(Gaps::new(RESPIRO, RESPIRO, RESPIRO, RESPIRO))
            .cross_align(Alignment::Center)
            .child(dialogo())
            .into()
    };
    rect()
        .width(Size::fill())
        .height(Size::flex(1.0))
        .content(Content::flex())
        .child(
            rect()
                .horizontal()
                .width(Size::fill())
                .height(Size::px(20.0))
                .content(Content::flex())
                .child(rect().width(Size::px(20.0)).height(Size::fill()).background(SURFACE).border(lados(BORDER, 0.0, 1.0, 1.0, 0.0)))
                .child(rect().width(Size::flex(1.0)).height(Size::fill()).background(SURFACE).child(canvas(RenderCallback::new(regua::horizontal)).width(Size::fill()).height(Size::fill()))),
        )
        .child(
            ScrollView::new().width(Size::fill()).height(Size::flex(1.0)).child(
                rect()
                    .horizontal()
                    .width(Size::fill())
                    .content(Content::flex())
                    .child(rect().width(Size::px(20.0)).height(Size::px(conteudo_h)).background(SURFACE).child(canvas(RenderCallback::new(regua::vertical)).width(Size::fill()).height(Size::fill())))
                    .child(area),
            ),
        )
}

fn pagina(ui: Ui, altura: f32) -> Rect {
    rect()
        .width(Size::px(LARGURA_PAGINA))
        .height(Size::px(altura))
        .background(PAPER)
        .border(Border::new().fill(PAPER_EDGE).width(1.0).alignment(BorderAlignment::Outer))
        .shadow(Shadow::new().y(2.0).blur(12.0).color((0, 0, 0, 0.5)))
        .children(BANDAS.iter().enumerate().map(|(bi, b)| banda(ui, bi, b)))
}

fn banda(ui: Ui, bi: usize, b: &'static Banda) -> Element {
    let sel = ui.sel();
    let (fundo, cor) = match sel {
        Sel::Banda(i) if i == bi => (PAPER_STRIP_SEL, PAPER_SELECT_TEXT),
        Sel::Obj(i, _) if i == bi => (PAPER_STRIP_ACTIVE, PAPER_STRIP_TEXT),
        _ => (PAPER_STRIP, PAPER_STRIP_TEXT),
    };
    let mut faixa = rect()
        .horizontal()
        .width(Size::fill())
        .height(Size::px(FAIXA))
        .padding(Gaps::new(0.0, 6.0, 0.0, 6.0))
        .spacing(8.0)
        .cross_align(Alignment::Center)
        .background(fundo)
        .color(cor)
        .font_size(11.0)
        .child(texto(b.rotulo).font_weight(FontWeight::SEMI_BOLD))
        .child(texto(b.nome).color(PAPER_MUTED))
        .on_press(move |_| ui.selecionar(Sel::Banda(bi)));
    if !b.ds.is_empty() {
        faixa = faixa.child(texto(format!("dados: {}", b.ds)).color(PAPER_MUTED));
    }
    let area = rect()
        .width(Size::fill())
        .height(Size::px(b.h))
        .child(canvas(RenderCallback::new(regua::pontos)).position(Position::new_absolute()).width(Size::fill()).height(Size::fill()))
        .children(b.objs.iter().enumerate().map(|(oi, o)| objeto(ui, bi, oi, o)));
    rect().width(Size::fill()).border(lados(PAPER_RULE, 0.0, 0.0, 1.0, 0.0)).child(faixa).child(area).into()
}

fn objeto(ui: Ui, bi: usize, oi: usize, o: &'static Obj) -> Element {
    let sel = ui.sel() == Sel::Obj(bi, oi);
    let sobre = ui.sobre(o.nome);
    let mut r = rect()
        .position(Position::new_absolute().left(o.x).top(o.y))
        .width(Size::px(o.w))
        .height(Size::px(o.h.max(1.0)))
        .on_press(move |_| ui.selecionar(Sel::Obj(bi, oi)));
    let m = o.moldura;
    let moldura = |r: Rect| {
        if m == 0 {
            r
        } else {
            let b = |bit: u8| if m & bit != 0 { 1.0 } else { 0.0 };
            r.border(lados(INK, b(4), b(2), b(8), b(1)))
        }
    };
    r = match o.tipo {
        "Memo" => {
            let alinh = match o.alinh {
                'R' => TextAlign::Right,
                'C' => TextAlign::Center,
                _ => TextAlign::Left,
            };
            let mut l = texto(o.texto).width(Size::fill()).font_family("Liberation Sans").font_size(o.fonte).color(INK).text_align(alinh);
            if o.negrito {
                l = l.font_weight(FontWeight::BOLD);
            }
            let r = r.padding(Gaps::new(0.0, 2.0, 0.0, 2.0)).main_align(Alignment::Center).child(l);
            moldura(match o.fundo {
                Some(c) => r.background(c),
                None => r,
            })
        }
        "Imagem" => r
            .background(PAPER_SLOT)
            .main_align(Alignment::Center)
            .cross_align(Alignment::Center)
            .spacing(2.0)
            .child(canvas(RenderCallback::new(regua::icone_imagem)).width(Size::px(22.0)).height(Size::px(22.0)))
            .child(texto("Imagem").color(PAPER_MUTED).font_size(11.0))
            .child(texto(o.texto).color(PAPER_MUTED).font_size(10.0).font_family(MONO)),
        "Linha" => r.height(Size::px(1.0)).background(INK),
        _ => moldura(r),
    };
    if sel {
        r = r.border(Border::new().fill(PAPER_SELECT).width(1.0).alignment(BorderAlignment::Outer));
    } else if sobre {
        r = r.border(Border::new().fill(PAPER_GUIDE).width(1.0).alignment(BorderAlignment::Outer));
    }
    ui.hover(r, o.nome).into()
}

fn dialogo() -> Rect {
    rect()
        .width(Size::px(420.0))
        .height(Size::px(360.0))
        .background(SURFACE)
        .corner_radius(4.0)
        .border(Border::new().fill(INPUT_BORDER).width(1.0).alignment(BorderAlignment::Inner))
        .child(rect().width(Size::fill()).padding(Gaps::new(6.0, 10.0, 6.0, 10.0)).background(BUTTON).child(texto("Filtros").font_weight(FontWeight::SEMI_BOLD)))
        .child(
            rect()
                .width(Size::fill())
                .padding(Gaps::new(14.0, 14.0, 14.0, 14.0))
                .spacing(8.0)
                .child(campo_texto("Data inicial", "01/10/2026"))
                .child(campo_texto("Data final", "31/10/2026")),
        )
}

// ---------- painel direito ----------

fn mm(px: f32) -> String {
    format!("{:.1}", px / PX_MM).replace('.', ",")
}

fn painel_direito(ui: Ui) -> Rect {
    let sel = ui.sel();
    let dica = match sel {
        Sel::Pagina => "Selecione uma banda ou um objeto para editar as propriedades.".to_string(),
        Sel::Banda(i) => format!("Banda {} selecionada.", BANDAS[i].nome),
        Sel::Obj(bi, oi) => format!("{} em {}.", BANDAS[bi].objs[oi].nome, BANDAS[bi].nome),
    };
    let mut filhos: Vec<Element> = vec![solto(rect().width(Size::fill()).padding(Gaps::new(0.0, 0.0, 10.0, 0.0)).child(label().text(dica).color(MUTED).font_size(12.0)))];
    match sel {
        Sel::Obj(bi, oi) => {
            let (b, o) = (&BANDAS[bi], &BANDAS[bi].objs[oi]);
            filhos.push(secao(ui, "Objeto", "Objeto (mm)".into(), || {
                vec![
                    campo_texto("Nome", o.nome).into(),
                    campo_texto("Tipo", o.tipo).into(),
                    campo_texto("Banda", b.nome).into(),
                    campo_texto("Esquerda", mm(o.x)).into(),
                    campo_texto("Topo", mm(o.y)).into(),
                    campo_texto("Largura", mm(o.w)).into(),
                    campo_texto("Altura", mm(o.h)).into(),
                    campo("Alinhamento", seletor(match o.alinh {
                        'R' => "Direita",
                        'C' => "Centro",
                        _ => "Esquerda",
                    }))
                    .into(),
                    campo_texto("Fonte", format!("Segoe UI {:.0}{}", o.fonte * 0.75, if o.negrito { " negrito" } else { "" })).into(),
                    campo("Texto", rect().width(Size::flex(1.0)).padding(Gaps::new(4.0, 6.0, 4.0, 6.0)).background(INPUT).corner_radius(3.0).border(Border::new().fill(INPUT_BORDER).width(1.0).alignment(BorderAlignment::Inner)).child(label().text(o.texto).font_family(MONO).font_size(11.0))).into(),
                ]
            }));
        }
        Sel::Banda(bi) => {
            let b = &BANDAS[bi];
            filhos.push(secao(ui, "Banda", "Banda (mm)".into(), || {
                vec![
                    campo_texto("Nome", b.nome).into(),
                    campo_texto("Tipo", b.rotulo).into(),
                    campo_texto("Altura", mm(b.h)).into(),
                    campo("Dados", seletor(if b.ds.is_empty() { "(nenhum)" } else { "qry" })).into(),
                    campo_texto("Objetos", b.objs.len().to_string()).into(),
                ]
            }));
        }
        Sel::Pagina => {
            filhos.push(secao(ui, "Página (mm)", "Página (mm)".into(), || {
                vec![
                    campo_texto("Nome", "Page1").into(),
                    campo("Papel", seletor("A4")).into(),
                    campo("Orientação", seletor("Retrato")).into(),
                    campo_texto("Largura", "210").into(),
                    campo_texto("Altura", "297").into(),
                    campo_texto("Margem esq.", "10").into(),
                    campo_texto("Margem dir.", "10").into(),
                    campo_texto("Margem sup.", "10").into(),
                    campo_texto("Margem inf.", "10").into(),
                ]
            }));
            filhos.push(secao(ui, "Colunas", "Colunas".into(), || vec![campo_texto("Quantidade", "1").into(), campo_texto("Largura", "0").into()]));
            filhos.push(secao(ui, "Impressão", "Impressão".into(), || vec![campo("Duplex", seletor("Nenhum")).into(), campo_texto("Bandeja", "Padrão").into()]));
            filhos.push(secao(ui, "Fundo", "Fundo".into(), || {
                vec![
                    campo("Imagem", rect().horizontal().spacing(6.0).child(botao(ui, "b-png", "Carregar PNG", Estilo::Normal).padding(Gaps::new(3.0, 6.0, 3.0, 6.0))).child(botao(ui, "b-limpar", "Limpar", Estilo::Normal).padding(Gaps::new(3.0, 6.0, 3.0, 6.0)))).into(),
                    rect().padding(Gaps::new(0.0, 0.0, 0.0, 90.0)).child(texto("Nenhuma imagem").color(MUTED).font_size(12.0)).into(),
                ]
            }));
            filhos.push(secao(ui, "Eventos", "Eventos".into(), || vec![campo_texto("OnBeforePrint", "").into(), campo_texto("OnAfterPrint", "").into()]));
            filhos.push(secao(ui, "Atributos", "Atributos FR extras (9)".into(), || {
                ["PaperSize=9", "ColumnWidth=0", "ColumnPositions.Text=", "HGuides.Text=", "VGuides.Text=", "Frame.Typ=0", "MirrorMode=[]", "Font.Charset=1", "Font.Name=Arial"]
                    .iter()
                    .map(|t| texto(*t).font_family(MONO).font_size(11.0).color(MUTED).into())
                    .collect()
            }));
            filhos.push(solto(rect().padding(Gaps::new(0.0, 0.0, 10.0, 0.0)).child(botao(ui, "b-remover", "Remover página", Estilo::Perigo))));
        }
    }
    filhos.push(secao(ui, "Rel", "Relatório".into(), || vec![campo_texto("Nome", "curva_abc").into(), campo_texto("Versão FR", "6.x").into()]));
    painel(264.0, lados(BORDER, 0.0, 0.0, 0.0, 1.0), filhos)
}
