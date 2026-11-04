// Estado da interface e as peças que todas as abas usam.
use freya::icons::lucide;
use freya::prelude::*;

use crate::tema::*;

#[derive(Clone, Copy, PartialEq)]
pub enum Sel {
    Pagina,
    Banda(usize),
    Obj(usize, usize),
}

#[derive(Clone, Copy, PartialEq)]
pub enum Estilo {
    Normal,
    Primario,
    Desabilitado,
}

#[derive(Clone, Copy)]
pub struct Ui {
    pub sel: State<Sel>,
    pub hv: State<&'static str>,
    pub aba: State<usize>,
    pub pag: State<usize>,
    pub abertas: State<Vec<&'static str>>,
    /// dataset aberto na aba Dados; None = conexões e variáveis
    pub ds: State<Option<usize>>,
    pub dialogo: State<bool>,
    pub lateral: State<bool>,
    pub inspetor: State<bool>,
    /// aparência: 0 = a do sistema, 1 = clara, 2 = escura
    pub aparencia: State<u8>,
}

impl Ui {
    pub fn sel(&self) -> Sel {
        *self.sel.read()
    }
    pub fn selecionar(mut self, s: Sel) {
        *self.sel.write() = s;
    }
    pub fn sobre(&self, id: &str) -> bool {
        *self.hv.read() == id
    }
    pub fn aberta(&self, s: &str) -> bool {
        self.abertas.read().contains(&s)
    }
    pub fn alternar(mut self, s: &'static str) {
        let mut a = self.abertas.write();
        match a.iter().position(|x| *x == s) {
            Some(i) => {
                a.remove(i);
            }
            None => a.push(s),
        }
    }
    /// Liga o hover do elemento `id` ao estado global de hover.
    pub fn hover(self, r: Rect, id: &'static str) -> Rect {
        let mut hv = self.hv;
        r.on_pointer_enter(move |_| *hv.write() = id).on_pointer_leave(move |_| {
            if *hv.read() == id {
                *hv.write() = "";
            }
        })
    }
}

pub type Svg = fn() -> bytes::Bytes;

pub fn lados(c: Cor, t: f32, r: f32, b: f32, l: f32) -> Border {
    Border::new()
        .fill(c)
        .width(BorderWidth { top: t, right: r, bottom: b, left: l })
        .alignment(BorderAlignment::Inner)
}

pub fn contorno(c: Cor) -> Border {
    Border::new().fill(c).width(1.0).alignment(BorderAlignment::Inner)
}

pub fn texto(s: impl Into<String>) -> Label {
    label().text(s.into()).max_lines(1).text_overflow(TextOverflow::Ellipsis)
}

pub fn texto2(s: impl Into<String>) -> Label {
    texto(s).color(t().texto2)
}

pub fn mono(s: impl Into<String>) -> Label {
    texto(s).font_family(MONO)
}

pub fn icone(nome: &'static str, svg: Svg, tam: f32, cor: Cor) -> SvgViewer {
    SvgViewer::new((nome, svg()))
        .color(cor)
        .stroke_width(1.75)
        .width(Size::px(tam))
        .height(Size::px(tam))
}

pub fn espaco() -> Rect {
    rect().width(Size::flex(1.0))
}

pub fn separador_h() -> Rect {
    rect().width(Size::fill()).height(Size::px(1.0)).background(t().separador)
}

pub fn separador_v(alt: f32) -> Rect {
    rect().width(Size::px(1.0)).height(Size::px(alt)).background(t().separador)
}

