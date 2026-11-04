// Aba Prévia: a Page1 preenchida com dados de exemplo e o diálogo Filtros por cima, como na execução.
use freya::icons::lucide;
use freya::prelude::*;

use crate::comum::*;
use crate::dados::{BANDAS, Obj};
use crate::design::dialogo;
use crate::papel::{self, PAPEL, sombra_folha};
use crate::regua::{LARGURA_PAGINA, PX_MM};
use crate::tema::*;

const PRODUTOS: &[(&str, &str)] = &[
    ("Biscoito recheado chocolate 140 g", "Biscoitos"),
    ("Bolacha água e sal 400 g", "Biscoitos"),
    ("Macarrão espaguete 500 g", "Massas"),
    ("Farinha de trigo tipo 1 1 kg", "Farinhas"),
    ("Biscoito maisena 400 g", "Biscoitos"),
    ("Wafer morango 115 g", "Biscoitos"),
    ("Macarrão parafuso 500 g", "Massas"),
    ("Rosquinha de coco 350 g", "Biscoitos"),
    ("Mistura para bolo laranja 400 g", "Misturas"),
    ("Cookies gotas de chocolate 120 g", "Biscoitos"),
    ("Macarrão instantâneo galinha 85 g", "Massas"),
    ("Farinha de milho flocada 500 g", "Farinhas"),
    ("Biscoito amanteigado 330 g", "Biscoitos"),
    ("Torrada integral 160 g", "Torradas"),
    ("Mistura para bolo chocolate 400 g", "Misturas"),
    ("Macarrão penne 500 g", "Massas"),
    ("Biscoito cream cracker 200 g", "Biscoitos"),
    ("Wafer chocolate 115 g", "Biscoitos"),
    ("Torrada tradicional 160 g", "Torradas"),
    ("Farinha de rosca 500 g", "Farinhas"),
    ("Macarrão lasanha 500 g", "Massas"),
    ("Rosquinha de leite 350 g", "Biscoitos"),
    ("Mistura para pão de queijo 1 kg", "Misturas"),
    ("Biscoito de polvilho 100 g", "Biscoitos"),
    ("Macarrão ave-maria 500 g", "Massas"),
    ("Cookies aveia e mel 120 g", "Biscoitos"),
    ("Farinha de mandioca 1 kg", "Farinhas"),
    ("Torrada light 140 g", "Torradas"),
    ("Biscoito leite maltado 400 g", "Biscoitos"),
    ("Mistura para panqueca 360 g", "Misturas"),
    ("Macarrão talharim 500 g", "Massas"),
    ("Wafer limão 115 g", "Biscoitos"),
    ("Fubá mimoso 1 kg", "Farinhas"),
    ("Biscoito rosca sortida 300 g", "Biscoitos"),
    ("Mistura para bolo fubá 400 g", "Misturas"),
    ("Torrada alho 110 g", "Torradas"),
    ("Macarrão conchinha 500 g", "Massas"),
    ("Biscoito coco 300 g", "Biscoitos"),
];

struct Linha {
    cod: u32,
    nome: &'static str,
    cat: &'static str,
    qtd: f64,
    vendas: u32,
    fat: f64,
    custo: f64,
}

fn linhas() -> Vec<Linha> {
    // faturamento decrescente com cauda longa, custo entre 58% e 74%
    let mut v: Vec<Linha> = PRODUTOS
        .iter()
        .enumerate()
        .map(|(i, (nome, cat))| {
            let fat = 48_000.0 * 0.9f64.powi(i as i32) + 380.0 * ((i * 7) % 5) as f64;
            let preco = 4.5 + ((i * 13) % 9) as f64 * 1.15;
            let custo = fat * (0.58 + ((i * 5) % 9) as f64 * 0.02);
            Linha { cod: 1000 + (i as u32 * 37) % 900, nome, cat, qtd: (fat / preco).round(), vendas: (fat / preco / 6.0).round() as u32 + 3, fat, custo }
        })
        .collect();
    v.sort_by(|a, b| b.fat.total_cmp(&a.fat));
    v
}

/// 12345.6 → "12.345,60"
fn moeda(v: f64) -> String {
    let s = format!("{:.2}", v);
    let (int, dec) = s.split_once('.').unwrap();
    let mut out = String::new();
    for (i, ch) in int.chars().enumerate() {
        if i > 0 && (int.len() - i) % 3 == 0 {
            out.push('.');
        }
        out.push(ch);
    }
    format!("{out},{dec}")
}

fn valor(o: &Obj, i: usize, l: &Linha, perc: f64, acum: f64) -> String {
    let margem = l.fat - l.custo;
    let classe = if acum - perc < 80.0 {
        "A"
    } else if acum - perc < 95.0 {
        "B"
    } else {
        "C"
    };
    match o.nome {
        "qryPOSICAO" => (i + 1).to_string(),
        "qryPRO_CODIGO" => l.cod.to_string(),
        "qryPRODUTO" => l.nome.into(),
        "qryCATEGORIA" => l.cat.into(),
        "qryQUANTIDADE" => moeda(l.qtd),
        "qryQTDE_VENDAS" => l.vendas.to_string(),
        "qryFATURAMENTO" => moeda(l.fat),
        "qryCUSTO" => moeda(l.custo),
        "qryMARGEM" => moeda(margem),
        "qryMARGEM_PERC" => moeda(100.0 * margem / l.fat),
        "qryPERC_FAT" => moeda(perc),
        "qryPERC_ACUM" => moeda(acum),
        "qryCLASSE" => classe.into(),
        _ => String::new(),
    }
}

