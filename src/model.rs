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
    /// Só para MasterData: nome do dataset.
    pub dataset: Option<String>,
    pub objects: Vec<Obj>,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum BandKind {
    ReportTitle,
    PageHeader,
    Header,
    MasterData,
    Footer,
    ReportSummary,
    PageFooter,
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
    /// Texto do memo; campos no formato do FastReport: [Query1."NOME"].
    pub text: String,
    pub font: Font,
    pub align: HAlign,
    pub frame: bool,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum ObjKind {
    Memo,
    Line,
    Shape,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum HAlign {
    Left,
    Center,
    Right,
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
