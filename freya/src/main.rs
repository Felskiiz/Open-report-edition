// Open Fast Report em Freya: o editor de relatórios FastReport (.fr3) com as quatro abas (Design, Dados,
// Prévia, Código), sobre o mesmo núcleo do app web (modelo, leitura e gravação de .fr3, herança).
// A aparência segue o sistema por padrão; o botão da barra alterna Sistema → Clara → Escura e a escolha
// fica em ~/.config/open-fast-report/freya-aparencia.
// Uso: ofr-freya [relatorio.fr3]. Variáveis de teste: OFR_TEMA=claro|escuro, OFR_ABA=0..3.
mod aba_dados;
mod codigo;
mod comum;
mod design;
mod doc;
mod papel;
mod previa;
mod regua;
mod tema;
#[cfg(test)]
mod testes;

use std::cell::RefCell;
use std::path::PathBuf;

use comum::*;
use doc::Doc;
use freya::icons::lucide;
use freya::prelude::*;
use tema::*;

thread_local! {
    /// arquivo aberto ao iniciar (argumento da linha de comando; os testes definem direto)
    static ARQUIVO_INICIAL: RefCell<Option<PathBuf>> = const { RefCell::new(None) };
}

fn main() {
    ARQUIVO_INICIAL.with(|a| *a.borrow_mut() = std::env::args_os().nth(1).map(PathBuf::from));
    launch(
        LaunchConfig::new().with_default_font(FONTE).with_window(
            WindowConfig::new(app)
                .with_size(1600.0, 900.0)
                .with_title("Open Fast Report — Freya")
                // classe da janela = nome do .desktop, para o lançador e o alternador acharem o ícone
                .with_app_id("open-report-edition-freya")
                .with_background((0x25, 0x25, 0x27)),
        ),
    )
}

fn arquivo_aparencia() -> Option<PathBuf> {
    let base = std::env::var_os("XDG_CONFIG_HOME").map(PathBuf::from).or_else(|| std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".config")))?;
    Some(base.join("open-fast-report").join("freya-aparencia"))
}

fn aparencia_inicial() -> u8 {
    match std::env::var("OFR_TEMA").as_deref() {
        Ok("claro") => return 1,
        Ok("escuro") => return 2,
        _ => {}
    }
    match arquivo_aparencia().and_then(|p| std::fs::read_to_string(p).ok()).as_deref().map(str::trim) {
        Some("clara") => 1,
        Some("escura") => 2,
        _ => 0,
    }
}

fn salvar_aparencia(a: u8) {
    if let Some(p) = arquivo_aparencia() {
        let _ = std::fs::create_dir_all(p.parent().unwrap());
        let _ = std::fs::write(p, ["sistema", "clara", "escura"][a as usize]);
    }
}

fn tema_atual(aparencia: u8) -> Tema {
    let p = Platform::get();
    let acento = p.accent_color.read().0.map(|c| ((c.red * 255.0) as u8, (c.green * 255.0) as u8, (c.blue * 255.0) as u8));
    let escuro = match aparencia {
        1 => false,
        2 => true,
        _ => *p.preferred_theme.read() == PreferredTheme::Dark,
    };
    if escuro { Tema::escuro(acento) } else { Tema::claro(acento) }
}

/// Tema dos componentes prontos do Freya (Select, menus, barras de rolagem) com as cores do nosso.
fn tema_freya(tm: &Tema) -> Theme {
    let mut th = if tm.escuro { dark_theme() } else { light_theme() };
    let c = |x: Cor| Color::from_rgb(x.0, x.1, x.2);
    let k = &mut th.colors;
    k.primary = c(tm.acento);
    k.background = c(tm.lateral);
    k.surface_primary = c(tm.separador);
    k.surface_secondary = c(tm.controle);
    k.surface_tertiary = c(tm.controle);
    k.border = c(tm.controle_borda);
    k.border_focus = c(tm.acento);
    k.text_primary = c(tm.texto);
    k.text_secondary = c(tm.texto2);
    k.text_placeholder = c(tm.texto3);
    th
}

fn abrir_arquivo(ui: Ui, caminho: PathBuf) {
    let mut d = ui.doc;
    match Doc::abrir(&caminho) {
        Ok(novo) => {
            let geracao = d.peek().geracao + 1;
            *d.write() = novo;
            d.write().geracao = geracao;
            *ui.pag.clone().write() = 0;
            *ui.pv_pag.clone().write() = 0;
            *ui.ds.clone().write() = Some(0);
            *ui.dialogo.clone().write() = true;
            ui.selecionar(Sel::Pagina);
        }
        Err(e) => d.write().aviso = Some(e),
    }
}

fn abrir(ui: Ui) {
    if let Some(p) = rfd::FileDialog::new().add_filter("FastReport (.fr3)", &["fr3", "FR3", "json"]).pick_file() {
        abrir_arquivo(ui, p);
    }
}

