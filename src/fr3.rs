//! Gerador do XML do FastReport 3 (.fr3) a partir do modelo.

use crate::model::*;
use std::fmt::Write;
use std::time::{SystemTime, UNIX_EPOCH};

const GAP: f64 = 18.89765;
const MM_TO_PX: f64 = 3.77953;

/// Converte o relatório em .fr3 usando a hora atual.
pub fn to_fr3(r: &Report) -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs_f64())
        .unwrap_or(0.0);
    to_fr3_at(r, secs)
}

/// Igual a `to_fr3`, mas com o timestamp unix (segundos) informado.
pub fn to_fr3_at(r: &Report, unix_secs: f64) -> String {
    let date = num(unix_secs / 86400.0 + 25569.0);
    let mut x = Xml::default();
    x.out
        .push_str("<?xml version=\"1.0\" encoding=\"utf-8\" standalone=\"no\"?>\n");
    x.open(
        "TfrxReport",
        &[
            ("Version", "3.24".into()),
            ("DotMatrixReport", "False".into()),
            ("IniFile", "\\Software\\Fast Reports".into()),
            ("PreviewOptions.Buttons", "4095".into()),
            ("PreviewOptions.Zoom", "1".into()),
            ("PrintOptions.Printer", "Default".into()),
            ("PrintOptions.PrintOnSheet", "0".into()),
            ("ReportOptions.CreateDate", date.clone()),
            ("ReportOptions.LastChange", date),
            ("ReportOptions.Name", r.name.clone()),
            ("ScriptLanguage", "PascalScript".into()),
            ("ScriptText.Text", "begin\r\n\r\nend.".into()),
        ],
        false,
    );
    x.open("Datasets", &[], false);
    for d in &r.datasets {
        x.open(
            "item",
            &[("DataSet", d.name.clone()), ("DataSetName", d.name.clone())],
            true,
        );
    }
    x.close("Datasets");
    if r.variables.is_empty() {
        x.open("Variables", &[], true);
    } else {
        x.open("Variables", &[], false);
        for v in &r.variables {
            x.open(
                "item",
                &[("Name", v.name.clone()), ("Value", v.value.clone())],
                true,
            );
        }
        x.close("Variables");
    }
    x.open("Style", &[], true);

    x.open(
        "TfrxDataPage",
        &[
            ("Name", "Data".into()),
            ("Height", "1000".into()),
            ("Left", "0".into()),
            ("Top", "0".into()),
            ("Width", "1000".into()),
        ],
        false,
    );
    for (i, d) in r.datasets.iter().enumerate() {
        let class = match d.connection {
            Connection::Ado => "TfrxADOQuery",
            Connection::Ibx => "TfrxIBXQuery",
            Connection::Dbx => "TfrxDBXQuery",
            Connection::Fib => "TfrxFIBQuery",
        };
        x.open(
            class,
            &[
                ("UserName", d.name.clone()),
                ("Name", d.name.clone()),
                ("CloseDataSource", "True".into()),
                ("BCDToCurrency", "False".into()),
                ("IgnoreDupParams", "False".into()),
                ("SQL.Text", d.sql.clone()),
                ("Left", num(40.0 + i as f64 * 100.0)),
                ("Top", "40".into()),
            ],
            true,
        );
    }
    x.close("TfrxDataPage");

    let p = &r.page;
    let is_a4 = |w: f64, h: f64| (w - 210.0).abs() < 0.5 && (h - 297.0).abs() < 0.5;
    let a4 = is_a4(p.paper_width, p.paper_height) || is_a4(p.paper_height, p.paper_width);
    let mut attrs = vec![
        ("Name", "Page1".into()),
        ("PaperWidth", num(p.paper_width)),
        ("PaperHeight", num(p.paper_height)),
        ("PaperSize", if a4 { "9" } else { "256" }.into()),
    ];
    if p.paper_width > p.paper_height {
        attrs.push(("Orientation", "poLandscape".into()));
    }
    attrs.extend([
        ("LeftMargin", num(p.margins.left)),
        ("RightMargin", num(p.margins.right)),
        ("TopMargin", num(p.margins.top)),
        ("BottomMargin", num(p.margins.bottom)),
        ("ColumnWidth", "0".into()),
        ("ColumnPositions.Text", "".into()),
        ("HGuides.Text", "".into()),
        ("VGuides.Text", "".into()),
    ]);
    x.open("TfrxReportPage", &attrs, false);

    let width = (p.paper_width - p.margins.left - p.margins.right) * MM_TO_PX;
    let mut top = GAP;
    for b in &p.bands {
        let kind = format!("{:?}", b.kind);
        let mut a = vec![
            ("Name", b.name.clone()),
            ("Height", num(b.height)),
            ("Left", "0".into()),
            ("Top", num(top)),
            ("Width", num(width)),
        ];
        if matches!(b.kind, BandKind::MasterData | BandKind::DetailData)
            && let Some(ds) = &b.dataset
        {
            a.push(("DataSet", ds.clone()));
            a.push(("DataSetName", ds.clone()));
            a.push(("RowCount", "0".into()));
        }
        if b.kind == BandKind::GroupHeader
            && let Some(c) = &b.condition
        {
            a.push(("Condition", c.clone()));
        }
        if let Some(c) = b.child.as_ref().filter(|c| !c.is_empty()) {
            a.push(("Child", c.clone()));
        }
        if b.start_new_page {
            a.push(("StartNewPage", "True".into()));
        }
        if b.stretch {
            a.push(("Stretched", "True".into()));
        }
        x.open(&format!("Tfrx{kind}"), &a, b.objects.is_empty());
        if !b.objects.is_empty() {
            for o in &b.objects {
                object(&mut x, o);
            }
            x.close(&format!("Tfrx{kind}"));
        }
        top += b.height + GAP;
    }
    x.close("TfrxReportPage");
    x.close("TfrxReport");
    x.out
}

