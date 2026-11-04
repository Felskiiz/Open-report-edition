// Aba Dados: lista de datasets à esquerda, detalhe em grupos à direita.
use freya::icons::lucide;
use freya::prelude::*;

use crate::comum::*;
use crate::relatorio::{DATASETS, Dataset, VARIAVEIS};
use crate::sintaxe;
use crate::tema::*;

pub fn aba(ui: Ui) -> Rect {
    rect()
        .horizontal()
        .width(Size::fill())
        .height(Size::fill())
        .content(Content::flex())
        .child(lista(ui))
        .child(
            rect().width(Size::flex(1.0)).height(Size::fill()).background(t().conteudo).child(
                ScrollView::new().width(Size::fill()).height(Size::fill()).child(
                    rect()
                        .width(Size::fill())
                        .padding(Gaps::new(24.0, 32.0, 32.0, 32.0))
                        .cross_align(Alignment::Center)
                        .child(rect().width(Size::fill()).max_width(Size::px(760.0)).spacing(20.0).children(match *ui.ds.read() {
                            Some(i) => detalhe(ui, &DATASETS[i]),
                            None => conexoes(ui),
                        })),
                ),
            ),
        )
}

fn lista(ui: Ui) -> Rect {
    let tm = t();
    let ds = *ui.ds.read();
    let corpo = vec![
        secao(ui, "Datasets", "Datasets", || {
            DATASETS
                .iter()
                .enumerate()
                .map(|(i, d)| {
                    linha_lista(ui, d.nome, Some(lucide::database), d.nome, 0.0, ds == Some(i), Some(d.campos.len().to_string()))
                        .on_press(move |_| *ui.ds.clone().write() = Some(i))
                        .into()
                })
                .collect()
        }),
        secao(ui, "Relatório-d", "Relatório", || {
            vec![linha_lista(ui, "conexoes", Some(lucide::plug), "Conexões e variáveis", 0.0, ds.is_none(), None).on_press(move |_| *ui.ds.clone().write() = None).into()]
        }),
    ];
    // rodapé de lista do macOS: + e − colados à borda de baixo
    let rodape = rect()
        .horizontal()
        .width(Size::fill())
        .height(Size::px(32.0))
        .padding(Gaps::new(0.0, 8.0, 0.0, 8.0))
        .spacing(2.0)
        .cross_align(Alignment::Center)
        .border(lados(tm.separador, 1.0, 0.0, 0.0, 0.0))
        .child(botao_icone(ui, "ds-mais", lucide::plus, false, true))
        .child(botao_icone(ui, "ds-menos", lucide::minus, false, ds.is_some()));
    rect()
        .width(Size::px(232.0))
        .height(Size::fill())
        .background(tm.lateral)
        .border(lados(tm.separador, 0.0, 1.0, 0.0, 0.0))
        .content(Content::flex())
        .child(ScrollView::new().width(Size::fill()).height(Size::flex(1.0)).child(rect().width(Size::fill()).padding(Gaps::new(8.0, 0.0, 8.0, 0.0)).children(corpo)))
        .child(rodape)
}

const ROT: f32 = 96.0;

fn titulo(svg: Svg, nome: &str, sub: String) -> Element {
    let tm = t();
    rect()
        .horizontal()
        .width(Size::fill())
        .spacing(12.0)
        .cross_align(Alignment::Center)
        .child(
            rect()
                .width(Size::px(40.0))
                .height(Size::px(40.0))
                .corner_radius(R_GRUPO)
                .background(tm.grupo)
                .border(contorno(tm.separador))
                .main_align(Alignment::Center)
                .cross_align(Alignment::Center)
                .child(icone("tit-ic", svg, 20.0, tm.acento)),
        )
        .child(rect().spacing(2.0).child(texto(nome.to_string()).font_size(15.0).font_weight(FontWeight::BOLD)).child(texto2(sub)))
        .into()
}

fn nota(s: &'static str) -> Element {
    rect().padding(Gaps::new(0.0, 4.0, 0.0, 4.0)).child(label().text(s).color(t().texto2).font_size(CALLOUT)).into()
}

fn bloco(cab: Rect, corpo: Vec<Element>) -> Element {
    rect().width(Size::fill()).spacing(8.0).child(cab).children(corpo).into()
}

