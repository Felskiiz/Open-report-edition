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
    let mut h: Vec<(&str, String)> = vec![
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
    ];
    if !r.author.is_empty() {
        h.push(("ReportOptions.Author", r.author.clone()));
    }
    if !r.description.is_empty() {
        h.push(("ReportOptions.Description.Text", r.description.clone()));
    }
    let script = if r.script.trim().is_empty() {
        "begin\r\n\r\nend.".to_string()
    } else {
        r.script.clone()
    };
    if let Some(p) = r.parent.as_ref().filter(|p| !p.is_empty()) {
        h.push(("ParentReport", p.clone()));
    }
    h.push(("ScriptLanguage", "PascalScript".into()));
    h.push(("ScriptText.Text", script));
    x.open_x("TfrxReport", &h, &r.extra, &r.events, false);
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
    if !r.styles.is_empty() {
        styles(&mut x, &r.styles);
    }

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
    for (i, c) in r.connections.iter().enumerate() {
        let (class, key) = match c.kind {
            Connection::Fd => ("TfrxFDDatabase", "DatabaseName"),
            Connection::Ado => ("TfrxADODatabase", "DatabaseName"),
            Connection::Ibx => ("TfrxIBXDatabase", "DatabaseName"),
            Connection::Dbx => ("TfrxDBXDatabase", "ConnectionName"),
            Connection::Fib => ("TfrxFIBDatabase", "DatabaseName"),
        };
        let mut a: Attrs = vec![("Name", c.name.clone())];
        if !c.database_name.is_empty() {
            a.push((key, c.database_name.clone()));
        }
        if !c.login_prompt {
            a.push(("LoginPrompt", "False".into()));
        }
        if !c.params.is_empty() {
            a.push(("Params.Text", c.params.join("\n")));
        }
        a.push(("PropData", prop_data(40.0 + i as f64 * 100.0, 4.0, &[])));
        x.open_x(class, &a, &c.extra, &NO_EVENTS, true);
    }
    for (i, d) in r.datasets.iter().enumerate() {
        let class = match (&d.component, d.connection) {
            (Some(c), _) if !c.is_empty() => c.as_str(),
            (_, Connection::Fd) => "TfrxFDQuery",
            (_, Connection::Ado) => "TfrxADOQuery",
            (_, Connection::Ibx) => "TfrxIBXQuery",
            (_, Connection::Dbx) => "TfrxDBXQuery",
            (_, Connection::Fib) => "TfrxFIBQuery",
        };
        let at = |k: &str, def: f64| {
            d.extra
                .iter()
                .find(|(n, _)| n == k)
                .and_then(|(_, v)| v.replace(',', ".").parse().ok())
                .unwrap_or(def)
        };
        let (left, top) = (at("Left", 40.0 + i as f64 * 100.0), at("Top", 40.0));
        let mut a: Attrs = vec![
            ("UserName", d.name.clone()),
            ("Name", d.name.clone()),
            ("CloseDataSource", "True".into()),
            ("BCDToCurrency", "False".into()),
            ("IgnoreDupParams", "False".into()),
            ("SQL.Text", d.sql.clone()),
            ("Left", num(left)),
            ("Top", num(top)),
        ];
        if let Some(db) = d.database.as_ref().filter(|s| !s.is_empty()) {
            a.push(("Database", db.clone()));
        }
        if let Some(m) = d.master.as_ref().filter(|s| !s.is_empty()) {
            a.push(("Master", m.clone()));
        }
        // O FireDAC do VCL lê os parâmetros só como elemento <Parameters>, não no PropData;
        // as outras classes recusam o elemento ("cannot find class Parameters").
        let as_el = class.starts_with("TfrxFD") && !d.params.is_empty();
        if !d.params.is_empty() && !as_el {
            a.push(("PropData", prop_data(left, top, &d.params)));
        }
        x.open_x(class, &a, &d.extra, &NO_EVENTS, !as_el);
        if as_el {
            x.open("Parameters", &[], false);
            for p in &d.params {
                let at = [
                    ("Name", p.name.clone()),
                    ("DataType", p.data_type.clone()),
                    ("Expression", p.expression.clone()),
                ];
                x.open("item", &at, true);
            }
            x.close("Parameters");
            x.close(class);
        }
    }
    x.close("TfrxDataPage");

    for (pi, p) in r.all_pages().into_iter().enumerate() {
        if p.kind == PageKind::Dialog {
            dialog_page(&mut x, p, pi);
            continue;
        }
        let page_name = if p.name.is_empty() {
            format!("Page{}", pi + 1)
        } else {
            p.name.clone()
        };
        let mut attrs: Attrs = vec![
            ("Name", page_name),
            ("PaperWidth", num(p.paper_width)),
            ("PaperHeight", num(p.paper_height)),
            (
                "PaperSize",
                paper_size(p.paper_width, p.paper_height).to_string(),
            ),
        ];
        if p.orientation == Orientation::Landscape || p.paper_width > p.paper_height {
            attrs.push(("Orientation", "poLandscape".into()));
        }
        attrs.extend([
            ("LeftMargin", num(p.margins.left)),
            ("RightMargin", num(p.margins.right)),
            ("TopMargin", num(p.margins.top)),
            ("BottomMargin", num(p.margins.bottom)),
        ]);
        if p.columns > 1 {
            let w = p.column_width;
            let pos: Vec<String> = (0..p.columns).map(|i| num(i as f64 * w)).collect();
            attrs.push(("Columns", p.columns.to_string()));
            attrs.push(("ColumnWidth", num(w)));
            attrs.push(("ColumnPositions.Text", pos.join("\n")));
        } else {
            attrs.push(("ColumnWidth", "0".into()));
            attrs.push(("ColumnPositions.Text", "".into()));
        }
        attrs.extend([("HGuides.Text", "".into()), ("VGuides.Text", "".into())]);
        if p.print_on_previous_page {
            attrs.push(("PrintOnPreviousPage", "True".into()));
        }
        if p.title_before_header {
            attrs.push(("TitleBeforeHeader", "True".into()));
        }
        if p.mirror_margins {
            attrs.push(("MirrorMargins", "True".into()));
        }
        if let Some(pd) = p.background.as_deref().and_then(picture_prop_data) {
            attrs.push(("BackPicture.PropData", pd));
        }
        x.open_x("TfrxReportPage", &attrs, &p.extra, &p.events, false);

        let width = (p.paper_width - p.margins.left - p.margins.right) * MM_TO_PX;
        let mut top = GAP;
        // O VCL tira as bandas de grupo e liga cada Footer à banda de dados logo acima:
        // Footer sai colado ao MasterData e DetailFooter ao DetailData.
        let mut bands: Vec<&Band> = Vec::new();
        for b in &p.bands {
            let data = match b.kind {
                BandKind::Footer => BandKind::MasterData,
                BandKind::DetailFooter => BandKind::DetailData,
                _ => {
                    bands.push(b);
                    continue;
                }
            };
            let i = bands.iter().rposition(|x| x.kind == data).map_or(bands.len(), |i| i + 1);
            bands.insert(i, b);
        }
        for b in bands {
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
                a.push(("RowCount", b.row_count.to_string()));
            } else if b.row_count > 0 {
                a.push(("RowCount", b.row_count.to_string()));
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
            if b.columns > 0 {
                a.push(("Columns", b.columns.to_string()));
                a.push(("ColumnWidth", num(b.column_width)));
                a.push(("ColumnGap", num(b.column_gap)));
            }
            if let Some(f) = b.filter.as_ref().filter(|f| !f.is_empty()) {
                a.push(("Filter", f.clone()));
            }
            for (on, name) in [
                (b.allow_split, "AllowSplit"),
                (b.keep_together, "KeepTogether"),
                (b.keep_header, "KeepHeader"),
                (b.reprint_on_new_page, "ReprintOnNewPage"),
            ] {
                if on {
                    a.push((name, "True".into()));
                }
            }
            for (on, name) in [
                (b.print_on_first_page, "PrintOnFirstPage"),
                (b.print_on_last_page, "PrintOnLastPage"),
                (b.visible, "Visible"),
            ] {
                if !on {
                    a.push((name, "False".into()));
                }
            }
            // O VCL não tem TfrxDetailHeader/Footer: Header antes e Footer depois do DetailData.
            let kind = match kind.as_str() {
                "DetailHeader" => "Header",
                "DetailFooter" => "Footer",
                k => k,
            };
            x.open_x(
                &format!("Tfrx{kind}"),
                &a,
                &b.extra,
                &b.events,
                b.objects.is_empty(),
            );
            if !b.objects.is_empty() {
                for o in &b.objects {
                    object(&mut x, o);
                }
                x.close(&format!("Tfrx{kind}"));
            }
            top += b.height + GAP;
        }
        for o in &p.raw_objects {
            object(&mut x, o);
        }
        x.close("TfrxReportPage");
    }
    x.close("TfrxReport");
    x.out
}