/// Botão de texto (push button do macOS, tamanho regular).
pub fn botao(ui: Ui, id: &'static str, rotulo: &'static str, estilo: Estilo) -> Rect {
    let tm = t();
    let sobre = estilo != Estilo::Desabilitado && ui.sobre(id);
    let (fundo, cor, borda) = match estilo {
        Estilo::Primario => (tm.acento, tm.acento_texto, tm.acento),
        Estilo::Desabilitado => (tm.controle, tm.texto3, tm.controle_borda),
        Estilo::Normal => (tm.controle, tm.texto, tm.controle_borda),
    };
    let mut r = rect()
        .padding(Gaps::new(4.0, 12.0, 4.0, 12.0))
        .corner_radius(R_CONTROLE)
        .background(fundo)
        .border(contorno(borda))
        .cross_align(Alignment::Center)
        .child(texto(rotulo).color(cor).font_size(BODY));
    if !tm.escuro && estilo != Estilo::Primario {
        r = r.shadow(Shadow::new().y(0.5).blur(1.0).color((0, 0, 0, 0.08)));
    }
    if sobre {
        r = r.opacity(0.88);
    }
    ui.hover(r, id)
}

/// Botão de ícone da barra de ferramentas: sem moldura, fundo só no hover ou quando ligado.
pub fn botao_icone(ui: Ui, id: &'static str, svg: Svg, ligado: bool, habilitado: bool) -> Rect {
    let tm = t();
    let cor = if !habilitado {
        tm.texto3
    } else if ligado {
        tm.acento
    } else {
        tm.texto2
    };
    let mut r = rect()
        .width(Size::px(28.0))
        .height(Size::px(28.0))
        .corner_radius(R_CONTROLE)
        .main_align(Alignment::Center)
        .cross_align(Alignment::Center)
        .child(icone(id, svg, 16.0, cor));
    if habilitado && ui.sobre(id) {
        r = r.background(tm.hover);
    }
    ui.hover(r, id)
}

/// Controle segmentado: trilho com raio 6, segmento escolhido com raio 4.
pub fn segmentado(ui: Ui, itens: &[(&'static str, &'static str)], escolhido: usize, ao_escolher: impl Fn(usize) + Clone + 'static) -> Rect {
    let tm = t();
    let segs = itens.iter().enumerate().map(|(i, (id, rotulo))| {
        let sel = i == escolhido;
        let f = ao_escolher.clone();
        let mut s = rect()
            .padding(Gaps::new(3.0, 14.0, 3.0, 14.0))
            .corner_radius(R_INTERNO)
            .cross_align(Alignment::Center)
            .child(texto(*rotulo).font_size(BODY).color(tm.texto).font_weight(if sel { FontWeight::MEDIUM } else { FontWeight::NORMAL }))
            .on_press(move |_| f(i));
        if sel {
            s = s.background(tm.segmento).shadow(Shadow::new().y(0.5).blur(1.5).color((0, 0, 0, if tm.escuro { 0.4 } else { 0.15 })));
        } else if ui.sobre(id) {
            s = s.background(tm.hover);
        }
        ui.hover(s, id).into()
    });
    rect()
        .horizontal()
        .padding(Gaps::new(2.0, 2.0, 2.0, 2.0))
        .spacing(2.0)
        .corner_radius(R_CONTROLE)
        .background(tm.trilho)
        .children(segs)
}

/// Pop-up do macOS: valor atual com as duas setas à direita.
pub fn popup(id: &'static str, valor: impl Into<String>, largura: Size) -> Rect {
    let tm = t();
    let mut r = rect()
        .horizontal()
        .width(largura)
        .padding(Gaps::new(3.0, 6.0, 3.0, 8.0))
        .spacing(6.0)
        .corner_radius(R_CONTROLE)
        .background(tm.controle)
        .border(contorno(tm.controle_borda))
        .cross_align(Alignment::Center)
        .content(Content::flex())
        .child(texto(valor).width(Size::flex(1.0)))
        .child(icone(id, lucide::chevrons_up_down, 12.0, tm.texto2));
    if !tm.escuro {
        r = r.shadow(Shadow::new().y(0.5).blur(1.0).color((0, 0, 0, 0.08)));
    }
    r
}

/// Campo de texto. Vazio mostra o marcador em terciário.
pub fn entrada(v: impl Into<String>, marcador: &'static str, largura: Size) -> Rect {
    let tm = t();
    let v: String = v.into();
    let l = if v.is_empty() { texto(marcador).color(tm.texto3) } else { texto(v) };
    rect()
        .width(largura)
        .padding(Gaps::new(3.0, 7.0, 3.0, 7.0))
        .corner_radius(R_CONTROLE)
        .background(tm.campo)
        .border(contorno(tm.campo_borda))
        .child(l)
}

