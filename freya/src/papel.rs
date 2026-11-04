// A folha impressa: sempre papel branco e tinta preta, nos dois temas. Desenha os objetos do modelo
// e é usada pelo Design e pela Prévia.
use freya::engine::prelude::{Color as SkColor, Paint, PaintStyle};
use freya::prelude::*;
use ofr_nucleo::model::{HAlign, Obj, ObjKind, ShapeKind, VAlign};

use crate::comum::texto;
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

pub fn sombra_folha() -> Shadow {
    Shadow::new().y(2.0).blur(16.0).color((0, 0, 0, if t().escuro { 0.6 } else { 0.18 }))
}

/// "#rrggbb" → cor.
pub fn cor_hex(s: &str) -> Option<Cor> {
    let h = s.strip_prefix('#')?;
    if h.len() != 6 {
        return None;
    }
    let v = u32::from_str_radix(h, 16).ok()?;
    Some(((v >> 16) as u8, (v >> 8) as u8, v as u8))
}

/// Fontes do Windows nos equivalentes métricos livres.
pub fn familia(nome: &str) -> String {
    match nome.to_ascii_lowercase().as_str() {
        "arial" | "helvetica" | "tahoma" | "verdana" | "segoe ui" | "ms sans serif" => "Liberation Sans".into(),
        "times new roman" | "times" => "Liberation Serif".into(),
        "courier new" | "courier" => "Liberation Mono".into(),
        _ => nome.to_string(),
    }
}

pub fn rotulo_tipo(k: ObjKind) -> &'static str {
    match k {
        ObjKind::Memo => "Texto",
        ObjKind::SysMemo => "Texto do sistema",
        ObjKind::Line => "Linha",
        ObjKind::Shape => "Forma",
        ObjKind::Picture => "Imagem",
        ObjKind::CheckBox => "Caixa de seleção",
        ObjKind::Barcode => "Código de barras",
        ObjKind::Gradient => "Gradiente",
        ObjKind::Rich => "Rich text",
        ObjKind::SubReport => "Sub-relatório",
        ObjKind::CrossTab => "Tabela cruzada",
        ObjKind::Raw => "Objeto do FastReport",
    }
}

