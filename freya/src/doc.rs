// O documento aberto: relatório, arquivo, estado de edição e histórico de desfazer.
use std::path::{Path, PathBuf};

use ofr_nucleo::fr3_import;
use ofr_nucleo::heranca;
use ofr_nucleo::model::*;

const LIMITE_HISTORICO: usize = 200;

pub struct Doc {
    pub rel: Report,
    pub caminho: Option<PathBuf>,
    pub sujo: bool,
    /// avisos da herança ao abrir, ou erro da última operação de arquivo
    pub aviso: Option<String>,
    /// muda quando o relatório é trocado inteiro (abrir, novo, desfazer): editores de texto recarregam
    pub geracao: u64,
    desfazer: Vec<Report>,
    refazer: Vec<Report>,
    ultimo_campo: String,
}

impl Doc {
    pub fn novo() -> Self {
        let rel: Report = serde_json::from_value(serde_json::json!({
            "name": "relatorio",
            "datasets": [],
            "pages": [{
                "name": "Page1",
                "bands": [
                    { "name": "PageHeader1", "kind": "PageHeader", "height": 56.69, "objects": [] },
                    { "name": "MasterData1", "kind": "MasterData", "height": 18.9, "objects": [] },
                    { "name": "PageFooter1", "kind": "PageFooter", "height": 37.8, "objects": [] }
                ]
            }]
        }))
        .expect("relatório vazio");
        Doc { rel, caminho: None, sujo: false, aviso: None, geracao: 0, desfazer: vec![], refazer: vec![], ultimo_campo: String::new() }
    }

    pub fn abrir(caminho: &Path) -> Result<Self, String> {
        let erro = |e: String| format!("{}: {e}", caminho.display());
        let bruto = std::fs::read(caminho).map_err(|e| erro(e.to_string()))?;
        let json = caminho.extension().is_some_and(|x| x.eq_ignore_ascii_case("json"));
        let (rel, avisos) = if json {
            (serde_json::from_slice::<Report>(&bruto).map_err(|e| erro(e.to_string()))?, vec![])
        } else {
            let dir = caminho.parent().unwrap_or(Path::new("."));
            heranca::abre(&fr3_import::decode_bytes(&bruto), dir).map_err(erro)?
        };
        let mut doc = Doc::novo();
        doc.aviso = (rel.parent.is_some() && !avisos.is_empty()).then(|| avisos.join(" · "));
        doc.rel = normalizar(rel);
        doc.caminho = Some(caminho.to_path_buf());
        Ok(doc)
    }

    /// Grava em .fr3 (com a diferença para o pai, se houver herança).
    pub fn gravar(&mut self, caminho: &Path) -> Result<(), String> {
        std::fs::write(caminho, heranca::grava(&self.rel, caminho)).map_err(|e| format!("{}: {e}", caminho.display()))?;
        self.caminho = Some(caminho.to_path_buf());
        self.sujo = false;
        self.aviso = None;
        Ok(())
    }

    pub fn nome_arquivo(&self) -> String {
        match &self.caminho {
            Some(p) => p.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default(),
            None => "Sem título".into(),
        }
    }

    /// Aplica uma alteração. Edições seguidas no mesmo `campo` (digitação, arrasto) viram um passo só
    /// de desfazer; campo vazio sempre abre um passo novo.
    pub fn editar(&mut self, campo: &str, f: impl FnOnce(&mut Report)) {
        if campo.is_empty() || campo != self.ultimo_campo {
            self.desfazer.push(self.rel.clone());
            if self.desfazer.len() > LIMITE_HISTORICO {
                self.desfazer.remove(0);
            }
            self.refazer.clear();
        }
        self.ultimo_campo = campo.to_string();
        f(&mut self.rel);
        self.sujo = true;
    }

    /// Fecha o passo de desfazer em curso (fim de arrasto, troca de seleção).
    pub fn fechar_passo(&mut self) {
        self.ultimo_campo.clear();
    }

    pub fn pode_desfazer(&self) -> bool {
        !self.desfazer.is_empty()
    }

    pub fn pode_refazer(&self) -> bool {
        !self.refazer.is_empty()
    }

    pub fn desfazer(&mut self) {
        if let Some(r) = self.desfazer.pop() {
            self.refazer.push(std::mem::replace(&mut self.rel, r));
            self.depois_de_trocar();
        }
    }

    pub fn refazer(&mut self) {
        if let Some(r) = self.refazer.pop() {
            self.desfazer.push(std::mem::replace(&mut self.rel, r));
            self.depois_de_trocar();
        }
    }

    fn depois_de_trocar(&mut self) {
        self.ultimo_campo.clear();
        self.sujo = true;
        self.geracao += 1;
    }
}

/// O formato v2 (uma página em `page`) vira `pages`.
fn normalizar(mut r: Report) -> Report {
    if r.pages.is_empty() {
        if let Some(p) = r.page.take() {
            r.pages.push(p);
        }
    }
    r
}

/// Primeiro nome livre `prefixoN` entre todos os nomes do relatório.
pub fn nome_livre(r: &Report, prefixo: &str) -> String {
    let mut usados: Vec<&str> = Vec::new();
    for p in &r.pages {
        usados.push(&p.name);
        for b in &p.bands {
            usados.push(&b.name);
            usados.extend(b.objects.iter().map(|o| o.name.as_str()));
        }
        usados.extend(p.controls.iter().map(|c| c.name.as_str()));
    }
    usados.extend(r.datasets.iter().map(|d| d.name.as_str()));
    (1..).map(|n| format!("{prefixo}{n}")).find(|n| !usados.contains(&n.as_str())).unwrap()
}

pub fn nova_banda(nome: String, tipo: BandKind) -> Band {
    let altura = match tipo {
        BandKind::MasterData | BandKind::DetailData => 18.9,
        _ => 37.8,
    };
    serde_json::from_value(serde_json::json!({ "name": nome, "kind": tipo, "height": altura, "objects": [] })).expect("banda")
}

pub fn novo_objeto(nome: String, tipo: ObjKind, left: f64, top: f64, texto: &str) -> Obj {
    let (w, h) = match tipo {
        ObjKind::Line => (120.0, 0.0),
        ObjKind::Picture | ObjKind::Shape | ObjKind::Barcode | ObjKind::Rich | ObjKind::SubReport => (120.0, 60.0),
        ObjKind::CheckBox => (18.9, 18.9),
        _ => (120.0, 18.9),
    };
    serde_json::from_value(serde_json::json!({
        "name": nome, "kind": tipo, "left": left, "top": top, "width": w, "height": h, "text": texto
    }))
    .expect("objeto")
}

pub fn nova_pagina(nome: String) -> Page {
    serde_json::from_value(serde_json::json!({ "name": nome, "bands": [] })).expect("página")
}

pub fn novo_dataset(nome: String) -> Dataset {
    serde_json::from_value(serde_json::json!({ "name": nome, "connection": "Fd", "sql": "", "fields": [] })).expect("dataset")
}
