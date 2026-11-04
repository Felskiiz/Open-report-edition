editor de fast report 3 open source

## Estrutura

O repositório é um workspace Cargo com três pacotes:

- `nucleo/` (`ofr-nucleo`): modelo do relatório, leitura e gravação de `.fr3`,
  herança e acesso a banco. Os testes de formato ficam aqui.
- `.` (`open_fast_report`): o app web, com a interface em `web/`.
- `freya/` (`ofr-freya`): a interface nativa em Freya, sobre o mesmo núcleo.

`cargo build --release` gera o app web e o núcleo. A interface Freya sai com
`cargo build --release -p ofr-freya` e abre um arquivo com
`target/release/ofr-freya relatorio.fr3`. Os testes dela rodam sem janela
(`cargo test --release -p ofr-freya`). Ainda faltam portar para a Freya a
execução da prévia (script, expressões e dados) e o teste de consulta no banco.

## Recursos externos

Componentes, modelo e exemplos que não podem ir para o repositório ficam em
`~/.config/open-fast-report/local/`, servida pelo app em `/local/`. Nada ali é
versionado; sem a pasta, o app funciona igual, só sem esses extras.

```
~/.config/open-fast-report/local/
  paleta.json   controles extras da página de diálogo
  padrao.fr3    modelo do botão "Novo padrão"
  exemplos/     relatórios de exemplo; o app não lista, abra pelo seletor de arquivo
```

`paleta.json` é uma lista com um item por controle, no mesmo formato da paleta
embutida (`paletteDef` em `web/app.js`), com o rótulo na frente:

```json
[
  ["Meu controle", "MeuControle", "Custom", "TfrxMeuControle", 200, 50, "c",
   [["Propriedade", "valor"]]]
]
```

Os campos são rótulo, id, tipo (`Custom` para classe própria), classe do
FastReport, largura, altura, `"c"` (tem Caption), `"t"` (tem Text) ou `""`, e os
atributos gravados ao soltar o controle, como pares `[propriedade, valor]`.

Os controles da `paleta.json` aparecem na seção "Recursos externos" da coluna
da esquerda, em páginas de diálogo. A seção existe sempre e, sem a pasta, diz
que está vazia. `padrao.fr3` presente faz aparecer o botão "Novo padrão", que
substitui o relatório aberto pelo modelo.
