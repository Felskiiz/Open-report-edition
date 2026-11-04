// Estado da interface e as peças que todas as abas usam.
use freya::icons::lucide;
use freya::prelude::*;

use crate::doc::Doc;
use crate::tema::*;

/// Seleção dentro da página aberta (`Ui::pag`).
#[derive(Clone, Copy, PartialEq)]
pub enum Sel {
    Pagina,
    Banda(usize),
    Obj(usize, usize),
    Ctrl(usize),
}

#[derive(Clone, Copy, PartialEq)]
pub enum Alvo {
    Obj(usize, usize),
    Banda(usize),
    Ctrl(usize),
}

/// Arrasto em curso no palco: mover ou redimensionar, a partir da posição do ponteiro no início.
#[derive(Clone, Copy, PartialEq)]
pub struct Arrasto {
    pub alvo: Alvo,
    pub redim: bool,
    pub x0: f64,
    pub y0: f64,
    /// left, top, width, height no início (px)
    pub orig: (f64, f64, f64, f64),
}

#[derive(Clone, Copy, PartialEq)]
pub enum Estilo {
    Normal,
    Primario,
    Desabilitado,
}

#[derive(Clone, Copy)]
pub struct Ui {
    pub doc: State<Doc>,
    pub arrasto: State<Option<Arrasto>>,
    /// o palco recebeu o último clique: Delete apaga a seleção
    pub foco_palco: State<bool>,
    pub sel: State<Sel>,
    pub hv: State<String>,
    pub aba: State<usize>,
    pub pag: State<usize>,
    /// página de relatório mostrada na Prévia
    pub pv_pag: State<usize>,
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
        if *self.sel.peek() != s {
            *self.sel.write() = s;
            self.doc.write().fechar_passo();
        }
    }
    /// Clique no palco: tira o foco do campo de texto (para Delete e atalhos valerem na seleção).
    pub fn focar_palco(self) {
        let mut f = self.foco_palco;
        *f.write() = true;
        Platform::get().send(UserEvent::FocusAccessibilityNode(AccessibilityFocusStrategy::Node(AccessibilityId(0))));
    }
    /// Altera o relatório; ver `Doc::editar` sobre `campo` e o histórico.
    pub fn editar(mut self, campo: &str, f: impl FnOnce(&mut ofr_nucleo::model::Report)) {
        self.doc.write().editar(campo, f);
    }
    pub fn pagina(&self) -> usize {
        let n = self.doc.read().rel.pages.len();
        (*self.pag.read()).min(n.saturating_sub(1))
    }
    pub fn ir_para_pagina(mut self, i: usize) {
        *self.pag.write() = i;
        self.selecionar(Sel::Pagina);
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
    pub fn hover(self, r: Rect, id: impl Into<String>) -> Rect {
        let id: String = id.into();
        let id2 = id.clone();
        let mut hv = self.hv;
        r.on_pointer_enter(move |_| *hv.write() = id.clone()).on_pointer_leave(move |_| {
            if *hv.peek() == id2 {
                hv.write().clear();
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

/// Ícone Lucide. A chave do cache é o próprio desenho; `_nome` só documenta o uso.
pub fn icone(_nome: &str, svg: Svg, tam: f32, cor: Cor) -> SvgViewer {
    SvgViewer::new((svg as usize, svg()))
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
pub fn botao(ui: Ui, id: &str, rotulo: &str, estilo: Estilo) -> Rect {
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
        .child(texto(rotulo.to_string()).color(cor).font_size(BODY));
    if !tm.escuro && estilo != Estilo::Primario {
        r = r.shadow(Shadow::new().y(0.5).blur(1.0).color((0, 0, 0, 0.08)));
    }
    if sobre {
        r = r.opacity(0.88);
    }
    ui.hover(r, id)
}

/// Botão de ícone da barra de ferramentas: sem moldura, fundo só no hover ou quando ligado.
pub fn botao_icone(ui: Ui, id: &str, svg: Svg, ligado: bool, habilitado: bool) -> Rect {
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
        ui.hover(s, *id).into()
    });
    rect()
        .horizontal()
        .padding(Gaps::new(2.0, 2.0, 2.0, 2.0))
        .spacing(2.0)
        .corner_radius(R_CONTROLE)
        .background(tm.trilho)
        .children(segs)
}

/// Caixa de seleção: quadrado com acento quando marcada.
pub fn caixa(id: &str, marcada: bool, rotulo: impl Into<String>) -> Rect {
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
pub fn linha_lista(ui: Ui, id: &str, svg: Option<Svg>, rotulo: impl Into<String>, recuo: f32, ativo: bool, detalhe: Option<String>) -> Rect {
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

// ---------- campos editáveis ----------

/// Texto ↔ número com vírgula decimal, uma casa.
pub fn fmt_num(v: f64) -> String {
    let s = format!("{:.1}", v);
    s.trim_end_matches(".0").replace('.', ",")
}

pub fn ler_num(s: &str) -> Option<f64> {
    s.trim().replace(',', ".").parse().ok()
}

fn tema_campo() -> (InputColorsThemePartial, InputLayoutThemePartial) {
    let tm = t();
    (
        InputColorsThemePartial {
            background: Some(Preference::Specific(tm.campo.into())),
            focus_background: Some(Preference::Specific(tm.campo.into())),
            border_fill: Some(Preference::Specific(tm.campo_borda.into())),
            focus_border_fill: Some(Preference::Specific(tm.acento.into())),
            color: Some(Preference::Specific(tm.texto.into())),
            placeholder_color: Some(Preference::Specific(tm.texto3.into())),
        },
        InputLayoutThemePartial {
            corner_radius: Some(Preference::Specific(CornerRadius::new_all(R_CONTROLE))),
            inner_margin: Some(Preference::Specific(Gaps::new(4.0, 7.0, 4.0, 7.0))),
        },
    )
}

/// Campo de texto ligado a um valor do relatório. Cada tecla vira `ao_mudar`; com `numero`, só
/// aceita número (vírgula ou ponto) e o valor externo é comparado já formatado, para não brigar
/// com o que está sendo digitado.
#[derive(PartialEq)]
pub struct Campo {
    pub valor: String,
    pub numero: bool,
    pub largura: Size,
    pub marcador: &'static str,
    pub mono: bool,
    pub ao_mudar: EventHandler<String>,
}

impl Campo {
    pub fn texto(valor: impl Into<String>, ao_mudar: impl FnMut(String) + 'static) -> Self {
        Campo { valor: valor.into(), numero: false, largura: Size::fill(), marcador: "", mono: false, ao_mudar: EventHandler::new(ao_mudar) }
    }
    pub fn numero(valor: f64, ao_mudar: impl FnMut(f64) + 'static) -> Self {
        let mut f = ao_mudar;
        Campo {
            valor: fmt_num(valor),
            numero: true,
            largura: Size::fill(),
            marcador: "",
            mono: true,
            ao_mudar: EventHandler::new(move |s: String| {
                if let Some(n) = ler_num(&s) {
                    f(n)
                }
            }),
        }
    }
    pub fn largura(mut self, l: Size) -> Self {
        self.largura = l;
        self
    }
    pub fn marcador(mut self, m: &'static str) -> Self {
        self.marcador = m;
        self
    }
    pub fn mono(mut self) -> Self {
        self.mono = true;
        self
    }
}

impl Component for Campo {
    fn render(&self) -> impl IntoElement {
        let txt = use_state(|| self.valor.clone());
        let visto = use_state(|| self.valor.clone());
        // mudança vinda de fora (desfazer, arrasto, outra seleção): mostra o valor novo
        if *visto.peek() != self.valor {
            *visto.write_unchecked() = self.valor.clone();
            *txt.write_unchecked() = self.valor.clone();
        }
        let numero = self.numero;
        let ao_mudar = self.ao_mudar.clone();
        let (cores, layout) = tema_campo();
        let mut visto2 = visto;
        let mut entrada = Input::new(txt)
            .width(self.largura.clone())
            .theme_colors(cores)
            .theme_layout(layout)
            .on_validate(move |v: InputValidator| {
                let s = v.text().clone();
                let ok = !numero || s.chars().all(|c| c.is_ascii_digit() || c == ',' || c == '.' || c == '-');
                v.set_valid(ok);
                if ok {
                    *visto2.write_unchecked() = if numero { ler_num(&s).map(fmt_num).unwrap_or(s.clone()) } else { s.clone() };
                    let _ = &mut visto2;
                    ao_mudar.call(s);
                }
            });
        if !self.marcador.is_empty() {
            entrada = entrada.placeholder(self.marcador);
        }
        entrada = entrada.on_pre_key_down(|e: Event<KeyboardEventData>| {
            // atalhos do app (salvar, abrir, desfazer…) passam direto para a janela
            if atalho_do_app(&e, true) {
                return false;
            }
            match &e.key {
                Key::Named(NamedKey::Enter) | Key::Named(NamedKey::Escape) | Key::Named(NamedKey::Shift) => true,
                Key::Named(NamedKey::Tab) => false,
                _ => {
                    e.stop_propagation();
                    e.prevent_default();
                    true
                }
            }
        });
        rect().width(self.largura.clone()).font_family(if self.mono { MONO } else { FONTE }).font_size(CALLOUT).child(entrada)
    }
}

/// Editor de texto de várias linhas (script, SQL, texto de memo) sobre o CodeEditor do Freya.
/// `chave` identifica o que está sendo editado: quando muda, o conteúdo é recarregado de `texto`.
#[derive(PartialEq)]
pub struct EditorTexto {
    pub chave: String,
    pub texto: String,
    pub calha: bool,
    pub tamanho: f32,
    pub ao_mudar: EventHandler<String>,
}

impl EditorTexto {
    pub fn new(chave: impl Into<String>, texto: impl Into<String>, ao_mudar: impl FnMut(String) + 'static) -> Self {
        EditorTexto { chave: chave.into(), texto: texto.into(), calha: true, tamanho: BODY, ao_mudar: EventHandler::new(ao_mudar) }
    }
    pub fn sem_calha(mut self) -> Self {
        self.calha = false;
        self
    }
    pub fn tamanho(mut self, t: f32) -> Self {
        self.tamanho = t;
        self
    }
}

impl Component for EditorTexto {
    fn render(&self) -> impl IntoElement {
        use freya::code_editor::*;
        use std::cell::Cell;
        use std::rc::Rc;
        let tamanho = self.tamanho;
        let escuro = t().escuro;
        let novo = move |texto: &str| {
            let mut d = CodeEditorData::new(Rope::from_str(texto), None);
            d.set_theme(if escuro { EditorSyntaxTheme::dark() } else { EditorSyntaxTheme::light() });
            d.parse();
            d.measure(tamanho, MONO);
            d
        };
        let dados = use_state(|| novo(&self.texto));
        let chave = use_state(|| self.chave.clone());
        let pendente = use_hook(|| Rc::new(Cell::new(false)));
        let a11y = use_a11y();
        // inscreve este componente nas mudanças do editor, para repassar o texto ao relatório
        let _ = dados.read();
        if *chave.peek() != self.chave {
            *chave.write_unchecked() = self.chave.clone();
            *dados.write_unchecked() = novo(&self.texto);
            pendente.set(false);
        } else if pendente.replace(false) {
            let atual = dados.peek().rope.to_string();
            if atual != self.texto {
                self.ao_mudar.call(atual);
            }
        }
        let p = pendente.clone();
        let w = Writable::new(
            move || dados.peek(),
            move || dados.write_unchecked(),
            move || {
                let _ = dados.read();
            },
            move || {
                p.set(true);
                drop(dados.write_unchecked());
            },
        );
        let tm = t();
        CodeEditor::new(w, a11y)
            .on_pre_key_down(|e: Event<KeyboardEventData>| {
                // o editor tem desfazer próprio; salvar, abrir e novo passam para a janela
                if atalho_do_app(&e, false) {
                    return false;
                }
                e.stop_propagation();
                if let Key::Named(NamedKey::Tab) = &e.key {
                    e.prevent_default();
                }
                true
            })
            .font_family(MONO)
            .font_size(self.tamanho)
            .line_height(1.5)
            .gutter(self.calha)
            .show_whitespace(false)
            .background(tm.campo)
            .gutter_selected(tm.texto)
            .gutter_unselected(tm.texto3)
            .line_selected_background(tm.c_linha_atual)
            .cursor(tm.texto)
            .highlight((tm.acento.0, tm.acento.1, tm.acento.2, 0.3))
            .text(tm.texto)
    }
}

/// Pop-up de escolha (Select do Freya) com as cores do tema.
pub fn escolha(opcoes: Vec<String>, atual: usize, ao_escolher: impl Fn(usize) + Clone + 'static) -> Select {
    let rotulo = opcoes.get(atual).cloned().unwrap_or_default();
    Select::new().selected_item(texto(rotulo).font_size(CALLOUT)).children(opcoes.into_iter().enumerate().map(|(i, o)| {
        let f = ao_escolher.clone();
        MenuItem::new().selected(i == atual).on_press(move |_| f(i)).child(texto(o).font_size(CALLOUT)).into()
    }))
}

/// Fixa a assinatura de um acessor `&mut Report -> &mut T` (closures não inferem o tempo de vida do retorno).
pub fn acesso<T, F>(f: F) -> F
where
    F: for<'a> Fn(&'a mut ofr_nucleo::model::Report) -> &'a mut T + Copy,
{
    f
}

/// Ctrl+S/O/N (e Ctrl+Z/Y quando `desfazer`) são do app, não do campo com foco.
pub fn atalho_do_app(e: &KeyboardEventData, desfazer: bool) -> bool {
    if !e.modifiers.ctrl() {
        return false;
    }
    match &e.key {
        Key::Character(c) => {
            let c = c.to_lowercase();
            matches!(c.as_str(), "s" | "o" | "n") || (desfazer && matches!(c.as_str(), "z" | "y"))
        }
        _ => false,
    }
}
