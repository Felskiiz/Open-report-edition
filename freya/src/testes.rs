// Testes de interface sem janela (freya-testing): abre um .fr3 de verdade, clica, digita, arrasta e
// grava, e confere o resultado no arquivo. OFR_CAPTURAS=<dir> salva um PNG de cada aba nos dois temas.
use std::path::{Path, PathBuf};

use freya::prelude::*;
use freya_core::events::platform::{KeyboardEventName, PlatformEvent};
use freya_testing::TestingRunner;
use ofr_nucleo::model::*;

use crate::doc::{Doc, novo_dataset, novo_objeto};
use crate::{ARQUIVO_INICIAL, app};

fn fixture(dir: &Path) -> PathBuf {
    let mut d = Doc::novo();
    d.editar("", |r| {
        r.name = "teste".into();
        let mut ds = novo_dataset("qry".into());
        ds.sql = "SELECT ID, NOME FROM CLIENTE WHERE ID = :ID".into();
        ds.fields = vec!["ID".into(), "NOME".into()];
        r.datasets.push(ds);
        let b = &mut r.pages[0].bands[1];
        b.dataset = Some("qry".into());
        b.objects.push(novo_objeto("MemoNome".into(), ObjKind::Memo, 10.0, 0.0, "[qry.\"NOME\"]"));
        r.pages[0].bands[0].objects.push(novo_objeto("Titulo".into(), ObjKind::Memo, 200.0, 10.0, "RELATÓRIO DE TESTE"));
        r.script = "procedure Teste;\nbegin\nend;\n\nbegin\nend.".into();
    });
    let p = dir.join("teste.fr3");
    d.gravar(&p).unwrap();
    p
}

fn iniciar(arquivo: &Path) -> TestingRunner {
    ARQUIVO_INICIAL.with(|a| *a.borrow_mut() = Some(arquivo.to_path_buf()));
    let mut t = TestingRunner::new(app, (1600.0, 900.0).into(), |_| {}, 1.0).0;
    t.sync_and_update();
    t
}

/// Centro do primeiro rótulo com o texto exato (filtrado por uma faixa de x, quando dada).
fn rotulo(t: &TestingRunner, texto: &str, x_min: f32) -> Option<(f64, f64)> {
    t.find(|n, e| {
        let l = Label::try_downcast(e)?;
        let a = n.layout().area;
        (l.text == texto && a.min_x() >= x_min && a.width() > 0.0).then(|| (a.center().x as f64, a.center().y as f64))
    })
}

fn tem(t: &TestingRunner, texto: &str) -> bool {
    rotulo(t, texto, 0.0).is_some()
}

fn clicar(t: &mut TestingRunner, texto: &str, x_min: f32) {
    let p = rotulo(t, texto, x_min).unwrap_or_else(|| panic!("rótulo {texto:?} não encontrado"));
    t.click_cursor(p);
    t.sync_and_update();
}

fn tecla(t: &mut TestingRunner, key: Key, ctrl: bool) {
    t.send_event(PlatformEvent::Keyboard {
        name: KeyboardEventName::KeyDown,
        key,
        code: Code::Unidentified,
        modifiers: if ctrl { Modifiers::CONTROL } else { Modifiers::default() },
    });
    t.sync_and_update();
}

fn salvar_e_ler(t: &mut TestingRunner, p: &Path) -> Report {
    tecla(t, Key::Character("s".into()), true);
    Doc::abrir(p).unwrap().rel
}

fn temp() -> PathBuf {
    let d = std::env::temp_dir().join(format!("ofr-freya-teste-{}", std::process::id()));
    std::fs::create_dir_all(&d).unwrap();
    d
}

