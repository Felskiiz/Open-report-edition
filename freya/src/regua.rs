// Desenho direto em Skia: réguas em mm e a grade de pontos das bandas.
use freya::engine::prelude::*;
use freya::prelude::CanvasContext;

use crate::tema::{Cor, FONTE as FAMILIA, t};

pub const PX_MM: f32 = 96.0 / 25.4;
pub const RESPIRO: f32 = 24.0;

thread_local! {
    /// largura da folha, margem esquerda e margem de cima da página aberta, em px
    static FOLHA: std::cell::Cell<(f32, f32, f32)> = const { std::cell::Cell::new((793.7, 37.8, 37.8)) };
}

/// Informa às réguas a geometria da página aberta (chamado a cada quadro pelo palco).
pub fn definir_folha(largura: f32, margem_esq: f32, margem_sup: f32) {
    FOLHA.with(|f| f.set((largura, margem_esq, margem_sup)));
}

thread_local! {
    static FONTE: Option<Font> = {
        let mgr = FontMgr::new();
        mgr.match_family_style(FAMILIA, FontStyle::normal())
            .map(|tf| Font::from_typeface(tf, 9.0))
    };
}

fn traco(cor: Color) -> Paint {
    let mut p = Paint::default();
    p.set_color(cor);
    p.set_style(PaintStyle::Stroke);
    p.set_stroke_width(1.0);
    p
}

/// Régua horizontal: a origem acompanha a página centralizada no palco.
pub fn horizontal(ctx: &mut CanvasContext) {
    let (w, h) = (ctx.size.width, ctx.size.height);
    let (largura, esq, _) = FOLHA.with(|f| f.get());
    let origem = (((w - largura) / 2.0).max(RESPIRO) + esq).floor();
    desenhar(ctx.canvas, w, h, origem, true);
}

/// Régua vertical: rola junto com o palco, origem no respiro de cima.
pub fn vertical(ctx: &mut CanvasContext) {
    let (w, h) = (ctx.size.width, ctx.size.height);
    let (_, _, sup) = FOLHA.with(|f| f.get());
    desenhar(ctx.canvas, w, h, RESPIRO + sup, false);
}

fn desenhar(c: &Canvas, w: f32, h: f32, origem: f32, horiz: bool) {
    let comprimento = if horiz { w } else { h };
    let espessura = if horiz { h } else { w };
    let tm = t();
    let rgb = |c: Cor| Color::from_rgb(c.0, c.1, c.2);
    let risco = traco(rgb(tm.regua_risco));
    let borda = traco(rgb(tm.separador));
    let mut texto = Paint::default();
    texto.set_anti_alias(true);
    texto.set_color(rgb(tm.texto2));
    if horiz {
        c.draw_line((0.0, h - 0.5), (w, h - 0.5), &borda);
    } else {
        c.draw_line((w - 0.5, 0.0), (w - 0.5, h), &borda);
    }
    let inicio = -(origem / PX_MM).floor() as i32;
    let fim = ((comprimento - origem) / PX_MM).ceil() as i32;
    FONTE.with(|fonte| {
        for mm in inicio..=fim {
            let pos = (origem + mm as f32 * PX_MM).round() + 0.5;
            let t = if mm % 10 == 0 { espessura } else if mm % 5 == 0 { 7.0 } else { 3.0 };
            if horiz {
                c.draw_line((pos, h - t), (pos, h), &risco);
            } else {
                c.draw_line((w - t, pos), (w, pos), &risco);
            }
            if mm % 10 == 0 && mm >= 0 {
                if let Some(f) = fonte {
                    let s = (mm / 10).to_string();
                    if horiz {
                        c.draw_str(&s, (pos + 3.0, 10.0), f, &texto);
                    } else {
                        c.draw_str(&s, (3.0, pos + 10.0), f, &texto);
                    }
                }
            }
        }
    });
}

/// Grade pontilhada da área da banda: um ponto a cada 4 px.
pub fn pontos(ctx: &mut CanvasContext) {
    let (w, h) = (ctx.size.width, ctx.size.height);
    let mut p = Paint::default();
    p.set_anti_alias(true);
    p.set_color(Color::from_rgb(0xD1, 0xD1, 0xD6));
    p.set_style(PaintStyle::Fill);
    let mut y = 2.0;
    while y < h {
        let mut x = 2.0;
        while x < w {
            ctx.canvas.draw_circle((x, y), 0.6, &p);
            x += 4.0;
        }
        y += 4.0;
    }
}

/// Ícone de imagem do slot de Picture (o mesmo desenho do ICON_IMG do app web, 24×24).
pub fn icone_imagem(ctx: &mut CanvasContext) {
    let c = ctx.canvas;
    let k = ctx.size.width / 24.0;
    let mut p = traco(Color::from_rgb(0x8E, 0x8E, 0x93));
    p.set_anti_alias(true);
    p.set_stroke_width(1.5 * k);
    c.draw_rect(Rect::from_xywh(3.0 * k, 4.0 * k, 18.0 * k, 16.0 * k), &p);
    let pontos = [(3.0, 17.0), (8.0, 12.0), (12.0, 16.0), (15.0, 13.0), (21.0, 19.0)];
    for par in pontos.windows(2) {
        c.draw_line((par[0].0 * k, par[0].1 * k), (par[1].0 * k, par[1].1 * k), &p);
    }
    c.draw_circle((9.0 * k, 9.0 * k), 1.5 * k, &p);
}
