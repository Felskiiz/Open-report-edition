// A folha impressa: sempre papel branco e tinta preta, nos dois temas. Usada pelo Design e pela Prévia.
use freya::prelude::*;

use crate::comum::{lados, texto};
use crate::dados::Obj;
use crate::regua;
use crate::tema::{Cor, MONO, t};

pub const PAPEL: Cor = (0xFF, 0xFF, 0xFF);
pub const TINTA: Cor = (0, 0, 0);
pub const P_GUIA: Cor = (0x8E, 0x8E, 0x93);
pub const P_APAGADO: Cor = (0x6E, 0x6E, 0x73);
pub const P_VAGA: Cor = (0xF2, 0xF2, 0xF4);
pub const P_FAIXA: Cor = (0xEE, 0xEE, 0xF0);
pub const P_FAIXA_ATIVA: Cor = (0xE6, 0xE6, 0xEA);
pub const P_FILETE: Cor = (0xD1, 0xD1, 0xD6);
pub const P_FAIXA_TEXTO: Cor = (0x48, 0x48, 0x4A);
pub const LETRA: &str = "Liberation Sans";

pub fn sombra_folha() -> Shadow {
    Shadow::new().y(2.0).blur(16.0).color((0, 0, 0, if t().escuro { 0.6 } else { 0.18 }))
}

/// Um objeto do relatório na folha, com `txt` no lugar do texto do .fr3 (a prévia passa o valor).
pub fn objeto(o: &'static Obj, txt: String, vaga_imagem: bool) -> Rect {
    let r = rect()
        .position(Position::new_absolute().left(o.x).top(o.y))
        .width(Size::px(o.w))
        .height(Size::px(o.h.max(1.0)));
    let m = o.moldura;
    let moldura = |r: Rect| {
        if m == 0 {
            r
        } else {
            let b = |bit: u8| if m & bit != 0 { 1.0 } else { 0.0 };
            r.border(lados(TINTA, b(4), b(2), b(8), b(1)))
        }
    };
    match o.tipo {
        "Memo" => {
            let alinh = match o.alinh {
                'R' => TextAlign::Right,
                'C' => TextAlign::Center,
                _ => TextAlign::Left,
            };
            let mut l = texto(txt).width(Size::fill()).font_family(LETRA).font_size(o.fonte).color(TINTA).text_align(alinh);
            if o.negrito {
                l = l.font_weight(FontWeight::BOLD);
            }
            let r = r.padding(Gaps::new(0.0, 2.0, 0.0, 2.0)).main_align(Alignment::Center).child(l);
            moldura(match o.fundo {
                Some(c) => r.background(c),
                None => r,
            })
        }
        "Imagem" if vaga_imagem => r
            .background(P_VAGA)
            .main_align(Alignment::Center)
            .cross_align(Alignment::Center)
            .spacing(2.0)
            .child(canvas(RenderCallback::new(regua::icone_imagem)).width(Size::px(22.0)).height(Size::px(22.0)))
            .child(texto("Imagem").color(P_APAGADO).font_size(11.0))
            .child(texto(txt).color(P_APAGADO).font_size(10.0).font_family(MONO)),
        "Imagem" => r,
        "Linha" => r.height(Size::px(1.0)).background(TINTA),
        _ => moldura(r),
    }
}
