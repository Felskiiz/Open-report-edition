//! Importação de um .fr3 (XML do FastReport VCL) para o modelo do designer.
//! É o inverso de `fr3::to_fr3`: números com vírgula ou ponto, cores BGR decimais,
//! fontes em Height negativo, PropData em hex (stream TWriter do Delphi).

use crate::model::*;
use crate::sql::detect_fields;
use roxmltree::{Document, Node};
use std::collections::BTreeMap;

type N<'a, 'b> = Node<'a, 'b>;

/// Bytes do arquivo para texto: UTF-16 com BOM, UTF-8 (com ou sem BOM) ou Latin-1.
pub fn decode_bytes(b: &[u8]) -> String {
    if b.starts_with(&[0xff, 0xfe]) || b.starts_with(&[0xfe, 0xff]) {
        let le = b[0] == 0xff;
        let u: Vec<u16> = b[2..]
            .chunks_exact(2)
            .map(|c| {
                if le {
                    u16::from_le_bytes([c[0], c[1]])
                } else {
                    u16::from_be_bytes([c[0], c[1]])
                }
            })
            .collect();
        return String::from_utf16_lossy(&u);
    }
    bytes_str(b.strip_prefix(&[0xef, 0xbb, 0xbf]).unwrap_or(b))
}

fn bytes_str(b: &[u8]) -> String {
    match std::str::from_utf8(b) {
        Ok(s) => s.into(),
        Err(_) => b.iter().map(|&c| c as char).collect(),
    }
}

/// Importa o fr3 e lista os avisos (objetos pulados etc.) em `eprintln!`.
pub fn from_fr3(xml: &str) -> Result<Report, String> {
    let (r, avisos) = from_fr3_avisos(xml)?;
    for a in &avisos {
        eprintln!("aviso: {a}");
    }
    Ok(r)
}

#[derive(Default)]
struct Ctx<'a> {
    /// Texto-fonte já sem BOM: os `range()` do roxmltree apontam para ele.
    src: &'a str,
    warns: Vec<String>,
    /// Nome do componente → nome de usuário (DataSet= → DataSetName=).
    alias: BTreeMap<String, String>,
    /// Datasets referenciados e os campos vistos nas expressões.
    used: Vec<(String, Vec<String>)>,
    /// Fonte da página atual: herdada pelo memo sem Font.* nem ParentFont="False".
    page_font: Font,
}

impl Ctx<'_> {
    fn warn(&mut self, s: String) {
        self.warns.push(s);
    }

    fn ds(&mut self, name: &str) {
        if !self.used.iter().any(|(n, _)| n == name) {
            self.used.push((name.into(), vec![]));
        }
    }

    fn field(&mut self, ds: &str, f: &str) {
        self.ds(ds);
        let e = self.used.iter_mut().find(|(n, _)| n == ds).unwrap();
        if !e.1.iter().any(|x| x == f) {
            e.1.push(f.into());
        }
    }

    /// Acha `Dataset."Campo"` num texto ou expressão.
    fn scan(&mut self, s: &str) {
        let mut rest = s;
        while let Some(i) = rest.find(".\"") {
            let name: String = {
                let mut v: Vec<char> = rest[..i]
                    .chars()
                    .rev()
                    .take_while(|c| c.is_alphanumeric() || *c == '_')
                    .collect();
                v.reverse();
                v.into_iter().collect()
            };
            let after = &rest[i + 2..];
            let Some(j) = after.find('"') else { break };
            if !name.is_empty() && !name.starts_with(|c: char| c.is_ascii_digit()) && j > 0 {
                self.field(&name, &after[..j]);
            }
            rest = &after[j + 1..];
        }
    }

    /// Nome do dataset de um objeto ou banda: DataSetName, senão DataSet resolvido.
    fn dataset_of(&mut self, n: N) -> Option<String> {
        let by = |k| n.attribute(k).filter(|v| !v.is_empty());
        let name = by("DataSetName").or_else(|| by("DataSet"))?;
        let name = self.alias.get(name).cloned().unwrap_or_else(|| name.into());
        self.ds(&name);
        Some(name)
    }
}

fn s(n: N, k: &str) -> String {
    n.attribute(k).unwrap_or("").to_string()
}

fn nl(s: &str) -> String {
    s.replace("\r\n", "\n").replace('\r', "\n")
}

fn num(n: N, k: &str) -> Option<f64> {
    n.attribute(k)?.trim().replace(',', ".").parse().ok()
}

fn flag(n: N, k: &str, default: bool) -> bool {
    n.attribute(k)
        .map_or(default, |v| v.eq_ignore_ascii_case("true"))
}

/// Atributos de `n` fora de `mapped` (e dos eventos `OnXxx` preenchidos, se `ev`),
/// na ordem do arquivo.
fn extra(n: N, mapped: &[&str], ev: bool) -> Vec<(String, String)> {
    n.attributes()
        .filter(|a| {
            let is_ev = a
                .name()
                .strip_prefix("On")
                .is_some_and(|r| r.starts_with(|c: char| c.is_ascii_uppercase()))
                && !a.value().is_empty();
            !mapped
                .iter()
                .any(|m| a.name() == *m || (m.ends_with('.') && a.name().starts_with(m)))
                && !(ev && is_ev)
        })
        .map(|a| (a.name().to_string(), a.value().to_string()))
        .collect()
}

/// View desconhecida guardada como veio no arquivo.
fn raw_obj(n: N, src: &str) -> Obj {
    let mut o = blank();
    o.kind = ObjKind::Raw;
    o.name = s(n, "Name");
    o.left = num(n, "Left").unwrap_or(0.0);
    o.top = num(n, "Top").unwrap_or(0.0);
    o.width = num(n, "Width").unwrap_or(0.0);
    o.height = num(n, "Height").unwrap_or(0.0);
    o.raw_xml = src[n.range()].to_string();
    o
}

/// Atributos que `object()` lê para campos do modelo (o resto vai para `Obj.extra`).
const OBJ_MAPPED: &[&str] = &[
    "Name",
    "Left",
    "Top",
    "Width",
    "Height",
    "TagStr",
    "Visible",
    "DataField",
    "DataSet",
    "DataSetName",
    "Text",
    "Memo.Text",
    "Font.Name",
    "Font.Height",
    "Font.Style",
    "Font.Color",
    "HAlign",
    "VAlign",
    "WordWrap",
    "StretchMode",
    "Fill.BackColor",
    "Color",
    "Frame.Typ",
    "Frame.Width",
    "Frame.Color",
    "Frame.Style",
    "Frame.DropShadow",
    "Frame.ShadowWidth",
    "DisplayFormat.Kind",
    "DisplayFormat.FormatStr",
    "Highlight.",
    "Rotation",
    "LineSpacing",
    "CharSpacing",
    "ParagraphGap",
    "AllowHTMLTags",
    "AutoWidth",
    "GapX",
    "GapY",
    "Hyperlink.Kind",
    "Hyperlink.Expression",
    "Hyperlink.Value",
    "Style",
    "HideZeros",
    "SuppressRepeated",
    "Clipped",
    "ArrowStart",
    "ArrowEnd",
    "Diagonal",
    "Shape",
    "Picture.PropData",
    "Stretched",
    "KeepAspectRatio",
    "Center",
    "ShowText",
    "BarType",
    "Expression",
    "Checked",
    "CheckStyle",
    "BeginColor",
    "EndColor",
    "PropData",
    "Page",
    "RowFields.Text",
    "ColumnFields.Text",
    "CellFields.Text",
];

/// Idem para `band()`.
const BAND_MAPPED: &[&str] = &[
    "Name",
    "Height",
    "Top",
    "Left",
    "Width",
    "DataSet",
    "DataSetName",
    "RowCount",
    "Condition",
    "Child",
    "StartNewPage",
    "Stretched",
    "Columns",
    "ColumnWidth",
    "ColumnGap",
    "Filter",
    "AllowSplit",
    "KeepTogether",
    "KeepHeader",
    "ReprintOnNewPage",
    "PrintOnFirstPage",
    "PrintOnLastPage",
    "Visible",
];

fn lines(n: N, k: &str) -> Vec<String> {
    match n.attribute(k) {
        Some(v) if !v.trim().is_empty() => nl(v).split('\n').map(String::from).collect(),
        _ => vec![],
    }
}

/// Inteiro BGR do Delphi (ou nome clXxx) para "#rrggbb"; clNone e cores de sistema viram None.
fn color(v: &str) -> Option<String> {
    let n: i64 = match v.trim() {
        "clBlack" => 0,
        "clWhite" => 0xffffff,
        "clRed" => 0xff,
        "clGreen" => 0x8000,
        "clBlue" => 0xff0000,
        "clYellow" => 0xffff,
        "clSilver" => 0xc0c0c0,
        "clGray" => 0x808080,
        t => t.parse().ok()?,
    };
    if !(0..=0xffffff).contains(&n) {
        return None;
    }
    Some(format!(
        "#{:02x}{:02x}{:02x}",
        n & 0xff,
        (n >> 8) & 0xff,
        (n >> 16) & 0xff
    ))
}

fn color_at(n: N, k: &str) -> Option<String> {
    n.attribute(k).and_then(color)
}

fn fill(n: N) -> Option<String> {
    color_at(n, "Fill.BackColor").or_else(|| color_at(n, "Color"))
}

/// Font.Height negativo (px a 96 dpi) para pontos, arredondando ruído de 0,25.
fn points(h: f64) -> f64 {
    let v = h.abs() * 72.0 / 96.0;
    let i = v.round();
    if (v - i).abs() <= 0.25 {
        i
    } else {
        (v * 2.0).round() / 2.0
    }
}

fn font(n: N, p: &str) -> Font {
    let k = |x: &str| format!("{p}Font.{x}");
    let mut f = Font::default();
    if let Some(v) = n.attribute(k("Name").as_str()).filter(|v| !v.is_empty()) {
        f.name = v.into();
    }
    if let Some(h) = num(n, &k("Height")).filter(|h| *h != 0.0) {
        f.size = points(h);
    }
    let st = num(n, &k("Style")).unwrap_or(0.0) as u32;
    (f.bold, f.italic, f.underline, f.strike) =
        (st & 1 != 0, st & 2 != 0, st & 4 != 0, st & 8 != 0);
    if let Some(c) = color_at(n, &k("Color")) {
        f.color = c;
    }
    f
}

fn border(n: N, with_lines: bool) -> Border {
    let mut b = Border::default();
    if with_lines {
        let t = num(n, "Frame.Typ").unwrap_or(0.0) as u32;
        b.lines = Lines {
            left: t & 1 != 0,
            right: t & 2 != 0,
            top: t & 4 != 0,
            bottom: t & 8 != 0,
        };
    }
    if let Some(w) = num(n, "Frame.Width") {
        b.width = w;
    }
    if let Some(c) = color_at(n, "Frame.Color") {
        b.color = c;
    }
    b.style = match n.attribute("Frame.Style") {
        Some("fsDash") => BorderStyle::Dash,
        Some("fsDot") => BorderStyle::Dot,
        Some("fsDashDot") => BorderStyle::DashDot,
        Some("fsDashDotDot") => BorderStyle::DashDotDot,
        Some("fsDouble") => BorderStyle::Double,
        _ => BorderStyle::Solid,
    };
    b
}