#[test]
fn edita_e_grava_o_relatorio() {
    let dir = temp();
    let arq = fixture(&dir);
    let mut t = iniciar(&arq);
    assert!(tem(&t, "teste.fr3"), "o título mostra o arquivo aberto");
    assert!(tem(&t, "RELATÓRIO DE TESTE"), "o objeto do arquivo aparece na folha");

    // selecionar e arrastar um objeto 40 px para a direita e 8 para baixo
    let (x, y) = rotulo(&t, "RELATÓRIO DE TESTE", 0.0).unwrap();
    t.press_cursor((x, y));
    t.move_cursor((x + 20.0, y + 4.0));
    t.sync_and_update();
    t.move_cursor((x + 40.0, y + 8.0));
    t.sync_and_update();
    t.release_cursor((x + 40.0, y + 8.0));
    t.sync_and_update();
    assert!(rotulo(&t, "Titulo", 1300.0).is_some(), "o inspetor mostra o objeto selecionado");
    let r = salvar_e_ler(&mut t, &arq);
    let o = &r.pages[0].bands[0].objects[0];
    assert_eq!((o.left, o.top), (240.0, 18.0), "arrastar move o objeto");

    // campo numérico do inspetor: Esquerda em mm (240 px = 63,5 mm); acrescentar um 1 vira 63,51 mm
    let (ex, ey) = rotulo(&t, "Esquerda", 1300.0).expect("legenda Esquerda");
    t.click_cursor((ex, ey - 22.0));
    t.sync_and_update();
    t.write_text("1");
    let r = salvar_e_ler(&mut t, &arq);
    let esq = r.pages[0].bands[0].objects[0].left;
    assert!((esq - 63.51 * 96.0 / 25.4).abs() < 0.01, "o campo em mm grava px: {esq}");
    tecla(&mut t, Key::Character("z".into()), true);

    // Delete apaga o objeto selecionado; desfazer devolve
    clicar(&mut t, "RELATÓRIO DE TESTE", 0.0);
    tecla(&mut t, Key::Named(NamedKey::Delete), false);
    assert!(!tem(&t, "RELATÓRIO DE TESTE"), "Delete apaga o objeto");
    tecla(&mut t, Key::Character("z".into()), true);
    assert!(tem(&t, "RELATÓRIO DE TESTE"), "Ctrl+Z devolve o objeto");

    // inserir um texto pela barra lateral: entra na banda selecionada
    clicar(&mut t, "Texto", 0.0);
    let r = salvar_e_ler(&mut t, &arq);
    assert_eq!(r.pages[0].bands[0].objects.len(), 2, "Inserir › Texto cria um memo");

    // adicionar banda pelo pop-up
    let (bx, by) = t
        .find(|n, e| {
            let l = Label::try_downcast(e)?;
            let a = n.layout().area;
            (l.text == "Dados mestre" && a.min_y() < 120.0).then(|| (a.center().x as f64, a.center().y as f64))
        })
        .expect("pop-up Adicionar banda");
    t.click_cursor((bx, by));
    t.sync_and_update();
    t.poll(std::time::Duration::from_millis(16), std::time::Duration::from_millis(300));
    clicar(&mut t, "Rodapé", 0.0);
    let r = salvar_e_ler(&mut t, &arq);
    assert!(r.pages[0].bands.iter().any(|b| b.kind == BandKind::Footer), "a banda Rodapé foi adicionada");

    // digitar no nome do objeto selecionado (a banda nova está selecionada: renomeia a banda)
    let (nx, ny) = rotulo(&t, "Nome", 1300.0).expect("campo Nome do inspetor");
    t.click_cursor((nx + 120.0, ny));
    t.sync_and_update();
    t.write_text("X");
    let r = salvar_e_ler(&mut t, &arq);
    assert!(r.pages[0].bands.iter().any(|b| b.name == "Footer1X"), "digitar no inspetor renomeia a banda: {:?}", r.pages[0].bands.iter().map(|b| &b.name).collect::<Vec<_>>());

    // aba Dados: o dataset do arquivo e o SQL; Detectar campos
    clicar(&mut t, "Dados", 0.0);
    assert!(tem(&t, "qry"), "a aba Dados lista o dataset");
    clicar(&mut t, "Sincronizar", 0.0);
    let r = salvar_e_ler(&mut t, &arq);
    assert_eq!(r.datasets[0].params.iter().map(|p| p.name.as_str()).collect::<Vec<_>>(), ["ID"], "Sincronizar cria o parâmetro :ID");

    // aba Código
    clicar(&mut t, "Código", 0.0);
    assert!(tem(&t, "1 procedimento"), "a aba Código conta os procedimentos do script");
    t.click_cursor((200.0, 112.0));
    t.sync_and_update();
    t.write_text("{x}");
    let r = salvar_e_ler(&mut t, &arq);
    assert!(r.script.contains("{x}"), "digitar no editor muda o script: {:?}", r.script);

    // aba Prévia
    clicar(&mut t, "Prévia", 0.0);
    assert!(tem(&t, "Página 1 de 1"));

    if let Ok(d) = std::env::var("OFR_CAPTURAS") {
        capturas(Path::new(&d), &arq);
    }
    let _ = std::fs::remove_dir_all(dir);
}

/// PNG de cada aba, com o tema forçado por OFR_TEMA no processo do teste.
fn capturas(dir: &Path, arq: &Path) {
    std::fs::create_dir_all(dir).unwrap();
    let alvo = std::env::var("OFR_CAPTURA_ARQ").map(PathBuf::from).unwrap_or(arq.to_path_buf());
    let tema = std::env::var("OFR_TEMA").unwrap_or("sistema".into());
    let mut t = iniciar(&alvo);
    for (i, aba) in ["Design", "Dados", "Prévia", "Código"].iter().enumerate() {
        clicar(&mut t, aba, 0.0);
        t.poll(std::time::Duration::from_millis(16), std::time::Duration::from_millis(500));
        t.render_to_file(dir.join(format!("fz-{tema}-{i}.png")));
    }
}
