//! Modelo do relatório: contrato JSON entre o designer web e o gerador de fr3.
//! Medidas de objetos e bandas em pixels a 96 dpi (unidade nativa do FastReport);
//! papel e margens em milímetros.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Eventos: nome do evento FR (`OnBeforePrint`) → nome da procedure no script.
pub type Events = BTreeMap<String, String>;

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Report {
    pub name: String,
    #[serde(default)]
    pub connections: Vec<DbConnection>,
    pub datasets: Vec<Dataset>,
    #[serde(default)]
    pub pages: Vec<Page>,
    /// Formato v2, uma página só; lido e nunca gravado.
    #[serde(default, skip_serializing)]
    pub page: Option<Page>,
    /// Variáveis do relatório; `value` é expressão FR3 (string entre aspas simples).
    #[serde(default)]
    pub variables: Vec<Variable>,
    /// PascalScript com `\n`; vazio = `begin end.` padrão.
    #[serde(default)]
    pub script: String,
    #[serde(default)]
    pub styles: Vec<Style>,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub author: String,
    /// Eventos do `TfrxReport` (`OnStartReport`, `OnStopReport`…).
    #[serde(default)]
    pub events: Events,
    /// `ParentReport` do fr3: relatório pai, caminho relativo a este arquivo.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub parent: Option<String>,
    /// Nomes de páginas, bandas e objetos vindos do pai; preenchido ao abrir.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub inherited: Vec<String>,
    /// Atributos do fr3 sem campo próprio, na ordem original: pares [nome, valor].
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub extra: Vec<(String, String)>,
}