/// Atributos `OnXxx="Procedure"` viram o mapa de eventos.
fn events(n: N) -> Events {
    n.attributes()
        .filter(|a| {
            a.name()
                .strip_prefix("On")
                .is_some_and(|r| r.starts_with(|c: char| c.is_ascii_uppercase()))
                && !a.value().is_empty()
        })
        .map(|a| (a.name().to_string(), a.value().to_string()))
        .collect()
}

// --- PropData (hex do stream TWriter) ---

fn hex(s: &str) -> Vec<u8> {
    let b = s.as_bytes();
    b.chunks_exact(2)
        .filter_map(|c| u8::from_str_radix(std::str::from_utf8(c).ok()?, 16).ok())
        .collect()
}

fn find(h: &[u8], n: &[u8]) -> Option<usize> {
    h.windows(n.len()).position(|w| w == n)
}

/// Strings de lista no formato ` Chave="valor" ...` (vaString 06, vaLString 0C, vaUTF8String 14, 16).
fn prop_strings(b: &[u8]) -> Vec<String> {
    let mut v = vec![];
    let mut i = 0;
    while i + 2 < b.len() {
        let (len, off) = match b[i] {
            0x06 => (b[i + 1] as usize, 2),
            0x0c | 0x14 | 0x16 if i + 5 <= b.len() => (
                u32::from_le_bytes([b[i + 1], b[i + 2], b[i + 3], b[i + 4]]) as usize,
                5,
            ),
            _ => {
                i += 1;
                continue;
            }
        };
        if i + off + len <= b.len() {
            let t = bytes_str(&b[i + off..i + off + len]);
            if t.starts_with(' ') && t.contains("=\"") {
                v.push(t);
                i += off + len;
                continue;
            }
        }
        i += 1;
    }
    v
}

fn unent(s: &str) -> String {
    let mut o = String::new();
    let mut rest = s;
    while let Some(i) = rest.find('&') {
        o.push_str(&rest[..i]);
        rest = &rest[i..];
        if let Some(j) = rest.find(';').filter(|&j| j <= 8) {
            let e = &rest[1..j];
            let c = match e {
                "lt" => Some('<'),
                "gt" => Some('>'),
                "amp" => Some('&'),
                "quot" => Some('"'),
                "apos" => Some('\''),
                _ => e
                    .strip_prefix('#')
                    .and_then(|d| match d.strip_prefix('x') {
                        Some(h) => u32::from_str_radix(h, 16).ok(),
                        None => d.parse().ok(),
                    })
                    .and_then(char::from_u32),
            };
            if let Some(c) = c {
                o.push(c);
                rest = &rest[j + 1..];
                continue;
            }
        }
        o.push('&');
        rest = &rest[1..];
    }
    o.push_str(rest);
    o
}

fn pairs(s: &str) -> BTreeMap<String, String> {
    let mut m = BTreeMap::new();
    let mut r = s.trim();
    while let Some(i) = r.find("=\"") {
        let k = r[..i].trim().to_string();
        let rest = &r[i + 2..];
        let Some(j) = rest.find('"') else { break };
        m.insert(k, unent(&rest[..j]));
        r = rest[j + 1..].trim_start();
    }
    m
}

fn base64(b: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut o = String::with_capacity(b.len() * 4 / 3 + 4);
    for c in b.chunks(3) {
        let v = (c[0] as u32) << 16
            | (*c.get(1).unwrap_or(&0) as u32) << 8
            | *c.get(2).unwrap_or(&0) as u32;
        o.push(T[(v >> 18) as usize & 63] as char);
        o.push(T[(v >> 12) as usize & 63] as char);
        o.push(if c.len() > 1 {
            T[(v >> 6) as usize & 63] as char
        } else {
            '='
        });
        o.push(if c.len() > 2 {
            T[v as usize & 63] as char
        } else {
            '='
        });
    }
    o
}

/// PropData de Picture: acha o PNG dentro do stream e devolve o data URL.
fn picture(hexs: &str) -> Option<String> {
    let b = hex(hexs);
    let p = find(&b, &[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])?;
    let end = find(&b[p..], b"IEND").map_or(b.len(), |e| (p + e + 8).min(b.len()));
    Some(format!("data:image/png;base64,{}", base64(&b[p..end])))
}

/// PropData de Rich: `08 "RichEdit" 0A <u32 len> <rtf>`.
fn rich(hexs: &str) -> Option<String> {
    let b = hex(hexs);
    if let Some(p) = find(&b, b"RichEdit").map(|p| p + 8)
        && b.get(p) == Some(&0x0a)
        && p + 5 <= b.len()
    {
        let n = u32::from_le_bytes([b[p + 1], b[p + 2], b[p + 3], b[p + 4]]) as usize;
        return Some(bytes_str(&b[p + 5..(p + 5 + n).min(b.len())]));
    }
    let p = find(&b, b"{\\rtf")?;
    Some(bytes_str(&b[p..]))
}

// --- Objetos ---

fn blank() -> Obj {
    serde_json::from_str(
        r#"{"name":"","kind":"Memo","left":0,"top":0,"width":0,"height":0,"text":""}"#,
    )
    .expect("objeto em branco")
}

fn object(n: N, ctx: &mut Ctx<'_>) -> Option<Obj> {
    let tag = n.tag_name().name();
    let kind = match tag {
        "TfrxMemoView" => ObjKind::Memo,
        "TfrxSysMemoView" => ObjKind::SysMemo,
        "TfrxLineView" => ObjKind::Line,
        "TfrxShapeView" => ObjKind::Shape,
        "TfrxPictureView" => ObjKind::Picture,
        "TfrxCheckBoxView" => ObjKind::CheckBox,
        "TfrxBarCodeView" => ObjKind::Barcode,
        "TfrxGradientView" => ObjKind::Gradient,
        "TfrxRichView" => ObjKind::Rich,
        "TfrxSubreport" => ObjKind::SubReport,
        "TfrxDBCrossView" | "TfrxCrossView" => ObjKind::CrossTab,
        _ if tag.starts_with("Tfrx") => return Some(raw_obj(n, ctx.src)),
        _ => {
            ctx.warn(format!("objeto {tag} não suportado ({})", s(n, "Name")));
            return None;
        }
    };
    let mut o = blank();
    o.kind = kind;
    o.name = s(n, "Name");
    o.left = num(n, "Left").unwrap_or(0.0);
    o.top = num(n, "Top").unwrap_or(0.0);
    o.width = num(n, "Width").unwrap_or(0.0);
    o.height = num(n, "Height").unwrap_or(0.0);
    o.events = events(n);
    o.visible = flag(n, "Visible", true);
    o.tag_str = s(n, "TagStr");
    let bound = |ctx: &mut Ctx| {
        let f = n.attribute("DataField").filter(|f| !f.is_empty())?;
        let d = ctx.dataset_of(n)?;
        ctx.field(&d, f);
        Some((d, f.to_string()))
    };
    match kind {
        ObjKind::Memo | ObjKind::SysMemo => {
            o.text = nl(n
                .attribute("Text")
                .or(n.attribute("Memo.Text"))
                .unwrap_or(""));
            let own = n.attribute("ParentFont") == Some("False")
                || n.attributes().any(|a| a.name().starts_with("Font."));
            o.font = if own { font(n, "") } else { ctx.page_font.clone() };
            o.align = match n.attribute("HAlign") {
                Some("haCenter") => HAlign::Center,
                Some("haRight") => HAlign::Right,
                Some("haBlock") => HAlign::Justify,
                _ => HAlign::Left,
            };
            o.valign = match n.attribute("VAlign") {
                Some("vaCenter") => VAlign::Center,
                Some("vaBottom") => VAlign::Bottom,
                _ => VAlign::Top,
            };
            o.word_wrap = flag(n, "WordWrap", true);
            o.stretch = matches!(
                n.attribute("StretchMode"),
                Some("smActualHeight" | "smMaxHeight")
            );
            o.fill = fill(n);
            o.border = border(n, true);
            let fk = n.attribute("DisplayFormat.Kind");
            let fs = s(n, "DisplayFormat.FormatStr");
            let kind = match fk {
                Some("fkNumeric") => Some(FormatKind::Numeric),
                Some("fkDateTime") => Some(FormatKind::DateTime),
                Some("fkBoolean") => Some(FormatKind::Boolean),
                Some("fkText") if !fs.is_empty() => Some(FormatKind::Text),
                _ => None,
            };
            o.format = kind.map(|kind| DisplayFormat {
                kind,
                format_str: fs,
            });
            if let Some(c) = n.attribute("Highlight.Condition").filter(|c| !c.is_empty()) {
                let hf = font(n, "Highlight.");
                o.highlight = Some(Highlight {
                    condition: c.into(),
                    font_color: hf.color,
                    fill: color_at(n, "Highlight.Color"),
                    bold: hf.bold,
                });
                ctx.scan(c);
            }
            o.rotation = num(n, "Rotation").unwrap_or(0.0) as i32;
            o.line_spacing = num(n, "LineSpacing").unwrap_or(0.0);
            o.char_spacing = num(n, "CharSpacing").unwrap_or(0.0);
            o.paragraph_gap = num(n, "ParagraphGap").unwrap_or(0.0);
            o.allow_html = flag(n, "AllowHTMLTags", false);
            o.auto_width = flag(n, "AutoWidth", false);
            if flag(n, "Frame.DropShadow", false) {
                o.shadow = num(n, "Frame.ShadowWidth").unwrap_or(4.0);
            }
            (o.gap_x, o.gap_y) = (num(n, "GapX"), num(n, "GapY"));
            if n.attribute("Hyperlink.Kind") == Some("hkURL") {
                o.url = n
                    .attribute("Hyperlink.Expression")
                    .or(n.attribute("Hyperlink.Value"))
                    .map(String::from);
            }
            o.style = n
                .attribute("Style")
                .filter(|v| !v.is_empty())
                .map(String::from);
            o.hide_zeros = flag(n, "HideZeros", false);
            o.suppress_repeated = flag(n, "SuppressRepeated", false);
            o.clipped = flag(n, "Clipped", true);
            ctx.scan(&o.text);
            if let Some(u) = o.url.clone() {
                ctx.scan(&u);
            }
        }
        ObjKind::Rich => {
            let rtf = n.attribute("PropData").and_then(rich);
            o.text = rtf.unwrap_or_else(|| s(n, "Text"));
            o.fill = fill(n);
            o.border = border(n, true);
            (o.gap_x, o.gap_y) = (num(n, "GapX"), num(n, "GapY"));
        }
        ObjKind::Line => {
            o.diagonal = flag(n, "Diagonal", false);
            o.arrow_start = flag(n, "ArrowStart", false);
            o.arrow_end = flag(n, "ArrowEnd", false);
            o.border = border(n, false);
        }
        ObjKind::Shape => {
            o.shape = match n.attribute("Shape") {
                Some("skRoundRectangle") => ShapeKind::RoundRectangle,
                Some("skEllipse") => ShapeKind::Ellipse,
                Some("skTriangle") => ShapeKind::Triangle,
                Some("skDiamond") => ShapeKind::Diamond,
                Some("skDiagonal1") => ShapeKind::Diagonal1,
                Some("skDiagonal2") => ShapeKind::Diagonal2,
                _ => ShapeKind::Rectangle,
            };
            o.fill = fill(n);
            o.border = border(n, false);
        }
        ObjKind::Picture => {
            o.fill = fill(n);
            o.border = border(n, true);
            (o.dataset, o.field) = bound(ctx).unzip();
            o.stretched = flag(n, "Stretched", true);
            o.keep_aspect = flag(n, "KeepAspectRatio", true);
            o.center = flag(n, "Center", false);
            let pd = n.attribute("Picture.PropData").filter(|v| !v.is_empty());
            o.image = pd.and_then(picture);
            if pd.is_some() && o.image.is_none() {
                ctx.warn(format!("imagem de {} não é PNG, ignorada", o.name));
            }
        }
        ObjKind::CheckBox => {
            o.checked = flag(n, "Checked", true);
            o.check_style = match n.attribute("CheckStyle") {
                Some("csCross") => CheckStyle::Cross,
                Some("csLineCross") => CheckStyle::LineCross,
                Some("csPlus") => CheckStyle::Plus,
                _ => CheckStyle::Check,
            };
            o.fill = fill(n);
            o.border = border(n, true);
            (o.dataset, o.field) = bound(ctx).unzip();
            if o.field.is_none() {
                o.text = s(n, "Expression");
                ctx.scan(&o.text);
            }
        }
        ObjKind::Barcode => {
            o.bar_type = n.attribute("BarType").unwrap_or("bcCode39").to_string();
            o.text = match n.attribute("Expression").filter(|e| !e.is_empty()) {
                Some(e) => {
                    ctx.scan(e);
                    let e = e
                        .strip_prefix('<')
                        .and_then(|t| t.strip_suffix('>'))
                        .unwrap_or(e);
                    format!("[{e}]")
                }
                None => s(n, "Text"),
            };
            o.border = border(n, true);
            o.show_text = flag(n, "ShowText", true);
        }
        ObjKind::Gradient => {
            o.fill = color_at(n, "BeginColor")
                .or_else(|| color_at(n, "Color"))
                .or(Some("#ffffff".into()));
            o.end_color = color_at(n, "EndColor").or(Some("#ffffff".into()));
            o.gradient = match n.attribute("Style") {
                Some("gsVertical") => GradientStyle::Vertical,
                Some("gsElliptic") => GradientStyle::Elliptic,
                Some("gsRectangle") => GradientStyle::Rectangle,
                Some("gsVertCenter") => GradientStyle::VertCenter,
                Some("gsHorizCenter") => GradientStyle::HorizCenter,
                _ => GradientStyle::Horizontal,
            };
        }
        ObjKind::Raw => {}
        ObjKind::SubReport => o.page = n.attribute("Page").map(String::from),
        ObjKind::CrossTab => {
            o.dataset = ctx.dataset_of(n);
            o.row_fields = lines(n, "RowFields.Text");
            o.column_fields = lines(n, "ColumnFields.Text");
            o.cell_fields = lines(n, "CellFields.Text");
        }
    }
    o.extra = extra(n, OBJ_MAPPED, true);
    lossy(n, &mut o);
    Some(o)
}

