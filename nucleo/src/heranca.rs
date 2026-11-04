//! Herança de relatório (`ParentReport`): o filho traz os objetos herdados como
//! `<inherited Name=..>` só com o que mudou, e os novos inteiros. A mescla e a
//! diferença são feitas na árvore XML, antes de importar e depois de gerar.

use crate::{fr3, fr3_import, model::Report};
use std::path::Path;

const PROFUNDIDADE: u8 = 8;

#[derive(Clone, Debug)]
struct No {
    tag: String,
    attrs: Vec<(String, String)>,
    filhos: Vec<No>,
    /// Veio do pai (inclui o que o filho alterou).
    pai: bool,
}

impl No {
    fn attr(&self, k: &str) -> Option<&str> {
        self.attrs.iter().find(|a| a.0 == k).map(|a| a.1.as_str())
    }

    fn nome(&self) -> Option<&str> {
        self.attr("Name")
    }

    fn poe(&mut self, k: &str, v: &str) {
        match self.attrs.iter_mut().find(|a| a.0 == k) {
            Some(a) => a.1 = v.into(),
            None => self.attrs.push((k.into(), v.into())),
        }
    }

    fn marca_pai(&mut self) {
        self.pai = true;
        self.filhos.iter_mut().for_each(No::marca_pai);
    }

    fn nomes(&self, out: &mut Vec<String>) {
        if let Some(n) = self.nome().filter(|_| self.pai && self.tag.starts_with("Tfrx")) {
            out.push(n.into());
        }
        self.filhos.iter().for_each(|f| f.nomes(out));
    }

    fn xml(&self, o: &mut String) {
        o.push_str(&format!("<{}", self.tag));
        for (k, v) in &self.attrs {
            o.push_str(&format!(" {k}=\"{}\"", fr3::escape(v)));
        }
        if self.filhos.is_empty() {
            o.push_str("/>\n");
            return;
        }
        o.push_str(">\n");
        self.filhos.iter().for_each(|f| f.xml(o));
        o.push_str(&format!("</{}>\n", self.tag));
    }
}

fn parse(xml: &str) -> Result<No, String> {
    fn de(n: roxmltree::Node) -> No {
        No {
            tag: n.tag_name().name().into(),
            attrs: n
                .attributes()
                .map(|a| (a.name().to_string(), a.value().to_string()))
                .collect(),
            filhos: n.children().filter(|c| c.is_element()).map(de).collect(),
            pai: false,
        }
    }
    let doc = roxmltree::Document::parse(xml.trim_start_matches('\u{feff}'))
        .map_err(|e| format!("XML inválido: {e}"))?;
    Ok(de(doc.root_element()))
}

fn para_xml(n: &No) -> String {
    let mut o = String::from("<?xml version=\"1.0\" encoding=\"utf-8\" standalone=\"no\"?>\n");
    n.xml(&mut o);
    o
}

/// `r` (do pai) e `f` (do filho) são o mesmo item: mesmo nome, ou sem nome e mesma tag.
fn casa(r: &No, f: &No) -> bool {
    (f.tag == "inherited" || r.tag == f.tag)
        && match (r.nome(), f.nome()) {
            (Some(a), Some(b)) => a == b,
            (None, None) => {
                r.tag == f.tag
                    && (!r.filhos.is_empty() || !f.filhos.is_empty() || r.attrs == f.attrs)
            }
            _ => false,
        }
}

fn mescla_filhos(pai: Vec<No>, filho: Vec<No>) -> Vec<No> {
    let mut res = pai;
    res.iter_mut().for_each(No::marca_pai);
    for f in filho {
        match res.iter().position(|r| r.pai && casa(r, &f)) {
            Some(i) => {
                let r = res[i].clone();
                res[i] = mescla(r, f);
            }
            None if f.tag == "inherited" => {}
            None => res.push(f),
        }
    }
    res
}

/// Atributos e filhos do filho por cima do pai; a tag e a marca são do pai.
fn mescla(mut pai: No, filho: No) -> No {
    for (k, v) in &filho.attrs {
        pai.poe(k, v);
    }
    pai.filhos = mescla_filhos(pai.filhos, filho.filhos);
    pai
}

fn sem_herdados(n: &mut No) {
    n.filhos.retain(|f| f.tag != "inherited");
    n.filhos.iter_mut().for_each(sem_herdados);
}