/// Campo numérico com unidade em terciário, alinhado à direita.
pub fn numero(v: impl Into<String>, unidade: &'static str, largura: Size) -> Rect {
    let tm = t();
    rect()
        .horizontal()
        .width(largura)
        .padding(Gaps::new(3.0, 7.0, 3.0, 7.0))
        .spacing(4.0)
        .corner_radius(R_CONTROLE)
        .background(tm.campo)
        .border(contorno(tm.campo_borda))
        .content(Content::flex())
        .child(mono(v).width(Size::flex(1.0)).text_align(TextAlign::Right))
        .child(texto(unidade).color(tm.texto3))
}

/// Caixa de seleção: quadrado com acento quando marcada.
pub fn caixa(id: &'static str, marcada: bool, rotulo: impl Into<String>) -> Rect {
    let tm = t();
    let quadrado = if marcada {
        rect()
            .width(Size::px(14.0))
            .height(Size::px(14.0))
            .corner_radius(R_INTERNO)
            .background(tm.acento)
            .main_align(Alignment::Center)
            .cross_align(Alignment::Center)
            .child(icone(id, lucide::check, 11.0, tm.acento_texto))
    } else {
        rect().width(Size::px(14.0)).height(Size::px(14.0)).corner_radius(R_INTERNO).background(tm.campo).border(contorno(tm.campo_borda))
    };
    rect().horizontal().spacing(6.0).cross_align(Alignment::Center).child(quadrado).child(texto(rotulo))
}

/// Linha de formulário: rótulo à direita numa coluna fixa, controle à esquerda (padrão do macOS).
pub fn campo(rotulo: &'static str, largura_rotulo: f32, valor: impl IntoElement) -> Rect {
    rect()
        .horizontal()
        .width(Size::fill())
        .cross_align(Alignment::Center)
        .spacing(8.0)
        .content(Content::flex())
        .child(texto2(rotulo).width(Size::px(largura_rotulo)).text_align(TextAlign::Right))
        .child(rect().width(Size::flex(1.0)).child(valor))
}

/// Caixa agrupada (raio 10) com linhas separadas por filete recuado.
pub fn caixa_grupo(linhas: Vec<Element>) -> Rect {
    let tm = t();
    let n = linhas.len();
    let mut filhos = Vec::new();
    for (i, l) in linhas.into_iter().enumerate() {
        filhos.push(rect().width(Size::fill()).padding(Gaps::new(8.0, 12.0, 8.0, 12.0)).child(l).into());
        if i + 1 < n {
            filhos.push(rect().width(Size::fill()).padding(Gaps::new(0.0, 0.0, 0.0, 12.0)).child(separador_h()).into());
        }
    }
    rect().width(Size::fill()).corner_radius(R_GRUPO).background(tm.grupo).border(contorno(tm.separador)).children(filhos)
}

/// Cabeçalho de grupo do conteúdo: título em Headline e ações à direita.
pub fn cabecalho_grupo(titulo: impl Into<String>, nota: Option<String>, acoes: Vec<Element>) -> Rect {
    let mut r = rect()
        .horizontal()
        .width(Size::fill())
        .cross_align(Alignment::Center)
        .spacing(8.0)
        .padding(Gaps::new(0.0, 4.0, 0.0, 4.0))
        .content(Content::flex())
        .child(texto(titulo).font_weight(FontWeight::BOLD));
    if let Some(n) = nota {
        r = r.child(texto2(n).font_size(CALLOUT));
    }
    r.child(espaco()).children(acoes)
}