/// Atributos mapeados que o modelo não devolve fielmente (cor de sistema/nomeada, smMaxHeight,
/// vínculo a dados que o export não escreve): o valor original vai para `extra`.
fn lossy(n: N, o: &mut Obj) {
    const COLORS: &[&str] = &[
        "Font.Color",
        "Fill.BackColor",
        "Color",
        "Frame.Color",
        "Highlight.Font.Color",
        "Highlight.Color",
        "BeginColor",
        "EndColor",
    ];
    for a in n.attributes() {
        let (k, v) = (a.name(), a.value());
        let keep = if o.kind == ObjKind::Line && k == "Color" {
            v != "0"
        } else if COLORS.contains(&k) {
            v != "536870911" && !v.parse::<i64>().is_ok_and(|x| (0..=0xffffff).contains(&x))
        } else if k == "StretchMode" {
            v == "smMaxHeight"
        } else if matches!(k, "DataField" | "DataSet" | "DataSetName") && !v.is_empty() {
            let bound = matches!(o.kind, ObjKind::Picture | ObjKind::CheckBox);
            let want = match (bound, &o.dataset, &o.field) {
                (true, Some(d), Some(f)) => Some(if k == "DataField" { f } else { d }),
                _ => None,
            };
            want.map(String::as_str) != Some(v)
        } else if k == "Picture.PropData" {
            !v.is_empty() && o.image.is_none()
        } else if k.starts_with("Hyperlink.") {
            o.url.is_none()
        } else if k.starts_with("DisplayFormat.") {
            o.format.is_none()
        } else if k == "Frame.ShadowWidth" {
            o.shadow == 0.0
        } else if k == "Frame.Typ" {
            o.kind == ObjKind::Line && o.diagonal && v != "0"
        } else if o.kind == ObjKind::Barcode {
            k.starts_with("Font.")
                || matches!(k, "HAlign" | "VAlign")
                || (k == "Text" && n.attribute("Expression").is_some_and(|e| !e.is_empty()))
        } else {
            false
        } || (o.kind == ObjKind::Gradient && k == "Color");
        if keep {
            o.extra.push((k.into(), v.into()));
        }
    }
}

// --- Bandas e páginas ---

fn band_kind(tag: &str) -> Option<BandKind> {
    Some(match tag.strip_prefix("Tfrx")? {
        "ReportTitle" => BandKind::ReportTitle,
        "PageHeader" => BandKind::PageHeader,
        "ColumnHeader" => BandKind::ColumnHeader,
        "Header" => BandKind::Header,
        "GroupHeader" => BandKind::GroupHeader,
        "MasterData" => BandKind::MasterData,
        "DetailHeader" => BandKind::DetailHeader,
        "DetailData" => BandKind::DetailData,
        "DetailFooter" => BandKind::DetailFooter,
        "GroupFooter" => BandKind::GroupFooter,
        "Footer" => BandKind::Footer,
        "ReportSummary" => BandKind::ReportSummary,
        "ColumnFooter" => BandKind::ColumnFooter,
        "PageFooter" => BandKind::PageFooter,
        "Overlay" => BandKind::Overlay,
        "Child" => BandKind::Child,
        _ => return None,
    })
}

fn band(n: N, kind: BandKind, ctx: &mut Ctx<'_>) -> Band {
    let mut b: Band = serde_json::from_str(
        r#"{"name":"","kind":"Child","height":0,"dataset":null,"objects":[]}"#,
    )
    .expect("banda em branco");
    b.kind = kind;
    b.name = s(n, "Name");
    b.height = num(n, "Height").unwrap_or(0.0);
    if matches!(kind, BandKind::MasterData | BandKind::DetailData) {
        b.dataset = ctx.dataset_of(n);
    }
    let opt = |k| n.attribute(k).filter(|v| !v.is_empty()).map(String::from);
    if kind == BandKind::GroupHeader {
        b.condition = opt("Condition");
    }
    b.child = opt("Child");
    b.start_new_page = flag(n, "StartNewPage", false);
    b.stretch = flag(n, "Stretched", false);
    b.columns = num(n, "Columns").unwrap_or(0.0) as u32;
    b.column_width = num(n, "ColumnWidth").unwrap_or(0.0);
    b.column_gap = num(n, "ColumnGap").unwrap_or(0.0);
    b.row_count = num(n, "RowCount").unwrap_or(0.0) as u32;
    b.filter = opt("Filter");
    b.allow_split = flag(n, "AllowSplit", false);
    b.keep_together = flag(n, "KeepTogether", false);
    b.keep_header = flag(n, "KeepHeader", false);
    b.reprint_on_new_page = flag(n, "ReprintOnNewPage", false);
    b.print_on_first_page = flag(n, "PrintOnFirstPage", true);
    b.print_on_last_page = flag(n, "PrintOnLastPage", true);
    b.visible = flag(n, "Visible", true);
    b.events = events(n);
    for t in [&b.condition, &b.filter].into_iter().flatten() {
        ctx.scan(t);
    }
    b.objects = n
        .children()
        .filter(|c| c.is_element())
        .filter_map(|c| object(c, ctx))
        .collect();
    b.extra = extra(n, BAND_MAPPED, true);
    if let Some(v) = n.attribute("DataSet")
        && b.dataset.as_deref() != Some(v)
    {
        b.extra.push(("DataSet".into(), v.into()));
    }
    b
}

fn control(n: N) -> Option<Control> {
    let tag = n.tag_name().name();
    if !tag.starts_with("Tfrx") {
        return None;
    }
    let (kind, own): (_, &[&str]) = match tag {
        "TfrxButtonControl" => (ControlKind::Button, &["Caption", "ModalResult"]),
        "TfrxBitBtnControl" => (ControlKind::BitBtn, &["Caption", "ModalResult"]),
        "TfrxLabelControl" => (ControlKind::Label, &["Caption"]),
        "TfrxEditControl" => (ControlKind::Edit, &["Text"]),
        "TfrxCheckBoxControl" => (ControlKind::CheckBox, &["Caption", "Checked"]),
        "TfrxComboBoxControl" => (ControlKind::ComboBox, &["Items.Text", "Text"]),
        "TfrxDateEditControl" => (ControlKind::DateEdit, &[]),
        "TfrxGroupBoxControl" => (ControlKind::GroupBox, &["Caption"]),
        _ => (ControlKind::Custom, &["Caption"]),
    };
    let mut mapped = vec!["Name", "Left", "Top", "Width", "Height"];
    mapped.extend(own);
    let modal_result = match n.attribute("ModalResult") {
        Some("mrOk") => 1,
        Some("mrCancel") => 2,
        Some("mrYes") => 6,
        Some("mrNo") => 7,
        Some(v) => v.trim().parse().unwrap_or(0),
        None => 0,
    };
    Some(Control {
        name: s(n, "Name"),
        kind,
        left: num(n, "Left").unwrap_or(0.0),
        top: num(n, "Top").unwrap_or(0.0),
        width: num(n, "Width").unwrap_or(0.0),
        height: num(n, "Height").unwrap_or(0.0),
        caption: s(n, "Caption"),
        text: nl(&s(n, "Text")),
        modal_result,
        items: lines(n, "Items.Text"),
        checked: flag(n, "Checked", false),
        events: events(n),
        class: if kind == ControlKind::Custom {
            tag.into()
        } else {
            String::new()
        },
        children: n
            .children()
            .filter(|c| c.is_element())
            .filter_map(control)
            .collect(),
        extra: extra(n, &mapped, true),
    })
}