/// Papel padrão do Delphi (TPrinter) pela medida em mm, em qualquer orientação.
fn paper_size(w: f64, h: f64) -> u32 {
    let (a, b) = if w < h { (w, h) } else { (h, w) };
    let is = |pw: f64, ph: f64| (a - pw).abs() < 0.5 && (b - ph).abs() < 0.5;
    if is(210.0, 297.0) {
        9
    } else if is(215.9, 279.4) {
        1
    } else if is(215.9, 355.6) {
        5
    } else if is(297.0, 420.0) {
        8
    } else if is(148.0, 210.0) {
        11
    } else if is(176.0, 250.0) || is(182.0, 257.0) {
        13
    } else {
        256
    }
}

/// `<Styles>` do relatório: um `item` por estilo.
fn styles(x: &mut Xml, ss: &[Style]) {
    x.open("Styles", &[], false);
    for s in ss {
        let mut a: Attrs = vec![("Name", s.name.clone())];
        if let Some(f) = &s.font {
            a.push(("Font.Charset", "1".into()));
            a.push(("Font.Color", bgr(&f.color)));
            a.push(("Font.Height", font_height(f)));
            a.push(("Font.Name", f.name.clone()));
            a.push(("Font.Style", font_style(f).to_string()));
        }
        if let Some(b) = &s.border {
            a.push(("Frame.Typ", lines_typ(b).to_string()));
            frame_look(&mut a, b);
        }
        if let Some(c) = &s.fill {
            a.push(("Fill.BackColor", bgr(c)));
        }
        x.open("item", &a, true);
    }
    x.close("Styles");
}

/// Página de diálogo (TfrxDialogPage) com os controles em px.
fn dialog_page(x: &mut Xml, p: &Page, pi: usize) {
    let name = if p.name.is_empty() {
        format!("DialogPage{}", pi + 1)
    } else {
        p.name.clone()
    };
    // O modelo guarda a área interna; Width/Height do VCL somam borda (16) e título (39).
    let (w, h) = (
        if p.width > 0.0 { p.width } else { 320.0 },
        if p.height > 0.0 { p.height } else { 240.0 },
    );
    let a: Attrs = vec![
        ("Name", name),
        ("Font.Charset", "1".into()),
        ("Font.Color", "0".into()),
        ("Font.Height", "-11".into()),
        ("Font.Name", "Tahoma".into()),
        ("Font.Style", "0".into()),
        ("BorderStyle", "bsDialog".into()),
        ("Caption", p.caption.clone()),
        ("Height", num(h + 39.0)),
        ("ClientHeight", num(h)),
        ("Left", "0".into()),
        ("Top", "0".into()),
        ("Width", num(w + 16.0)),
        ("ClientWidth", num(w)),
        ("Position", "poScreenCenter".into()),
    ];
    x.open_x(
        "TfrxDialogPage",
        &a,
        &p.extra,
        &p.events,
        p.controls.is_empty(),
    );
    if p.controls.is_empty() {
        return;
    }
    for c in &p.controls {
        control(x, c);
    }
    x.close("TfrxDialogPage");
}

fn control(x: &mut Xml, c: &Control) {
    let class = match c.kind {
        ControlKind::Button => "TfrxButtonControl",
        ControlKind::BitBtn => "TfrxBitBtnControl",
        ControlKind::Label => "TfrxLabelControl",
        ControlKind::Edit => "TfrxEditControl",
        ControlKind::CheckBox => "TfrxCheckBoxControl",
        ControlKind::ComboBox => "TfrxComboBoxControl",
        ControlKind::DateEdit => "TfrxDateEditControl",
        ControlKind::GroupBox => "TfrxGroupBoxControl",
        ControlKind::Custom => c.class.as_str(),
    };
    let mut a: Attrs = vec![
        ("Name", c.name.clone()),
        ("Left", num(c.left)),
        ("Top", num(c.top)),
        ("Width", num(c.width)),
        ("Height", num(c.height)),
    ];
    match c.kind {
        ControlKind::Button | ControlKind::BitBtn => {
            a.push(("Caption", c.caption.clone()));
            if c.modal_result != 0 {
                a.push(("ModalResult", c.modal_result.to_string()));
            }
        }
        ControlKind::Label | ControlKind::GroupBox => a.push(("Caption", c.caption.clone())),
        ControlKind::Custom => {
            if !c.caption.is_empty() {
                a.push(("Caption", c.caption.clone()));
            }
        }
        ControlKind::Edit => a.push(("Text", c.text.clone())),
        ControlKind::CheckBox => {
            a.push(("Caption", c.caption.clone()));
            if c.checked {
                a.push(("Checked", "True".into()));
            }
        }
        ControlKind::ComboBox => {
            a.push(("Items.Text", c.items.join("\n")));
            a.push(("Text", c.text.clone()));
        }
        ControlKind::DateEdit => {}
    }
    x.open_x(class, &a, &c.extra, &c.events, c.children.is_empty());
    if !c.children.is_empty() {
        for k in &c.children {
            control(x, k);
        }
        x.close(class);
    }
}

// --- PropData: stream TWriter do Delphi, em hex maiúsculo ---

fn hex(b: &[u8]) -> String {
    b.iter().map(|v| format!("{v:02X}")).collect()
}