/// Seção recolhível de barra lateral ou inspetor: título em Subheadline semibold,
/// seta de abrir à direita. O corpo some quando fechada.
pub fn secao(ui: Ui, nome: &'static str, titulo: impl Into<String>, corpo: impl FnOnce() -> Vec<Element>) -> Element {
    let tm = t();
    let aberta = ui.aberta(nome);
    let cab = rect()
        .horizontal()
        .width(Size::fill())
        .padding(Gaps::new(6.0, 12.0, 6.0, 16.0))
        .cross_align(Alignment::Center)
        .content(Content::flex())
        .child(texto(titulo).font_size(SUB).font_weight(FontWeight::SEMI_BOLD).color(tm.texto2).width(Size::flex(1.0)))
        .child(icone(nome, if aberta { lucide::chevron_down } else { lucide::chevron_right }, 12.0, if ui.sobre(nome) { tm.texto2 } else { tm.texto3 }))
        .on_press(move |_| ui.alternar(nome));
    let mut r = rect().width(Size::fill()).padding(Gaps::new(0.0, 0.0, 8.0, 0.0)).child(ui.hover(cab, nome));
    if aberta {
        r = r.child(rect().width(Size::fill()).spacing(2.0).padding(Gaps::new(0.0, 8.0, 0.0, 8.0)).children(corpo()));
    }
    r.into()
}

/// Linha de lista de barra lateral: ícone em acento, seleção em acento cheio com texto branco.
pub fn linha_lista(ui: Ui, id: &'static str, svg: Option<Svg>, rotulo: impl Into<String>, recuo: f32, ativo: bool, detalhe: Option<String>) -> Rect {
    let tm = t();
    let (fundo, cor, cor_ic, cor_det): (Fill, Cor, Cor, Cor) = if ativo {
        (tm.acento.into(), tm.acento_texto, tm.acento_texto, tm.acento_texto)
    } else if ui.sobre(id) {
        (tm.hover.into(), tm.texto, tm.acento, tm.texto3)
    } else {
        (Color::TRANSPARENT.into(), tm.texto, tm.acento, tm.texto3)
    };
    let mut r = rect()
        .horizontal()
        .width(Size::fill())
        .height(Size::px(24.0))
        .padding(Gaps::new(0.0, 8.0, 0.0, 8.0 + recuo))
        .spacing(6.0)
        .corner_radius(R_CONTROLE)
        .cross_align(Alignment::Center)
        .content(Content::flex())
        .background(fundo);
    if let Some(s) = svg {
        r = r.child(icone(id, s, 14.0, cor_ic));
    }
    r = r.child(texto(rotulo).color(cor).width(Size::flex(1.0)));
    if let Some(d) = detalhe {
        r = r.child(mono(d).font_size(SUB).color(cor_det));
    }
    ui.hover(r, id)
}

/// Painel lateral de largura fixa com rolagem.
pub fn painel(largura: f32, fundo: Cor, borda: Border, filhos: Vec<Element>) -> Rect {
    rect()
        .width(Size::px(largura))
        .height(Size::fill())
        .background(fundo)
        .border(borda)
        .child(
            ScrollView::new()
                .width(Size::fill())
                .height(Size::fill())
                .child(rect().width(Size::fill()).padding(Gaps::new(8.0, 0.0, 12.0, 0.0)).children(filhos)),
        )
}

/// Barra secundária sob a barra de ferramentas (40 px, filete embaixo).
pub fn barra_secundaria(filhos: Vec<Element>) -> Rect {
    let tm = t();
    rect()
        .horizontal()
        .width(Size::fill())
        .height(Size::px(40.0))
        .padding(Gaps::new(0.0, 12.0, 0.0, 12.0))
        .spacing(8.0)
        .cross_align(Alignment::Center)
        .content(Content::flex())
        .background(tm.barra)
        .border(lados(tm.separador, 0.0, 0.0, 1.0, 0.0))
        .children(filhos)
}

/// Linha de código colorida a partir de (texto, cor, negrito).
pub fn linha_codigo(partes: Vec<(String, Cor, bool)>, tam: f32) -> Paragraph {
    let mut p = paragraph().font_family(MONO).font_size(tam).max_lines(1);
    for (s, c, b) in partes {
        let mut sp = Span::new(s).color(c);
        if b {
            sp = sp.font_weight(FontWeight::SEMI_BOLD);
        }
        p = p.span(sp);
    }
    p
}
