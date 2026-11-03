// Gerado por gerar_dados.py a partir de curva_abc.fr3 (Page1). Não editar à mão.

pub struct Obj { pub nome: &'static str, pub tipo: &'static str, pub x: f32, pub y: f32, pub w: f32, pub h: f32, pub texto: &'static str, pub alinh: char, pub negrito: bool, pub fonte: f32, pub moldura: u8, pub fundo: Option<(u8, u8, u8)> }

pub struct Banda { pub nome: &'static str, pub rotulo: &'static str, pub ds: &'static str, pub h: f32, pub objs: &'static [Obj] }

pub const BANDAS: &[Banda] = &[
    Banda { nome: "PageHeader1", rotulo: "Cabeçalho de página", ds: "", h: 86.93, objs: &[
        Obj { nome: "Shape1", tipo: "Forma", x: 0.00, y: 0.00, w: 718.11, h: 83.15, texto: "", alinh: 'L', negrito: false, fonte: 10.7, moldura: 15, fundo: None },
        Obj { nome: "Memo1", tipo: "Memo", x: 257.01, y: 7.56, w: 453.54, h: 18.90, texto: "CURVA ABC DE PRODUTOS", alinh: 'L', negrito: true, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "DBXQuery2EMP_CNPJ", tipo: "Memo", x: 563.15, y: 45.35, w: 147.40, h: 18.90, texto: "CNPJ: [FormataCNPJ(<qryEmpresa.\"emp_cnpj\">)]", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "Memo5", tipo: "Memo", x: 257.01, y: 64.25, w: 143.62, h: 18.90, texto: "['Emissão: ' + DateToStr(Now)]", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "Memo3", tipo: "Memo", x: 563.15, y: 64.25, w: 147.40, h: 18.90, texto: "['Folha: ' + IntToStr(<Page#>)]", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "DBXQuery2EMP_RAZAO", tipo: "Memo", x: 257.01, y: 45.35, w: 306.14, h: 18.90, texto: "[qryEmpresa.\"emp_codigo\"] - [qryEmpresa.\"emp_razao\"]", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "Picture1", tipo: "Imagem", x: 3.78, y: 3.78, w: 241.89, h: 75.59, texto: "qryEmpresa.emp_logo", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "Memo2", tipo: "Memo", x: 257.01, y: 26.46, w: 291.02, h: 18.90, texto: "Intervalo: [FormatDateTime('dd/mm/yyyy', dtIni.Date)] e [FormatDateTime('dd/mm/yyyy',dtFim.Date)]", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
    ]},
    Banda { nome: "Header1", rotulo: "Cabeçalho", ds: "", h: 22.68, objs: &[
        Obj { nome: "hdrPOSICAO", tipo: "Memo", x: 0.00, y: 0.00, w: 28.00, h: 18.90, texto: "#", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrPRO_CODIGO", tipo: "Memo", x: 28.00, y: 0.00, w: 42.00, h: 18.90, texto: "Código", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrPRODUTO", tipo: "Memo", x: 70.00, y: 0.00, w: 160.00, h: 18.90, texto: "Produto", alinh: 'L', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrCATEGORIA", tipo: "Memo", x: 230.00, y: 0.00, w: 85.00, h: 18.90, texto: "Categoria", alinh: 'L', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrQUANTIDADE", tipo: "Memo", x: 315.00, y: 0.00, w: 50.00, h: 18.90, texto: "Qtde", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrQTDE_VENDAS", tipo: "Memo", x: 365.00, y: 0.00, w: 38.00, h: 18.90, texto: "Vendas", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrFATURAMENTO", tipo: "Memo", x: 403.00, y: 0.00, w: 62.00, h: 18.90, texto: "Faturamento", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrCUSTO", tipo: "Memo", x: 465.00, y: 0.00, w: 58.00, h: 18.90, texto: "Custo", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrMARGEM", tipo: "Memo", x: 523.00, y: 0.00, w: 58.00, h: 18.90, texto: "Margem", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrMARGEM_PERC", tipo: "Memo", x: 581.00, y: 0.00, w: 38.00, h: 18.90, texto: "Mg %", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrPERC_FAT", tipo: "Memo", x: 619.00, y: 0.00, w: 36.00, h: 18.90, texto: "% Fat", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrPERC_ACUM", tipo: "Memo", x: 655.00, y: 0.00, w: 40.00, h: 18.90, texto: "% Acum", alinh: 'R', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
        Obj { nome: "hdrCLASSE", tipo: "Memo", x: 695.00, y: 0.00, w: 23.00, h: 18.90, texto: "ABC", alinh: 'C', negrito: true, fonte: 10.7, moldura: 8, fundo: None },
    ]},
    Banda { nome: "MasterData1", rotulo: "Dados mestre", ds: "qry", h: 18.90, objs: &[
        Obj { nome: "mmoZebra", tipo: "Memo", x: 0.00, y: 0.00, w: 718.11, h: 18.90, texto: "", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: Some((244, 244, 244)) },
        Obj { nome: "qryPOSICAO", tipo: "Memo", x: 0.00, y: 0.00, w: 28.00, h: 18.90, texto: "[qry.\"POSICAO\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryPRO_CODIGO", tipo: "Memo", x: 28.00, y: 0.00, w: 42.00, h: 18.90, texto: "[qry.\"PRO_CODIGO\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryPRODUTO", tipo: "Memo", x: 70.00, y: 0.00, w: 160.00, h: 18.90, texto: "[qry.\"PRODUTO\"]", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryCATEGORIA", tipo: "Memo", x: 230.00, y: 0.00, w: 85.00, h: 18.90, texto: "[qry.\"CATEGORIA\"]", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryQUANTIDADE", tipo: "Memo", x: 315.00, y: 0.00, w: 50.00, h: 18.90, texto: "[qry.\"QUANTIDADE\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryQTDE_VENDAS", tipo: "Memo", x: 365.00, y: 0.00, w: 38.00, h: 18.90, texto: "[qry.\"QTDE_VENDAS\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryFATURAMENTO", tipo: "Memo", x: 403.00, y: 0.00, w: 62.00, h: 18.90, texto: "[qry.\"FATURAMENTO\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryCUSTO", tipo: "Memo", x: 465.00, y: 0.00, w: 58.00, h: 18.90, texto: "[qry.\"CUSTO\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryMARGEM", tipo: "Memo", x: 523.00, y: 0.00, w: 58.00, h: 18.90, texto: "[qry.\"MARGEM\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryMARGEM_PERC", tipo: "Memo", x: 581.00, y: 0.00, w: 38.00, h: 18.90, texto: "[qry.\"MARGEM_PERC\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryPERC_FAT", tipo: "Memo", x: 619.00, y: 0.00, w: 36.00, h: 18.90, texto: "[qry.\"PERC_FAT\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryPERC_ACUM", tipo: "Memo", x: 655.00, y: 0.00, w: 40.00, h: 18.90, texto: "[qry.\"PERC_ACUM\"]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "qryCLASSE", tipo: "Memo", x: 695.00, y: 0.00, w: 23.00, h: 18.90, texto: "[qry.\"CLASSE\"]", alinh: 'C', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
    ]},
    Banda { nome: "ReportSummary1", rotulo: "Resumo do relatório", ds: "", h: 22.68, objs: &[
        Obj { nome: "totTitulo", tipo: "Memo", x: 0.00, y: 0.00, w: 315.00, h: 18.90, texto: "Total: [COUNT(MasterData1)] produtos", alinh: 'L', negrito: true, fonte: 10.7, moldura: 4, fundo: None },
        Obj { nome: "totQUANTIDADE", tipo: "Memo", x: 315.00, y: 0.00, w: 50.00, h: 18.90, texto: "[SUM(<qry.\"QUANTIDADE\">,MasterData1)]", alinh: 'R', negrito: true, fonte: 10.7, moldura: 4, fundo: None },
        Obj { nome: "totFATURAMENTO", tipo: "Memo", x: 403.00, y: 0.00, w: 62.00, h: 18.90, texto: "[SUM(<qry.\"FATURAMENTO\">,MasterData1)]", alinh: 'R', negrito: true, fonte: 10.7, moldura: 4, fundo: None },
        Obj { nome: "totCUSTO", tipo: "Memo", x: 465.00, y: 0.00, w: 58.00, h: 18.90, texto: "[SUM(<qry.\"CUSTO\">,MasterData1)]", alinh: 'R', negrito: true, fonte: 10.7, moldura: 4, fundo: None },
        Obj { nome: "totMARGEM", tipo: "Memo", x: 523.00, y: 0.00, w: 58.00, h: 18.90, texto: "[SUM(<qry.\"MARGEM\">,MasterData1)]", alinh: 'R', negrito: true, fonte: 10.7, moldura: 4, fundo: None },
        Obj { nome: "totMARGEM_PERC", tipo: "Memo", x: 581.00, y: 0.00, w: 38.00, h: 18.90, texto: "[IIF(SUM(<qry.\"FATURAMENTO\">,MasterData1) = 0, 0, 100 * SUM(<qry.\"MARGEM\">,MasterData1) / SUM(<qry.\"FATURAMENTO\">,MasterData1))]", alinh: 'R', negrito: true, fonte: 10.7, moldura: 4, fundo: None },
    ]},
    Banda { nome: "PageFooter1", rotulo: "Rodapé de página", ds: "", h: 37.80, objs: &[
        Obj { nome: "Line2", tipo: "Linha", x: 0.00, y: 3.78, w: 718.11, h: 0.00, texto: "", alinh: 'L', negrito: false, fonte: 10.7, moldura: 4, fundo: None },
        Obj { nome: "Memo12", tipo: "Memo", x: 0.00, y: 3.78, w: 370.39, h: 15.12, texto: "Emitido por OmniMulti 2.0 - Visual Software LTDA - www.visualsoftware.inf.br ", alinh: 'L', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "Memo4", tipo: "Memo", x: 370.39, y: 3.78, w: 347.72, h: 15.12, texto: "Impresso por: [<UsuarioCodigo>]-[<qryUsu.\"USU_NOME\">] em: [FormatDateTime('dd/mm/yyyy hh:nn:ss', now)]", alinh: 'R', negrito: false, fonte: 10.7, moldura: 0, fundo: None },
        Obj { nome: "Memo6", tipo: "Memo", x: 0.00, y: 18.90, w: 143.62, h: 18.90, texto: "Formulário: [RelCodigo]", alinh: 'L', negrito: false, fonte: 8.7, moldura: 0, fundo: None },
        Obj { nome: "Memo7", tipo: "Memo", x: 143.62, y: 18.90, w: 536.69, h: 18.90, texto: "Código rast. ISO: [ISOCodigo] - revisão: [ISORevisao]", alinh: 'L', negrito: false, fonte: 8.7, moldura: 0, fundo: None },
    ]},
];