/// Nome de propriedade: tamanho de 1 byte e o texto.
fn put_name(o: &mut Vec<u8>, s: &str) {
    o.push(s.len() as u8);
    o.extend(s.bytes());
}

/// Inteiro: 0x02 int8, 0x03 int16 LE ou 0x04 int32 LE.
fn put_int(o: &mut Vec<u8>, v: i32) {
    if (-128..=127).contains(&v) {
        o.extend([0x02, v as i8 as u8]);
    } else if (-32768..=32767).contains(&v) {
        o.push(0x03);
        o.extend((v as i16).to_le_bytes());
    } else {
        o.push(0x04);
        o.extend(v.to_le_bytes());
    }
}

/// String: 0x06 + 1 byte de tamanho (até 255) ou 0x0C + 4 bytes.
fn put_str(o: &mut Vec<u8>, s: &str) {
    if s.len() <= 255 {
        o.extend([0x06, s.len() as u8]);
    } else {
        o.push(0x0C);
        o.extend((s.len() as u32).to_le_bytes());
    }
    o.extend(s.bytes());
}

/// Entidades usadas dentro do texto do item de Parameters (`<` `>` `"` `&`).
fn param_entities(s: &str) -> String {
    s.replace('&', "&#38;")
        .replace('<', "&#60;")
        .replace('>', "&#62;")
        .replace('"', "&#34;")
}

/// PropData de componente do TfrxDataPage: pLeft/pTop e, se houver, Parameters.
fn prop_data(left: f64, top: f64, params: &[Param]) -> String {
    let mut b = Vec::new();
    put_name(&mut b, "pLeft");
    put_int(&mut b, left.round() as i32);
    put_name(&mut b, "pTop");
    put_int(&mut b, top.round() as i32);
    if !params.is_empty() {
        put_name(&mut b, "Parameters");
        b.push(0x01);
        for p in params {
            let item = format!(
                " Name=\"{}\" DataType=\"{}\" Expression=\"{}\"",
                param_entities(&p.name),
                param_entities(&p.data_type),
                param_entities(&p.expression)
            );
            b.push(0x01);
            put_str(&mut b, &item);
            b.push(0x00);
        }
        b.push(0x00);
    }
    hex(&b)
}

/// Decodifica base64 (padrão ou URL-safe), ignorando espaços; None se houver lixo.
fn base64_decode(s: &str) -> Option<Vec<u8>> {
    let mut out = Vec::new();
    let (mut acc, mut bits) = (0u32, 0u32);
    for c in s.bytes() {
        let v = match c {
            b'A'..=b'Z' => c - b'A',
            b'a'..=b'z' => c - b'a' + 26,
            b'0'..=b'9' => c - b'0' + 52,
            b'+' | b'-' => 62,
            b'/' | b'_' => 63,
            b'=' => break,
            b' ' | b'\n' | b'\r' | b'\t' => continue,
            _ => return None,
        };
        acc = (acc << 6) | v as u32;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push((acc >> bits) as u8);
            acc &= (1 << bits) - 1;
        }
    }
    Some(out)
}

/// Picture.PropData de um data URL PNG: `Data`, tamanho (classe + PNG) e `TPngImage`.
fn picture_prop_data(url: &str) -> Option<String> {
    let png = base64_decode(url.split_once(',').map_or(url, |(_, d)| d))?;
    if !png.starts_with(&[0x89, b'P', b'N', b'G']) {
        return None;
    }
    let mut b = Vec::new();
    put_name(&mut b, "Data");
    b.push(0x0A);
    b.extend(((1 + 9 + png.len()) as u32).to_le_bytes());
    put_name(&mut b, "TPngImage");
    b.extend(png);
    Some(hex(&b))
}

/// RTF do TfrxRichView: o texto é usado como está se já for RTF, senão é envolvido.
fn rtf_text(t: &str) -> String {
    if t.starts_with("{\\rtf") {
        return t.into();
    }
    let mut s = String::from("{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Arial;}}\\f0\\fs20 ");
    for c in t.chars() {
        match c {
            '\\' => s.push_str("\\\\"),
            '{' => s.push_str("\\{"),
            '}' => s.push_str("\\}"),
            '\r' => {}
            '\n' => s.push_str("\\par "),
            c if c.is_ascii() => s.push(c),
            c => {
                for u in c.encode_utf16(&mut [0; 2]) {
                    let _ = write!(s, "\\u{}?", *u as i16);
                }
            }
        }
    }
    s.push_str("\\par}");
    s
}

/// PropData do TfrxRichView: `RichEdit`, tamanho e RTF cru.
fn rich_prop_data(rtf: &str) -> String {
    let mut b = Vec::new();
    put_name(&mut b, "RichEdit");
    b.push(0x0A);
    b.extend((rtf.len() as u32).to_le_bytes());
    b.extend(rtf.bytes());
    hex(&b)
}

static NO_EVENTS: Events = Events::new();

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

/// Bits de Font.Style: negrito 1, itálico 2, sublinhado 4, tachado 8.
fn font_style(f: &Font) -> u8 {
    f.bold as u8 + 2 * f.italic as u8 + 4 * f.underline as u8 + 8 * f.strike as u8
}

/// Font.Height em px negativos (96 dpi) a partir dos pontos.
fn font_height(f: &Font) -> String {
    format!("-{}", (f.size * 96.0 / 72.0).round())
}

/// Frame.Typ por lado: esq 1, dir 2, topo 4, base 8.
fn lines_typ(b: &Border) -> u8 {
    let l = &b.lines;
    l.left as u8 + 2 * l.right as u8 + 4 * l.top as u8 + 8 * l.bottom as u8
}