fn page(n: N, i: usize, ctx: &mut Ctx<'_>) -> Page {
    let mut p: Page = serde_json::from_str("{}").expect("página em branco");
    p.name = n
        .attribute("Name")
        .filter(|v| !v.is_empty())
        .map_or(format!("Page{}", i + 1), String::from);
    p.events = events(n);
    if n.tag_name().name() == "TfrxDialogPage" {
        p.kind = PageKind::Dialog;
        p.caption = s(n, "Caption");
        // área interna: ClientWidth/Height, ou Width/Height menos borda (16) e título (39)
        p.width = num(n, "ClientWidth")
            .or_else(|| num(n, "Width").map(|v| v - 16.0))
            .unwrap_or(0.0);
        p.height = num(n, "ClientHeight")
            .or_else(|| num(n, "Height").map(|v| v - 39.0))
            .unwrap_or(0.0);
        p.controls = n
            .children()
            .filter(|c| c.is_element())
            .filter_map(control)
            .collect();
        p.extra = extra(
            n,
            &["Name", "Caption", "Width", "Height", "ClientWidth", "ClientHeight"],
            true,
        );
        return p;
    }
    ctx.page_font = font(n, "");
    let (mut w, mut h) = (
        num(n, "PaperWidth").unwrap_or(210.0),
        num(n, "PaperHeight").unwrap_or(297.0),
    );
    if n.attribute("Orientation") == Some("poLandscape") {
        p.orientation = Orientation::Landscape;
        if w < h {
            (w, h) = (h, w);
        }
    }
    (p.paper_width, p.paper_height) = (w, h);
    p.margins = Margins {
        left: num(n, "LeftMargin").unwrap_or(10.0),
        right: num(n, "RightMargin").unwrap_or(10.0),
        top: num(n, "TopMargin").unwrap_or(10.0),
        bottom: num(n, "BottomMargin").unwrap_or(10.0),
    };
    p.columns = num(n, "Columns").unwrap_or(0.0) as u32;
    p.column_width = num(n, "ColumnWidth").unwrap_or(0.0);
    p.print_on_previous_page = flag(n, "PrintOnPreviousPage", false);
    p.title_before_header = flag(n, "TitleBeforeHeader", false);
    p.mirror_margins = flag(n, "MirrorMargins", false);
    p.extra = extra(
        n,
        &[
            "Name",
            "PaperWidth",
            "PaperHeight",
            "PaperSize",
            "Orientation",
            "LeftMargin",
            "RightMargin",
            "TopMargin",
            "BottomMargin",
            "Columns",
            "ColumnWidth",
            "ColumnPositions.Text",
            "PrintOnPreviousPage",
            "TitleBeforeHeader",
            "MirrorMargins",
            "BackPicture.PropData",
        ],
        true,
    );
    p.background = n
        .attribute("BackPicture.PropData")
        .filter(|v| !v.is_empty())
        .and_then(picture);
    // A ordem das bandas no modelo é pelo Top absoluto da página.
    let mut bands: Vec<(f64, Band)> = vec![];
    for c in n.children().filter(|c| c.is_element()) {
        let tag = c.tag_name().name();
        match band_kind(tag) {
            Some(k) => bands.push((num(c, "Top").unwrap_or(0.0), band(c, k, ctx))),
            // Queries e bancos soltos na página já foram lidos junto do TfrxDataPage.
            None if tag.ends_with("Query")
                || tag.ends_with("Database")
                || !tag.starts_with("Tfrx") => {}
            None => p.raw_objects.push(raw_obj(c, ctx.src)),
        }
    }
    bands.sort_by(|a, b| a.0.total_cmp(&b.0));
    p.bands = bands.into_iter().map(|(_, b)| b).collect();
    // Header cuja próxima banda de dados é DetailData é do detalhe; Footer é do detalhe
    // quando a banda logo acima (fora grupo e Child) é DetailData.
    let data = |b: &Band| matches!(b.kind, BandKind::MasterData | BandKind::DetailData);
    let skip = |b: &Band| {
        matches!(b.kind, BandKind::GroupHeader | BandKind::GroupFooter | BandKind::Child)
    };
    for i in 0..p.bands.len() {
        let detail = match p.bands[i].kind {
            BandKind::Header => p.bands[i + 1..].iter().find(|b| data(b)),
            BandKind::Footer => p.bands[..i]
                .iter()
                .rev()
                .find(|b| !skip(b)),
            _ => continue,
        }
        .is_some_and(|b| b.kind == BandKind::DetailData);
        if detail {
            p.bands[i].kind = match p.bands[i].kind {
                BandKind::Header => BandKind::DetailHeader,
                _ => BandKind::DetailFooter,
            };
        }
    }
    // Footer colado ao MasterData (ordem do VCL) volta para depois do detalhe e do grupo.
    let mut i = 0;
    while i < p.bands.len() {
        let master = p.bands[i].kind == BandKind::Footer
            && p.bands[..i]
                .iter()
                .rev()
                .find(|b| !skip(b))
                .is_some_and(|b| b.kind == BandKind::MasterData);
        let mut j = i + 1;
        while master
            && j < p.bands.len()
            && matches!(
                p.bands[j].kind,
                BandKind::DetailHeader
                    | BandKind::DetailData
                    | BandKind::DetailFooter
                    | BandKind::Child
                    | BandKind::GroupFooter
            )
        {
            j += 1;
        }
        if j > i + 1 {
            let b = p.bands.remove(i);
            p.bands.insert(j - 1, b);
        } else {
            i += 1;
        }
    }
    p
}

// --- Relatório ---

fn conn_kind(tag: &str, suffix: &str) -> Option<Connection> {
    match tag.strip_prefix("Tfrx")?.strip_suffix(suffix)? {
        "FD" => Some(Connection::Fd),
        "ADO" => Some(Connection::Ado),
        "IBX" => Some(Connection::Ibx),
        "DBX" => Some(Connection::Dbx),
        "FIB" => Some(Connection::Fib),
        _ => None,
    }
}

/// Classe de dataset: conexão conhecida, ou (Ado, Some(classe)) para as demais.
fn ds_kind(tag: &str) -> Option<(Connection, Option<String>)> {
    if let Some(c) = conn_kind(tag, "Query") {
        return Some((c, None));
    }
    (tag.starts_with("Tfrx") && (tag.ends_with("Query") || tag.ends_with("Table")))
        .then(|| (Connection::Ado, Some(tag.to_string())))
}

/// Itens (` Chave="valor" ...`) da seção `name` do PropData do TfrxReport: `<len> name 01 (01 06 <len> texto 00)* 00`.
/// A seção vai até o início da próxima (`Datasets`, `Variables`, `Style`) ou o fim do stream.
fn prop_section(b: &[u8], name: &str) -> Vec<String> {
    let key = |n: &str| [&[n.len() as u8][..], n.as_bytes(), &[0x01]].concat();
    let Some(i) = find(b, &key(name)).map(|i| i + name.len() + 2) else {
        return vec![];
    };
    let end = ["Datasets", "Variables", "Style"]
        .iter()
        .filter(|n| **n != name)
        .filter_map(|n| find(&b[i..], &key(n)))
        .min()
        .map_or(b.len(), |e| i + e);
    prop_strings(&b[i..end])
}

fn style(n: N) -> Style {
    let has = |p: &str| n.attributes().any(|a| a.name().starts_with(p));
    Style {
        name: s(n, "Name"),
        font: has("Font.").then(|| font(n, "")),
        border: has("Frame.").then(|| border(n, true)),
        fill: fill(n),
    }
}

