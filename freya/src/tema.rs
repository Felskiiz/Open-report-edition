// Aparência: cores semânticas nas variantes clara e escura, escolhidas pela preferência do sistema.
// Regras travadas (pre-flight anti-slop):
// - um acento só (o do sistema, ou o azul do sistema quando ele não informa);
// - uma família de cinzas (os neutros frios do macOS);
// - raios: 4 em item interno de controle, 6 em controle, 10 em superfície agrupada; a folha não tem raio;
// - tipo: Adwaita Sans na escala do macOS (Headline 13 negrito, Body 13, Callout 12, Subheadline 11,
//   Caption 10) e Adwaita Mono para código, campos e números;
// - espaçamento em múltiplos de 4.
use std::cell::Cell;

pub type Cor = (u8, u8, u8);
pub type Rgba = (u8, u8, u8, f32);

pub const FONTE: &str = "Adwaita Sans";
pub const MONO: &str = "Adwaita Mono";

pub const R_INTERNO: f32 = 4.0;
pub const R_CONTROLE: f32 = 6.0;
pub const R_GRUPO: f32 = 10.0;

pub const BODY: f32 = 13.0;
pub const CALLOUT: f32 = 12.0;
pub const SUB: f32 = 11.0;
pub const CAPTION: f32 = 10.0;

#[derive(Clone, Copy, PartialEq)]
pub struct Tema {
    pub escuro: bool,
    /// barra de ferramentas e barras secundárias
    pub barra: Cor,
    /// barra lateral (fonte) e inspetor
    pub lateral: Cor,
    /// área de conteúdo (detalhe de dados, editor de código)
    pub conteudo: Cor,
    /// caixa agrupada dentro do conteúdo
    pub grupo: Cor,
    /// mesa sob a folha
    pub palco: Cor,
    pub separador: Cor,
    pub texto: Cor,
    pub texto2: Cor,
    pub texto3: Cor,
    pub controle: Cor,
    pub controle_borda: Cor,
    pub campo: Cor,
    pub campo_borda: Cor,
    /// trilho do controle segmentado e segmento escolhido
    pub trilho: Cor,
    pub segmento: Cor,
    pub hover: Rgba,
    pub acento: Cor,
    pub acento_texto: Cor,
    pub perigo: Cor,
    pub regua_risco: Cor,
    // código (cores de conteúdo, não de cromo)
    pub c_palavra: Cor,
    pub c_texto: Cor,
    pub c_comentario: Cor,
    pub c_numero: Cor,
    pub c_ref: Cor,
    pub c_linha_atual: Rgba,
}

const AZUL_ESCURO: Cor = (0x0A, 0x84, 0xFF);
const AZUL_CLARO: Cor = (0x00, 0x7A, 0xFF);

impl Tema {
    pub fn escuro(acento: Option<Cor>) -> Self {
        Tema {
            escuro: true,
            barra: (0x2C, 0x2C, 0x2E),
            lateral: (0x25, 0x25, 0x27),
            conteudo: (0x1C, 0x1C, 0x1E),
            grupo: (0x2A, 0x2A, 0x2C),
            palco: (0x16, 0x16, 0x18),
            separador: (0x3A, 0x3A, 0x3C),
            texto: (0xE8, 0xE8, 0xEA),
            texto2: (0x98, 0x98, 0x9F),
            texto3: (0x68, 0x68, 0x6E),
            controle: (0x45, 0x45, 0x48),
            controle_borda: (0x45, 0x45, 0x48),
            campo: (0x1F, 0x1F, 0x21),
            campo_borda: (0x48, 0x48, 0x4C),
            trilho: (0x1F, 0x1F, 0x21),
            segmento: (0x5A, 0x5A, 0x5E),
            hover: (255, 255, 255, 0.07),
            acento: acento.unwrap_or(AZUL_ESCURO),
            acento_texto: (0xFF, 0xFF, 0xFF),
            perigo: (0xFF, 0x45, 0x3A),
            regua_risco: (0x5A, 0x5A, 0x5E),
            c_palavra: (0xFF, 0x7A, 0xB2),
            c_texto: (0xFF, 0x81, 0x70),
            c_comentario: (0x7F, 0x8C, 0x98),
            c_numero: (0xD9, 0xC9, 0x7C),
            c_ref: (0x6B, 0xDF, 0xFF),
            c_linha_atual: (255, 255, 255, 0.04),
        }
    }

    pub fn claro(acento: Option<Cor>) -> Self {
        Tema {
            escuro: false,
            barra: (0xF5, 0xF5, 0xF7),
            lateral: (0xEC, 0xEC, 0xEE),
            conteudo: (0xFF, 0xFF, 0xFF),
            grupo: (0xF5, 0xF5, 0xF7),
            palco: (0xDC, 0xDC, 0xE0),
            separador: (0xD8, 0xD8, 0xDC),
            texto: (0x1D, 0x1D, 0x1F),
            texto2: (0x6E, 0x6E, 0x73),
            texto3: (0xA1, 0xA1, 0xA6),
            controle: (0xFF, 0xFF, 0xFF),
            controle_borda: (0xC8, 0xC8, 0xCD),
            campo: (0xFF, 0xFF, 0xFF),
            campo_borda: (0xC8, 0xC8, 0xCD),
            trilho: (0xE3, 0xE3, 0xE6),
            segmento: (0xFF, 0xFF, 0xFF),
            hover: (0, 0, 0, 0.05),
            acento: acento.unwrap_or(AZUL_CLARO),
            acento_texto: (0xFF, 0xFF, 0xFF),
            perigo: (0xD7, 0x00, 0x15),
            regua_risco: (0xAE, 0xAE, 0xB2),
            c_palavra: (0x9B, 0x23, 0x93),
            c_texto: (0xC4, 0x1A, 0x16),
            c_comentario: (0x5D, 0x6C, 0x79),
            c_numero: (0x1C, 0x00, 0xCF),
            c_ref: (0x0B, 0x4F, 0x79),
            c_linha_atual: (0, 0, 0, 0.035),
        }
    }
}

thread_local! {
    static ATUAL: Cell<Tema> = Cell::new(Tema::escuro(None));
}

/// Tema vigente; definido uma vez por quadro na raiz do app.
pub fn t() -> Tema {
    ATUAL.with(|c| c.get())
}

pub fn definir(tema: Tema) {
    ATUAL.with(|c| c.set(tema));
}