type Attrs = Vec<(&'static str, String)>;

fn bgr(c: &str) -> String {
    color_bgr(c).to_string()
}

fn style_name(s: BorderStyle) -> &'static str {
    match s {
        BorderStyle::Solid => "fsSolid",
        BorderStyle::Dash => "fsDash",
        BorderStyle::Dot => "fsDot",
        BorderStyle::DashDot => "fsDashDot",
        BorderStyle::DashDotDot => "fsDashDotDot",
        BorderStyle::Double => "fsDouble",
    }
}

/// Frame.Width/Color/Style, só quando diferem do padrão.
fn frame_look(a: &mut Attrs, b: &Border) {
    if color_bgr(&b.color) != 0 {
        a.push(("Frame.Color", bgr(&b.color)));
    }
    if b.style != BorderStyle::Solid {
        a.push(("Frame.Style", style_name(b.style).into()));
    }
    if (b.width - 1.0).abs() > 1e-9 {
        a.push(("Frame.Width", num(b.width)));
    }
}

/// Frame.Typ por lado (esq 1, dir 2, topo 4, base 8) mais o visual da borda.
fn frame(a: &mut Attrs, b: &Border) {
    let l = &b.lines;
    let typ = l.left as u8 + 2 * l.right as u8 + 4 * l.top as u8 + 8 * l.bottom as u8;
    if typ > 0 {
        a.push(("Frame.Typ", typ.to_string()));
        frame_look(a, b);
    }
}

fn bound(o: &Obj) -> Option<(&str, &str)> {
    match (&o.dataset, &o.field) {
        (Some(d), Some(f)) if !d.is_empty() && !f.is_empty() => Some((d, f)),
        _ => None,
    }
}