fn detalhe(ui: Ui, d: &'static Dataset) -> Vec<Element> {
    let tm = t();
    let linhas: Vec<&str> = d.sql.lines().collect();
    let sql = rect()
        .width(Size::fill())
        .corner_radius(R_GRUPO)
        .background(tm.campo)
        .border(contorno(tm.separador))
        .overflow(Overflow::Clip)
        .child(
            ScrollView::new().width(Size::fill()).height(Size::px((linhas.len() as f32 * 18.0 + 20.0).min(300.0))).child(
                rect()
                    .width(Size::fill())
                    .padding(Gaps::new(10.0, 12.0, 10.0, 12.0))
                    .children(linhas.iter().map(|l| rect().height(Size::px(18.0)).main_align(Alignment::Center).child(linha_codigo(sintaxe::sql(l), CALLOUT)).into())),
            ),
        );
    let params_tab = {
        let tm = t();
        let cab = rect()
            .horizontal()
            .width(Size::fill())
            .content(Content::flex())
            .child(texto2("Nome").font_size(SUB).font_weight(FontWeight::SEMI_BOLD).width(Size::px(140.0)))
            .child(texto2("Tipo").font_size(SUB).font_weight(FontWeight::SEMI_BOLD).width(Size::px(140.0)))
            .child(texto2("Expressão").font_size(SUB).font_weight(FontWeight::SEMI_BOLD).width(Size::flex(1.0)));
        let mut ls: Vec<Element> = vec![cab.into()];
        for p in d.params {
            ls.push(
                rect()
                    .horizontal()
                    .width(Size::fill())
                    .cross_align(Alignment::Center)
                    .content(Content::flex())
                    .child(mono(p.nome).width(Size::px(140.0)))
                    .child(rect().width(Size::px(140.0)).padding(Gaps::new(0.0, 12.0, 0.0, 0.0)).child(popup(p.nome, p.tipo, Size::fill())))
                    .child(rect().width(Size::flex(1.0)).child(entrada("", "sem expressão", Size::fill())))
                    .into(),
            );
        }
        let _ = tm;
        caixa_grupo(ls)
    };
    let chips = rect().width(Size::fill()).horizontal().content(Content::wrap_spacing(6.0)).spacing(6.0).children(d.campos.iter().map(|c| {
        rect()
            .padding(Gaps::new(3.0, 8.0, 3.0, 8.0))
            .corner_radius(R_CONTROLE)
            .background(tm.grupo)
            .border(contorno(tm.separador))
            .child(mono(*c).font_size(CALLOUT))
            .into()
    }));
    let recolhido = |id: &'static str, tit: &'static str, sub: &'static str| -> Element {
        let aberta = ui.aberta(id);
        let mut r = rect()
            .horizontal()
            .width(Size::fill())
            .spacing(8.0)
            .cross_align(Alignment::Center)
            .content(Content::flex())
            .child(icone(id, if aberta { lucide::chevron_down } else { lucide::chevron_right }, 14.0, tm.texto2))
            .child(rect().width(Size::flex(1.0)).spacing(2.0).child(texto(tit).font_weight(FontWeight::MEDIUM)).child(texto2(sub).font_size(CALLOUT)))
            .on_press(move |_| ui.alternar(id));
        if aberta {
            r = r.child(botao(ui, "b-exec", "Executar", Estilo::Desabilitado));
        }
        r.into()
    };
    vec![
        titulo(lucide::database, d.nome, format!("TfrxFDQuery · {} campos · {} parâmetros", d.campos.len(), d.params.len())),
        caixa_grupo(vec![
            campo("Nome", ROT, entrada(d.nome, "", Size::px(260.0))).into(),
            campo("Tipo", ROT, popup("d-tipo", "FireDAC", Size::px(260.0))).into(),
            campo("Componente", ROT, entrada("", "padrão pelo tipo", Size::px(260.0))).into(),
            campo("Conexão", ROT, popup("d-con", "(nenhuma)", Size::px(260.0))).into(),
            campo("Mestre", ROT, popup("d-mestre", "(nenhum)", Size::px(260.0))).into(),
        ])
        .into(),
        bloco(
            cabecalho_grupo("SQL", Some(format!("{} linhas", linhas.len())), vec![botao(ui, "b-montar", "Montar SQL", Estilo::Normal).into(), botao(ui, "b-detectar", "Detectar campos", Estilo::Normal).into()]),
            vec![sql.into()],
        ),
        bloco(
            cabecalho_grupo("Parâmetros", None, vec![botao(ui, "b-sinc", "Sincronizar", Estilo::Normal).into(), botao_icone(ui, "p-mais", lucide::plus, false, true).into()]),
            vec![params_tab.into(), nota("Use :nome no SQL. A expressão liga o parâmetro ao mestre, ex.: <Mestre.\"ID\">.")],
        ),
        bloco(cabecalho_grupo("Campos", Some(d.campos.len().to_string()), vec![]), vec![chips.into()]),
        caixa_grupo(vec![
            recolhido("teste", "Testar no banco", "Executa o SQL na conexão do dataset. Os valores não vão para o .fr3."),
            recolhido("exemplo", "Dados de exemplo", "Só para a prévia: JSON ou CSV com cabeçalho. Não vai para o .fr3."),
        ])
        .into(),
    ]
}

fn conexoes(ui: Ui) -> Vec<Element> {
    let tm = t();
    let vazio = rect()
        .width(Size::fill())
        .padding(Gaps::new(24.0, 16.0, 24.0, 16.0))
        .spacing(8.0)
        .corner_radius(R_GRUPO)
        .background(tm.grupo)
        .border(contorno(tm.separador))
        .cross_align(Alignment::Center)
        .child(icone("vazio-ic", lucide::plug, 24.0, tm.texto3))
        .child(texto("Nenhuma conexão").font_weight(FontWeight::MEDIUM))
        .child(texto2("Adicione uma conexão para testar as consultas no banco.").font_size(CALLOUT))
        .child(botao(ui, "b-con", "Adicionar conexão", Estilo::Normal));
    let vars = VARIAVEIS
        .iter()
        .map(|(n, v)| {
            rect()
                .horizontal()
                .width(Size::fill())
                .content(Content::flex())
                .child(mono(*n).width(Size::px(180.0)))
                .child(mono(*v).color(tm.c_texto).width(Size::flex(1.0)))
                .into()
        })
        .collect();
    vec![
        titulo(lucide::plug, "Conexões e variáveis", format!("{} variáveis do relatório", VARIAVEIS.len())),
        bloco(cabecalho_grupo("Conexões", None, vec![]), vec![vazio.into()]),
        bloco(cabecalho_grupo("Variáveis", Some(VARIAVEIS.len().to_string()), vec![botao_icone(ui, "v-mais", lucide::plus, false, true).into()]), vec![caixa_grupo(vars).into()]),
    ]
}
