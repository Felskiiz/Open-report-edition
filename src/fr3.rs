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
    x.open("Variables", &[], true);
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
        if b.kind == BandKind::MasterData
            && let Some(ds) = &b.dataset
        {
            a.push(("DataSet", ds.clone()));
            a.push(("DataSetName", ds.clone()));
            a.push(("RowCount", "0".into()));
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

fn object(x: &mut Xml, o: &Obj) {
    let pos = |w: f64, h: f64| {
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
            a.extend([
                ("Font.Charset", "1".into()),
                ("Font.Color", color_bgr(&o.font.color).to_string()),
                (
                    "Font.Height",
                    format!("-{}", (o.font.size * 96.0 / 72.0).round()),
                ),
                ("Font.Name", o.font.name.clone()),
                ("Font.Style", style.to_string()),
                ("HAlign", align.into()),
                ("ParentFont", "False".into()),
            ]);
            if o.frame {
                a.push(("Frame.Typ", "15".into()));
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
            x.open("TfrxLineView", &a, true);
        }
        ObjKind::Shape => x.open("TfrxShapeView", &pos(o.width, o.height), true),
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
}