fn object(x: &mut Xml, o: &Obj) {
    let pos = |w: f64, h: f64| -> Attrs {
        vec![
            ("Name", o.name.clone()),
            ("Left", num(o.left)),
            ("Top", num(o.top)),
            ("Width", num(w)),
            ("Height", num(h)),
        ]
    };
    match o.kind {
        ObjKind::Memo => {
            let mut a = pos(o.width, o.height);
            let style = o.font.bold as u8 + 2 * o.font.italic as u8;
            let align = match o.align {
                HAlign::Left => "haLeft",
                HAlign::Center => "haCenter",
                HAlign::Right => "haRight",
            };
            let height = format!("-{}", (o.font.size * 96.0 / 72.0).round());
            if let Some(f) = &o.fill {
                a.push(("Color", bgr(f)));
            }
            if let Some(f) = &o.format {
                let kind = match f.kind {
                    FormatKind::Numeric => "fkNumeric",
                    FormatKind::DateTime => "fkDateTime",
                    FormatKind::Boolean => "fkBoolean",
                    FormatKind::Text => "fkText",
                };
                a.push(("DisplayFormat.FormatStr", f.format_str.clone()));
                a.push(("DisplayFormat.Kind", kind.into()));
            }
            a.extend([
                ("Font.Charset", "1".into()),
                ("Font.Color", bgr(&o.font.color)),
                ("Font.Height", height.clone()),
                ("Font.Name", o.font.name.clone()),
                ("Font.Style", style.to_string()),
            ]);
            frame(&mut a, &o.border);
            if let Some(h) = &o.highlight {
                a.push(("Highlight.Font.Charset", "1".into()));
                a.push(("Highlight.Font.Color", bgr(&h.font_color)));
                a.push(("Highlight.Font.Height", height));
                a.push(("Highlight.Font.Name", o.font.name.clone()));
                a.push(("Highlight.Font.Style", (h.bold as u8).to_string()));
                if let Some(f) = &h.fill {
                    a.push(("Highlight.Color", bgr(f)));
                }
                a.push(("Highlight.Condition", h.condition.clone()));
            }
            a.push(("HAlign", align.into()));
            match o.valign {
                VAlign::Top => {}
                VAlign::Center => a.push(("VAlign", "vaCenter".into())),
                VAlign::Bottom => a.push(("VAlign", "vaBottom".into())),
            }
            a.push(("ParentFont", "False".into()));
            if o.stretch {
                a.push(("StretchMode", "smActualHeight".into()));
            }
            if !o.word_wrap {
                a.push(("WordWrap", "False".into()));
            }
            a.push(("Text", o.text.clone()));
            x.open("TfrxMemoView", &a, true);
        }
        ObjKind::Line => {
            let horizontal = o.width >= o.height;
            let mut a = if horizontal {
                pos(o.width, 0.0)
            } else {
                pos(0.0, o.height)
            };
            a.push(("Color", "0".into()));
            a.push(("Frame.Typ", if horizontal { "4" } else { "1" }.into()));
            frame_look(&mut a, &o.border);
            x.open("TfrxLineView", &a, true);
        }
        ObjKind::Shape => {
            let mut a = pos(o.width, o.height);
            if let Some(f) = &o.fill {
                a.push(("Color", bgr(f)));
            }
            let shape = match o.shape {
                ShapeKind::Rectangle => "",
                ShapeKind::RoundRectangle => "skRoundRectangle",
                ShapeKind::Ellipse => "skEllipse",
                ShapeKind::Triangle => "skTriangle",
                ShapeKind::Diamond => "skDiamond",
                ShapeKind::Diagonal1 => "skDiagonal1",
                ShapeKind::Diagonal2 => "skDiagonal2",
            };
            if !shape.is_empty() {
                a.push(("Shape", shape.into()));
            }
            // O contorno do TfrxShapeView usa Frame.Color/Width/Style, sem Frame.Typ.
            frame_look(&mut a, &o.border);
            x.open("TfrxShapeView", &a, true);
        }
        ObjKind::Picture => {
            let mut a = pos(o.width, o.height);
            if let Some(f) = &o.fill {
                a.push(("Color", bgr(f)));
            }
            if let Some((d, f)) = bound(o) {
                a.push(("DataField", f.into()));
                a.push(("DataSet", d.into()));
                a.push(("DataSetName", d.into()));
            }
            frame(&mut a, &o.border);
            if !o.stretched {
                a.push(("Stretched", "False".into()));
            }
            if !o.keep_aspect {
                a.push(("KeepAspectRatio", "False".into()));
            }
            if o.center {
                a.push(("Center", "True".into()));
            }
            x.open("TfrxPictureView", &a, true);
        }
        ObjKind::CheckBox => {
            let mut a = pos(o.width, o.height);
            if !o.checked {
                a.push(("Checked", "False".into()));
            }
            let style = match o.check_style {
                CheckStyle::Cross => "csCross",
                CheckStyle::Check => "csCheck",
                CheckStyle::LineCross => "csLineCross",
                CheckStyle::Plus => "csPlus",
            };
            a.push(("CheckStyle", style.into()));
            if let Some(f) = &o.fill {
                a.push(("Color", bgr(f)));
            }
            match bound(o) {
                Some((d, f)) => {
                    a.push(("DataField", f.into()));
                    a.push(("DataSet", d.into()));
                    a.push(("DataSetName", d.into()));
                }
                None if !o.text.is_empty() => a.push(("Expression", o.text.clone())),
                None => {}
            }
            frame(&mut a, &o.border);
            x.open("TfrxCheckBoxView", &a, true);
        }
        ObjKind::Barcode => {
            let mut a = pos(o.width, o.height);
            a.push(("BarType", o.bar_type.clone()));
            // [Query1."COD"] vira a expressão <Query1."COD">, sintaxe de campo do FR3.
            let expr = o.text.strip_prefix('[').and_then(|t| t.strip_suffix(']'));
            match expr.filter(|e| !e.contains(['[', ']'])) {
                Some(e) if e.contains(".\"") && !e.contains(' ') && !e.starts_with('<') => {
                    a.push(("Expression", format!("<{e}>")))
                }
                Some(e) => a.push(("Expression", e.into())),
                None => a.push(("Text", o.text.clone())),
            }
            frame(&mut a, &o.border);
            a.push(("Rotation", "0".into()));
            if !o.show_text {
                a.push(("ShowText", "False".into()));
            }
            a.push(("Zoom", "1".into()));
            x.open("TfrxBarCodeView", &a, true);
        }
    }
}