fn fixo(o: &Obj, ls: &[Linha]) -> String {
    let soma = |f: fn(&Linha) -> f64| ls.iter().map(f).sum::<f64>();
    match o.nome {
        "DBXQuery2EMP_CNPJ" => "CNPJ: 48.330.609/0001-55".into(),
        "Memo5" => "Emissão: 03/11/2026".into(),
        "Memo3" => "Folha: 1".into(),
        "DBXQuery2EMP_RAZAO" => "1 - GSI INDUSTRIAL DE ALIMENTOS LTDA".into(),
        "Memo2" => "Intervalo: 01/10/2026 e 31/10/2026".into(),
        "totTitulo" => format!("Total: {} produtos", ls.len()),
        "totQUANTIDADE" => moeda(soma(|l| l.qtd)),
        "totFATURAMENTO" => moeda(soma(|l| l.fat)),
        "totCUSTO" => moeda(soma(|l| l.custo)),
        "totMARGEM" => moeda(soma(|l| l.fat - l.custo)),
        "totMARGEM_PERC" => moeda(100.0 * soma(|l| l.fat - l.custo) / soma(|l| l.fat)),
        "Memo4" => "Impresso por: 1-SUPORTE em: 03/11/2026 14:32:10".into(),
        "Memo6" => "Formulário: 001581".into(),
        "Memo7" => "Código rast. ISO: 0 - revisão: 0".into(),
        _ => o.texto.into(),
    }
}

fn faixa(objs: impl Iterator<Item = Element>, h: f32) -> Element {
    rect().width(Size::fill()).height(Size::px(h)).children(objs).into()
}

fn folha() -> Element {
    let ls = linhas();
    let total: f64 = ls.iter().map(|l| l.fat).sum();
    let margem = 10.0 * PX_MM;
    let altura = 297.0 * PX_MM;
    let mut corpo: Vec<Element> = Vec::new();
    let mut rodape: Option<Element> = None;
    for b in BANDAS {
        match b.nome {
            "MasterData1" => {
                let mut acum = 0.0;
                for (i, l) in ls.iter().enumerate() {
                    let perc = 100.0 * l.fat / total;
                    acum += perc;
                    let zebra = i % 2 == 0;
                    corpo.push(faixa(
                        b.objs.iter().filter(|o| o.nome != "mmoZebra" || zebra).map(|o| papel::objeto(o, valor(o, i, l, perc, acum), false).into()),
                        b.h,
                    ));
                }
            }
            "PageFooter1" => rodape = Some(faixa(b.objs.iter().map(|o| papel::objeto(o, fixo(o, &ls), false).into()), b.h)),
            _ => corpo.push(faixa(b.objs.iter().map(|o| papel::objeto(o, fixo(o, &ls), false).into()), b.h)),
        }
    }
    rect()
        .width(Size::px(210.0 * PX_MM))
        .height(Size::px(altura))
        .background(PAPEL)
        .shadow(sombra_folha())
        .padding(Gaps::new(margem, margem, margem, margem))
        .content(Content::flex())
        .child(rect().width(Size::px(LARGURA_PAGINA)).height(Size::flex(1.0)).children(corpo))
        .maybe_child(rodape)
        .into()
}

pub fn aba(ui: Ui) -> Rect {
    let tm = t();
    let busca = rect()
        .horizontal()
        .width(Size::px(200.0))
        .padding(Gaps::new(3.0, 8.0, 3.0, 8.0))
        .spacing(6.0)
        .corner_radius(R_CONTROLE)
        .background(tm.campo)
        .border(contorno(tm.campo_borda))
        .cross_align(Alignment::Center)
        .child(icone("pv-busca", lucide::search, 13.0, tm.texto2))
        .child(texto("Buscar na prévia").color(tm.texto3));
    let barra = barra_secundaria(vec![
        popup("pv-pag", "Relatório inteiro", Size::px(160.0)).into(),
        separador_v(20.0).into(),
        botao_icone(ui, "pv-ant", lucide::chevron_left, false, false).into(),
        mono("Página 1 de 1").into(),
        botao_icone(ui, "pv-prox", lucide::chevron_right, false, false).into(),
        separador_v(20.0).into(),
        botao_icone(ui, "pv-painel", lucide::panel_left, false, true).into(),
        texto2("Dados de exemplo").font_size(CALLOUT).into(),
        espaco().into(),
        busca.into(),
        popup("pv-zoom", "100%", Size::px(76.0)).into(),
        botao_icone(ui, "pv-imprimir", lucide::printer, false, true).into(),
        botao_icone(ui, "pv-exportar", lucide::share, false, true).into(),
    ]);
    let pagina_h = 297.0 * PX_MM + 48.0;
    let mut area = rect()
        .width(Size::fill())
        .height(Size::flex(1.0))
        .background(tm.palco)
        .child(
            ScrollView::new()
                .width(Size::fill())
                .height(Size::fill())
                .child(rect().width(Size::fill()).height(Size::px(pagina_h)).padding(Gaps::new(24.0, 24.0, 24.0, 24.0)).cross_align(Alignment::Center).child(folha())),
        );
    if *ui.dialogo.read() {
        // o diálogo da página de diálogo roda antes do relatório: folha escurecida, janela modal no alto
        area = area.child(
            rect()
                .position(Position::new_absolute())
                .width(Size::fill())
                .height(Size::fill())
                .background((0, 0, 0, if tm.escuro { 0.45 } else { 0.25 }))
                .cross_align(Alignment::Center)
                .padding(Gaps::new(72.0, 0.0, 0.0, 0.0))
                .layer(Layer::Overlay)
                .child(dialogo(ui)),
        );
    }
    rect().width(Size::fill()).height(Size::fill()).content(Content::flex()).child(barra).child(area)
}
