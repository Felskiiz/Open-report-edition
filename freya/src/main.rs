// Open Fast Report em Freya: as quatro abas do editor (Design, Dados, Prévia, Código), só o visual,
// desenhadas como app de desktop no padrão do macOS (ver tema.rs para as regras travadas).
// A aparência segue o sistema por padrão; o botão da barra alterna Sistema → Clara → Escura e a escolha
// fica em ~/.config/open-fast-report/freya-aparencia.
// Variáveis de teste: OFR_TEMA=claro|escuro força a aparência; OFR_ABA=0..3 abre numa aba.
mod aba_dados;
mod codigo;
mod comum;
mod dados;
mod design;
mod papel;
mod previa;
mod regua;
mod relatorio;
mod sintaxe;
mod tema;

use comum::*;
use freya::icons::lucide;
use freya::prelude::*;
use tema::*;

fn main() {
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

fn arquivo_aparencia() -> Option<std::path::PathBuf> {
    let base = std::env::var_os("XDG_CONFIG_HOME").map(std::path::PathBuf::from).or_else(|| std::env::var_os("HOME").map(|h| std::path::PathBuf::from(h).join(".config")))?;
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

fn app() -> impl IntoElement {
    let aparencia = use_state(aparencia_inicial);
    definir(tema_atual(*aparencia.read()));
    let tm = t();
    let ui = Ui {
        aparencia,
        sel: use_state(|| Sel::Pagina),
        hv: use_state(|| ""),
        aba: use_state(|| std::env::var("OFR_ABA").ok().and_then(|v| v.parse().ok()).unwrap_or(0usize).min(3)),
        pag: use_state(|| 0),
        abertas: use_state(|| vec!["Inserir", "Campos", "Estrutura", "Datasets", "Relatório-d", "Papel", "Margens", "Colunas", "Posição", "Texto", "Moldura", "Banda", "Conteúdo"]),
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
        .child(rect().width(Size::fill()).height(Size::flex(1.0)).child(corpo))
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
        .child(
            rect()
                .spacing(1.0)
                .child(texto("Curva ABC de produtos").font_weight(FontWeight::BOLD))
                .child(texto2("curva_abc.fr3 · editado").font_size(SUB)),
        );
    let direita = rect()
        .horizontal()
        .width(Size::flex(1.0))
        .spacing(4.0)
        .main_align(Alignment::End)
        .cross_align(Alignment::Center)
        .child(botao_icone(ui, "tb-desfazer", lucide::undo_2, false, false))
        .child(botao_icone(ui, "tb-refazer", lucide::redo_2, false, false))
        .child(rect().width(Size::px(4.0)))
        .child(botao_icone(ui, "tb-abrir", lucide::folder_open, false, true))
        .child(botao_aparencia(ui))
        .child(botao_icone(ui, "tb-inspetor", lucide::panel_right, design && *ui.inspetor.read(), design).on_press(move |_| {
            let mut l = ui.inspetor;
            let v = *l.read();
            *l.write() = !v;
        }))
        .child(rect().width(Size::px(8.0)))
        .child(botao(ui, "tb-salvar", "Salvar", Estilo::Primario));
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