#[derive(Default)]
struct Xml {
    out: String,
    depth: usize,
}

impl Xml {
    fn open(&mut self, name: &str, attrs: &[(&str, String)], self_close: bool) {
        let _ = write!(self.out, "{}<{name}", "  ".repeat(self.depth));
        for (k, v) in attrs {
            let _ = write!(self.out, " {k}=\"{}\"", escape(v));
        }
        self.out.push_str(if self_close { "/>\n" } else { ">\n" });
        if !self_close {
            self.depth += 1;
        }
    }

    fn close(&mut self, name: &str) {
        self.depth -= 1;
        let _ = writeln!(self.out, "{}</{name}>", "  ".repeat(self.depth));
    }
}

/// Escapa valor de atributo XML; quebras de linha viram `&#13;&#10;`.
pub fn escape(s: &str) -> String {
    let mut o = String::with_capacity(s.len());
    let mut it = s.chars().peekable();
    while let Some(c) = it.next() {
        match c {
            '&' => o.push_str("&amp;"),
            '<' => o.push_str("&lt;"),
            '>' => o.push_str("&gt;"),
            '"' => o.push_str("&quot;"),
            '\r' => {
                if it.peek() == Some(&'\n') {
                    it.next();
                }
                o.push_str("&#13;&#10;");
            }
            '\n' => o.push_str("&#13;&#10;"),
            _ => o.push(c),
        }
    }
    o
}

/// Número com ponto decimal, até 5 casas, sem zeros à direita.
pub fn num(v: f64) -> String {
    let s = format!("{v:.5}");
    let s = s.trim_end_matches('0').trim_end_matches('.');
    if s.is_empty() || s == "-0" {
        "0".into()
    } else {
        s.into()
    }
}