/// Frame.Typ mais o visual da borda.
fn frame(a: &mut Attrs, b: &Border) {
    let typ = lines_typ(b);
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

/// `raw_xml` com Left/Top/Width/Height da tag de abertura trocados pelos do modelo.
fn raw_patch(o: &Obj) -> String {
    let Some(end) = o.raw_xml.find('>') else {
        return o.raw_xml.clone();
    };
    let mut tag = o.raw_xml[..end].to_string();
    let rest = &o.raw_xml[end..];
    for (k, v) in [
        ("Left", o.left),
        ("Top", o.top),
        ("Width", o.width),
        ("Height", o.height),
    ] {
        let key = format!(" {k}=\"");
        if let Some(i) = tag.find(&key) {
            let a = i + key.len();
            if let Some(l) = tag[a..].find('"') {
                let cur = tag[a..a + l]
                    .replace(',', ".")
                    .parse::<f64>()
                    .unwrap_or(f64::NAN);
                if !((cur - v).abs() < 1e-4) {
                    tag.replace_range(a..a + l, &num(v));
                }
            }
        } else if v.abs() > 1e-4 {
            let at = tag.len() - usize::from(tag.ends_with('/'));
            tag.insert_str(at, &format!("{key}{}\"", num(v)));
        }
    }
    tag + rest
}

fn object(x: &mut Xml, o: &Obj) {
    if o.kind == ObjKind::Raw {
        x.raw(&raw_patch(o));
        return;
    }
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
        ObjKind::Raw => {}
        ObjKind::Memo | ObjKind::SysMemo => {
            let mut a = pos(o.width, o.height);
            let style = font_style(&o.font);
            let align = match o.align {
                HAlign::Left => "haLeft",
                HAlign::Center => "haCenter",
                HAlign::Right => "haRight",
                HAlign::Justify => "haBlock",
            };
            let height = font_height(&o.font);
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
            memo_extras(&mut a, o);
            a.push(("Text", o.text.clone()));
            let class = if o.kind == ObjKind::SysMemo {
                "TfrxSysMemoView"
            } else {
                "TfrxMemoView"
            };
            x.open_x(class, &a, &o.extra, &o.events, true);
        }
        ObjKind::Line => {
            let horizontal = o.width >= o.height;
            let mut a = if o.diagonal {
                pos(o.width, o.height)
            } else if horizontal {
                pos(o.width, 0.0)
            } else {
                pos(0.0, o.height)
            };
            a.push(("Color", "0".into()));
            if o.arrow_start {
                a.push(("ArrowStart", "True".into()));
            }
            if o.arrow_end {
                a.push(("ArrowEnd", "True".into()));
            }
            if o.diagonal {
                a.push(("Frame.Typ", "0".into()));
                a.push(("Diagonal", "True".into()));
            } else {
                a.push(("Frame.Typ", if horizontal { "4" } else { "1" }.into()));
            }
            frame_look(&mut a, &o.border);
            x.open_x("TfrxLineView", &a, &o.extra, &o.events, true);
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
            x.open_x("TfrxShapeView", &a, &o.extra, &o.events, true);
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
            if let Some(pd) = o.image.as_deref().and_then(picture_prop_data) {
                a.push(("Picture.PropData", pd));
            }
            x.open_x("TfrxPictureView", &a, &o.extra, &o.events, true);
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
            x.open_x("TfrxCheckBoxView", &a, &o.extra, &o.events, true);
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
            x.open_x("TfrxBarCodeView", &a, &o.extra, &o.events, true);
        }
        ObjKind::Gradient => {
            let mut a = pos(o.width, o.height);
            let begin = o.fill.as_deref().map_or(0xff_ffff, color_bgr);
            let end = o.end_color.as_deref().map_or(0xff_ffff, color_bgr);
            let style = match o.gradient {
                GradientStyle::Horizontal => "gsHorizontal",
                GradientStyle::Vertical => "gsVertical",
                GradientStyle::Elliptic => "gsElliptic",
                GradientStyle::Rectangle => "gsRectangle",
                GradientStyle::VertCenter => "gsVertCenter",
                GradientStyle::HorizCenter => "gsHorizCenter",
            };
            a.push(("BeginColor", begin.to_string()));
            a.push(("EndColor", end.to_string()));
            a.push(("Style", style.into()));
            frame(&mut a, &o.border);
            x.open_x("TfrxGradientView", &a, &o.extra, &o.events, true);
        }
        ObjKind::Rich => {
            let mut a = pos(o.width, o.height);
            a.push(("GapX", "2".into()));
            a.push(("GapY", "1".into()));
            frame(&mut a, &o.border);
            a.push(("PropData", rich_prop_data(&rtf_text(&o.text))));
            x.open_x("TfrxRichView", &a, &o.extra, &o.events, true);
        }
        ObjKind::SubReport => {
            let mut a = pos(o.width, o.height);
            if let Some(pg) = o.page.as_ref().filter(|s| !s.is_empty()) {
                a.push(("Page", pg.clone()));
            }
            x.open_x("TfrxSubreport", &a, &o.extra, &o.events, true);
        }
        ObjKind::CrossTab => {
            let mut a = pos(o.width, o.height);
            if let Some(d) = o.dataset.as_ref().filter(|s| !s.is_empty()) {
                a.push(("DataSet", d.clone()));
                a.push(("DataSetName", d.clone()));
            }
            a.push(("RowFields.Text", o.row_fields.join("\n")));
            a.push(("ColumnFields.Text", o.column_fields.join("\n")));
            a.push(("CellFields.Text", o.cell_fields.join("\n")));
            a.push(("RowLevels", o.row_fields.len().to_string()));
            a.push(("ColumnLevels", o.column_fields.len().to_string()));
            a.push(("CellLevels", o.cell_fields.len().to_string()));
            x.open_x("TfrxDBCrossView", &a, &o.extra, &o.events, true);
        }
    }
}