/// Importa e devolve também os avisos (objetos, bandas ou datasets pulados).
pub fn from_fr3_avisos(xml: &str) -> Result<(Report, Vec<String>), String> {
    let xml = xml.trim_start_matches('\u{feff}');
    let doc = Document::parse(xml).map_err(|e| format!("XML inválido: {e}"))?;
    let root = doc.root_element();
    if root.tag_name().name() != "TfrxReport" {
        return Err(format!("não é um fr3: raiz <{}>", root.tag_name().name()));
    }
    let mut ctx = Ctx::default();
    ctx.src = xml;
    let name = root
        .attribute("ReportOptions.Name")
        .or(root.attribute("Name"))
        .filter(|v| !v.is_empty())
        .unwrap_or("Relatorio")
        .to_string();

    // Datasets Delphi (TfrxDBDataset) só existem no PropData do TfrxReport.
    let mut declared: Vec<(String, String)> = vec![];
    if let Some(pd) = root.attribute("PropData") {
        for t in prop_strings(&hex(pd)) {
            let m = pairs(&t);
            if let Some(un) = m.get("DataSetName").filter(|v| !v.is_empty()) {
                declared.push((m.get("DataSet").cloned().unwrap_or_default(), un.clone()));
            }
        }
    }
    for it in root
        .children()
        .filter(|c| c.has_tag_name("Datasets"))
        .flat_map(|d| d.children())
    {
        if let Some(un) = it.attribute("DataSetName").filter(|v| !v.is_empty()) {
            declared.push((s(it, "DataSet"), un.into()));
        }
    }
    for (comp, un) in &declared {
        if !comp.is_empty() {
            ctx.alias.insert(comp.clone(), un.clone());
        }
    }

    // Bancos e queries (TfrxDataPage).
    let mut connections = vec![];
    let mut queries: Vec<(Dataset, Vec<String>)> = vec![];
    for n in root.descendants().filter(|n| n.is_element()) {
        let tag = n.tag_name().name();
        if let Some(kind) = conn_kind(tag, "Database") {
            let dbn = if kind == Connection::Dbx {
                "ConnectionName"
            } else {
                "DatabaseName"
            };
            let dn = n
                .attribute(dbn)
                .or(n.attribute("ConnectionString"))
                .unwrap_or("");
            connections.push(DbConnection {
                name: s(n, "Name"),
                kind,
                database_name: dn.into(),
                login_prompt: flag(n, "LoginPrompt", true),
                params: lines(n, "Params.Text"),
                extra: extra(
                    n,
                    &[
                        "Name",
                        dbn,
                        "LoginPrompt",
                        "Params.Text",
                        "PropData",
                        if n.attribute(dbn).is_some() {
                            ""
                        } else {
                            "ConnectionString"
                        },
                    ],
                    false,
                ),
            });
        } else if let Some((connection, component)) = ds_kind(tag) {
            let comp = s(n, "Name");
            let name = n
                .attribute("UserName")
                .filter(|v| !v.is_empty())
                .map_or(comp.clone(), String::from);
            ctx.alias.insert(comp, name.clone());
            let el = n
                .children()
                .find(|c| c.is_element() && c.tag_name().name() == "Parameters");
            let params_as_element = el.is_some();
            let params = match el {
                Some(p) => p
                    .children()
                    .filter(|c| c.is_element() && c.tag_name().name() == "item")
                    .map(|c| {
                        let a = |k: &str| c.attribute(k).map(String::from);
                        [
                            ("Name", a("Name")),
                            ("DataType", a("DataType")),
                            ("Expression", a("Expression")),
                        ]
                        .into_iter()
                        .filter_map(|(k, v)| v.map(|v| (k.to_string(), v)))
                        .collect::<std::collections::BTreeMap<_, _>>()
                    })
                    .collect::<Vec<_>>(),
                None => n
                    .attribute("PropData")
                    .map(|pd| prop_strings(&hex(pd)))
                    .unwrap_or_default()
                    .iter()
                    .map(|t| pairs(t))
                    .collect(),
            }
            .into_iter()
            .filter(|m| m.contains_key("Name"))
            .map(|m| Param {
                name: m["Name"].clone(),
                data_type: m
                    .get("DataType")
                    .cloned()
                    .unwrap_or_else(|| "ftString".into()),
                expression: m.get("Expression").cloned().unwrap_or_default(),
            })
            .collect();
            let sql = nl(&s(n, "SQL.Text"));
            let opt = |k| n.attribute(k).filter(|v| !v.is_empty()).map(String::from);
            let fields = detect_fields(&sql);
            queries.push((
                Dataset {
                    name,
                    connection,
                    sql,
                    fields,
                    database: opt("Database"),
                    params,
                    params_as_element,
                    master: opt("Master"),
                    component,
                    extra: extra(
                        n,
                        &[
                            "Name", "UserName", "SQL.Text", "Database", "Master", "PropData",
                        ],
                        false,
                    ),
                },
                vec![],
            ));
        } else if tag.ends_with("Query") || tag.ends_with("Database") || tag.ends_with("Table") {
            ctx.warn(format!(
                "componente de dados {tag} não suportado ({})",
                s(n, "Name")
            ));
        }
    }
    for (_, un) in &declared {
        ctx.ds(un);
    }

    let mut r = Report {
        name,
        connections,
        datasets: vec![],
        pages: vec![],
        page: None,
        variables: vec![],
        script: String::new(),
        styles: vec![],
        description: nl(&s(root, "ReportOptions.Description.Text")),
        author: s(root, "ReportOptions.Author"),
        events: events(root),
        parent: root
            .attribute("ParentReport")
            .filter(|p| !p.is_empty())
            .map(String::from),
        inherited: vec![],
        extra: extra(
            root,
            &[
                "ParentReport",
                "ReportOptions.Name",
                "ReportOptions.Description.Text",
                "ReportOptions.Author",
                "ReportOptions.CreateDate",
                "ReportOptions.LastChange",
                "ScriptText.Text",
                "PropData",
            ],
            true,
        ),
    };
    let script = nl(&s(root, "ScriptText.Text"));
    if script.split_whitespace().collect::<String>() != "beginend." {
        r.script = script;
    }
    if let Some(l) = root
        .attribute("ScriptLanguage")
        .filter(|l| *l != "PascalScript")
    {
        ctx.warn(format!("script em {l} mantido sem tradução"));
    }
    for n in root
        .children()
        .filter(|c| c.has_tag_name("Variables"))
        .flat_map(|v| v.children())
    {
        if let (Some(name), Some(value)) = (n.attribute("Name"), n.attribute("Value")) {
            r.variables.push(Variable {
                name: name.trim().into(),
                value: nl(value),
            });
        }
    }
    for n in root
        .children()
        .filter(|c| c.has_tag_name("Styles"))
        .flat_map(|v| v.children())
    {
        if n.has_tag_name("item") {
            r.styles.push(style(n));
        }
    }
    // Relatórios gravados com PropData guardam Variables e Style dentro dele; o XML tem prioridade.
    if let Some(pd) = root.attribute("PropData").map(hex) {
        if r.variables.is_empty() {
            for t in prop_section(&pd, "Variables") {
                let m = pairs(&t);
                // Nome com espaço na frente é categoria (o XML também a descarta); sem Value, a variável é vazia.
                if let Some(name) = m.get("Name").filter(|n| !n.starts_with(' ')) {
                    r.variables.push(Variable {
                        name: name.clone(),
                        value: nl(m.get("Value").map_or("", |v| v.as_str())),
                    });
                }
            }
        }
        if r.styles.is_empty() {
            for t in prop_section(&pd, "Style") {
                if let Ok(d) = Document::parse(&format!("<item{t}/>")) {
                    r.styles.push(style(d.root_element()));
                }
            }
        }
    }
    let mut i = 0;
    for n in root
        .children()
        .filter(|c| matches!(c.tag_name().name(), "TfrxReportPage" | "TfrxDialogPage"))
    {
        r.pages.push(page(n, i, &mut ctx));
        i += 1;
    }

    // Campos usados nas expressões completam os datasets (e criam os sem query).
    for (d, _) in queries.iter_mut() {
        if let Some((_, f)) = ctx.used.iter().find(|(n, _)| *n == d.name) {
            for x in f {
                if !d.fields.iter().any(|y| y.eq_ignore_ascii_case(x)) {
                    d.fields.push(x.clone());
                }
            }
        }
    }
    r.datasets = queries.into_iter().map(|(d, _)| d).collect();
    for (name, fields) in &ctx.used {
        if !r.datasets.iter().any(|d| d.name == *name) {
            r.datasets.push(Dataset {
                name: name.clone(),
                connection: Connection::Ado,
                sql: String::new(),
                fields: fields.clone(),
                database: None,
                params: vec![],
                params_as_element: false,
                master: None,
                component: None,
                extra: vec![],
            });
        }
    }
    Ok((r, ctx.warns))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn raiz(corpo: &str) -> String {
        format!(
            "<?xml version=\"1.0\" encoding=\"utf-8\" standalone=\"no\"?>\r\n<TfrxReport Version=\"6.1\" ReportOptions.Name=\"Teste\">{corpo}</TfrxReport>"
        )
    }

    fn importa(corpo: &str) -> (Report, Vec<String>) {
        from_fr3_avisos(&raiz(corpo)).unwrap()
    }

    fn to_hex(b: &[u8]) -> String {
        b.iter().map(|x| format!("{x:02X}")).collect()
    }

    #[test]
    fn nao_e_fr3() {
        assert!(from_fr3_avisos("<foo/>").is_err());
        assert!(from_fr3_avisos("lixo").is_err());
    }

    #[test]
    fn numeros_cores_e_pontos() {
        assert_eq!(color("255").as_deref(), Some("#ff0000"));
        assert_eq!(color("16711680").as_deref(), Some("#0000ff"));
        assert_eq!(color("536870911"), None);
        assert_eq!(color("-16777208"), None);
        assert_eq!(points(-13.0), 10.0);
        assert_eq!(points(-11.0), 8.0);
        assert_eq!(points(-14.0), 10.5);
        assert_eq!(unent("a&#60;b&#34;&#13;&#10;&amp;"), "a<b\"\r\n&");
    }

    #[test]
    fn banda_ordenada_por_top_e_flags() {
        let (r, avisos) = importa(
            r#"<TfrxReportPage Name="P1" PaperWidth="210" PaperHeight="297" LeftMargin="5,08">
<TfrxPageFooter Name="Rodape" Height="20" Top="500"/>
<TfrxMasterData Name="Dados" Height="30,5" Top="100" DataSetName="Q1" RowCount="0" KeepTogether="True" AllowSplit="True" Columns="2" ColumnWidth="300" ColumnGap="10" Filter="[Q1.&#34;A&#34;] &#62; 1" PrintOnFirstPage="False" OnBeforePrint="Dados1OnBeforePrint">
<TfrxMemoView Name="M1" Left="1,5" Top="2" Width="100" Height="20" Text="[Q1.&#34;A&#34;]"/>
</TfrxMasterData>
<TfrxReportTitle Name="Titulo" Height="40" Top="18,89765"/>
<TfrxChartView Name="Graf" Left="0" Top="0" Width="10" Height="10"/>
</TfrxReportPage>"#,
        );
        let p = &r.pages[0];
        let nomes: Vec<_> = p.bands.iter().map(|b| b.name.as_str()).collect();
        assert_eq!(nomes, ["Titulo", "Dados", "Rodape"]);
        assert_eq!(p.bands[0].kind, BandKind::ReportTitle);
        let d = &p.bands[1];
        assert_eq!(d.dataset.as_deref(), Some("Q1"));
        assert_eq!(d.height, 30.5);
        assert!(d.keep_together && d.allow_split && !d.print_on_first_page);
        assert_eq!((d.columns, d.column_width, d.column_gap), (2, 300.0, 10.0));
        assert_eq!(d.filter.as_deref(), Some("[Q1.\"A\"] > 1"));
        assert_eq!(d.events["OnBeforePrint"], "Dados1OnBeforePrint");
        assert_eq!(d.objects[0].left, 1.5);
        assert_eq!(p.margins.left, 5.08);
        // dataset sem query nasce vazio com o campo das expressões
        let ds = &r.datasets[0];
        assert_eq!(
            (ds.name.as_str(), ds.connection, ds.sql.as_str()),
            ("Q1", Connection::Ado, "")
        );
        assert_eq!(ds.fields, ["A"]);
        assert!(avisos.is_empty());
        assert_eq!(r.pages[0].raw_objects.len(), 1);
        assert_eq!(r.pages[0].raw_objects[0].name, "Graf");
    }

    #[test]
    fn memo_com_frame_fonte_e_cor() {
        let (r, _) = importa(
            r#"<TfrxReportPage Name="P1"><TfrxPageHeader Name="H" Height="30" Top="0">
<TfrxMemoView Name="M" Left="0" Top="0" Width="100" Height="20" Color="65280" DisplayFormat.FormatStr="%2.2n" DisplayFormat.Kind="fkNumeric" Font.Charset="1" Font.Color="255" Font.Height="-16" Font.Name="Courier New" Font.Style="15" Frame.Color="16711680" Frame.Style="fsDash" Frame.Typ="13" Frame.Width="2" HAlign="haBlock" VAlign="vaCenter" WordWrap="False" StretchMode="smActualHeight" Rotation="90" Text="Linha1&#13;&#10;Linha2" Highlight.Condition="&#60;Q.&#34;V&#34;&#62; &#60; 0" Highlight.Font.Color="255" Highlight.Font.Style="1" Highlight.Color="8421504" Hyperlink.Kind="hkURL" Hyperlink.Expression="'http://x'"/>
</TfrxPageHeader></TfrxReportPage>"#,
        );
        let o = &r.pages[0].bands[0].objects[0];
        assert_eq!(o.kind, ObjKind::Memo);
        assert_eq!(o.text, "Linha1\nLinha2");
        assert_eq!(o.fill.as_deref(), Some("#00ff00"));
        let f = &o.font;
        assert_eq!(
            (f.name.as_str(), f.size, f.color.as_str()),
            ("Courier New", 12.0, "#ff0000")
        );
        assert!(f.bold && f.italic && f.underline && f.strike);
        let b = &o.border;
        assert_eq!(
            (b.lines.left, b.lines.right, b.lines.top, b.lines.bottom),
            (true, false, true, true)
        );
        assert_eq!(
            (b.width, b.color.as_str(), b.style),
            (2.0, "#0000ff", BorderStyle::Dash)
        );
        assert_eq!((o.align, o.valign), (HAlign::Justify, VAlign::Center));
        assert!(!o.word_wrap && o.stretch);
        assert_eq!(o.rotation, 90);
        let fm = o.format.as_ref().unwrap();
        assert_eq!(
            (fm.kind, fm.format_str.as_str()),
            (FormatKind::Numeric, "%2.2n")
        );
        let h = o.highlight.as_ref().unwrap();
        assert_eq!(h.condition, "<Q.\"V\"> < 0");
        assert!(h.bold);
        assert_eq!(
            (h.font_color.as_str(), h.fill.as_deref()),
            ("#ff0000", Some("#808080"))
        );
        assert_eq!(o.url.as_deref(), Some("'http://x'"));
    }

    #[test]
    fn query_com_sql_banco_e_parametros() {
        let mut pd = vec![5];
        pd.extend(b"pLeft");
        pd.extend([2, 0x5c, 4]);
        pd.extend(b"pTop");
        pd.extend([2, 0x4c, 0x0a, 10]);
        pd.extend(b"Parameters");
        pd.push(1);
        let item =
            " Name=\"ClinID\" DataType=\"ftInteger\" Expression=\"&#60;Mestre.&#34;ID&#34;&#62;\"";
        pd.extend([1, 6, item.len() as u8]);
        pd.extend(item.bytes());
        pd.extend([0, 0]);
        let (r, avisos) = importa(&format!(
            r#"<TfrxDataPage Name="Data">
<TfrxADODatabase Name="Banco" LoginPrompt="False" DatabaseName="Provider=SQLOLEDB" Params.Text="a=1&#13;&#10;b=2"/>
<TfrxADOQuery Name="Query1" UserName="Cli" SQL.Text="select c.id, nome as N&#13;&#10;from cli c where id = :ClinID" Database="Banco" Master="Mestre" PropData="{}"/>
<TfrxFDQuery Name="Fd" SQL.Text="select 1"/>
</TfrxDataPage>
<TfrxReportPage Name="P1"><TfrxMasterData Name="D" Height="10" Top="0" DataSet="Query1" DataSetName="Cli"><TfrxMemoView Name="M" Left="0" Top="0" Width="1" Height="1" Text="[Cli.&#34;EXTRA&#34;]"/></TfrxMasterData></TfrxReportPage>"#,
            to_hex(&pd)
        ));
        let c = &r.connections[0];
        assert_eq!(
            (c.name.as_str(), c.kind, c.login_prompt),
            ("Banco", Connection::Ado, false)
        );
        assert_eq!(
            (c.database_name.as_str(), c.params.len()),
            ("Provider=SQLOLEDB", 2)
        );
        let d = &r.datasets[0];
        assert_eq!((d.name.as_str(), d.connection), ("Cli", Connection::Ado));
        assert_eq!(
            d.sql,
            "select c.id, nome as N\nfrom cli c where id = :ClinID"
        );
        assert_eq!(d.fields, ["id", "N", "EXTRA"]);
        assert_eq!(
            (d.database.as_deref(), d.master.as_deref()),
            (Some("Banco"), Some("Mestre"))
        );
        assert_eq!(d.params.len(), 1);
        assert_eq!(
            (
                d.params[0].name.as_str(),
                d.params[0].data_type.as_str(),
                d.params[0].expression.as_str()
            ),
            ("ClinID", "ftInteger", "<Mestre.\"ID\">")
        );
        assert_eq!(r.datasets.len(), 2);
        assert_eq!(
            (r.datasets[1].connection, r.datasets[1].component.as_deref()),
            (Connection::Fd, None)
        );
        assert_eq!(r.datasets[0].component, None);
        assert_eq!(r.pages[0].bands[0].dataset.as_deref(), Some("Cli"));
        assert!(avisos.is_empty());
    }

    #[test]
    fn parameters_como_elemento_filho() {
        let (r, avisos) = importa(
            r#"<TfrxDataPage Name="Data">
<TfrxFDQuery Name="Q1" SQL.Text="select 1 from t where a = :EMP">
  <Parameters>
    <item Name="EMP" DataType="ftInteger" Expression="&#60;EmpresaCodigo&#62;"/>
    <item Name="DATAINI" DataType="ftDate" Expression="deColeta.Date"/>
  </Parameters>
</TfrxFDQuery>
</TfrxDataPage>
<TfrxReportPage Name="P1"/>"#,
        );
        let d = &r.datasets[0];
        assert!(d.params_as_element);
        assert_eq!(d.params.len(), 2);
        assert_eq!(
            (
                d.params[0].name.as_str(),
                d.params[0].data_type.as_str(),
                d.params[0].expression.as_str()
            ),
            ("EMP", "ftInteger", "<EmpresaCodigo>")
        );
        assert_eq!(d.params[1].data_type, "ftDate");
        let x = crate::fr3::to_fr3(&r);
        assert_eq!(x.matches("<Parameters>").count(), 1);
        assert!(
            x.contains("Expression=\"&lt;EmpresaCodigo&gt;\"")
                || x.contains("Expression=\"&#60;EmpresaCodigo&#62;\"")
        );
        assert!(!x.contains("PropData"));
        assert!(avisos.is_empty());
    }

    #[test]
    fn dataset_delphi_no_propdata_do_relatorio() {
        let mut pd = vec![8];
        pd.extend(b"Datasets");
        pd.push(1);
        let item = " DataSet=\"frxDBCli\" DataSetName=\"cli\"";
        pd.extend([1, 6, item.len() as u8]);
        pd.extend(item.bytes());
        pd.extend([0, 0]);
        let xml = raiz("<TfrxReportPage Name=\"P\"/>").replacen(
            "<TfrxReport ",
            &format!("<TfrxReport PropData=\"{}\" ", to_hex(&pd)),
            1,
        );
        let (r, _) = from_fr3_avisos(&xml).unwrap();
        assert_eq!(r.datasets.len(), 1);
        assert_eq!(r.datasets[0].name, "cli");
        assert!(r.datasets[0].sql.is_empty());
    }

    #[test]
    fn pagina_paisagem() {
        let (r, _) = importa(
            r#"<TfrxReportPage Name="Compra" Orientation="poLandscape" PaperWidth="297" PaperHeight="210" PaperSize="9" Columns="3" ColumnWidth="90" PrintOnPreviousPage="True"/>
<TfrxReportPage Name="Girada" Orientation="poLandscape" PaperWidth="210" PaperHeight="297"/>"#,
        );
        let p = &r.pages[0];
        assert_eq!(p.orientation, Orientation::Landscape);
        assert_eq!((p.paper_width, p.paper_height), (297.0, 210.0));
        assert_eq!(
            (p.columns, p.column_width, p.print_on_previous_page),
            (3, 90.0, true)
        );
        assert_eq!(
            (r.pages[1].paper_width, r.pages[1].paper_height),
            (297.0, 210.0)
        );
        assert_eq!(r.pages[0].kind, PageKind::Report);
    }

    #[test]
    fn pagina_de_dialogo() {
        let (r, avisos) = importa(
            r#"<TfrxDialogPage Name="Dlg" BorderStyle="bsDialog" Caption="Filtro" Height="139" Width="300">
<TfrxEditControl Name="Edit1" Left="10" Top="20" Width="100" Height="21" Text="abc" OnChange="Edit1OnChange"/>
<TfrxButtonControl Name="Button1" Left="68" Top="64" Width="75" Height="25" Caption="OK" ModalResult="1"/>
<TfrxCheckBoxControl Name="Chk" Left="1" Top="1" Width="50" Height="20" Caption="Todos" Checked="True"/>
<TfrxComboBoxControl Name="Cb" Left="1" Top="1" Width="50" Height="20" Items.Text="a&#13;&#10;b" Text="a"/>
<TfrxRadioButtonControl Name="Rb" Left="1" Top="1" Width="50" Height="20"/>
</TfrxDialogPage>"#,
        );
        let p = &r.pages[0];
        assert_eq!(
            (p.kind, p.caption.as_str(), p.width, p.height),
            (PageKind::Dialog, "Filtro", 284.0, 100.0)
        );
        assert_eq!(p.controls.len(), 5);
        assert_eq!(p.controls[0].kind, ControlKind::Edit);
        assert_eq!(p.controls[0].text, "abc");
        assert_eq!(p.controls[0].events["OnChange"], "Edit1OnChange");
        assert_eq!(
            (p.controls[1].kind, p.controls[1].modal_result),
            (ControlKind::Button, 1)
        );
        assert!(p.controls[2].checked);
        assert_eq!(p.controls[3].items, ["a", "b"]);
        assert!(avisos.is_empty());
        assert_eq!(
            (p.controls[4].kind, p.controls[4].class.as_str()),
            (ControlKind::Custom, "TfrxRadioButtonControl")
        );
    }

    fn fr3_de(r: &Report) -> String {
        crate::fr3::to_fr3(r)
    }

    #[test]
    fn extra_de_banda_objeto_e_banco_volta_sem_duplicar() {
        let (r, _) = importa(
            r#"<TfrxDataPage Name="Data"><TfrxADODatabase Name="Bd" DatabaseName="x" Foo="1"/></TfrxDataPage><TfrxReportPage Name="P1" PaperWidth="210" PaperHeight="297"><TfrxMasterData Name="M" Height="20" Top="0" Bar="b" DataSet="Rep.YDS" DataSetName="Y"><TfrxMemoView Name="m" Left="0" Top="0" Width="10" Height="5" Font.Color="-16777208" StretchMode="smMaxHeight" Zed="z" DataSetName="Y" DataField="f" Text="a"/></TfrxMasterData></TfrxReportPage>"#,
        );
        let par = |v: &[(String, String)]| {
            v.iter()
                .map(|(k, v)| format!("{k}={v}"))
                .collect::<Vec<_>>()
                .join(",")
        };
        assert_eq!(par(&r.connections[0].extra), "Foo=1");
        let b = &r.pages[0].bands[0];
        assert_eq!(par(&b.extra), "Bar=b,DataSet=Rep.YDS");
        assert_eq!(
            par(&b.objects[0].extra),
            "Zed=z,Font.Color=-16777208,StretchMode=smMaxHeight,DataSetName=Y,DataField=f"
        );
        let xml = fr3_de(&r);
        // o extra substitui o atributo que o export já escreveu: sem duplicata
        for a in [
            "Font.Color=",
            "StretchMode=",
            "DataSet=\"Rep.YDS\"",
            "Foo=\"1\"",
        ] {
            assert_eq!(xml.matches(a).count(), 1, "{a}: {xml}");
        }
        assert!(xml.contains("Font.Color=\"-16777208\""), "{xml}");
        let (r2, _) = from_fr3_avisos(&xml).unwrap();
        assert_eq!(par(&r2.pages[0].bands[0].extra), par(&b.extra));
        // JSON antigo sem `extra` continua válido e não o reemite
        let o: Obj = serde_json::from_str(
            r#"{"name":"o","kind":"Memo","left":0,"top":0,"width":1,"height":1,"text":""}"#,
        )
        .unwrap();
        assert!(o.extra.is_empty());
        assert!(!serde_json::to_string(&o).unwrap().contains("extra"));
    }

    #[test]
    fn detalhe_vira_header_footer_e_volta() {
        let (r, _) = importa(
            r#"<TfrxReportPage Name="P1"><TfrxHeader Name="H" Top="0" Height="10"/><TfrxMasterData Name="M" Top="20" Height="10"/><TfrxFooter Name="F" Top="30" Height="10"/><TfrxHeader Name="DH" Top="40" Height="10"/><TfrxDetailData Name="D" Top="60" Height="10"/><TfrxFooter Name="DF" Top="80" Height="10"/></TfrxReportPage>"#,
        );
        let k: Vec<_> = r.pages[0].bands.iter().map(|b| b.kind).collect();
        assert_eq!(
            k,
            [
                BandKind::Header,
                BandKind::MasterData,
                BandKind::DetailHeader,
                BandKind::DetailData,
                BandKind::DetailFooter,
                BandKind::Footer
            ]
        );
        let xml = fr3_de(&r);
        assert!(!xml.contains("TfrxDetailHeader") && !xml.contains("TfrxDetailFooter"));
        assert!(xml.find("Name=\"F\"") < xml.find("Name=\"DH\""), "{xml}");
        assert!(
            xml.contains("<TfrxHeader Name=\"DH\"") && xml.contains("<TfrxFooter Name=\"DF\""),
            "{xml}"
        );
    }

    #[test]
    fn dataset_fd_com_extra_e_volta() {
        let (r, _) = importa(
            r#"<TfrxDataPage Name="Data"><TfrxFDQuery Name="qry" UserName="qry" CloseDataSource="False" Foo="x" SQL.Text="select a from t" Left="7" Top="9"/></TfrxDataPage>"#,
        );
        let d = &r.datasets[0];
        assert_eq!(
            (d.connection, d.component.as_deref()),
            (Connection::Fd, None)
        );
        assert_eq!(d.sql, "select a from t");
        let ex: Vec<_> = d
            .extra
            .iter()
            .map(|(k, v)| (k.as_str(), v.as_str()))
            .collect();
        assert_eq!(
            ex,
            [
                ("CloseDataSource", "False"),
                ("Foo", "x"),
                ("Left", "7"),
                ("Top", "9")
            ]
        );
        let xml = fr3_de(&r);
        assert!(
            xml.contains("<TfrxFDQuery UserName=\"qry\" Name=\"qry\""),
            "{xml}"
        );
        assert!(xml.contains("CloseDataSource=\"False\"") && xml.contains("Foo=\"x\""));
        assert_eq!(xml.matches("CloseDataSource=").count(), 1);
        assert!(xml.contains("Left=\"7\""));
    }

    #[test]
    fn groupbox_aninhado_bitbtn_e_custom() {
        let (r, avisos) = importa(
            r#"<TfrxDialogPage Name="D" Caption="F" Height="100" Width="200" Left="5" Color="-16777201">
<TfrxGroupBoxControl Name="G" Left="5" Top="6" Width="100" Height="50" Caption="Em:" ShowHint="True">
<TfrxDateEditControl Name="de" Left="7" Top="16" Width="80" Height="21" Date="46293,3" WeekNumbers="False"/>
</TfrxGroupBoxControl>
<TfrxBitBtnControl Name="B" Left="1" Top="2" Width="3" Height="4" Caption="Ok" ModalResult="1" Glyph.PropData="0A" OnClick="BOnClick"/>
<TfrxOutroControle Name="gp" Left="5" Top="8" Width="500" Height="56" Caption="Mot" Linhas.Text="a = 1&#13;&#10;b = 2"/>
</TfrxDialogPage>"#,
        );
        assert!(avisos.is_empty(), "{avisos:?}");
        let p = &r.pages[0];
        assert_eq!(p.controls.len(), 3);
        let g = &p.controls[0];
        assert_eq!(
            (g.kind, g.caption.as_str(), g.children.len()),
            (ControlKind::GroupBox, "Em:", 1)
        );
        assert_eq!(
            (g.children[0].kind, g.children[0].left, g.children[0].top),
            (ControlKind::DateEdit, 7.0, 16.0)
        );
        assert!(
            g.children[0]
                .extra
                .iter()
                .any(|(k, v)| k == "Date" && v == "46293,3")
        );
        assert_eq!(p.controls[1].kind, ControlKind::BitBtn);
        assert_eq!(p.controls[1].modal_result, 1);
        assert!(
            p.controls[1]
                .extra
                .iter()
                .any(|(k, _)| k == "Glyph.PropData")
        );
        let c = &p.controls[2];
        assert_eq!(
            (c.kind, c.class.as_str()),
            (ControlKind::Custom, "TfrxOutroControle")
        );
        assert!(
            c.extra
                .iter()
                .any(|(k, v)| k == "Linhas.Text" && v == "a = 1\r\nb = 2")
        );
        assert!(p.extra.iter().any(|(k, _)| k == "Color"));
        let xml = fr3_de(&r);
        let (r2, avisos2) = from_fr3_avisos(&xml).unwrap();
        assert!(avisos2.is_empty());
        let (a, b) = (&r.pages[0], &r2.pages[0]);
        assert_eq!(a.controls.len(), b.controls.len());
        assert_eq!(b.controls[0].children[0].name, "de");
        assert_eq!(b.controls[2].class, "TfrxOutroControle");
        assert_eq!(b.controls[2].extra, a.controls[2].extra);
        assert_eq!(
            b.controls[0].children[0].extra,
            a.controls[0].children[0].extra
        );
        assert_eq!(b.controls[1].events["OnClick"], "BOnClick");
        assert!(xml.contains("<TfrxGroupBoxControl") && xml.contains("</TfrxGroupBoxControl>"));
    }

    #[test]
    fn view_desconhecida_vira_raw_e_volta_verbatim() {
        let chart = r#"<TfrxChartView Name="Gr" Left="10" Top="2" Width="300" Height="100" Foo="a&#38;b"><Chart><Series/></Chart></TfrxChartView>"#;
        let solta = r#"<TfrxOLEView Name="Ole" Left="1" Top="3" Width="4" Height="5"/>"#;
        let (r, avisos) = importa(&format!(
            r#"<TfrxReportPage Name="P1"><TfrxPageHeader Name="H" Height="120" Top="0"><TfrxMemoView Name="M" Left="0" Top="0" Width="1" Height="1" Text="x"/>{chart}</TfrxPageHeader>{solta}</TfrxReportPage>"#
        ));
        assert!(avisos.is_empty());
        let objs = &r.pages[0].bands[0].objects;
        assert_eq!(objs[1].kind, ObjKind::Raw);
        assert_eq!(
            (objs[1].name.as_str(), objs[1].left, objs[1].width),
            ("Gr", 10.0, 300.0)
        );
        assert_eq!(objs[1].raw_xml, chart);
        assert_eq!(r.pages[0].raw_objects[0].raw_xml, solta);
        let mut r = r;
        r.pages[0].bands[0].objects[1].left = 42.0;
        let xml = fr3_de(&r);
        assert!(xml.contains(r#"<Chart><Series/></Chart>"#));
        assert!(xml.contains(r#"Foo="a&#38;b""#), "{xml}");
        assert!(xml.contains(r#"Left="42""#) && !xml.contains(r#"Left="10""#));
        assert!(xml.contains(solta));
        let (r2, _) = from_fr3_avisos(&xml).unwrap();
        assert_eq!(r2.pages[0].bands[0].objects[1].left, 42.0);
        assert_eq!(r2.pages[0].raw_objects.len(), 1);
    }

    #[test]
    fn extra_do_relatorio_e_da_pagina_e_json_antigo() {
        let (r, _) = importa(r#"<TfrxReportPage Name="P1" HGuides.Text="5" Frame.Typ="15"/>"#);
        let x = fr3_de(&r);
        assert!(x.contains(r#"HGuides.Text="5""#) && x.contains(r#"Frame.Typ="15""#));
        assert_eq!(x.matches("HGuides.Text=").count(), 1);
        assert!(x.contains(r#"Version="6.1""#));
        let (r, _) = from_fr3_avisos(
            r#"<?xml version="1.0"?><TfrxReport Version="6.7.6" PreviewOptions.OutlineVisible="True" ReportOptions.Name="R"><TfrxReportPage Name="P1"/></TfrxReport>"#,
        )
        .unwrap();
        assert!(
            r.extra
                .iter()
                .any(|(k, _)| k == "PreviewOptions.OutlineVisible")
        );
        let x = fr3_de(&r);
        assert!(x.contains(r#"Version="6.7.6""#) && x.contains("PreviewOptions.OutlineVisible"));
        assert_eq!(x.matches("Version=").count(), 1);
        // JSON sem os campos novos segue válido e não os grava de volta
        let j = serde_json::to_string(&Report {
            extra: vec![],
            ..serde_json::from_str(r#"{"name":"A","datasets":[]}"#).unwrap()
        })
        .unwrap();
        assert!(!j.contains("extra") && !j.contains("rawObjects"));
        let c: Control = serde_json::from_str(r#"{"name":"c","kind":"GroupBox","left":0,"top":0,"width":1,"height":1,"extra":[["Color","1"]],"children":[]}"#).unwrap();
        assert_eq!(c.extra, [("Color".to_string(), "1".to_string())]);
    }

    #[test]
    fn picture_png_rich_e_gradiente() {
        let png = [
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, b'I', b'E', b'N', b'D', 9, 9,
            9, 9,
        ];
        let mut pd = vec![4];
        pd.extend(b"Data");
        pd.push(0x0a);
        pd.extend((png.len() as u32 + 10).to_le_bytes());
        pd.push(9);
        pd.extend(b"TPngImage");
        pd.extend(png);
        let rtf = b"{\\rtf1 ola}";
        let mut rd = vec![8];
        rd.extend(b"RichEdit");
        rd.push(0x0a);
        rd.extend((rtf.len() as u32).to_le_bytes());
        rd.extend(rtf);
        let (r, _) = importa(&format!(
            r#"<TfrxReportPage Name="P"><TfrxReportTitle Name="T" Height="100" Top="0">
<TfrxPictureView Name="Pic" Left="0" Top="0" Width="10" Height="10" Picture.PropData="{}" Stretched="False" Center="True"/>
<TfrxRichView Name="Rich" Left="0" Top="0" Width="10" Height="10" PropData="{}"/>
<TfrxGradientView Name="G" Left="0" Top="0" Width="10" Height="10" BeginColor="255" EndColor="16711680" Style="gsVertical"/>
<TfrxLineView Name="L" Left="0" Top="0" Width="-10" Height="5" Diagonal="True" ArrowEnd="True"/>
<TfrxSubreport Name="S" Left="0" Top="0" Width="10" Height="10" Page="Page2"/>
</TfrxReportTitle></TfrxReportPage>"#,
            to_hex(&pd),
            to_hex(&rd)
        ));
        let o = &r.pages[0].bands[0].objects;
        assert_eq!(o[0].kind, ObjKind::Picture);
        assert_eq!(
            o[0].image.as_deref(),
            Some("data:image/png;base64,iVBORw0KGgoBAgNJRU5ECQkJCQ==")
        );
        assert!(!o[0].stretched && o[0].center);
        assert_eq!(
            (o[1].kind, o[1].text.as_str()),
            (ObjKind::Rich, "{\\rtf1 ola}")
        );
        assert_eq!(o[2].kind, ObjKind::Gradient);
        assert_eq!(
            (o[2].fill.as_deref(), o[2].end_color.as_deref()),
            (Some("#ff0000"), Some("#0000ff"))
        );
        assert_eq!(o[2].gradient, GradientStyle::Vertical);
        assert!(o[3].diagonal && o[3].arrow_end && !o[3].arrow_start);
        assert_eq!(o[3].width, -10.0);
        assert_eq!(
            (o[4].kind, o[4].page.as_deref()),
            (ObjKind::SubReport, Some("Page2"))
        );
    }

    #[test]
    fn script_variaveis_e_estilos() {
        let (r, avisos) = importa(
            r#"<Variables><item Name=" Grupo"/><item Name="Nome" Value="'x'"/></Variables>
<Styles><item Name="Titulo" Font.Name="Arial" Font.Height="-16" Font.Style="1" Font.Color="16777215" Frame.Typ="0" Fill.BackColor="8388608"/></Styles>"#,
        );
        assert_eq!(r.script, "");
        assert_eq!(r.variables.len(), 1);
        assert_eq!(r.variables[0].name, "Nome");
        let st = &r.styles[0];
        assert_eq!(st.name, "Titulo");
        assert_eq!(
            (st.font.as_ref().unwrap().size, st.fill.as_deref()),
            (12.0, Some("#000080"))
        );
        assert!(avisos.is_empty());
        let xml = raiz("").replace(
            "<TfrxReport ",
            "<TfrxReport ScriptText.Text=\"var a: Integer;&#13;&#10;begin&#13;&#10;end.\" ",
        );
        assert_eq!(
            from_fr3_avisos(&xml).unwrap().0.script,
            "var a: Integer;\nbegin\nend."
        );
    }

    #[test]
    fn ida_e_volta_do_exemplo() {
        let a: Report = serde_json::from_str(include_str!("../../exemplos/clientes.json")).unwrap();
        let (b, avisos) = from_fr3_avisos(&crate::fr3::to_fr3(&a)).unwrap();
        assert!(avisos.is_empty(), "{avisos:?}");
        assert_eq!(b.name, a.name);
        let ds = |r: &Report| -> Vec<_> {
            r.datasets
                .iter()
                .map(|d| (d.name.clone(), d.sql.clone(), d.fields.clone()))
                .collect()
        };
        assert_eq!(ds(&a), ds(&b));
        let (pa, pb) = (a.all_pages(), b.all_pages());
        assert_eq!(pa.len(), pb.len());
        for (x, y) in pa.iter().zip(&pb) {
            assert_eq!(
                (x.paper_width, x.paper_height),
                (y.paper_width, y.paper_height)
            );
            assert_eq!(x.bands.len(), y.bands.len());
            for (bx, by) in x.bands.iter().zip(&y.bands) {
                assert_eq!(
                    (&bx.name, bx.kind, bx.height, &bx.dataset),
                    (&by.name, by.kind, by.height, &by.dataset)
                );
                assert_eq!(bx.objects.len(), by.objects.len(), "{}", bx.name);
                for (ox, oy) in bx.objects.iter().zip(&by.objects) {
                    assert_eq!((&ox.name, ox.kind, &ox.text), (&oy.name, oy.kind, &oy.text));
                    assert_eq!((ox.left, ox.top, ox.width), (oy.left, oy.top, oy.width));
                    if ox.kind == ObjKind::Memo {
                        assert_eq!(
                            (ox.font.size, &ox.font.name, ox.font.bold),
                            (oy.font.size, &oy.font.name, oy.font.bold)
                        );
                        assert_eq!((ox.align, &ox.fill), (oy.align, &oy.fill));
                    }
                }
            }
        }
    }
    // PropData reais do corpus (TfrxReport): Variables so com Name (romaneio) e Style com 6 estilos (ArrowEnd_rPayDealer2)
    const PD_VARIAVEIS: &str = "044C65667403E80003546F700340010844617461736574730101062E20446174615365743D2266727851526F6D616E65696F2220446174615365744E616D653D22524F4D414E45494F220000095661726961626C657301011413000000204E616D653D222043414245C387414C484F220001060F204E616D653D2244415441494E49220001060F204E616D653D224441544146494D220000055374796C650100";
    const PD_ESTILOS: &str = "044C656674022003546F700370010844617461736574730101062C20446174615365743D22667278444244617461736574312220446174615365744E616D653D2247726F7570220000095661726961626C65730100055374796C6501010677204E616D653D225469746C652220436F6C6F723D22383432313530342220466F6E742E436861727365743D22312220466F6E742E436F6C6F723D2231363737373231352220466F6E742E4865696768743D222D31362220466F6E742E4E616D653D22417269616C2220466F6E742E5374796C653D22312200010675204E616D653D224865616465722220436F6C6F723D223533363837303931312220466F6E742E436861727365743D22312220466F6E742E436F6C6F723D223132382220466F6E742E4865696768743D222D31332220466F6E742E4E616D653D22417269616C2220466F6E742E5374796C653D2231220001067A204E616D653D2247726F7570206865616465722220436F6C6F723D2231363035333439322220466F6E742E436861727365743D22312220466F6E742E436F6C6F723D223132382220466F6E742E4865696768743D222D31332220466F6E742E4E616D653D22417269616C2220466F6E742E5374796C653D22312200010679204E616D653D22446174612220436F6C6F723D223533363837303931312220466F6E742E436861727365743D22312220466F6E742E436F6C6F723D222D31363737373230382220466F6E742E4865696768743D222D31332220466F6E742E4E616D653D22417269616C2220466F6E742E5374796C653D22302200010681204E616D653D2247726F757020666F6F7465722220436F6C6F723D223533363837303931312220466F6E742E436861727365743D22312220466F6E742E436F6C6F723D222D31363737373230382220466F6E742E4865696768743D222D31332220466F6E742E4E616D653D22417269616C2220466F6E742E5374796C653D2231220001069E204E616D653D22486561646572206C696E652220436F6C6F723D223533363837303931312220466F6E742E436861727365743D22312220466F6E742E436F6C6F723D222D31363737373230382220466F6E742E4865696768743D222D31332220466F6E742E4E616D653D22417269616C2220466F6E742E5374796C653D223022204672616D652E5479703D223822204672616D652E57696474683D2232220000";

    fn com_propdata(pd: &str, corpo: &str) -> Report {
        from_fr3_avisos(&format!(
            "<TfrxReport Version=\"6.1\" PropData=\"{pd}\">{corpo}</TfrxReport>"
        ))
        .unwrap()
        .0
    }

    #[test]
    fn variaveis_do_propdata_do_relatorio() {
        let r = com_propdata(PD_VARIAVEIS, "");
        let nomes: Vec<&str> = r.variables.iter().map(|v| v.name.as_str()).collect();
        assert_eq!(nomes, ["DATAINI", "DATAFIM"]);
        assert!(r.styles.is_empty());
    }

    #[test]
    fn estilos_e_style_do_objeto_ida_e_volta() {
        let (r, _) = importa(
            r#"<Styles><item Name="Titulo" Font.Name="Arial" Font.Height="-16" Font.Style="1" Font.Color="255" Frame.Typ="15" Frame.Width="2" Frame.Color="16711680" Fill.BackColor="8388608"/><item Name="Vazio"/></Styles>
<TfrxReportPage Name="P1"><TfrxMasterData Name="D" Height="10" Top="0"><TfrxMemoView Name="M" Left="0" Top="0" Width="1" Height="1" Style="Titulo" Text="x"/></TfrxMasterData></TfrxReportPage>"#,
        );
        assert_eq!(r.pages[0].bands[0].objects[0].style.as_deref(), Some("Titulo"));
        let xml = crate::fr3::to_fr3_at(&r, 0.0);
        let r2 = from_fr3(&xml).unwrap();
        assert_eq!(
            serde_json::to_value(&r.styles).unwrap(),
            serde_json::to_value(&r2.styles).unwrap()
        );
        assert_eq!(r2.styles.len(), 2);
        assert_eq!(r2.styles[0].fill.as_deref(), Some("#000080"));
        assert_eq!(r2.styles[0].border.as_ref().unwrap().width, 2.0);
        assert!(r2.styles[1].font.is_none() && r2.styles[1].border.is_none());
        assert_eq!(r2.pages[0].bands[0].objects[0].style.as_deref(), Some("Titulo"));
    }

    #[test]
    fn estilos_do_propdata_do_relatorio() {
        let r = com_propdata(PD_ESTILOS, "");
        let nomes: Vec<&str> = r.styles.iter().map(|s| s.name.as_str()).collect();
        assert_eq!(
            nomes,
            [
                "Title",
                "Header",
                "Group header",
                "Data",
                "Group footer",
                "Header line"
            ]
        );
        let t = &r.styles[0];
        assert_eq!(t.fill.as_deref(), Some("#808080"));
        assert_eq!(t.font.as_ref().unwrap().name, "Arial");
        assert!(r.styles[5].border.is_some());
        assert!(r.variables.is_empty());
    }

    #[test]
    fn forma_xml_tem_prioridade_sobre_o_propdata() {
        let r = com_propdata(
            PD_ESTILOS,
            "<Styles><item Name=\"So este\"/></Styles><Variables><item Name=\"V\" Value=\"1\"/></Variables>",
        );
        assert_eq!(r.styles.len(), 1);
        assert_eq!(r.styles[0].name, "So este");
        assert_eq!(r.variables.len(), 1);
        assert_eq!(r.variables[0].name, "V");
    }
}