/// "#rrggbb" para o inteiro BGR do Delphi (rr + gg<<8 + bb<<16); inválida vira 0.
pub fn color_bgr(c: &str) -> u32 {
    let h = c.strip_prefix('#').unwrap_or("");
    if h.len() != 6 || !h.chars().all(|ch| ch.is_ascii_hexdigit()) {
        return 0;
    }
    let v = u32::from_str_radix(h, 16).unwrap_or(0);
    let (r, g, b) = (v >> 16, (v >> 8) & 0xff, v & 0xff);
    r + (g << 8) + (b << 16)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cor_bgr() {
        assert_eq!(color_bgr("#ff8000"), 255 + (128 << 8));
        assert_eq!(color_bgr("#0000ff"), 0xff0000);
        assert_eq!(color_bgr("#000000"), 0);
        assert_eq!(color_bgr("vermelho"), 0);
        assert_eq!(color_bgr("#12345"), 0);
        assert_eq!(color_bgr("#gg0000"), 0);
    }

    #[test]
    fn escape_atributo() {
        assert_eq!(escape("a&b<c>\"d\""), "a&amp;b&lt;c&gt;&quot;d&quot;");
        assert_eq!(escape("x\r\ny\nz"), "x&#13;&#10;y&#13;&#10;z");
    }

    #[test]
    fn formata_numero() {
        assert_eq!(num(18.89765), "18.89765");
        assert_eq!(num(0.0), "0");
        assert_eq!(num(-0.0), "0");
        assert_eq!(num(10.0), "10");
        assert_eq!(num(718.1107), "718.1107");
        assert_eq!(num(1.5), "1.5");
    }

    #[test]
    fn exemplo_clientes() {
        let r: Report = serde_json::from_str(include_str!("../exemplos/clientes.json")).unwrap();
        let s = to_fr3_at(&r, 0.0);
        for c in [
            "<TfrxReport ",
            "ReportOptions.CreateDate=\"25569\"",
            "<item DataSet=\"Clientes\" DataSetName=\"Clientes\"/>",
            "<TfrxADOQuery ",
            "<TfrxDataPage ",
            "<TfrxReportPage ",
            "PaperSize=\"9\"",
            "<TfrxReportTitle ",
            "<TfrxPageHeader ",
            "<TfrxMasterData ",
            "<TfrxPageFooter ",
            "DataSet=\"Clientes\" DataSetName=\"Clientes\" RowCount=\"0\"",
            "<TfrxMemoView ",
            "<TfrxLineView ",
            "Width=\"718.1107\"",
            "Top=\"18.89765\"",
            "Font.Height=\"-21\"",
            "Frame.Typ=\"15\"",
            "HAlign=\"haCenter\"",
            "Text=\"[Clientes.&quot;nome&quot;]\"",
        ] {
            assert!(s.contains(c), "faltou {c}\n{s}");
        }
        assert!(!s.contains("Orientation"));
        // tags balanceadas: aberturas = fechamentos + autofechadas
        let opens = s.matches('<').count() - s.matches("</").count() - s.matches("<?").count();
        let closes = s.matches("</").count() + s.matches("/>").count();
        assert_eq!(opens, closes, "{s}");
    }

    /// Objeto a partir de JSON mínimo; `extra` entra como campos adicionais.
    fn obj(kind: &str, extra: &str) -> Obj {
        let j = format!(
            r##"{{"name":"O1","kind":"{kind}","left":1,"top":2,"width":50,"height":20,
            "font":{{"name":"Arial","size":10,"bold":false,"italic":false,"color":"#000000"}},
            "align":"Left"{text}{extra}}}"##,
            text = if extra.contains(r#""text":"#) {
                ""
            } else {
                r#","text":"t""#
            }
        );
        serde_json::from_str(&j).unwrap()
    }

    fn render(o: &Obj) -> String {
        let mut x = Xml::default();
        object(&mut x, o);
        x.out
    }

    fn report(bands: &str, extra: &str) -> Report {
        let j = format!(
            r#"{{"name":"R","datasets":[],"page":{{"paperWidth":210,"paperHeight":297,
            "margins":{{"left":10,"right":10,"top":10,"bottom":10}},"bands":[{bands}]}}{extra}}}"#
        );
        serde_json::from_str(&j).unwrap()
    }

    #[test]
    fn frame_por_lado() {
        let o = obj("Memo", r#","border":{"lines":{"left":true,"bottom":true}}"#);
        let s = render(&o);
        assert!(s.contains("Frame.Typ=\"9\""), "{s}");
        for n in ["Frame.Width", "Frame.Color", "Frame.Style"] {
            assert!(!s.contains(n), "{s}");
        }
        let s = render(&obj(
            "Memo",
            r#","border":{"lines":{"right":true,"top":true}}"#,
        ));
        assert!(s.contains("Frame.Typ=\"6\""), "{s}");
        assert!(!render(&obj("Memo", "")).contains("Frame."));
    }

    #[test]
    fn frame_estilo_largura_cor() {
        let b =
            r##","border":{"lines":{"top":true},"width":2.5,"color":"#ff8000","style":"DashDot"}"##;
        let s = render(&obj("Memo", b));
        assert!(s.contains("Frame.Width=\"2.5\""), "{s}");
        assert!(
            s.contains(&format!("Frame.Color=\"{}\"", 255 + (128 << 8))),
            "{s}"
        );
        assert!(s.contains("Frame.Style=\"fsDashDot\""), "{s}");
        for (n, v) in [
            ("Dash", "fsDash"),
            ("Dot", "fsDot"),
            ("DashDotDot", "fsDashDotDot"),
            ("Double", "fsDouble"),
        ] {
            let b = format!(r#","border":{{"lines":{{"top":true}},"style":"{n}"}}"#);
            assert!(render(&obj("Memo", &b)).contains(&format!("Frame.Style=\"{v}\"")));
        }
    }

    #[test]
    fn linha_usa_border() {
        let s = render(&obj(
            "Line",
            r##","border":{"width":3,"color":"#0000ff","style":"Dot"}"##,
        ));
        assert!(s.contains("<TfrxLineView "), "{s}");
        assert!(s.contains("Frame.Typ=\"4\""), "{s}");
        assert!(s.contains("Frame.Width=\"3\""), "{s}");
        assert!(s.contains("Frame.Color=\"16711680\""), "{s}");
        assert!(s.contains("Frame.Style=\"fsDot\""), "{s}");
        let s = render(&obj("Line", ""));
        assert!(
            !s.contains("Frame.Width") && !s.contains("Frame.Style"),
            "{s}"
        );
    }

    #[test]
    fn memo_formato_fill_valign() {
        let s = render(&obj(
            "Memo",
            r##","format":{"kind":"Numeric","formatStr":"%2.2n"},"fill":"#ff0000","valign":"Bottom","wordWrap":false,"stretch":true"##,
        ));
        assert!(s.contains("DisplayFormat.Kind=\"fkNumeric\""), "{s}");
        assert!(s.contains("DisplayFormat.FormatStr=\"%2.2n\""), "{s}");
        assert!(s.contains(" Color=\"255\""), "{s}");
        assert!(s.contains("VAlign=\"vaBottom\""), "{s}");
        assert!(s.contains("WordWrap=\"False\""), "{s}");
        assert!(s.contains("StretchMode=\"smActualHeight\""), "{s}");
        let s = render(&obj(
            "Memo",
            r#","valign":"Center","format":{"kind":"DateTime","formatStr":"dd/mm/yyyy"}"#,
        ));
        assert!(
            s.contains("VAlign=\"vaCenter\"") && s.contains("fkDateTime"),
            "{s}"
        );
        let s = render(&obj("Memo", ""));
        for n in [
            "VAlign",
            "WordWrap",
            "StretchMode",
            "DisplayFormat",
            "Highlight",
            " Color=",
        ] {
            assert!(!s.contains(n), "{n}\n{s}");
        }
    }

    #[test]
    fn memo_highlight() {
        let h = r##","highlight":{"condition":"<X> > 1","fontColor":"#ff0000","fill":"#0000ff","bold":true}"##;
        let s = render(&obj("Memo", h));
        assert!(
            s.contains("Highlight.Condition=\"&lt;X&gt; &gt; 1\""),
            "{s}"
        );
        assert!(s.contains("Highlight.Font.Color=\"255\""), "{s}");
        assert!(s.contains("Highlight.Font.Style=\"1\""), "{s}");
        assert!(s.contains("Highlight.Font.Name=\"Arial\""), "{s}");
        assert!(s.contains("Highlight.Font.Height=\"-13\""), "{s}");
        assert!(s.contains("Highlight.Font.Charset=\"1\""), "{s}");
        assert!(s.contains("Highlight.Color=\"16711680\""), "{s}");
        let h = r##","highlight":{"condition":"c","fontColor":"#000000"}"##;
        let s = render(&obj("Memo", h));
        assert!(s.contains("Highlight.Font.Style=\"0\""), "{s}");
        assert!(!s.contains("Highlight.Color"), "{s}");
    }

    #[test]
    fn banda_grupo_child_e_flags() {
        let b = r#"{"name":"G1","kind":"GroupHeader","height":20,"dataset":null,"objects":[],
            "condition":"Q.\"CIDADE\"","child":"Child1","startNewPage":true,"stretch":true},
            {"name":"Child1","kind":"Child","height":10,"dataset":null,"objects":[]},
            {"name":"D1","kind":"DetailData","height":10,"dataset":"Q","objects":[]},
            {"name":"M1","kind":"MasterData","height":10,"dataset":"Q","objects":[]}"#;
        let s = to_fr3_at(&report(b, ""), 0.0);
        let g = s.lines().find(|l| l.contains("<TfrxGroupHeader ")).unwrap();
        assert!(g.contains("Condition=\"Q.&quot;CIDADE&quot;\""), "{g}");
        assert!(g.contains("Child=\"Child1\""), "{g}");
        assert!(
            g.contains("StartNewPage=\"True\"") && g.contains("Stretched=\"True\""),
            "{g}"
        );
        let c = s.lines().find(|l| l.contains("<TfrxChild ")).unwrap();
        assert!(
            !c.contains("Child=") && !c.contains("StartNewPage") && !c.contains("Stretched"),
            "{c}"
        );
        let d = s.lines().find(|l| l.contains("<TfrxDetailData ")).unwrap();
        assert!(
            d.contains("DataSet=\"Q\" DataSetName=\"Q\" RowCount=\"0\""),
            "{d}"
        );
        assert!(s.contains("<TfrxMasterData "));
    }

    #[test]
    fn condition_so_no_group_header() {
        let b = r#"{"name":"M1","kind":"MasterData","height":10,"dataset":null,"objects":[],"condition":"X"}"#;
        assert!(!to_fr3_at(&report(b, ""), 0.0).contains("Condition"));
    }

    #[test]
    fn ordem_das_bandas() {
        let b = r#"{"name":"A","kind":"ColumnHeader","height":10,"dataset":null,"objects":[]},
            {"name":"B","kind":"Overlay","height":10,"dataset":null,"objects":[]}"#;
        let s = to_fr3_at(&report(b, ""), 0.0);
        assert!(s.find("<TfrxColumnHeader ").unwrap() < s.find("<TfrxOverlay ").unwrap());
    }

    #[test]
    fn shape_e_picture() {
        let s = render(&obj(
            "Shape",
            r##","shape":"RoundRectangle","fill":"#00ff00""##,
        ));
        assert!(
            s.contains("<TfrxShapeView ") && s.contains("Shape=\"skRoundRectangle\""),
            "{s}"
        );
        assert!(s.contains("Color=\"65280\""), "{s}");
        assert!(!render(&obj("Shape", "")).contains("Shape="));
        for (n, v) in [
            ("Ellipse", "skEllipse"),
            ("Triangle", "skTriangle"),
            ("Diamond", "skDiamond"),
            ("Diagonal1", "skDiagonal1"),
            ("Diagonal2", "skDiagonal2"),
        ] {
            assert!(
                render(&obj("Shape", &format!(r#","shape":"{n}""#)))
                    .contains(&format!("Shape=\"{v}\""))
            );
        }
        let s = render(&obj("Picture", ""));
        assert!(s.contains("<TfrxPictureView "), "{s}");
        for n in [
            "Stretched",
            "KeepAspectRatio",
            "Center",
            "DataField",
            "Frame.",
        ] {
            assert!(!s.contains(n), "{n}\n{s}");
        }
        let s = render(&obj(
            "Picture",
            r#","stretched":false,"keepAspect":false,"center":true,"dataset":"Q","field":"FOTO","border":{"lines":{"top":true}}"#,
        ));
        assert!(
            s.contains("Stretched=\"False\"")
                && s.contains("KeepAspectRatio=\"False\"")
                && s.contains("Center=\"True\""),
            "{s}"
        );
        assert!(s.contains("DataSet=\"Q\" DataSetName=\"Q\""), "{s}");
        assert!(
            s.contains("DataField=\"FOTO\"") && s.contains("Frame.Typ=\"4\""),
            "{s}"
        );
    }

    #[test]
    fn checkbox() {
        let s = render(&obj("CheckBox", r#","text":"<Q.\"ATIVO\">""#));
        assert!(s.contains("<TfrxCheckBoxView "), "{s}");
        assert!(s.contains("CheckStyle=\"csCheck\""), "{s}");
        assert!(
            s.contains("Expression=\"&lt;Q.&quot;ATIVO&quot;&gt;\""),
            "{s}"
        );
        assert!(!s.contains("Checked") && !s.contains("DataField"), "{s}");
        let s = render(&obj(
            "CheckBox",
            r#","checked":false,"checkStyle":"LineCross","dataset":"Q","field":"ATIVO""#,
        ));
        assert!(
            s.contains("Checked=\"False\"") && s.contains("CheckStyle=\"csLineCross\""),
            "{s}"
        );
        assert!(
            s.contains("DataSet=\"Q\" DataSetName=\"Q\"") && s.contains("DataField=\"ATIVO\""),
            "{s}"
        );
        assert!(!s.contains("Expression"), "{s}");
        for (n, v) in [("Cross", "csCross"), ("Plus", "csPlus")] {
            assert!(render(&obj("CheckBox", &format!(r#","checkStyle":"{n}""#))).contains(v));
        }
    }

    #[test]
    fn barcode_expressao_ou_texto() {
        let s = render(&obj("Barcode", r#","text":"[Q.\"CODIGO\"]""#));
        assert!(s.contains("<TfrxBarCodeView "), "{s}");
        assert!(
            s.contains("Expression=\"&lt;Q.&quot;CODIGO&quot;&gt;\""),
            "{s}"
        );
        assert!(!s.contains("Text="), "{s}");
        assert!(
            s.contains("BarType=\"bcCode128B\"")
                && s.contains("Rotation=\"0\"")
                && s.contains("Zoom=\"1\""),
            "{s}"
        );
        assert!(!s.contains("ShowText"), "{s}");
        let s = render(&obj(
            "Barcode",
            r#","text":"12345","barType":"bcCodeEAN13","showText":false"#,
        ));
        assert!(
            s.contains("Text=\"12345\"") && !s.contains("Expression"),
            "{s}"
        );
        assert!(
            s.contains("BarType=\"bcCodeEAN13\"") && s.contains("ShowText=\"False\""),
            "{s}"
        );
    }

    #[test]
    fn variaveis() {
        let r = report(
            "",
            r#","variables":[{"name":"Empresa","value":"'Acme & Cia'"},{"name":"N","value":"1"}]"#,
        );
        let s = to_fr3_at(&r, 0.0);
        assert!(s.contains("<Variables>"), "{s}");
        assert!(
            s.contains("<item Name=\"Empresa\" Value=\"'Acme &amp; Cia'\"/>"),
            "{s}"
        );
        assert!(s.contains("<item Name=\"N\" Value=\"1\"/>"), "{s}");
        assert!(s.contains("</Variables>"), "{s}");
        let s = to_fr3_at(&report("", ""), 0.0);
        assert!(s.contains("<Variables/>"), "{s}");
    }

    #[test]
    fn json_v1_com_frame_ainda_abre() {
        let j = r##"{"name":"R","datasets":[],"page":{"paperWidth":210,"paperHeight":297,
            "margins":{"left":10,"right":10,"top":10,"bottom":10},"bands":[
            {"name":"B","kind":"MasterData","height":20,"dataset":null,"objects":[
            {"name":"M","kind":"Memo","left":0,"top":0,"width":10,"height":10,"text":"x",
             "font":{"name":"Arial","size":10,"bold":false,"italic":false,"color":"#000000"},
             "align":"Left","frame":true}]}]}}"##;
        let r: Report = serde_json::from_str(j).unwrap();
        let o = &r.page.bands[0].objects[0];
        assert!(o.word_wrap && o.stretched && o.keep_aspect && o.checked && o.show_text);
        assert_eq!(o.bar_type, "bcCode128B");
        assert_eq!(o.border.width, 1.0);
        assert_eq!(o.border.color, "#000000");
        assert!(r.variables.is_empty());
        let s = to_fr3_at(&r, 0.0);
        assert!(!s.contains("Frame.Typ"), "{s}");
    }

    #[test]
    fn exemplo_v2_recursos() {
        let r: Report = serde_json::from_str(include_str!("../exemplos/clientes.json")).unwrap();
        let s = to_fr3_at(&r, 0.0);
        for c in [
            "<TfrxGroupHeader ",
            "Condition=\"Clientes.&quot;cidade&quot;\"",
            "DisplayFormat.Kind=\"fkNumeric\"",
            "Highlight.Condition=",
            "<TfrxCheckBoxView ",
            "<item Name=\"Empresa\"",
        ] {
            assert!(s.contains(c), "faltou {c}\n{s}");
        }
    }
}