fn salvar(ui: Ui, como: bool) {
    let mut d = ui.doc;
    let caminho = match d.peek().caminho.clone().filter(|p| !como && !p.extension().is_some_and(|x| x.eq_ignore_ascii_case("json"))) {
        Some(p) => p,
        None => {
            let nome = format!("{}.fr3", d.peek().rel.name);
            match rfd::FileDialog::new().add_filter("FastReport (.fr3)", &["fr3"]).set_file_name(nome).save_file() {
                Some(p) if p.extension().is_none() => p.with_extension("fr3"),
                Some(p) => p,
                None => return,
            }
        }
    };
    let r = d.write().gravar(&caminho);
    if let Err(e) = r {
        d.write().aviso = Some(e);
    }
}

fn novo(ui: Ui) {
    let mut d = ui.doc;
    let geracao = d.peek().geracao + 1;
    *d.write() = Doc::novo();
    d.write().geracao = geracao;
    *ui.pag.clone().write() = 0;
    ui.selecionar(Sel::Pagina);
}

fn atalho(ui: Ui, e: &KeyboardEventData) {
    let ctrl = e.modifiers.ctrl();
    let shift = e.modifiers.shift();
    match &e.key {
        Key::Character(c) if ctrl => match c.to_lowercase().as_str() {
            "s" => salvar(ui, shift),
            "o" => abrir(ui),
            "n" => novo(ui),
            "z" if shift => ui.doc.clone().write().refazer(),
            "z" => ui.doc.clone().write().desfazer(),
            "y" => ui.doc.clone().write().refazer(),
            _ => {}
        },
        Key::Named(NamedKey::Delete) if *ui.foco_palco.peek() && *ui.aba.peek() == 0 => design::apagar_selecao(ui),
        _ => {}
    }
}

fn app() -> impl IntoElement {
    let aparencia = use_state(aparencia_inicial);
    definir(tema_atual(*aparencia.read()));
    let tm = t();
    let mut tema_comp = use_init_theme(|| tema_freya(&tm));
    if tema_comp.peek().name != if tm.escuro { "dark" } else { "light" } || tema_comp.peek().colors.primary != Color::from_rgb(tm.acento.0, tm.acento.1, tm.acento.2) {
        *tema_comp.write() = tema_freya(&tm);
    }
    let ui = Ui {
        doc: use_state(|| match ARQUIVO_INICIAL.with(|a| a.borrow().clone()) {
            Some(a) => Doc::abrir(&a).unwrap_or_else(|e| {
                let mut d = Doc::novo();
                d.aviso = Some(e);
                d
            }),
            None => Doc::novo(),
        }),
        arrasto: use_state(|| None),
        foco_palco: use_state(|| false),
        aparencia,
        sel: use_state(|| Sel::Pagina),
        hv: use_state(String::new),
        aba: use_state(|| std::env::var("OFR_ABA").ok().and_then(|v| v.parse().ok()).unwrap_or(0usize).min(3)),
        pag: use_state(|| 0),
        pv_pag: use_state(|| 0),
        abertas: use_state(|| vec!["Inserir", "Campos", "Estrutura", "Datasets", "Relatório-d", "Página", "Papel", "Margens", "Objeto", "Posição", "Conteúdo", "Texto", "Banda", "Dados", "Controle", "Janela"]),
        ds: use_state(|| Some(0)),
        dialogo: use_state(|| true),
        lateral: use_state(|| true),
        inspetor: use_state(|| true),
    };
    let aba = *ui.aba.read();
    let corpo: Element = match aba {
        0 => {
            let mut r = rect().horizontal().width(Size::fill()).height(Size::fill()).content(Content::flex());
            if *ui.lateral.read() {
                r = r.child(design::lateral(ui));
            }
            r = r.child(rect().width(Size::flex(1.0)).height(Size::fill()).child(design::centro(ui)));
            if *ui.inspetor.read() {
                r = r.child(design::inspetor(ui));
            }
            r.into()
        }
        1 => aba_dados::aba(ui).into(),
        2 => previa::aba(ui).into(),
        _ => codigo::aba(ui).into(),
    };
    rect()
        .expanded()
        .background(tm.conteudo)
        .color(tm.texto)
        .font_size(BODY)
        .content(Content::flex())
        .child(barra_ferramentas(ui))
        .maybe_child(faixa_aviso(ui))
        .child(rect().width(Size::fill()).height(Size::flex(1.0)).child(corpo))
        .on_global_pointer_move(move |e: Event<PointerEventData>| {
            let p = e.global_location();
            design::mover_arrasto(ui, p.x, p.y);
        })
        .on_global_pointer_press(move |_| design::soltar_arrasto(ui))
        .on_global_key_down(move |e: Event<KeyboardEventData>| atalho(ui, &e))
        .on_file_drop(move |e: Event<FileEventData>| {
            if let Some(p) = e.file_path.clone() {
                abrir_arquivo(ui, p);
            }
        })
}