/// Atributos finos do memo (e do SysMemo), só quando diferem do padrão do FR.
fn memo_extras(a: &mut Attrs, o: &Obj) {
    if o.rotation != 0 {
        a.push(("Rotation", o.rotation.to_string()));
    }
    if o.line_spacing != 0.0 {
        a.push(("LineSpacing", num(o.line_spacing)));
    }
    if o.char_spacing != 0.0 {
        a.push(("CharSpacing", num(o.char_spacing)));
    }
    if o.paragraph_gap != 0.0 {
        a.push(("ParagraphGap", num(o.paragraph_gap)));
    }
    if o.allow_html {
        a.push(("AllowHTMLTags", "True".into()));
    }
    if o.auto_width {
        a.push(("AutoWidth", "True".into()));
    }
    if o.shadow > 0.0 {
        a.push(("Frame.DropShadow", "True".into()));
        a.push(("Frame.ShadowWidth", num(o.shadow)));
    }
    if let Some(g) = o.gap_x {
        a.push(("GapX", num(g)));
    }
    if let Some(g) = o.gap_y {
        a.push(("GapY", num(g)));
    }
    if let Some(u) = o.url.as_ref().filter(|u| !u.is_empty()) {
        a.push(("Hyperlink.Kind", "hkURL".into()));
        // Expression é compilada como script: URL fixa vai em Value, que é literal
        let expr = u.contains('<') || u.starts_with('\'');
        a.push((if expr { "Hyperlink.Expression" } else { "Hyperlink.Value" }, u.clone()));
    }
    if !o.tag_str.is_empty() {
        a.push(("TagStr", o.tag_str.clone()));
    }
    if !o.visible {
        a.push(("Visible", "False".into()));
    }
    if let Some(s) = o.style.as_ref().filter(|s| !s.is_empty()) {
        a.push(("Style", s.clone()));
    }
    if o.hide_zeros {
        a.push(("HideZeros", "True".into()));
    }
    if o.suppress_repeated {
        a.push(("SuppressRepeated", "True".into()));
    }
    if !o.clipped {
        a.push(("Clipped", "False".into()));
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

    /// Como `open`, mais `extra` por cima: atributo de mesmo nome troca o valor.
    fn open_x<'a>(
        &mut self,
        name: &str,
        attrs: &[(&'a str, String)],
        extra: &'a [(String, String)],
        ev: &'a Events,
        self_close: bool,
    ) {
        let mut all: Vec<(&str, String)> = attrs.to_vec();
        for (k, v) in extra {
            match all.iter_mut().find(|(n, _)| n == k) {
                Some(e) => e.1 = v.clone(),
                None => all.push((k.as_str(), v.clone())),
            }
        }
        all.extend(ev.iter().map(|(k, v)| (k.as_str(), v.clone())));
        self.open(name, &all, self_close);
    }

    /// Reemite um elemento XML pronto.
    fn raw(&mut self, xml: &str) {
        let _ = writeln!(self.out, "{}{}", "  ".repeat(self.depth), xml.trim());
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
        let r: Report = serde_json::from_str(include_str!("../../exemplos/clientes.json")).unwrap();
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
            r##"{{"name":"O1","kind":"{kind}","left":1,"top":2,"width":50,"height":20{font}{align}{text}{extra}}}"##,
            font = if extra.contains(r#""font":"#) {
                ""
            } else {
                r##","font":{"name":"Arial","size":10,"bold":false,"italic":false,"color":"#000000"}"##
            },
            align = if extra.contains(r#""align":"#) {
                ""
            } else {
                r#","align":"Left""#
            },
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
        let o = &r.all_pages()[0].bands[0].objects[0];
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
        let r: Report = serde_json::from_str(include_str!("../../exemplos/clientes.json")).unwrap();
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

    #[test]
    fn varias_paginas() {
        let band = r#"{"name":"B","kind":"MasterData","height":20,"dataset":null,"objects":[]}"#;
        let pg = |n: &str| {
            format!(
                r#"{{"name":"{n}","paperWidth":210,"paperHeight":297,"margins":{{"left":10,"right":10,"top":10,"bottom":10}},"bands":[{band}]}}"#
            )
        };
        let json = format!(
            r#"{{"name":"R","datasets":[],"pages":[{},{}]}}"#,
            pg("Capa"),
            pg("")
        );
        let r: Report = serde_json::from_str(&json).unwrap();
        let x = to_fr3(&r);
        assert_eq!(x.matches("<TfrxReportPage").count(), 2);
        assert!(x.contains(r#"Name="Capa""#));
        assert!(x.contains(r#"Name="Page2""#));
        let out: serde_json::Value = serde_json::to_value(&r).unwrap();
        assert!(out.get("page").is_none());
    }

    /// Primeira linha com o elemento `tag` (início `<tag `).
    fn linha<'a>(s: &'a str, tag: &str) -> &'a str {
        s.lines()
            .find(|l| l.trim_start().starts_with(&format!("<{tag}")))
            .unwrap_or_else(|| panic!("sem {tag}\n{s}"))
    }

    fn tem(s: &str, itens: &[&str]) {
        for c in itens {
            assert!(s.contains(c), "faltou {c}\n{s}");
        }
    }

    fn sem(s: &str, itens: &[&str]) {
        for c in itens {
            assert!(!s.contains(c), "sobrou {c}\n{s}");
        }
    }

    #[test]
    fn cabecalho_script_styles_autor() {
        let ex = r##","script":"var X: Integer;\nbegin\nend.","description":"Desc\nlinha 2","author":"Michel",
            "styles":[{"name":"Titulo","font":{"name":"Arial","size":12,"bold":true,"italic":false,"underline":true,"strike":true,"color":"#ff0000"},
            "border":{"lines":{"bottom":true},"width":2},"fill":"#0000ff"},{"name":"Vazio"}]"##;
        let s = to_fr3_at(&report("", ex), 0.0);
        tem(
            &s,
            &[
                "ScriptText.Text=\"var X: Integer;&#13;&#10;begin&#13;&#10;end.\"",
                "ReportOptions.Description.Text=\"Desc&#13;&#10;linha 2\"",
                "ReportOptions.Author=\"Michel\"",
                "<Styles>",
            ],
        );
        let it = linha(&s, "item Name=\"Titulo\"");
        tem(
            it,
            &[
                "Font.Color=\"255\"",
                "Font.Height=\"-16\"",
                "Font.Style=\"13\"",
                "Frame.Typ=\"8\"",
                "Frame.Width=\"2\"",
                "Fill.BackColor=\"16711680\"",
            ],
        );
        sem(
            linha(&s, "item Name=\"Vazio\""),
            &["Font.", "Frame.", "Fill."],
        );
        assert!(s.find("<Styles>").unwrap() < s.find("<TfrxDataPage ").unwrap());
        sem(&s, &["<Style/>"]);
        // sem script nem estilos: padrão antigo
        let s = to_fr3_at(&report("", ""), 0.0);
        tem(&s, &["ScriptText.Text=\"begin&#13;&#10;&#13;&#10;end.\""]);
        sem(&s, &["Description", "Author", "<Style"]);
    }

    #[test]
    fn conexoes_database_e_master() {
        let ex = r#","connections":[
            {"name":"DB1","kind":"Ibx","databaseName":"C:\\x.fdb","params":["user_name=SYSDBA","password=x"]},
            {"name":"DB2","kind":"Dbx","databaseName":"Devart","loginPrompt":true},
            {"name":"DB3","kind":"Ado"},{"name":"DB4","kind":"Fib"}],
            "datasets":[{"name":"Q","connection":"Ibx","sql":"select 1","fields":[],"database":"DB1","master":"M"},
            {"name":"M","connection":"Ibx","sql":"select 2","fields":[]}]"#;
        let r: Report =
            serde_json::from_str(&format!(r#"{{"name":"R","page":{{"bands":[]}}{ex}}}"#)).unwrap();
        let s = to_fr3_at(&r, 0.0);
        let c = linha(&s, "TfrxIBXDatabase");
        tem(
            c,
            &[
                "Name=\"DB1\"",
                "DatabaseName=\"C:\\x.fdb\"",
                "LoginPrompt=\"False\"",
                "Params.Text=\"user_name=SYSDBA&#13;&#10;password=x\"",
                "PropData=\"05704C6566740228",
            ],
        );
        let c = linha(&s, "TfrxDBXDatabase");
        tem(c, &["ConnectionName=\"Devart\""]);
        sem(c, &["LoginPrompt", "Params.Text"]);
        tem(&s, &["<TfrxADODatabase ", "<TfrxFIBDatabase "]);
        let q = linha(&s, "TfrxIBXQuery UserName=\"Q\"");
        tem(q, &["Database=\"DB1\"", "Master=\"M\""]);
        sem(q, &["PropData"]);
        let m = s.lines().find(|l| l.contains("Name=\"M\"")).unwrap();
        sem(m, &["Database=", "Master="]);
        // conexões antes das queries
        assert!(s.find("TfrxIBXDatabase").unwrap() < s.find("TfrxIBXQuery").unwrap());
    }

    #[test]
    fn prop_data_posicao_e_params() {
        // pLeft 92 / pTop 76 como no arquivo real
        assert_eq!(prop_data(92.0, 76.0, &[]), "05704C656674025C0470546F70024C");
        // acima de 127 vira int16; acima de 32767, int32
        assert_eq!(
            prop_data(300.0, 4.0, &[]),
            "05704C656674032C010470546F700204"
        );
        assert_eq!(
            prop_data(40000.0, 4.0, &[]),
            "05704C65667404409C00000470546F700204"
        );
        let p: Vec<Param> = serde_json::from_str(
            r#"[{"name":"ClinID","dataType":"ftString","expression":"<Rec.\"ClinID\">"},
            {"name":"N","expression":"1"}]"#,
        )
        .unwrap();
        let item = |s: &str| format!("0106{:02X}{}00", s.len(), hex(s.as_bytes()));
        let e1 =
            " Name=\"ClinID\" DataType=\"ftString\" Expression=\"&#60;Rec.&#34;ClinID&#34;&#62;\"";
        let e2 = " Name=\"N\" DataType=\"ftString\" Expression=\"1\"";
        let esperado = format!(
            "05704C6566740378010470546F70024C0A506172616D657465727301{}{}00",
            item(e1),
            item(e2)
        );
        assert_eq!(prop_data(376.0, 76.0, &p), esperado);
        // no real: 0A Parameters 01 01 06 <len> ' Name=...' 00 00
        assert!(prop_data(0.0, 0.0, &p[..1]).ends_with("220000"));
        // via gerador
        let ex = r#","datasets":[{"name":"Q","connection":"Ado","sql":"s","fields":[],
            "params":[{"name":"A","expression":"<M.\"A\">"}]}]"#;
        let r: Report =
            serde_json::from_str(&format!(r#"{{"name":"R","page":{{"bands":[]}}{ex}}}"#)).unwrap();
        let s = to_fr3_at(&r, 0.0);
        let q = linha(&s, "TfrxADOQuery");
        tem(q, &["PropData=\"05704C6566740228", "Left=\"40\""]);
        tem(q, &[&hex(b"Parameters")]);
    }

    #[test]
    fn footer_colado_ao_master_data() {
        let j = r#"{"name":"R","datasets":[],"pages":[{"name":"P","bands":[
            {"name":"G","kind":"GroupHeader","height":20,"objects":[]},
            {"name":"M","kind":"MasterData","height":20,"objects":[]},
            {"name":"DH","kind":"DetailHeader","height":20,"objects":[]},
            {"name":"D","kind":"DetailData","height":20,"objects":[]},
            {"name":"DF","kind":"DetailFooter","height":20,"objects":[]},
            {"name":"GF","kind":"GroupFooter","height":20,"objects":[]},
            {"name":"F","kind":"Footer","height":20,"objects":[]}]}]}"#;
        let s = to_fr3_at(&serde_json::from_str(j).unwrap(), 0.0);
        let at = |n: &str| s.find(&format!("Name=\"{n}\"")).unwrap();
        let o = ["G", "M", "F", "DH", "D", "DF", "GF"].map(at);
        assert!(o.windows(2).all(|w| w[0] < w[1]), "{s}");
    }

    #[test]
    fn fd_params_em_elemento_e_dialogo_com_area_interna() {
        let j = r#"{"name":"R","page":{"bands":[]},"datasets":[{"name":"Q","connection":"Fd","sql":"s","fields":[],
            "params":[{"name":"A","expression":"1"}]}],
            "pages":[{"name":"Page1","bands":[]},{"name":"D","kind":"Dialog","caption":"F","width":300,"height":200,"controls":[]}]}"#;
        let r: Report = serde_json::from_str(j).unwrap();
        let s = to_fr3_at(&r, 0.0);
        let q = linha(&s, "TfrxFDQuery");
        sem(q, &["PropData"]);
        tem(&s, &["<Parameters>", "<item Name=\"A\""]);
        let d = linha(&s, "TfrxDialogPage");
        tem(d, &["Width=\"316\"", "ClientWidth=\"300\"", "Height=\"239\"", "ClientHeight=\"200\"", "Font.Name=\"Tahoma\""]);
    }

    #[test]
    fn dbx_com_flag_de_elemento_vai_no_propdata() {
        let j = r#"{"name":"R","page":{"bands":[]},"datasets":[{"name":"Q","connection":"Dbx","sql":"s","fields":[],
            "params":[{"name":"A","expression":"1"}],"paramsAsElement":true}]}"#;
        let s = to_fr3_at(&serde_json::from_str(j).unwrap(), 0.0);
        tem(linha(&s, "TfrxDBXQuery"), &["PropData"]);
        sem(&s, &["<Parameters>"]);
    }

    #[test]
    fn sem_estilos_nao_emite_style_vazio() {
        let s = to_fr3_at(&report("", ""), 0.0);
        assert!(!s.contains("<Style"));
    }

    #[test]
    fn pagina_paisagem_colunas_papel() {
        let pg = |w: f64, h: f64, extra: &str| {
            let j = format!(
                r#"{{"name":"R","datasets":[],"pages":[{{"name":"P","paperWidth":{w},"paperHeight":{h}{extra},"bands":[]}}]}}"#
            );
            to_fr3_at(&serde_json::from_str(&j).unwrap(), 0.0)
        };
        for (w, h, n) in [
            (210.0, 297.0, 9),
            (297.0, 210.0, 9),
            (215.9, 279.4, 1),
            (215.9, 355.6, 5),
            (297.0, 420.0, 8),
            (148.0, 210.0, 11),
            (176.0, 250.0, 13),
            (100.0, 100.0, 256),
        ] {
            let s = pg(w, h, "");
            assert!(s.contains(&format!("PaperSize=\"{n}\"")), "{w}x{h}\n{s}");
        }
        let s = pg(297.0, 210.0, r#","orientation":"Landscape""#);
        tem(&s, &["Orientation=\"poLandscape\"", "PaperWidth=\"297\""]);
        sem(
            &pg(210.0, 297.0, ""),
            &["Orientation", "Columns", "PrintOnPreviousPage"],
        );
        let s = pg(
            210.0,
            297.0,
            r#","columns":3,"columnWidth":60,"printOnPreviousPage":true,"titleBeforeHeader":true,"mirrorMargins":true"#,
        );
        tem(
            &s,
            &[
                "Columns=\"3\"",
                "ColumnWidth=\"60\"",
                "ColumnPositions.Text=\"0&#13;&#10;60&#13;&#10;120\"",
                "PrintOnPreviousPage=\"True\"",
                "TitleBeforeHeader=\"True\"",
                "MirrorMargins=\"True\"",
            ],
        );
        // fundo da página: mesmo formato do Picture
        let s = pg(
            210.0,
            297.0,
            r#","background":"data:image/png;base64,iVBORw0KGgo=""#,
        );
        tem(&s, &["BackPicture.PropData=\"04446174610A12000000"]);
    }

    #[test]
    fn pagina_de_dialogo() {
        let j = r#"{"name":"R","datasets":[],"pages":[
            {"name":"Page1","bands":[]},
            {"name":"Dlg","kind":"Dialog","caption":"Filtro","width":300,"height":140,
             "events":{"OnShow":"DlgOnShow"},
             "controls":[
              {"name":"B1","kind":"Button","left":10,"top":90,"width":75,"height":25,"caption":"OK","modalResult":1,"events":{"OnClick":"B1OnClick"}},
              {"name":"B2","kind":"Button","left":90,"top":90,"width":75,"height":25,"caption":"Fechar"},
              {"name":"L1","kind":"Label","left":8,"top":8,"width":40,"height":13,"caption":"Nome"},
              {"name":"E1","kind":"Edit","left":60,"top":8,"width":100,"height":21,"text":"abc"},
              {"name":"C1","kind":"CheckBox","left":8,"top":40,"width":80,"height":17,"caption":"Ativo","checked":true},
              {"name":"CB1","kind":"ComboBox","left":8,"top":60,"width":100,"height":21,"items":["a","b"],"text":"a"},
              {"name":"D1","kind":"DateEdit","left":120,"top":60,"width":90,"height":21}]}]}"#;
        let s = to_fr3_at(&serde_json::from_str(j).unwrap(), 0.0);
        tem(
            linha(&s, "TfrxDialogPage"),
            &[
                "Name=\"Dlg\"",
                "BorderStyle=\"bsDialog\"",
                "Caption=\"Filtro\"",
                "Height=\"140\"",
                "Width=\"300\"",
                "Left=\"0\"",
                "Top=\"0\"",
                "Position=\"poScreenCenter\"",
                "OnShow=\"DlgOnShow\"",
            ],
        );
        let b1 = linha(&s, "TfrxButtonControl Name=\"B1\"");
        tem(
            b1,
            &[
                "Caption=\"OK\"",
                "ModalResult=\"1\"",
                "OnClick=\"B1OnClick\"",
                "Left=\"10\"",
                "Height=\"25\"",
            ],
        );
        sem(linha(&s, "TfrxButtonControl Name=\"B2\""), &["ModalResult"]);
        tem(linha(&s, "TfrxLabelControl"), &["Caption=\"Nome\""]);
        tem(linha(&s, "TfrxEditControl"), &["Text=\"abc\""]);
        tem(
            linha(&s, "TfrxCheckBoxControl"),
            &["Caption=\"Ativo\"", "Checked=\"True\""],
        );
        tem(
            linha(&s, "TfrxComboBoxControl"),
            &["Items.Text=\"a&#13;&#10;b\"", "Text=\"a\""],
        );
        tem(linha(&s, "TfrxDateEditControl"), &["Width=\"90\""]);
        assert!(s.find("<TfrxReportPage ").unwrap() < s.find("<TfrxDialogPage ").unwrap());
        assert!(s.contains("</TfrxDialogPage>"));
        let opens = s.matches('<').count() - s.matches("</").count() - s.matches("<?").count();
        assert_eq!(
            opens,
            s.matches("</").count() + s.matches("/>").count(),
            "{s}"
        );
    }

    #[test]
    fn banda_opcoes_e_filtro() {
        let b = r#"{"name":"M1","kind":"MasterData","height":10,"dataset":"Q","objects":[],
            "columns":2,"columnWidth":300.5,"columnGap":10,"rowCount":5,"filter":"<Q.\"A\"> > 1",
            "allowSplit":true,"keepTogether":true,"keepHeader":true,"reprintOnNewPage":true,
            "printOnFirstPage":false,"printOnLastPage":false,"visible":false,
            "events":{"OnBeforePrint":"M1OnBeforePrint","OnAfterData":"M1OnAfterData"}},
            {"name":"D1","kind":"DetailData","height":10,"dataset":null,"objects":[],"rowCount":3},
            {"name":"F1","kind":"PageFooter","height":10,"dataset":null,"objects":[]}"#;
        let s = to_fr3_at(&report(b, ""), 0.0);
        tem(
            linha(&s, "TfrxMasterData"),
            &[
                "RowCount=\"5\"",
                "Columns=\"2\"",
                "ColumnWidth=\"300.5\"",
                "ColumnGap=\"10\"",
                "Filter=\"&lt;Q.&quot;A&quot;&gt; &gt; 1\"",
                "AllowSplit=\"True\"",
                "KeepTogether=\"True\"",
                "KeepHeader=\"True\"",
                "ReprintOnNewPage=\"True\"",
                "PrintOnFirstPage=\"False\"",
                "PrintOnLastPage=\"False\"",
                "Visible=\"False\"",
                "OnBeforePrint=\"M1OnBeforePrint\"",
                "OnAfterData=\"M1OnAfterData\"",
            ],
        );
        let d = linha(&s, "TfrxDetailData");
        tem(d, &["RowCount=\"3\""]);
        sem(
            d,
            &[
                "DataSet",
                "Columns",
                "Filter",
                "Visible",
                "PrintOn",
                "AllowSplit",
            ],
        );
        sem(
            linha(&s, "TfrxPageFooter"),
            &["RowCount", "Columns", "Visible", "KeepTogether"],
        );
    }

    #[test]
    fn hyperlink_literal_vai_em_value() {
        let s = render(&obj("Memo", r#","url":"https://github.com/Felskiiz/open-fast-report""#));
        tem(&s, &["Hyperlink.Value=\"https://github.com/Felskiiz/open-fast-report\""]);
        sem(&s, &["Hyperlink.Expression"]);
    }

    #[test]
    fn memo_fino_e_sysmemo() {
        let s = render(&obj(
            "Memo",
            r##","align":"Justify","rotation":90,"lineSpacing":2,"charSpacing":0.5,"paragraphGap":3,
            "allowHtml":true,"autoWidth":true,"shadow":4,"gapX":5,"gapY":0,"url":"<Q.\"U\">","tagStr":"t1",
            "visible":false,"style":"Titulo","hideZeros":true,"suppressRepeated":true,"clipped":false,
            "font":{"name":"Arial","size":10,"underline":true,"strike":true,"bold":true},
            "events":{"OnClick":"O1OnClick"}"##,
        ));
        tem(
            &s,
            &[
                "<TfrxMemoView ",
                "HAlign=\"haBlock\"",
                "Rotation=\"90\"",
                "LineSpacing=\"2\"",
                "CharSpacing=\"0.5\"",
                "ParagraphGap=\"3\"",
                "AllowHTMLTags=\"True\"",
                "AutoWidth=\"True\"",
                "Frame.DropShadow=\"True\"",
                "Frame.ShadowWidth=\"4\"",
                "GapX=\"5\"",
                "GapY=\"0\"",
                "Hyperlink.Kind=\"hkURL\"",
                "Hyperlink.Expression=\"&lt;Q.&quot;U&quot;&gt;\"",
                "TagStr=\"t1\"",
                "Visible=\"False\"",
                "Style=\"Titulo\"",
                "HideZeros=\"True\"",
                "SuppressRepeated=\"True\"",
                "Clipped=\"False\"",
                "Font.Style=\"13\"",
                "OnClick=\"O1OnClick\"",
            ],
        );
        // padrões não aparecem
        sem(
            &render(&obj("Memo", "")),
            &[
                "Rotation",
                "LineSpacing",
                "CharSpacing",
                "ParagraphGap",
                "AllowHTML",
                "AutoWidth",
                "DropShadow",
                "GapX",
                "GapY",
                "Hyperlink",
                "TagStr",
                "Visible",
                " Style=",
                "HideZeros",
                "SuppressRepeated",
                "Clipped",
                "haBlock",
                "On",
            ],
        );
        let s = render(&obj("SysMemo", r#","text":"[PAGE#]""#));
        tem(
            &s,
            &["<TfrxSysMemoView ", "Text=\"[PAGE#]\"", "HAlign=\"haLeft\""],
        );
        sem(&s, &["<TfrxMemoView"]);
    }

    #[test]
    fn linha_com_setas_e_diagonal() {
        let s = render(&obj("Line", r#","arrowStart":true,"arrowEnd":true"#));
        tem(
            &s,
            &[
                "ArrowStart=\"True\"",
                "ArrowEnd=\"True\"",
                "Frame.Typ=\"4\"",
                "Height=\"0\"",
            ],
        );
        sem(&render(&obj("Line", "")), &["Arrow", "Diagonal"]);
        let s = render(&obj("Line", r#","diagonal":true,"arrowEnd":true"#));
        tem(
            &s,
            &[
                "Diagonal=\"True\"",
                "Width=\"50\"",
                "Height=\"20\"",
                "Frame.Typ=\"0\"",
                "ArrowEnd",
            ],
        );
        sem(&s, &["ArrowStart"]);
    }

    #[test]
    fn gradiente() {
        let s = render(&obj(
            "Gradient",
            r##","fill":"#ff0000","endColor":"#0000ff","gradient":"Elliptic""##,
        ));
        tem(
            &s,
            &[
                "<TfrxGradientView ",
                "BeginColor=\"255\"",
                "EndColor=\"16711680\"",
                "Style=\"gsElliptic\"",
            ],
        );
        // padrão: branco → branco, horizontal
        let s = render(&obj("Gradient", ""));
        tem(
            &s,
            &[
                "BeginColor=\"16777215\"",
                "EndColor=\"16777215\"",
                "Style=\"gsHorizontal\"",
            ],
        );
        for (n, v) in [
            ("Vertical", "gsVertical"),
            ("Rectangle", "gsRectangle"),
            ("VertCenter", "gsVertCenter"),
            ("HorizCenter", "gsHorizCenter"),
        ] {
            let s = render(&obj("Gradient", &format!(r#","gradient":"{n}""#)));
            assert!(s.contains(&format!("Style=\"{v}\"")), "{s}");
        }
    }

    #[test]
    fn picture_png_embutido() {
        let s = render(&obj(
            "Picture",
            r#","image":"data:image/png;base64,iVBORw0KGgo=""#,
        ));
        // 04 Data | 0A | 1+9+8 = 18 LE | 09 TPngImage | assinatura PNG
        tem(
            &s,
            &[
                "Picture.PropData=\"04446174610A120000000954506E67496D6167658950 4E470D0A1A0A\""
                    .replace(' ', "")
                    .as_str(),
            ],
        );
        // não-PNG ou base64 inválido: não embute
        sem(
            &render(&obj("Picture", r#","image":"data:image/png;base64,AAAA""#)),
            &["PropData"],
        );
        sem(
            &render(&obj("Picture", r#","image":"data:image/png;base64,@@@""#)),
            &["PropData"],
        );
        sem(&render(&obj("Picture", "")), &["PropData"]);
        assert_eq!(base64_decode("TWFu").unwrap(), b"Man");
        assert_eq!(base64_decode("TWE=").unwrap(), b"Ma");
        assert_eq!(base64_decode("TW\nFu").unwrap(), b"Man");
    }

    #[test]
    fn rich_com_rtf() {
        let rtf = r"{\rtf1\ansi Oi\par}";
        let s = render(&obj(
            "Rich",
            &format!(r#","text":"{}""#, rtf.replace('\\', "\\\\")),
        ));
        let esperado = format!(
            "0852696368456469740A{:02X}000000{}",
            rtf.len(),
            hex(rtf.as_bytes())
        );
        tem(
            &s,
            &[
                "<TfrxRichView ",
                "GapX=\"2\"",
                "GapY=\"1\"",
                &format!("PropData=\"{esperado}\""),
            ],
        );
        // texto puro é envolvido e escapado
        let r = rtf_text("a{b}\\c\nçd");
        assert!(
            r.starts_with("{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Arial;}}\\f0\\fs20 "),
            "{r}"
        );
        assert!(r.ends_with("\\par}"), "{r}");
        assert!(r.contains("a\\{b\\}\\\\c\\par \\u231?d"), "{r}");
        let s = render(&obj("Rich", r#","text":"puro""#));
        let r = rtf_text("puro");
        tem(
            &s,
            &[&format!("08526963684564697 40A{:02X}000000", r.len()).replace(' ', "")],
        );
    }

    #[test]
    fn subreport_e_crosstab() {
        let s = render(&obj("SubReport", r#","page":"Page2""#));
        tem(
            &s,
            &[
                "<TfrxSubreport ",
                "Page=\"Page2\"",
                "Name=\"O1\"",
                "Width=\"50\"",
            ],
        );
        sem(&render(&obj("SubReport", "")), &["Page="]);
        let s = render(&obj(
            "CrossTab",
            r#","dataset":"Q","rowFields":["ANO","MES"],"columnFields":["PROD"],"cellFields":["VALOR"]"#,
        ));
        tem(
            &s,
            &[
                "<TfrxDBCrossView ",
                "DataSet=\"Q\"",
                "DataSetName=\"Q\"",
                "RowFields.Text=\"ANO&#13;&#10;MES\"",
                "ColumnFields.Text=\"PROD\"",
                "CellFields.Text=\"VALOR\"",
                "RowLevels=\"2\"",
                "ColumnLevels=\"1\"",
                "CellLevels=\"1\"",
            ],
        );
        sem(&s, &["PropData"]);
    }

    #[test]
    fn eventos_em_todos_os_donos() {
        let ev = r#","events":{"OnBeforePrint":"XOnBeforePrint"}"#;
        for k in [
            "Shape",
            "Picture",
            "CheckBox",
            "Barcode",
            "Gradient",
            "Rich",
            "SubReport",
            "CrossTab",
            "Line",
        ] {
            let s = render(&obj(k, ev));
            assert!(s.contains("OnBeforePrint=\"XOnBeforePrint\""), "{k}\n{s}");
        }
        let b = format!(
            r#"{{"name":"B","kind":"PageHeader","height":10,"dataset":null,"objects":[
            {{"name":"M","kind":"Memo","left":0,"top":0,"width":5,"height":5,"text":"x"{ev}}}],"events":{{"OnBeforePrint":"BOnBeforePrint"}}}}"#
        );
        let s = to_fr3_at(&report(&b, ""), 0.0);
        tem(
            linha(&s, "TfrxPageHeader"),
            &["OnBeforePrint=\"BOnBeforePrint\""],
        );
        tem(
            linha(&s, "TfrxMemoView"),
            &["OnBeforePrint=\"XOnBeforePrint\""],
        );
        let r = report("", "");
        let mut r = r;
        r.page
            .as_mut()
            .unwrap()
            .events
            .insert("OnActivate".into(), "POnActivate".into());
        tem(
            linha(&to_fr3_at(&r, 0.0), "TfrxReportPage"),
            &["OnActivate=\"POnActivate\""],
        );
    }
}
