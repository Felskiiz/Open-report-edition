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

## O que cobre

- Bandas: ReportTitle, PageHeader, ColumnHeader, Header, GroupHeader (condição), MasterData, DetailHeader, DetailData, DetailFooter, GroupFooter, Footer, ReportSummary, ColumnFooter, PageFooter, Overlay e Child (banda filha), com StartNewPage e Stretched.
- Objetos: Memo, Line, Shape (7 formas), Picture, CheckBox e Barcode (18 tipos).
- Memo: fonte, alinhamento horizontal e vertical, quebra de linha, esticar, preenchimento, borda por lado (largura, cor, estilo), formato de exibição e destaque condicional.
- Editor de expressão (ƒx) com campos, variáveis do sistema e do relatório, e funções do FR3.
- Variáveis do relatório.
- Datasets: ADO, IBX, DBX, FIB, com SQL e detecção de campos.
- Salvar/abrir o projeto em `.ofr.json` (o formato antigo com `frame` é migrado ao abrir); exportar `.fr3`.

Fora por enquanto: importar `.fr3`, preview com dados reais, desfazer, zoom, seleção múltipla, script PascalScript, imagem embutida no Picture (só ligada a campo).

Parte do modelo foi portada do FastReport Open Source (MIT): ver `THIRD_PARTY.md`.