/// Aviso de arquivo (erro ao abrir/salvar, avisos da herança), fechável.
fn faixa_aviso(ui: Ui) -> Option<Element> {
    let tm = t();
    let aviso = ui.doc.read().aviso.clone()?;
    Some(
        rect()
            .horizontal()
            .width(Size::fill())
            .padding(Gaps::new(8.0, 12.0, 8.0, 16.0))
            .spacing(8.0)
            .cross_align(Alignment::Center)
            .content(Content::flex())
            .background(tm.grupo)
            .border(lados(tm.separador, 0.0, 0.0, 1.0, 0.0))
            .child(icone("aviso", lucide::triangle_alert, 14.0, tm.perigo))
            .child(label().text(aviso).font_size(CALLOUT).width(Size::flex(1.0)))
            .child(botao_icone(ui, "aviso-x", lucide::x, false, true).on_press(move |_| ui.doc.clone().write().aviso = None))
            .into(),
    )
}

/// Alterna a aparência: Sistema → Clara → Escura. O ícone mostra a escolha atual.
fn botao_aparencia(ui: Ui) -> Rect {
    let a = *ui.aparencia.read();
    let svg = [lucide::sun_moon, lucide::sun, lucide::moon][a as usize];
    botao_icone(ui, "tb-aparencia", svg, false, true).on_press(move |_| {
        let mut s = ui.aparencia;
        let novo = (a + 1) % 3;
        *s.write() = novo;
        salvar_aparencia(novo);
    })
}

/// Barra de ferramentas unificada: documento à esquerda, abas no centro, ações à direita.
fn barra_ferramentas(ui: Ui) -> Rect {
    let tm = t();
    let aba = *ui.aba.read();
    let design = aba == 0;
    let doc = ui.doc.read();
    let titulo = doc.nome_arquivo();
    let sub = match (&doc.caminho, doc.sujo) {
        (Some(p), true) => format!("{} · editado", p.parent().map(|d| d.display().to_string()).unwrap_or_default()),
        (Some(p), false) => p.parent().map(|d| d.display().to_string()).unwrap_or_default(),
        (None, _) => "não salvo".into(),
    };
    let (pd, pr) = (doc.pode_desfazer(), doc.pode_refazer());
    drop(doc);
    let esquerda = rect()
        .horizontal()
        .width(Size::flex(1.0))
        .spacing(10.0)
        .cross_align(Alignment::Center)
        .child(botao_icone(ui, "tb-lateral", lucide::panel_left, design && *ui.lateral.read(), design).on_press(move |_| {
            let mut l = ui.lateral;
            let v = *l.read();
            *l.write() = !v;
        }))
        .child(rect().spacing(1.0).child(texto(titulo).font_weight(FontWeight::BOLD)).child(texto2(sub).font_size(SUB)));
    let direita = rect()
        .horizontal()
        .width(Size::flex(1.0))
        .spacing(4.0)
        .main_align(Alignment::End)
        .cross_align(Alignment::Center)
        .child(botao_icone(ui, "tb-desfazer", lucide::undo_2, false, pd).on_press(move |_| ui.doc.clone().write().desfazer()))
        .child(botao_icone(ui, "tb-refazer", lucide::redo_2, false, pr).on_press(move |_| ui.doc.clone().write().refazer()))
        .child(rect().width(Size::px(4.0)))
        .child(botao_icone(ui, "tb-novo", lucide::file_plus, false, true).on_press(move |_| novo(ui)))
        .child(botao_icone(ui, "tb-abrir", lucide::folder_open, false, true).on_press(move |_| abrir(ui)))
        .child(botao_aparencia(ui))
        .child(botao_icone(ui, "tb-inspetor", lucide::panel_right, design && *ui.inspetor.read(), design).on_press(move |_| {
            let mut l = ui.inspetor;
            let v = *l.read();
            *l.write() = !v;
        }))
        .child(rect().width(Size::px(8.0)))
        .child(botao(ui, "tb-salvar", "Salvar", Estilo::Primario).on_press(move |_| salvar(ui, false)));
    rect()
        .horizontal()
        .width(Size::fill())
        .height(Size::px(52.0))
        .padding(Gaps::new(0.0, 12.0, 0.0, 12.0))
        .cross_align(Alignment::Center)
        .content(Content::flex())
        .background(tm.barra)
        .border(lados(tm.separador, 0.0, 0.0, 1.0, 0.0))
        .child(esquerda)
        .child(segmentado(ui, &[("ab-design", "Design"), ("ab-dados", "Dados"), ("ab-previa", "Prévia"), ("ab-codigo", "Código")], aba, move |i| *ui.aba.clone().write() = i))
        .child(direita)
}