fn monta(xml: &str, dir: &Path, prof: u8, avisos: &mut Vec<String>) -> Result<No, String> {
    let mut filho = parse(xml)?;
    let Some(p) = filho.attr("ParentReport").filter(|p| !p.is_empty()).map(String::from) else {
        return Ok(filho);
    };
    let pai = (prof < PROFUNDIDADE)
        .then(|| dir.join(p.replace('\\', "/")))
        .ok_or_else(|| "herança em excesso".to_string())
        .and_then(|c| {
            let raw = std::fs::read(&c).map_err(|e| format!("{}: {e}", c.display()))?;
            let d = c.parent().unwrap_or(dir).to_path_buf();
            monta(&fr3_import::decode_bytes(&raw), &d, prof + 1, avisos)
        });
    match pai {
        Ok(pai) => Ok(mescla(pai, filho)),
        Err(e) => {
            avisos.push(format!(
                "relatório pai \"{p}\" não carregado ({e}); aberto só o filho, sem os itens herdados"
            ));
            sem_herdados(&mut filho);
            Ok(filho)
        }
    }
}

/// Abre o .fr3 (mesclando o `ParentReport`, se houver) e devolve também os avisos.
pub fn abre(xml: &str, dir: &Path) -> Result<(Report, Vec<String>), String> {
    let mut avisos = vec![];
    let Ok(arv) = parse(xml) else {
        return fr3_import::from_fr3_avisos(xml);
    };
    if arv.attr("ParentReport").is_none_or(str::is_empty) {
        return fr3_import::from_fr3_avisos(xml);
    }
    let arv = monta(xml, dir, 0, &mut avisos)?;
    let (mut r, av) = fr3_import::from_fr3_avisos(&para_xml(&arv))?;
    let mut nomes = vec![];
    arv.nomes(&mut nomes);
    r.inherited = nomes;
    avisos.extend(av);
    Ok((r, avisos))
}

fn dif_filhos(filho: &[No], pai: &[No]) -> Vec<No> {
    let mut out = vec![];
    for f in filho {
        match pai.iter().find(|r| casa(r, f)) {
            Some(r) => out.extend(dif_no(f, r)),
            None => out.push(f.clone()),
        }
    }
    out
}

/// Só o que `f` muda em relação a `r`; `None` se nada mudou.
fn dif_no(f: &No, r: &No) -> Option<No> {
    let mut attrs: Vec<(String, String)> = f
        .attrs
        .iter()
        .filter(|(k, v)| k != "Name" && r.attr(k) != Some(v))
        .cloned()
        .collect();
    let filhos = dif_filhos(&f.filhos, &r.filhos);
    if attrs.is_empty() && filhos.is_empty() {
        return None;
    }
    let herdado = f.tag.starts_with("Tfrx") && f.nome().is_some();
    if let Some(n) = f.nome() {
        attrs.insert(0, ("Name".into(), n.into()));
    }
    Some(No {
        tag: if herdado { "inherited".into() } else { f.tag.clone() },
        attrs,
        filhos,
        pai: false,
    })
}