/// Um objeto na folha, posicionado na banda, com `txt` no lugar do texto do modelo
/// (a prévia passa o valor). `vaga` desenha a vaga de imagem/objeto não desenhável.
pub fn objeto(o: &Obj, txt: String, vaga: bool) -> Rect {
    let (w, h) = (o.width as f32, o.height as f32);
    let mut r = rect()
        .position(Position::new_absolute().left(o.left as f32).top(o.top as f32))
        .width(Size::px(w.max(1.0)))
        .height(Size::px(h.max(1.0)));
    if !o.visible {
        r = r.opacity(0.45);
    }
    let borda = |r: Rect| {
        let l = o.border.lines;
        if !(l.left || l.right || l.top || l.bottom) {
            return r;
        }
        let bw = o.border.width.max(0.5) as f32;
        let b = |on: bool| if on { bw } else { 0.0 };
        let cor = cor_hex(&o.border.color).unwrap_or(TINTA);
        r.border(Border::new().fill(cor).width(BorderWidth { top: b(l.top), right: b(l.right), bottom: b(l.bottom), left: b(l.left) }).alignment(BorderAlignment::Inner))
    };
    let fundo = |r: Rect| match o.fill.as_deref().and_then(cor_hex) {
        Some(c) => r.background(c),
        None => r,
    };
    match o.kind {
        ObjKind::Memo | ObjKind::SysMemo => {
            let alinh = match o.align {
                HAlign::Right => TextAlign::Right,
                HAlign::Center => TextAlign::Center,
                HAlign::Justify => TextAlign::Justify,
                HAlign::Left => TextAlign::Left,
            };
            let mut l = label()
                .text(txt)
                .width(Size::fill())
                .font_family(familia(&o.font.name))
                .font_size((o.font.size * 96.0 / 72.0) as f32)
                .color(cor_hex(&o.font.color).unwrap_or(TINTA))
                .text_align(alinh);
            if !o.word_wrap {
                l = l.max_lines(1);
            }
            if o.font.bold {
                l = l.font_weight(FontWeight::BOLD);
            }
            if o.font.italic {
                l = l.font_slant(FontSlant::Italic);
            }
            let gx = o.gap_x.unwrap_or(2.0) as f32;
            let gy = o.gap_y.unwrap_or(1.0) as f32;
            let va = match o.valign {
                VAlign::Top => Alignment::Start,
                VAlign::Center => Alignment::Center,
                VAlign::Bottom => Alignment::End,
            };
            borda(fundo(r.padding(Gaps::new(gy, gx, gy, gx)).main_align(va).overflow(Overflow::Clip).child(l)))
        }
        ObjKind::Line => {
            let cor = cor_hex(&o.border.color).unwrap_or(TINTA);
            let bw = o.border.width.max(1.0) as f32;
            if o.diagonal {
                let (dw, dh) = (w, h);
                r.child(
                    canvas(RenderCallback::new(move |ctx: &mut CanvasContext| {
                        let mut p = Paint::default();
                        p.set_anti_alias(true);
                        p.set_style(PaintStyle::Stroke);
                        p.set_stroke_width(bw);
                        p.set_color(SkColor::from_rgb(cor.0, cor.1, cor.2));
                        ctx.canvas.draw_line((0.0, 0.0), (dw, dh), &p);
                    }))
                    .width(Size::fill())
                    .height(Size::fill()),
                )
            } else if h.abs() < 0.5 {
                r.height(Size::px(bw)).background(cor)
            } else {
                r.width(Size::px(bw)).background(cor)
            }
        }
        ObjKind::Shape => {
            let cor = cor_hex(&o.border.color).unwrap_or(TINTA);
            let raio = match o.shape {
                ShapeKind::Ellipse => w.min(h) / 2.0,
                ShapeKind::RoundRectangle => 8.0,
                _ => 0.0,
            };
            fundo(r.corner_radius(raio).border(Border::new().fill(cor).width(o.border.width.max(1.0) as f32).alignment(BorderAlignment::Inner)))
        }
        ObjKind::CheckBox => r.main_align(Alignment::Center).cross_align(Alignment::Center).child(
            rect()
                .width(Size::px(w.min(h) - 4.0))
                .height(Size::px(w.min(h) - 4.0))
                .border(Border::new().fill(TINTA).width(1.0).alignment(BorderAlignment::Inner))
                .main_align(Alignment::Center)
                .cross_align(Alignment::Center)
                .child(texto(if o.checked { "✓" } else { "" }).color(TINTA).font_size(h * 0.6)),
        ),
        ObjKind::Gradient => {
            let a = o.fill.as_deref().and_then(cor_hex).unwrap_or(PAPEL);
            let b = o.end_color.as_deref().and_then(cor_hex).unwrap_or(PAPEL);
            r.background(LinearGradient::new().angle(90.0).stop((a, 0.0)).stop((b, 100.0)))
        }
        _ if vaga => {
            let mut v = r.background(P_VAGA).main_align(Alignment::Center).cross_align(Alignment::Center).spacing(2.0).overflow(Overflow::Clip);
            if o.kind == ObjKind::Picture && h >= 40.0 {
                v = v.child(canvas(RenderCallback::new(regua::icone_imagem)).width(Size::px(22.0)).height(Size::px(22.0)));
            }
            v = v.child(texto(rotulo_tipo(o.kind)).color(P_APAGADO).font_size(11.0));
            let det = match (&o.dataset, &o.field) {
                (Some(d), Some(f)) => format!("{d}.{f}"),
                _ if !txt.is_empty() && o.kind != ObjKind::Rich => txt,
                _ => String::new(),
            };
            if !det.is_empty() && h >= 30.0 {
                v = v.child(texto(det).color(P_APAGADO).font_size(10.0).font_family(MONO));
            }
            borda(v)
        }
        _ => borda(r),
    }
}
