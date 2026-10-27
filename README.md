# Open Fast Report

Editor visual open source de relatórios do **FastReport 3**. Desenhe o relatório no navegador (arrastar e soltar componentes, bandas, editor de queries) e exporte o `.fr3` — sem Delphi: o editor simula o designer e gera o XML diretamente.

Estado: prova de conceito.

## Rodar

```sh
cargo run
# abra http://127.0.0.1:7878  (porta: variável PORT)
```

Converter pela linha de comando:

```sh
cargo run -- export exemplos/clientes.json clientes.fr3
```

## Como funciona

- `src/model.rs` — modelo do relatório (contrato JSON entre o designer e o gerador). Objetos e bandas em pixels a 96 dpi, papel e margens em mm.
- `src/fr3.rs` — gera o XML do fr3 (`TfrxReport`, `TfrxDataPage` com as queries, `TfrxReportPage` com bandas e objetos).
- `src/sql.rs` — detecta os campos de um `SELECT`.
- `src/main.rs` — servidor HTTP local (`/`, `/api/export`, `/api/fields`) e CLI.
- `web/` — designer em JS puro, embutido no binário.

## O que a POC cobre

- Bandas: ReportTitle, PageHeader, Header, MasterData, Footer, ReportSummary, PageFooter.
- Objetos: Memo (texto/campo, fonte, alinhamento, moldura), Line, Shape.
- Datasets: ADO, IBX, DBX, FIB, com SQL e detecção de campos.
- Salvar/abrir o projeto em `.ofr.json`; exportar `.fr3`.

Fora por enquanto: importar `.fr3`, preview com dados reais, desfazer, zoom, seleção múltipla, script PascalScript.
