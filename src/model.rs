//! Modelo do relatório: contrato JSON entre o designer web e o gerador de fr3.
//! Medidas de objetos e bandas em pixels a 96 dpi (unidade nativa do FastReport);
//! papel e margens em milímetros.

use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Report {
    pub name: String,
    pub datasets: Vec<Dataset>,
    pub page: Page,
    /// Variáveis do relatório; `value` é expressão FR3 (string entre aspas simples).
    #[serde(default)]
    pub variables: Vec<Variable>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Variable {
    pub name: String,
    pub value: String,
}

fn yes() -> bool {
    true
}

fn black() -> String {
    "#000000".into()
}

fn one() -> f64 {
    1.0
}

fn code128b() -> String {
    "bcCode128B".into()
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Dataset {
    pub name: String,
    pub connection: Connection,
    pub sql: String,
    pub fields: Vec<String>,
}

/// Componente de query do FastReport gerado no TfrxDataPage.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum Connection {
    Ado,
    Ibx,
    Dbx,
    Fib,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Page {
    pub paper_width: f64,
    pub paper_height: f64,
    pub margins: Margins,
    pub bands: Vec<Band>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Margins {
    pub left: f64,
    pub right: f64,
    pub top: f64,
    pub bottom: f64,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Band {
    pub name: String,
    pub kind: BandKind,
    pub height: f64,
    /// Para MasterData e DetailData: nome do dataset.
    pub dataset: Option<String>,
    pub objects: Vec<Obj>,
    /// Só GroupHeader: expressão de agrupamento.
    #[serde(default)]
    pub condition: Option<String>,
    /// Nome de uma banda Child.
    #[serde(default)]
    pub child: Option<String>,
    #[serde(default)]
    pub start_new_page: bool,
    #[serde(default)]
    pub stretch: bool,
}

/// Na ordem visual do designer (e de empilhamento no fr3).
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum BandKind {
    ReportTitle,
    PageHeader,
    ColumnHeader,
    Header,
    GroupHeader,
    MasterData,
    DetailHeader,
    DetailData,
    DetailFooter,
    GroupFooter,
    Footer,
    ReportSummary,
    ColumnFooter,
    PageFooter,
    Overlay,
    Child,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Obj {
    pub name: String,
    pub kind: ObjKind,
    /// Posição relativa à banda.
    pub left: f64,
    pub top: f64,
    pub width: f64,
    pub height: f64,
    /// Texto do memo (campos no formato do FastReport: [Query1."NOME"]);
    /// no CheckBox, expressão booleana; no Barcode, o conteúdo.
    pub text: String,
    pub font: Font,
    pub align: HAlign,
    #[serde(default)]
    pub valign: VAlign,
    #[serde(default = "yes")]
    pub word_wrap: bool,
    #[serde(default)]
    pub stretch: bool,
    /// "#rrggbb"; None = transparente.
    #[serde(default)]
    pub fill: Option<String>,
    #[serde(default)]
    pub border: Border,
    #[serde(default)]
    pub format: Option<DisplayFormat>,
    #[serde(default)]
    pub highlight: Option<Highlight>,
    #[serde(default)]
    pub shape: ShapeKind,
    /// Picture e CheckBox ligados a campo.
    #[serde(default)]
    pub dataset: Option<String>,
    #[serde(default)]
    pub field: Option<String>,
    #[serde(default = "yes")]
    pub stretched: bool,
    #[serde(default = "yes")]
    pub keep_aspect: bool,
    #[serde(default)]
    pub center: bool,
    #[serde(default = "yes")]
    pub checked: bool,
    #[serde(default)]
    pub check_style: CheckStyle,
    #[serde(default = "code128b")]
    pub bar_type: String,
    #[serde(default = "yes")]
    pub show_text: bool,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum ObjKind {
    Memo,
    Line,
    Shape,
    Picture,
    CheckBox,
    Barcode,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum HAlign {
    Left,
    Center,
    Right,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub enum VAlign {
    #[default]
    Top,
    Center,
    Bottom,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub enum ShapeKind {
    #[default]
    Rectangle,
    RoundRectangle,
    Ellipse,
    Triangle,
    Diamond,
    Diagonal1,
    Diagonal2,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub enum CheckStyle {
    Cross,
    #[default]
    Check,
    LineCross,
    Plus,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub struct Lines {
    #[serde(default)]
    pub left: bool,
    #[serde(default)]
    pub right: bool,
    #[serde(default)]
    pub top: bool,
    #[serde(default)]
    pub bottom: bool,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub enum BorderStyle {
    #[default]
    Solid,
    Dash,
    Dot,
    DashDot,
    DashDotDot,
    Double,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Border {
    #[serde(default)]
    pub lines: Lines,
    #[serde(default = "one")]
    pub width: f64,
    /// "#rrggbb".
    #[serde(default = "black")]
    pub color: String,
    #[serde(default)]
    pub style: BorderStyle,
}

impl Default for Border {
    fn default() -> Self {
        Border {
            lines: Lines::default(),
            width: 1.0,
            color: black(),
            style: BorderStyle::Solid,
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum FormatKind {
    Numeric,
    DateTime,
    Boolean,
    Text,
}

/// Formato de exibição do memo; `format_str` em sintaxe Delphi (`%2.2n`, `dd/mm/yyyy`).
#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct DisplayFormat {
    pub kind: FormatKind,
    #[serde(default)]
    pub format_str: String,
}

/// Formatação condicional do memo.
#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Highlight {
    pub condition: String,
    #[serde(default = "black")]
    pub font_color: String,
    #[serde(default)]
    pub fill: Option<String>,
    #[serde(default)]
    pub bold: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Font {
    pub name: String,
    /// Pontos.
    pub size: f64,
    pub bold: bool,
    pub italic: bool,
    /// "#rrggbb".
    pub color: String,
}