/// .fr3 a gravar em `caminho`: com `ParentReport`, só a diferença em relação ao pai.
/// Pai que não carrega: se nada foi herdado, grava como está; senão, solta o `ParentReport`.
pub fn grava(r: &Report, caminho: &Path) -> String {
    let cheio = fr3::to_fr3(r);
    let Some(p) = r.parent.as_deref().filter(|p| !p.is_empty()) else {
        return cheio;
    };
    let dir = caminho.parent().unwrap_or(Path::new("."));
    let pai = std::fs::read(dir.join(p.replace('\\', "/")))
        .map_err(|e| e.to_string())
        .and_then(|raw| {
            let (mut m, _) = abre(&fr3_import::decode_bytes(&raw), dir)?;
            m.parent = None;
            parse(&fr3::to_fr3(&m))
        });
    match (pai, parse(&cheio)) {
        (Ok(pai), Ok(mut filho)) => {
            filho.filhos = dif_filhos(&filho.filhos, &pai.filhos);
            para_xml(&filho)
        }
        _ if r.inherited.is_empty() => cheio,
        _ => fr3::to_fr3(&Report { parent: None, ..r.clone() }),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const PAI: &str = r#"<?xml version="1.0" encoding="utf-8" standalone="no"?>
<TfrxReport Version="6.1" ReportOptions.Name="Base"><TfrxReportPage Name="Page1"><TfrxReportTitle Name="Titulo" Height="40" Top="0"><TfrxMemoView Name="Cab" Left="0" Top="0" Width="100" Height="20" Text="Empresa"/><TfrxMemoView Name="Data" Left="200" Top="0" Width="100" Height="20" Text="Hoje"/></TfrxReportTitle></TfrxReportPage></TfrxReport>"#;

    const FILHO: &str = r#"<?xml version="1.0" encoding="utf-8" standalone="no"?>
<TfrxReport Version="6.1" ReportOptions.Name="Filho" ParentReport="base.fr3"><inherited Name="Page1"><inherited Name="Titulo"><inherited Name="Cab" Text="Outra"/><TfrxMemoView Name="Novo" Left="0" Top="25" Width="50" Height="15" Text="Extra"/></inherited></inherited></TfrxReport>"#;

    fn pasta(nome: &str) -> std::path::PathBuf {
        let d = std::env::temp_dir().join(format!("oreheranca_{nome}_{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    fn texto(r: &Report, nome: &str) -> Option<String> {
        r.pages[0].bands[0]
            .objects
            .iter()
            .find(|o| o.name == nome)
            .map(|o| o.text.clone())
    }

    #[test]
    fn mescla_pai_e_filho_por_nome() {
        let d = pasta("mescla");
        std::fs::write(d.join("base.fr3"), PAI).unwrap();
        let (r, av) = abre(FILHO, &d).unwrap();
        assert!(av.is_empty(), "{av:?}");
        assert_eq!(r.parent.as_deref(), Some("base.fr3"));
        assert_eq!(r.name, "Filho");
        assert_eq!(r.pages[0].bands[0].objects.len(), 3);
        assert_eq!(texto(&r, "Cab").as_deref(), Some("Outra"));
        assert_eq!(texto(&r, "Data").as_deref(), Some("Hoje"));
        assert_eq!(texto(&r, "Novo").as_deref(), Some("Extra"));
        for n in ["Page1", "Titulo", "Cab", "Data"] {
            assert!(r.inherited.iter().any(|x| x == n), "{n}");
        }
        assert!(!r.inherited.iter().any(|x| x == "Novo"));
    }

    #[test]
    fn grava_so_a_diferenca_e_reabre_igual() {
        let d = pasta("grava");
        std::fs::write(d.join("base.fr3"), PAI).unwrap();
        let (mut r, _) = abre(FILHO, &d).unwrap();
        r.pages[0].bands[0].objects.iter_mut().find(|o| o.name == "Data").unwrap().text = "Amanha".into();
        let out = grava(&r, &d.join("filho.fr3"));
        assert!(out.contains("ParentReport=\"base.fr3\""), "{out}");
        assert!(out.contains("<inherited Name=\"Data\" Text=\"Amanha\""), "{out}");
        assert!(out.contains("<inherited Name=\"Cab\" Text=\"Outra\""), "{out}");
        assert!(out.contains("<TfrxMemoView Name=\"Novo\""), "{out}");
        assert!(!out.contains("Empresa"), "{out}");
        assert!(!out.contains("Height=\"40\""), "{out}");
        let (r2, _) = abre(&out, &d).unwrap();
        assert_eq!(texto(&r2, "Data").as_deref(), Some("Amanha"));
        assert_eq!(texto(&r2, "Cab").as_deref(), Some("Outra"));
        assert_eq!(texto(&r2, "Novo").as_deref(), Some("Extra"));
        assert_eq!(r2.pages[0].bands[0].objects.len(), 3);
    }

    #[test]
    fn sem_alteracao_nao_grava_itens_herdados() {
        let d = pasta("igual");
        std::fs::write(d.join("base.fr3"), PAI).unwrap();
        let (r, _) = abre(FILHO, &d).unwrap();
        let out = grava(&r, &d.join("filho.fr3"));
        assert!(!out.contains("Name=\"Data\""), "{out}");
        assert!(!out.contains("Name=\"Titulo\"") || out.contains("<inherited Name=\"Titulo\""));
    }

    #[test]
    fn pai_ausente_abre_so_o_filho_com_aviso() {
        let d = pasta("ausente");
        let (r, av) = abre(FILHO, &d).unwrap();
        assert_eq!(av.len(), 1);
        assert!(av[0].contains("base.fr3"), "{av:?}");
        assert!(r.inherited.is_empty());
        assert!(r.pages.is_empty() || texto(&r, "Cab").is_none());
        assert_eq!(r.parent.as_deref(), Some("base.fr3"));
    }

    #[test]
    fn sem_parent_report_e_o_importador_normal() {
        let (r, av) = abre(PAI, Path::new(".")).unwrap();
        assert!(av.is_empty());
        assert!(r.parent.is_none() && r.inherited.is_empty());
        assert_eq!(r.pages[0].bands[0].objects.len(), 2);
    }
}