impl Report {
    /// Páginas na ordem do relatório, aceitando o `page` do formato v2.
    pub fn all_pages(&self) -> Vec<&Page> {
        if self.pages.is_empty() {
            self.page.iter().collect()
        } else {
            self.pages.iter().collect()
        }
    }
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

fn white() -> String {
    "#ffffff".into()
}

fn one() -> f64 {
    1.0
}

fn code128b() -> String {
    "bcCode128B".into()
}

fn arial() -> String {
    "Arial".into()
}

fn ten() -> f64 {
    10.0
}

fn a4w() -> f64 {
    210.0
}

fn a4h() -> f64 {
    297.0
}

/// Componente de banco (TfrxADODatabase etc.) no TfrxDataPage.
#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct DbConnection {
    pub name: String,
    pub kind: Connection,
    /// ADO: connection string; IBX/FIB: caminho do banco; DBX: ConnectionName.
    #[serde(default)]
    pub database_name: String,
    #[serde(default)]
    pub login_prompt: bool,
    /// Linhas `chave=valor` (Params.Text).
    #[serde(default)]
    pub params: Vec<String>,
    /// Atributos do banco sem campo no modelo (`[nome, valor]`); o export os reemite.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub extra: Vec<(String, String)>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Dataset {
    pub name: String,
    pub connection: Connection,
    pub sql: String,
    pub fields: Vec<String>,
    /// Nome de um `DbConnection` (atributo Database=).
    #[serde(default)]
    pub database: Option<String>,
    /// Parâmetros `:Nome` do SQL; mestre-detalhe se liga pela expressão.
    #[serde(default)]
    pub params: Vec<Param>,
    /// Os params vieram como elemento `<Parameters>` filho (não no PropData); o export mantém a forma.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub params_as_element: bool,
    /// Dataset mestre (atributo Master=).
    #[serde(default)]
    pub master: Option<String>,
    /// Classe original do componente (`TfrxFDQuery`); None = a da `connection`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub component: Option<String>,
    /// Atributos do fr3 sem campo próprio, na ordem original: pares [nome, valor].
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub extra: Vec<(String, String)>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Param {
    pub name: String,
    /// Tipo Delphi: ftString, ftInteger, ftDate, ftFloat...
    #[serde(default = "ft_string")]
    pub data_type: String,
    /// Expressão FR, ex.: `<Mestre."ID">`.
    #[serde(default)]
    pub expression: String,
}

fn ft_string() -> String {
    "ftString".into()
}

/// Componente de query do FastReport gerado no TfrxDataPage.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum Connection {
    Fd,
    Ado,
    Ibx,
    Dbx,
    Fib,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Style {
    pub name: String,
    #[serde(default)]
    pub font: Option<Font>,
    #[serde(default)]
    pub border: Option<Border>,
    #[serde(default)]
    pub fill: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub enum PageKind {
    #[default]
    Report,
    Dialog,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub enum Orientation {
    #[default]
    Portrait,
    Landscape,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Page {
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub kind: PageKind,
    #[serde(default = "a4w")]
    pub paper_width: f64,
    #[serde(default = "a4h")]
    pub paper_height: f64,
    #[serde(default)]
    pub orientation: Orientation,
    #[serde(default)]
    pub margins: Margins,
    #[serde(default)]
    pub bands: Vec<Band>,
    /// Colunas da página; 0 ou 1 = sem colunas. Largura em mm.
    #[serde(default)]
    pub columns: u32,
    #[serde(default)]
    pub column_width: f64,
    #[serde(default)]
    pub print_on_previous_page: bool,
    #[serde(default)]
    pub title_before_header: bool,
    #[serde(default)]
    pub mirror_margins: bool,
    /// Imagem de fundo, data URL PNG.
    #[serde(default)]
    pub background: Option<String>,
    #[serde(default)]
    pub events: Events,
    /// Página de diálogo: título, tamanho em px e controles.
    #[serde(default)]
    pub caption: String,
    #[serde(default)]
    pub width: f64,
    #[serde(default)]
    pub height: f64,
    #[serde(default)]
    pub controls: Vec<Control>,
    /// Objetos fora de banda, guardados como XML e reemitidos como estão.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub raw_objects: Vec<Obj>,
    /// Atributos do fr3 sem campo próprio, na ordem original: pares [nome, valor].
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub extra: Vec<(String, String)>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Margins {
    pub left: f64,
    pub right: f64,
    pub top: f64,
    pub bottom: f64,
}

impl Default for Margins {
    fn default() -> Self {
        Margins {
            left: 10.0,
            right: 10.0,
            top: 10.0,
            bottom: 10.0,
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum ControlKind {
    Button,
    Label,
    Edit,
    CheckBox,
    ComboBox,
    DateEdit,
    GroupBox,
    BitBtn,
    /// Classe própria (`class`), todo o resto em `extra`.
    Custom,
}

/// Controle de página de diálogo (TfrxButtonControl etc.), em px.
#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Control {
    pub name: String,
    pub kind: ControlKind,
    pub left: f64,
    pub top: f64,
    pub width: f64,
    pub height: f64,
    #[serde(default)]
    pub caption: String,
    #[serde(default)]
    pub text: String,
    /// Button: 0 nenhum, 1 OK, 2 Cancel.
    #[serde(default)]
    pub modal_result: i32,
    /// ComboBox: Items.Text.
    #[serde(default)]
    pub items: Vec<String>,
    #[serde(default)]
    pub checked: bool,
    #[serde(default)]
    pub events: Events,
    /// Classe do componente quando `kind` é Custom.
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub class: String,
    /// Controles contidos (GroupBox etc.), com left/top relativos a este.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub children: Vec<Control>,
    /// Atributos do fr3 sem campo próprio, na ordem original: pares [nome, valor].
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub extra: Vec<(String, String)>,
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
    /// Bandas de dados: colunas (px), linhas sem dataset, filtro.
    #[serde(default)]
    pub columns: u32,
    #[serde(default)]
    pub column_width: f64,
    #[serde(default)]
    pub column_gap: f64,
    #[serde(default)]
    pub row_count: u32,
    #[serde(default)]
    pub filter: Option<String>,
    #[serde(default)]
    pub allow_split: bool,
    #[serde(default)]
    pub keep_together: bool,
    #[serde(default)]
    pub keep_header: bool,
    #[serde(default)]
    pub reprint_on_new_page: bool,
    #[serde(default = "yes")]
    pub print_on_first_page: bool,
    #[serde(default = "yes")]
    pub print_on_last_page: bool,
    #[serde(default = "yes")]
    pub visible: bool,
    #[serde(default)]
    pub events: Events,
    /// Atributos do fr3 sem campo próprio, na ordem original: pares [nome, valor].
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub extra: Vec<(String, String)>,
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
    /// no CheckBox, expressão booleana; no Barcode, o conteúdo; no Rich, RTF.
    pub text: String,
    #[serde(default)]
    pub font: Font,
    #[serde(default)]
    pub align: HAlign,
    #[serde(default)]
    pub valign: VAlign,
    #[serde(default = "yes")]
    pub word_wrap: bool,
    #[serde(default)]
    pub stretch: bool,
    /// "#rrggbb"; None = transparente. No Gradient, a cor inicial.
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
    /// Picture, CheckBox e CrossTab ligados a dataset.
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
    // --- v3: memo fino ---
    /// Graus: 0, 90, 180, 270.
    #[serde(default)]
    pub rotation: i32,
    #[serde(default)]
    pub line_spacing: f64,
    #[serde(default)]
    pub char_spacing: f64,
    #[serde(default)]
    pub paragraph_gap: f64,
    #[serde(default)]
    pub allow_html: bool,
    #[serde(default)]
    pub auto_width: bool,
    /// Largura da sombra em px; 0 = sem sombra.
    #[serde(default)]
    pub shadow: f64,
    /// Margem interna; None = padrão do FR (2/1).
    #[serde(default)]
    pub gap_x: Option<f64>,
    #[serde(default)]
    pub gap_y: Option<f64>,
    /// Hyperlink hkURL (expressão ou texto).
    #[serde(default)]
    pub url: Option<String>,
    #[serde(default)]
    pub tag_str: String,
    #[serde(default = "yes")]
    pub visible: bool,
    /// Nome de um `Style` do relatório.
    #[serde(default)]
    pub style: Option<String>,
    #[serde(default)]
    pub hide_zeros: bool,
    #[serde(default)]
    pub suppress_repeated: bool,
    #[serde(default = "yes")]
    pub clipped: bool,
    #[serde(default)]
    pub events: Events,
    // --- v3: linha ---
    #[serde(default)]
    pub arrow_start: bool,
    #[serde(default)]
    pub arrow_end: bool,
    /// Linha diagonal: (left,top) → (left+width, top+height).
    #[serde(default)]
    pub diagonal: bool,
    // --- v3: gradiente ---
    #[serde(default = "white_opt")]
    pub end_color: Option<String>,
    #[serde(default)]
    pub gradient: GradientStyle,
    // --- v3: picture embutida, data URL PNG ---
    #[serde(default)]
    pub image: Option<String>,
    // --- v3: subreport → nome da página ---
    #[serde(default)]
    pub page: Option<String>,
    // --- v3: crosstab ---
    #[serde(default)]
    pub row_fields: Vec<String>,
    #[serde(default)]
    pub column_fields: Vec<String>,
    #[serde(default)]
    pub cell_fields: Vec<String>,
    /// Kind Raw: elemento XML original (Chart, Table, Gauge, OLE...), reemitido verbatim.
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub raw_xml: String,
    /// Atributos do fr3 sem campo próprio, na ordem original: pares [nome, valor].
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub extra: Vec<(String, String)>,
}

fn white_opt() -> Option<String> {
    Some(white())
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum ObjKind {
    Memo,
    SysMemo,
    Line,
    Shape,
    Picture,
    CheckBox,
    Barcode,
    Gradient,
    Rich,
    SubReport,
    CrossTab,
    /// View desconhecida: ver `raw_xml`.
    Raw,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub enum HAlign {
    #[default]
    Left,
    Center,
    Right,
    Justify,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub enum VAlign {
    #[default]
    Top,
    Center,
    Bottom,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Default)]
pub enum GradientStyle {
    #[default]
    Horizontal,
    Vertical,
    Elliptic,
    Rectangle,
    VertCenter,
    HorizCenter,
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
    #[serde(default = "arial")]
    pub name: String,
    /// Pontos.
    #[serde(default = "ten")]
    pub size: f64,
    #[serde(default)]
    pub bold: bool,
    #[serde(default)]
    pub italic: bool,
    #[serde(default)]
    pub underline: bool,
    #[serde(default)]
    pub strike: bool,
    /// "#rrggbb".
    #[serde(default = "black")]
    pub color: String,
}

impl Default for Font {
    fn default() -> Self {
        Font {
            name: arial(),
            size: 10.0,
            bold: false,
            italic: false,
            underline: false,
            strike: false,
            color: black(),
        }
    }
}
