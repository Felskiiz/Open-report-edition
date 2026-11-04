'use strict';

// ---------- constantes e funções puras (testáveis em node) ----------
const PX_PER_MM = 3.77953;
const GRID = 4;
const BAND_ORDER = ['ReportTitle', 'PageHeader', 'ColumnHeader', 'Header', 'GroupHeader', 'MasterData', 'DetailHeader', 'DetailData', 'DetailFooter', 'GroupFooter', 'Footer', 'ReportSummary', 'ColumnFooter', 'PageFooter', 'Overlay', 'Child'];
const SINGLE_BANDS = ['ReportTitle', 'PageHeader', 'PageFooter', 'ReportSummary', 'ColumnHeader', 'ColumnFooter', 'Overlay'];
const DATA_BANDS = ['MasterData', 'DetailData'];
const BAND_LABEL = {
  ReportTitle: 'Título do relatório',
  PageHeader: 'Cabeçalho de página',
  ColumnHeader: 'Cabeçalho de coluna',
  Header: 'Cabeçalho',
  GroupHeader: 'Cabeçalho de grupo',
  MasterData: 'Dados mestre',
  DetailHeader: 'Cabeçalho de detalhe',
  DetailData: 'Dados de detalhe',
  DetailFooter: 'Rodapé de detalhe',
  GroupFooter: 'Rodapé de grupo',
  Footer: 'Rodapé',
  ReportSummary: 'Resumo do relatório',
  ColumnFooter: 'Rodapé de coluna',
  PageFooter: 'Rodapé de página',
  Overlay: 'Sobreposição',
  Child: 'Banda filha',
};
const OBJ_KINDS = ['Memo', 'SysMemo', 'Line', 'Shape', 'Picture', 'CheckBox', 'Barcode', 'Gradient', 'Rich', 'SubReport', 'CrossTab'];
const OBJ_KINDS_ALL = OBJ_KINDS.concat('Raw');
const RAW_BAND = '@raw';
const MEMO_KINDS = ['Memo', 'SysMemo'];
const OBJ_LABEL = { Memo: 'Texto', Line: 'Linha', Shape: 'Forma', Picture: 'Imagem', CheckBox: 'Caixa de seleção', Barcode: 'Código de barras', SysMemo: 'Texto do sistema', Gradient: 'Gradiente', Rich: 'Texto rico', SubReport: 'Sub-relatório', CrossTab: 'Tabela cruzada', Raw: 'Componente' };
const OBJ_SIZE = { Memo: [120, 18.89765], Line: [120, 0], Shape: [120, 40], Picture: [100, 100], CheckBox: [16, 16], Barcode: [160, 60], SysMemo: [120, 18.89765], Gradient: [120, 40], Rich: [160, 60], SubReport: [160, 40], CrossTab: [240, 80], Raw: [100, 40] };
const CONNECTIONS = [['Fd', 'FireDAC'], ['Ado', 'ADO'], ['Ibx', 'IBX'], ['Dbx', 'DBX'], ['Fib', 'FIB']];
const PARAM_TYPES = ['ftString', 'ftInteger', 'ftFloat', 'ftDate', 'ftDateTime', 'ftBoolean', 'ftCurrency'];
const WHERE_OPS = ['=', '<>', '>', '<', '>=', '<=', 'LIKE', 'IN'];
const JOIN_TYPES = ['INNER', 'LEFT', 'RIGHT', 'FULL'];
const ALIGNS = [['Left', 'Esquerda'], ['Center', 'Centro'], ['Right', 'Direita'], ['Justify', 'Justificado']];
const VALIGNS = [['Top', 'Topo'], ['Center', 'Meio'], ['Bottom', 'Base']];
const BORDER_STYLES = [['Solid', 'Sólida'], ['Dash', 'Tracejada'], ['Dot', 'Pontilhada'], ['DashDot', 'Traço-ponto'], ['DashDotDot', 'Traço-ponto-ponto'], ['Double', 'Dupla']];
const BORDER_SIDES = [['left', 'Esq.'], ['right', 'Dir.'], ['top', 'Topo'], ['bottom', 'Base']];
const SHAPES = [['Rectangle', 'Retângulo'], ['RoundRectangle', 'Retângulo arredondado'], ['Ellipse', 'Elipse'], ['Triangle', 'Triângulo'], ['Diamond', 'Losango'], ['Diagonal1', 'Diagonal \\'], ['Diagonal2', 'Diagonal /']];
const CHECK_STYLES = [['Check', 'Visto'], ['Cross', 'Cruz'], ['LineCross', 'Cruz em linha'], ['Plus', 'Mais']];
const GRADIENTS = [['Horizontal', 'Horizontal'], ['Vertical', 'Vertical'], ['Elliptic', 'Elíptico'], ['Rectangle', 'Retangular'], ['VertCenter', 'Vertical do centro'], ['HorizCenter', 'Horizontal do centro']];
const ROTATIONS = [0, 90, 180, 270];
// milímetros, em retrato
const PAPERS = [['A4', 210, 297], ['A3', 297, 420], ['A5', 148, 210], ['Letter', 215.9, 279.4], ['Legal', 215.9, 355.6], ['B5', 176, 250]];
const EVENT_NAMES = ['OnBeforePrint', 'OnAfterPrint', 'OnAfterData', 'OnPreviewClick', 'OnPreviewDblClick', 'OnMouseEnter', 'OnMouseLeave', 'OnMouseDown', 'OnMouseUp'];
const CONTROL_KINDS = ['Button', 'Label', 'Edit', 'CheckBox', 'ComboBox', 'DateEdit', 'GroupBox', 'BitBtn'];
const CONTROL_KINDS_ALL = CONTROL_KINDS.concat('Custom');
const CAPTION_KINDS = ['Button', 'Label', 'CheckBox', 'GroupBox', 'BitBtn', 'Custom', 'RadioButton', 'SpeedButton', 'Panel', 'TabSheet'];
// Custom pela classe Tfrx*Control: vira o tipo de comportamento (na cópia de execução e no desenho)
const CTL_TYPES = [[/memo/i, 'Memo'], [/radiobutton/i, 'RadioButton'], [/checklistbox/i, 'CheckListBox'], [/listbox/i, 'ListBox'], [/tabsheet/i, 'TabSheet'], [/pagecontrol/i, 'PageControl'], [/panel/i, 'Panel'], [/image/i, 'Image'], [/bevel/i, 'Bevel'], [/speedbutton/i, 'SpeedButton'], [/maskedit/i, 'MaskEdit'], [/timeedit/i, 'TimeEdit'], [/dblookup/i, 'DBLookup']];
const ctlType = c => { const x = c.kind === 'Custom' && CTL_TYPES.find(y => y[0].test(c.class || '')); return x ? x[1] : null; };
const CONTAINERS = ['GroupBox', 'Panel'];
const isBox = c => CONTAINERS.includes(c.kind) || ctlType(c) === 'Panel';
const CONTROL_LABEL = { Button: 'Botão', Label: 'Rótulo', Edit: 'Campo de texto', CheckBox: 'Caixa de seleção', ComboBox: 'Lista suspensa', DateEdit: 'Data', GroupBox: 'Moldura', BitBtn: 'Botão com glifo', Custom: 'Componente' };
const CONTROL_SIZE = { Button: [75, 25], Label: [83, 13], Edit: [121, 21], CheckBox: [97, 17], ComboBox: [145, 21], DateEdit: [145, 21], GroupBox: [185, 105], BitBtn: [75, 25], Custom: [120, 60] };
// paleta da página de diálogo, com tamanho e atributos que o FastReport 6.7 (Omni) grava ao soltar cada controle; valor null = nome do controle
const C_BTN = -16777201, C_WIN = -16777211;
const paletteDef = ([id, kind, cls, w, hgt, own, extra]) => ({ id, kind, cls, w, h: hgt, caption: own === 'c', text: own === 't', extra: [['ShowHint', 'True']].concat(extra).map(([k, v]) => [k, v == null ? v : String(v)]) });
const CONTROL_PALETTE = [
  ['Label', 'Label', '', 83, 13, 'c', [['Color', C_BTN]]],
  ['Edit', 'Edit', '', 121, 21, 't', [['Color', C_WIN], ['MaxLength', '0'], ['PasswordChar', '0']]],
  ['Memo', 'Custom', 'TfrxMemoControl', 185, 89, '', [['Color', C_WIN], ['Lines.Text', null], ['MaxLength', '0']]],
  ['Button', 'Button', '', 75, 25, 'c', []],
  ['CheckBox', 'CheckBox', '', 97, 17, 'c', [['Color', C_BTN]]],
  ['RadioButton', 'Custom', 'TfrxRadioButtonControl', 113, 17, 'c', [['TabStop', 'False'], ['Color', C_BTN]]],
  ['ListBox', 'Custom', 'TfrxListBoxControl', 121, 97, '', [['Color', C_WIN], ['Items.Text', '']]],
  ['ComboBox', 'ComboBox', '', 145, 21, 't', [['Color', C_WIN], ['ItemIndex', '-1']]],
  ['Panel', 'Custom', 'TfrxPanelControl', 185, 41, 'c', [['Color', C_BTN]]],
  ['GroupBox', 'GroupBox', '', 185, 105, 'c', [['Color', C_BTN]]],
  ['PageControl', 'Custom', 'TfrxPageControl', 185, 105, '', []],
  ['DateEdit', 'DateEdit', '', 145, 21, '', [['Color', C_WIN], ['WeekNumbers', 'False']]],
  ['Image', 'Custom', 'TfrxImageControl', 100, 100, '', []],
  ['Bevel', 'Custom', 'TfrxBevelControl', 50, 50, '', []],
  ['BitBtn', 'BitBtn', '', 75, 25, 'c', []],
  ['SpeedButton', 'Custom', 'TfrxSpeedButtonControl', 82, 22, '', [['GroupIndex', '0']]],
  ['MaskEdit', 'Custom', 'TfrxMaskEditControl', 121, 21, '', [['Color', C_WIN], ['MaxLength', '0'], ['Text', null]]],
  ['CheckListBox', 'Custom', 'TfrxCheckListBoxControl', 121, 97, '', [['Color', C_WIN], ['Items.Text', '']]],
  ['DBLookupComboBox', 'Custom', 'TfrxDBLookupComboBox', 181, 53, '', [['DropDownWidth', '0'], ['DropDownRows', '7']]],
].map(paletteDef);
const PALETTE_LABEL = { Memo: 'Memo', RadioButton: 'Botão de opção', ListBox: 'Lista', Panel: 'Painel', PageControl: 'Abas', Image: 'Imagem', Bevel: 'Chanfro', SpeedButton: 'Botão rápido', MaskEdit: 'Campo com máscara', CheckListBox: 'Lista de marcação', DBLookupComboBox: 'Lista do banco' };
const paletteLabel = id => CONTROL_LABEL[id] || PALETTE_LABEL[id];
// rótulo do controle na interface: Custom com classe da paleta leva o nome dela
const ctlClsLabel = c => { const d = CONTROL_PALETTE.find(x => x.cls === c.class); return d ? paletteLabel(d.id) : (c.class || 'Custom').replace(/Control$/, ''); };
const ctlLabel = c => { const d = c.kind === 'Custom' && CONTROL_PALETTE.find(x => x.cls === c.class); return d ? paletteLabel(d.id) : CONTROL_LABEL[c.kind]; };
const CONTROL_EVENTS = ['OnClick', 'OnDblClick', 'OnChange', 'OnEnter', 'OnExit', 'OnKeyDown', 'OnKeyPress', 'OnKeyUp', 'OnMouseDown', 'OnMouseMove', 'OnMouseUp'];
const DIALOG_EVENTS = ['OnShow', 'OnHide', 'OnActivate', 'OnDeactivate', 'OnClick', 'OnDblClick', 'OnKeyDown', 'OnKeyPress', 'OnKeyUp', 'OnMouseDown', 'OnMouseMove', 'OnMouseUp', 'OnResize'];
const DEFAULT_SCRIPT = 'begin\n\nend.';
const PNG_RE = /^data:image\/(png|jpeg|gif|bmp);base64,/;
const FORMAT_KINDS = ['Numeric', 'DateTime', 'Boolean', 'Text'];
const BAR_TYPES = ['bcCode_2_5_interleaved', 'bcCode_2_5_industrial', 'bcCode_2_5_matrix', 'bcCode39', 'bcCode39Extended', 'bcCode128A', 'bcCode128B', 'bcCode128C', 'bcCode93', 'bcCode93Extended', 'bcCodeMSI', 'bcCodePostNet', 'bcCodeCodabar', 'bcCodeEAN8', 'bcCodeEAN13', 'bcCodeUPC_A', 'bcCodeUPC_E0', 'bcCodeUPC_E1'];
// presets de formato: [grupo, rótulo, kind, formatStr em Delphi/FR3]. Origem: FastReport.Base/Format/{Number,Currency,Percent,Date,Time,Boolean}Format.cs (MIT).
const FORMAT_PRESETS = [
  ['Numérico', 'Numérico, 2 casas (%2.2n)', 'Numeric', '%2.2n'],
  ['Numérico', 'Numérico, inteiro (%2.0n)', 'Numeric', '%2.0n'],
  ['Numérico', 'Numérico, geral (%g)', 'Numeric', '%g'],
  ['Moeda', 'Moeda (%2.2m)', 'Numeric', '%2.2m'],
  ['Percentual', 'Percentual (%2.2f%%)', 'Numeric', '%2.2f%%'],
  ['Data', 'dd/mm/yyyy', 'DateTime', 'dd/mm/yyyy'],
  ['Data', 'dd/mm/yy', 'DateTime', 'dd/mm/yy'],
  ['Data', 'mmmm yyyy', 'DateTime', 'mmmm yyyy'],
  ['Data', 'dd "de" mmmm "de" yyyy', 'DateTime', 'dd "de" mmmm "de" yyyy'],
  ['Hora', 'hh:nn', 'DateTime', 'hh:nn'],
  ['Hora', 'hh:nn:ss', 'DateTime', 'hh:nn:ss'],
  ['Booleano', 'Não / Sim', 'Boolean', 'Não,Sim'],
];
// funções FR3 oferecidas no editor de expressão: [grupo, [nome, assinatura, descrição]]
const FR3_FUNCS = [
  ['Agregados', [
    ['SUM', 'SUM(expr)', 'Soma da expressão nas linhas da banda de dados.'],
    ['AVG', 'AVG(expr)', 'Média da expressão.'],
    ['MIN', 'MIN(expr)', 'Menor valor da expressão.'],
    ['MAX', 'MAX(expr)', 'Maior valor da expressão.'],
    ['COUNT', 'COUNT(banda)', 'Quantidade de linhas da banda de dados.'],
  ]],
  ['Texto', [
    ['Length', 'Length(s)', 'Número de caracteres do texto.'],
    ['Copy', 'Copy(s, início, tamanho)', 'Trecho do texto a partir de uma posição (começa em 1).'],
    ['Pos', 'Pos(parte, s)', 'Posição da primeira ocorrência de parte em s (0 se não achar).'],
    ['Trim', 'Trim(s)', 'Remove espaços do início e do fim.'],
    ['UpperCase', 'UpperCase(s)', 'Converte para maiúsculas.'],
    ['LowerCase', 'LowerCase(s)', 'Converte para minúsculas.'],
    ['NameCase', 'NameCase(s)', 'Primeira letra de cada palavra em maiúscula.'],
    ['IntToStr', 'IntToStr(n)', 'Converte inteiro em texto.'],
    ['FloatToStr', 'FloatToStr(x)', 'Converte número real em texto.'],
    ['StrToInt', 'StrToInt(s)', 'Converte texto em inteiro.'],
    ['StrToFloat', 'StrToFloat(s)', 'Converte texto em número real.'],
    ['FormatFloat', "FormatFloat('0.00', x)", 'Formata número com máscara.'],
    ['Format', "Format('%2.2f', [x])", 'Formata valores com especificadores Delphi.'],
    ['FormatDateTime', "FormatDateTime('dd/mm/yyyy', d)", 'Formata data e hora com máscara.'],
    ['FormatMaskText', "FormatMaskText('00.000-000;0', s)", 'Aplica uma máscara de edição ao texto.'],
  ]],
  ['Data e hora', [
    ['DateToStr', 'DateToStr(d)', 'Data como texto.'],
    ['TimeToStr', 'TimeToStr(d)', 'Hora como texto.'],
    ['Date', 'Date', 'Data atual.'],
    ['Time', 'Time', 'Hora atual.'],
    ['Now', 'Now', 'Data e hora atuais.'],
    ['DayOf', 'DayOf(d)', 'Dia do mês.'],
    ['MonthOf', 'MonthOf(d)', 'Mês (1 a 12).'],
    ['YearOf', 'YearOf(d)', 'Ano.'],
    ['DayOfWeek', 'DayOfWeek(d)', 'Dia da semana (1 = domingo).'],
    ['IncMonth', 'IncMonth(d, n)', 'Soma n meses à data.'],
    ['IsLeapYear', 'IsLeapYear(ano)', 'Verdadeiro se o ano é bissexto.'],
    ['DaysInMonth', 'DaysInMonth(ano, mês)', 'Quantidade de dias do mês.'],
  ]],
  ['Números', [
    ['Round', 'Round(x)', 'Arredonda para o inteiro mais próximo.'],
    ['Trunc', 'Trunc(x)', 'Descarta a parte decimal.'],
    ['Int', 'Int(x)', 'Parte inteira do número.'],
    ['Frac', 'Frac(x)', 'Parte fracionária do número.'],
    ['Abs', 'Abs(x)', 'Valor absoluto.'],
    ['Sqrt', 'Sqrt(x)', 'Raiz quadrada.'],
  ]],
  ['Outros', [
    ['IIF', "IIF(cond, 'a', 'b')", 'Devolve a se a condição for verdadeira, senão b.'],
    ['Chr', 'Chr(n)', 'Caractere do código n.'],
    ['Ord', 'Ord(c)', 'Código do caractere.'],
    ['ValidInt', 'ValidInt(s)', 'Verdadeiro se o texto é um inteiro válido.'],
    ['ValidFloat', 'ValidFloat(s)', 'Verdadeiro se o texto é um número válido.'],
    ['ValidDate', 'ValidDate(s)', 'Verdadeiro se o texto é uma data válida.'],
  ]],
];
const SYSTEM_VARS = ['Page#', 'TotalPages#', 'Line#', 'Date', 'Time'];
const FONTS = ['Segoe UI', 'Arial', 'Tahoma', 'Verdana', 'Calibri', 'Times New Roman', 'Courier New'];
const MEMO_H = OBJ_SIZE.Memo[1];
const BAND_H = 22.67718;
const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const ORIENTATIONS = ['Portrait', 'Landscape'];
const ZOOMS = [0.5, 0.75, 1, 1.5, 2];

const snap = v => Math.round(v / GRID) * GRID;
// linhas-guia da página: extra HGuides.Text / VGuides.Text, um valor por linha (px, como no FR3)
const GUIDE_TOL = 4;
const guideKey = ax => ax + 'Guides.Text';
function guidesOf(p, ax) {
  const e = ((p && p.extra) || []).find(x => x[0] === guideKey(ax));
  return e ? e[1].split(/[\r\n]+/).map(Number).filter((v, i, a) => e[1].trim() !== '' && isFinite(v) && v >= 0 && a.indexOf(v) === i).sort((a, b) => a - b) : [];
}
function setGuides(p, ax, list) {
  const k = guideKey(ax);
  p.extra = (p.extra || []).filter(x => x[0] !== k);
  if (list.length) p.extra.push([k, list.map(round5).join('\n')]);
  if (!p.extra.length) delete p.extra;
}
// encosta v (início) ou v+w (fim) na guia mais próxima dentro da tolerância; senão, a grade. off = origem da banda
function snapGuide(v, w, gs, off) {
  let best = null;
  gs.forEach(g => [0, w].forEach(d => { const dist = Math.abs(v + d - (g - off)); if (dist <= GUIDE_TOL && (!best || dist < best.dist)) best = { dist, v: g - off - d }; }));
  return best ? best.v : snap(v);
}
const round5 = v => Math.round(v * 1e5) / 1e5;
const contentWidth = p => (p.paperWidth - p.margins.left - p.margins.right) * PX_PER_MM;
const contentHeight = p => (p.paperHeight - p.margins.top - p.margins.bottom) * PX_PER_MM;

// CSS do preenchimento do Gradient: fill → endColor conforme o estilo
function gradientCss(o) {
  const a = o.fill || '#ffffff', z = o.endColor || '#ffffff';
  return {
    Horizontal: 'linear-gradient(to right, ' + a + ', ' + z + ')',
    Vertical: 'linear-gradient(to bottom, ' + a + ', ' + z + ')',
    Elliptic: 'radial-gradient(ellipse farthest-corner at center, ' + a + ', ' + z + ')',
    Rectangle: 'radial-gradient(ellipse closest-side at center, ' + a + ', ' + z + ')',
    VertCenter: 'linear-gradient(to bottom, ' + a + ', ' + z + ' 50%, ' + a + ')',
    HorizCenter: 'linear-gradient(to right, ' + a + ', ' + z + ' 50%, ' + a + ')',
  }[o.gradient] || 'linear-gradient(to right, ' + a + ', ' + z + ')';
}

// texto puro de um RTF (grosseiro: descarta grupos de destino, converte \par e escapes); texto sem RTF volta igual
function rtfText(s) {
  if (!/^\s*\{\\rtf/.test(s)) return s;
  let out = '', depth = 0, skip = 0, i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '{') {
      depth++;
      if (!skip && /^\{\\(\*|fonttbl|colortbl|stylesheet|info|pict|generator)/.test(s.slice(i, i + 14))) skip = depth;
      i++;
    } else if (c === '}') {
      if (skip === depth) skip = 0;
      depth--;
      i++;
    } else if (c === '\\') {
      const n = s[i + 1];
      if (n === '\\' || n === '{' || n === '}') { if (!skip) out += n; i += 2; } else if (n === "'") {
        if (!skip) out += String.fromCharCode(parseInt(s.slice(i + 2, i + 4), 16) || 63);
        i += 4;
      } else {
        const m = /^\\([a-z]+)(-?\d+)? ?/i.exec(s.slice(i));
        if (!m) { i += 2; continue; }
        i += m[0].length;
        if (skip) continue;
        if (m[1] === 'par' || m[1] === 'line') out += '\n';
        else if (m[1] === 'tab') out += '\t';
        else if (m[1] === 'u' && m[2]) { const k = +m[2]; out += String.fromCharCode(k < 0 ? k + 65536 : k); i++; }
      }
    } else {
      if (!skip && c !== '\n' && c !== '\r') out += c;
      i++;
    }
  }
  return out.trim();
}

// nome do papel que bate com a medida (em qualquer orientação), ou '' se personalizado
function paperPreset(p) {
  const a = Math.min(p.paperWidth, p.paperHeight), b = Math.max(p.paperWidth, p.paperHeight);
  const k = PAPERS.find(x => Math.abs(x[1] - a) < 0.5 && Math.abs(x[2] - b) < 0.5);
  return k ? k[0] : '';
}

function setOrientation(p, o) {
  p.orientation = o;
  if ((p.paperWidth > p.paperHeight) !== (o === 'Landscape') && p.paperWidth !== p.paperHeight) [p.paperWidth, p.paperHeight] = [p.paperHeight, p.paperWidth];
}

function setPaper(p, name) {
  const k = PAPERS.find(x => x[0] === name);
  if (!k) return;
  p.paperWidth = k[1];
  p.paperHeight = k[2];
  setOrientation(p, p.orientation);
}

// todos os controles, filhos de GroupBox incluídos
function ctlAll(list) {
  const out = [];
  (list || []).forEach(c => { out.push(c, ...ctlAll(c.children)); });
  return out;
}

// { c, parent, list }: parent é o controle-pai (ou null na raiz) e list o array que contém c
function ctlFind(p, name) {
  const walk = (list, parent) => {
    for (const c of list || []) {
      if (c.name === name) return { c, parent, list };
      const r = walk(c.children, c);
      if (r) return r;
    }
    return null;
  };
  return walk(p.controls, null);
}

// classe do componente guardado em rawXml (<TfrxFDQuery ...>)
function rawClass(o) {
  const m = /<(Tfrx\w+)/.exec((o && o.rawXml) || '');
  return m ? m[1] : 'Raw';
}

// prop do modelo -> atributos FR (extra) que ela substitui; nome terminado em "." é prefixo
const EXTRA_KEYS = {
  font: ['Font.'], 'font.name': ['Font.Name', 'Font.Charset'], 'font.size': ['Font.Height', 'Font.Size'], 'font.color': ['Font.Color'],
  'font.bold': ['Font.Style'], 'font.italic': ['Font.Style'], 'font.underline': ['Font.Style'], 'font.strike': ['Font.Style'],
  color: ['Color'], fill: ['Color', 'Fill.'], border: ['Frame.'], align: ['HAlign'], valign: ['VAlign'], stretch: ['StretchMode'],
  dataset: ['DataSet', 'DataSetName'], field: ['DataField'], format: ['DisplayFormat.'], text: ['Text', 'Memo.'], url: ['Hyperlink.'], caption: ['Caption'],
};

// remove de item.extra o que a prop editada substitui; devolve quantas entradas saíram
function dropExtra(item, prop) {
  const keys = EXTRA_KEYS[prop] || EXTRA_KEYS[String(prop).split('.')[0]];
  if (!keys || !item || !Array.isArray(item.extra)) return 0;
  const n = item.extra.length;
  item.extra = item.extra.filter(e => !keys.some(k => (k.endsWith('.') ? e[0].startsWith(k) : e[0] === k)));
  if (!item.extra.length) delete item.extra;
  return n - (item.extra ? item.extra.length : 0);
}

// foto rasa das props de um item (primitivos e um nível de objeto; listas ficam de fora)
function propSnap(item) {
  const out = {};
  Object.keys(item).forEach(k => {
    const v = item[k];
    if (k === 'extra' || Array.isArray(v)) return;
    if (v && typeof v === 'object') Object.keys(v).forEach(j => { if (!Array.isArray(v[j]) && typeof v[j] !== 'object') out[k + '.' + j] = v[j]; else if (v[j] && !Array.isArray(v[j])) out[k + '.' + j] = JSON.stringify(v[j]); });
    else out[k] = v;
  });
  return out;
}

// compara com a foto anterior, chama dropExtra nas props que mudaram e devolve a foto nova
function dropChanged(item, prev) {
  let cur = propSnap(item);
  if (prev) {
    Object.keys(cur).forEach(k => { if (prev[k] !== cur[k]) dropExtra(item, k); });
    cur = propSnap(item);
  }
  return cur;
}

function allNames(r) {
  const s = new Set();
  r.pages.forEach(p => {
    s.add(p.name);
    p.bands.forEach(b => { s.add(b.name); b.objects.forEach(o => s.add(o.name)); });
    ctlAll(p.controls).forEach(c => s.add(c.name));
    (p.rawObjects || []).forEach(o => s.add(o.name));
  });
  (r.connections || []).forEach(c => s.add(c.name));
  return s;
}

function uniqueName(r, prefix) {
  const s = allNames(r);
  let i = 1;
  while (s.has(prefix + i)) i++;
  return prefix + i;
}

function defaultFont() {
  return { name: 'Segoe UI', size: 8, bold: false, italic: false, underline: false, strike: false, color: '#000000' };
}

function defaultBorder(all) {
  return { lines: { left: !!all, right: !!all, top: !!all, bottom: !!all }, width: 1, color: '#000000', style: 'Solid' };
}

function makeObject(r, kind, left, top, text) {
  const size = OBJ_SIZE[kind];
  return {
    name: uniqueName(r, kind),
    kind,
    left,
    top,
    width: size[0],
    height: size[1],
    text: MEMO_KINDS.includes(kind) ? (text === undefined ? 'Texto' : text) : (kind === 'Rich' ? (text === undefined ? 'Texto rico' : text) : kind === 'Barcode' ? (text === undefined ? '123456789' : text) : ''),
    font: defaultFont(),
    align: 'Left',
    valign: 'Top',
    wordWrap: true,
    stretch: false,
    fill: kind === 'Gradient' ? '#ffffff' : null,
    border: defaultBorder(false),
    format: null,
    highlight: null,
    shape: 'Rectangle',
    dataset: null,
    field: null,
    stretched: true,
    keepAspect: true,
    center: false,
    checked: true,
    checkStyle: 'Check',
    barType: 'bcCode128B',
    showText: true,
    rotation: 0,
    lineSpacing: 0,
    charSpacing: 0,
    paragraphGap: 0,
    allowHtml: false,
    autoWidth: false,
    shadow: 0,
    gapX: null,
    gapY: null,
    url: null,
    tagStr: '',
    visible: true,
    style: null,
    hideZeros: false,
    suppressRepeated: false,
    clipped: true,
    events: {},
    arrowStart: false,
    arrowEnd: false,
    diagonal: false,
    endColor: kind === 'Gradient' ? '#b4b9bf' : '#ffffff',
    gradient: 'Horizontal',
    image: null,
    page: null,
    rowFields: [],
    columnFields: [],
    cellFields: [],
  };
}

function makeBand(r, kind) {
  return {
    name: uniqueName(r, kind),
    kind,
    height: kind === 'ReportTitle' ? 37.79528 : BAND_H,
    dataset: DATA_BANDS.includes(kind) && r.datasets.length ? r.datasets[0].name : null,
    condition: null,
    child: null,
    startNewPage: false,
    stretch: false,
    columns: 0,
    columnWidth: 0,
    columnGap: 0,
    rowCount: 0,
    filter: null,
    allowSplit: false,
    keepTogether: false,
    keepHeader: false,
    reprintOnNewPage: false,
    printOnFirstPage: true,
    printOnLastPage: true,
    visible: true,
    events: {},
    objects: [],
  };
}

// ordem canônica; faixa do mesmo tipo entra depois da última igual
function insertBand(r, band, p) {
  const bands = (p || r.pages[0]).bands;
  const rank = BAND_ORDER.indexOf(band.kind);
  let at = 0;
  bands.forEach((b, i) => { if (BAND_ORDER.indexOf(b.kind) <= rank) at = i + 1; });
  bands.splice(at, 0, band);
}

function memo(r, left, top, width, text, extra) {
  const o = makeObject(r, 'Memo', left, top, text);
  o.width = width;
  Object.assign(o, extra || {});
  if (extra && extra.font) o.font = Object.assign(defaultFont(), extra.font);
  return o;
}

function newDefaultReport() {
  const r = {
    name: 'Clientes',
    variables: [],
    datasets: [{ name: 'Clientes', connection: 'Dbx', sql: 'select id, nome, cidade from clientes', fields: ['id', 'nome', 'cidade'] }],
    pages: [{ name: 'Page1', paperWidth: 210, paperHeight: 297, margins: { left: 10, right: 10, top: 10, bottom: 10 }, bands: [] }],
  };
  const W = Math.round(contentWidth(r.pages[0]));
  const add = (kind, build) => {
    const b = makeBand(r, kind);
    insertBand(r, b);
    build(b);
  };
  add('ReportTitle', b => {
    const o = memo(r, 0, 4, W, 'Relatório de clientes', { align: 'Center', font: { size: 16, bold: true } });
    o.height = 28.34646;
    b.objects.push(o);
  });
  add('PageHeader', b => {
    const bold = { font: { bold: true } };
    b.objects.push(memo(r, 0, 4, 60, 'ID', bold));
    b.objects.push(memo(r, 60, 4, 360, 'Nome', bold));
    b.objects.push(memo(r, 420, 4, W - 420, 'Cidade', bold));
  });
  add('MasterData', b => {
    b.objects.push(memo(r, 0, 4, 60, '[Clientes."id"]'));
    b.objects.push(memo(r, 60, 4, 360, '[Clientes."nome"]'));
    b.objects.push(memo(r, 420, 4, W - 420, '[Clientes."cidade"]'));
  });
  add('PageFooter', b => {
    b.objects.push(memo(r, 0, 4, W, 'Página [Page#]', { align: 'Right' }));
  });
  return normalizeReport(r);
}

function newBlankReport() {
  return normalizeReport({
    name: 'Relatorio1',
    variables: [],
    datasets: [],
    pages: [{ name: 'Page1', paperWidth: 210, paperHeight: 297, margins: { left: 10, right: 10, top: 10, bottom: 10 }, bands: [] }],
  });
}

// nomes `:param` do SQL, na ordem e sem repetir; ignora texto entre aspas simples e o `::` do cast
function sqlParams(sql) {
  const out = [];
  const s = String(sql == null ? '' : sql);
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "'") {
      i++;
      while (i < s.length && !(s[i] === "'" && s[i + 1] !== "'")) i += s[i] === "'" ? 2 : 1;
      i++;
    } else if (c === ':' && s[i + 1] === ':') {
      i += 2;
    } else if (c === ':' && /[A-Za-z_]/.test(s[i + 1] || '')) {
      let j = i + 1;
      while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
      const n = s.slice(i + 1, j);
      if (!out.includes(n)) out.push(n);
      i = j;
    } else i++;
  }
  return out;
}

// valor do WHERE: `:param` e número ficam como estão, o resto vira literal entre aspas simples
function sqlValue(v) {
  const t = String(v == null ? '' : v).trim();
  if (/^:[A-Za-z_][A-Za-z0-9_]*$/.test(t) || /^-?\d+(\.\d+)?$/.test(t)) return t;
  return "'" + t.replace(/'/g, "''") + "'";
}

// identificador simples fica como está; o resto (espaço, acento, hífen) vai entre aspas duplas
function sqlIdent(n) {
const s = String(n);
return /^[A-Za-z_][A-Za-z0-9_$]*$/.test(s) ? s : '"' + s.replace(/"/g, '""') + '"';
}

// estado do diálogo { tables: [{name, join}], fields: [{t, f, raw?}], where, order } -> spec do buildSql;
// com mais de uma tabela o campo leva o nome da tabela, e nome repetido ganha apelido T_F
function qbSpec(st) {
const multi = st.tables.length > 1;
const dup = x => st.fields.filter(y => !y.raw && y.f === x.f).length > 1;
return {
tables: st.tables,
fields: st.fields.map(x => {
if (x.raw) return x.f;
const e = multi ? x.t + '.' + sqlIdent(x.f) : sqlIdent(x.f);
return dup(x) ? { expr: e, alias: (x.t + '_' + x.f).replace(/\W+/g, '_') } : e;
}),
where: st.where,
order: st.order,
};
}

// tira a tabela i do estado com tudo que a cita (campos, junções, condições, ordenação)
function qbRemoveTable(st, i) {
const name = st.tables[i].name, pre = name + '.';
st.tables.splice(i, 1);
st.fields = st.fields.filter(x => x.t !== name);
st.tables.forEach(x => { if (x.join) ['left', 'right'].forEach(k => { if (String(x.join[k]).startsWith(pre)) x.join[k] = ''; }); });
st.where = st.where.filter(w => !String(w.field).startsWith(pre));
st.order = st.order.filter(o => !String(o.field).startsWith(pre));
}

// spec: { tables: [nome | {name, join: {type, left, right}}] (ou table: nome), fields: [expr | {expr, alias}],
// where: [{field, op, value}], order: [{field, dir}] } -> SELECT; a 1ª tabela é o FROM, as outras entram por JOIN
function buildSql(spec) {
  const sp = spec || {};
  const tabs = (Array.isArray(sp.tables) ? sp.tables : [sp.table]).map(x => (x && typeof x === 'object' ? x : { name: x })).filter(x => String(x.name || '').trim());
  if (!tabs.length) return '';
  const fields = (sp.fields || []).map(f => {
    if (!f || typeof f !== 'object') return String(f == null ? '' : f).trim();
    const e = String(f.expr || '').trim();
    return e && f.alias ? e + ' AS ' + f.alias : e;
  }).filter(Boolean);
  const where = (sp.where || []).filter(w => w && String(w.field || '').trim()).map(w => {
    const op = WHERE_OPS.includes(w.op) ? w.op : '=';
    const val = op === 'IN'
      ? '(' + String(w.value == null ? '' : w.value).split(',').map(x => x.trim()).filter(Boolean).map(sqlValue).join(', ') + ')'
      : sqlValue(w.value);
    return String(w.field).trim() + ' ' + op + ' ' + val;
  });
  const order = (sp.order || []).filter(o => o && String(o.field || '').trim()).map(o => String(o.field).trim() + (o.dir === 'DESC' ? ' DESC' : ' ASC'));
  let q = 'SELECT ' + (fields.length ? fields.join(', ') : '*') + '\nFROM ' + String(tabs[0].name).trim();
  tabs.slice(1).forEach(x => {
    const j = x.join || {}, a = String(j.left || '').trim(), b = String(j.right || '').trim(), name = String(x.name).trim();
    q += a && b ? '\n' + (JOIN_TYPES.includes(j.type) ? j.type : 'INNER') + ' JOIN ' + name + ' ON ' + a + ' = ' + b : '\nCROSS JOIN ' + name;
  });
  if (where.length) q += '\nWHERE ' + where.join('\n  AND ');
  if (order.length) q += '\nORDER BY ' + order.join(', ');
  return q;
}

// datasets que podem ser mestre de `d`: nem ele mesmo, nem quem o tem como mestre (direto ou indireto)
function masterCandidates(r, d) {
  const by = new Map(r.datasets.map(x => [x.name, x]));
  const reaches = x => {
    const seen = new Set();
    for (let c = x; c && !seen.has(c.name); c = by.get(c.master)) {
      if (c === d) return true;
      seen.add(c.name);
    }
    return false;
  };
  return r.datasets.filter(x => !reaches(x));
}

// valida e devolve o relatório com exatamente os campos do contrato (v2); `frame:true` antigo vira border com 4 lados
function normalizeReport(raw) {
  const rawPages = raw && typeof raw === 'object' ? (Array.isArray(raw.pages) && raw.pages.length ? raw.pages : (raw.page ? [raw.page] : null)) : null;
  if (!rawPages || rawPages.some(p => !p || !Array.isArray(p.bands)) || !Array.isArray(raw.datasets)) {
    throw new Error(t('err.oArquivoNao'));
  }
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const str = (v, d) => (typeof v === 'string' ? v : d);
  const bool = (v, d) => (typeof v === 'boolean' ? v : d);
  const optStr = v => (typeof v === 'string' ? v : null);
  const hex = (v, d) => (HEX_RE.test(v) ? v : d);
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const optNe = v => (typeof v === 'string' && v ? v : null);
  const nn = v => Math.max(0, num(v, 0));
  const png = v => (typeof v === 'string' && PNG_RE.test(v) ? v : null);
  const strList = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim()) : []);
  const normEvents = v => {
    const out = {};
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(k => { if (k.trim() && typeof v[k] === 'string' && v[k].trim()) out[k.trim()] = v[k].trim(); });
    return out;
  };
  const normExtra = v => (Array.isArray(v) ? v.filter(x => Array.isArray(x) && x.length >= 2 && typeof x[0] === 'string').map(x => [x[0], String(x[1])]) : []);
  // parte da cópia do objeto original e aplica o normalizado por cima: campo que o editor não conhece passa intacto
  const unk = (src, out) => {
    const r = Object.assign({}, src && typeof src === 'object' && !Array.isArray(src) ? src : {}, out);
    const e = normExtra(r.extra);
    if (e.length) r.extra = e; else delete r.extra;
    return r;
  };
  const normCtl = c => {
    if (!c || !CONTROL_KINDS_ALL.includes(c.kind)) throw new Error(t(t('err.tipoDeControle'), c && c.kind));
    const k = c.kind, sz = CONTROL_SIZE[k];
    const out = {
      name: str(c.name, k + '1'),
      kind: k,
      left: nn(c.left),
      top: nn(c.top),
      width: num(c.width, sz[0]),
      height: num(c.height, sz[1]),
      caption: str(c.caption, ''),
      text: str(c.text, ''),
      modalResult: k === 'Button' || k === 'BitBtn' ? pick(c.modalResult, [0, 1, 2], 0) : 0,
      items: k === 'ComboBox' && Array.isArray(c.items) ? c.items.filter(x => typeof x === 'string' && x !== '') : [],
      checked: k === 'CheckBox' && !!c.checked,
      events: normEvents(c.events),
    };
    if (k === 'Custom') out.class = str(c.class, '');
    const r = unk(c, out);
    if (Array.isArray(c.children) && c.children.length) r.children = c.children.map(normCtl); else delete r.children;
    return r;
  };
  const normFont = f => unk(f, {
    name: str(f.name, 'Segoe UI'),
    size: num(f.size, 8),
    bold: !!f.bold,
    italic: !!f.italic,
    underline: !!f.underline,
    strike: !!f.strike,
    color: hex(f.color, '#000000'),
  });
  const normBorder = (o, fontColor) => {
    const bd = o.border && typeof o.border === 'object' ? o.border : null;
    const ln = (bd && bd.lines) || {};
    const lines = bd
      ? { left: !!ln.left, right: !!ln.right, top: !!ln.top, bottom: !!ln.bottom }
      : { left: !!o.frame, right: !!o.frame, top: !!o.frame, bottom: !!o.frame };
    return unk(bd, {
      lines,
      width: Math.max(0.1, num(bd && bd.width, 1)),
      color: hex(bd && bd.color, fontColor),
      style: pick(bd && bd.style, BORDER_STYLES.map(s => s[0]), 'Solid'),
    });
  };
  const normObj = o => {
    const f = o.font || {};
    const kind = pick(o.kind, OBJ_KINDS_ALL, 'Memo');
    const size = OBJ_SIZE[kind];
    const fontColor = hex(f.color, '#000000');
    const hl = o.highlight && typeof o.highlight === 'object' ? o.highlight : null;
    const fm = o.format && typeof o.format === 'object' && FORMAT_KINDS.includes(o.format.kind) ? o.format : null;
    const out = {
      name: str(o.name, 'Objeto1'),
      kind,
      left: num(o.left, 0),
      top: num(o.top, 0),
      width: num(o.width, size[0]),
      height: num(o.height, size[1]),
      text: str(o.text, ''),
      font: normFont(f),
      align: pick(o.align, ALIGNS.map(a => a[0]), 'Left'),
      valign: pick(o.valign, VALIGNS.map(a => a[0]), 'Top'),
      wordWrap: bool(o.wordWrap, true),
      stretch: !!o.stretch,
      fill: hex(o.fill, null),
      // Line e Shape sem border herdam a cor da fonte (cor do traço no formato antigo)
      border: normBorder(o, kind === 'Line' || kind === 'Shape' ? fontColor : '#000000'),
      format: MEMO_KINDS.includes(kind) && fm ? unk(fm, { kind: fm.kind, formatStr: str(fm.formatStr, '') }) : null,
      highlight: MEMO_KINDS.includes(kind) && hl ? unk(hl, { condition: str(hl.condition, ''), fontColor: hex(hl.fontColor, '#ff0000'), fill: hex(hl.fill, null), bold: !!hl.bold }) : null,
      shape: pick(o.shape, SHAPES.map(s => s[0]), 'Rectangle'),
      dataset: optStr(o.dataset),
      field: optStr(o.field),
      stretched: bool(o.stretched, true),
      keepAspect: bool(o.keepAspect, true),
      center: !!o.center,
      checked: bool(o.checked, true),
      checkStyle: pick(o.checkStyle, CHECK_STYLES.map(s => s[0]), 'Check'),
      barType: pick(o.barType, BAR_TYPES, 'bcCode128B'),
      showText: bool(o.showText, true),
      rotation: ROTATIONS.includes(o.rotation) ? o.rotation : 0,
      lineSpacing: nn(o.lineSpacing),
      charSpacing: nn(o.charSpacing),
      paragraphGap: nn(o.paragraphGap),
      allowHtml: !!o.allowHtml,
      autoWidth: !!o.autoWidth,
      shadow: nn(o.shadow),
      gapX: typeof o.gapX === 'number' && isFinite(o.gapX) ? o.gapX : null,
      gapY: typeof o.gapY === 'number' && isFinite(o.gapY) ? o.gapY : null,
      url: optNe(o.url),
      tagStr: str(o.tagStr, ''),
      visible: bool(o.visible, true),
      style: optNe(o.style),
      hideZeros: !!o.hideZeros,
      suppressRepeated: !!o.suppressRepeated,
      clipped: bool(o.clipped, true),
      events: normEvents(o.events),
      arrowStart: !!o.arrowStart,
      arrowEnd: !!o.arrowEnd,
      diagonal: !!o.diagonal,
      endColor: o.endColor === undefined ? '#ffffff' : hex(o.endColor, null),
      gradient: pick(o.gradient, GRADIENTS.map(g => g[0]), 'Horizontal'),
      image: png(o.image),
      page: optNe(o.page),
      rowFields: strList(o.rowFields),
      columnFields: strList(o.columnFields),
      cellFields: strList(o.cellFields),
    };
    if (kind === 'Raw') out.rawXml = str(o.rawXml, '');
    const r = unk(o, out);
    delete r.frame;
    if (kind !== 'Raw') delete r.rawXml;
    return r;
  };
  const pages = rawPages.map(p => {
    const m = p.margins || {};
    const pw = num(p.paperWidth, 210), ph = num(p.paperHeight, 297);
    const dlg = p.kind === 'Dialog';
    const out = {
      name: str(p.name, ''),
      kind: dlg ? 'Dialog' : 'Report',
      caption: str(p.caption, ''),
      width: dlg ? (num(p.width, 0) > 0 ? p.width : 300) : nn(p.width),
      height: dlg ? (num(p.height, 0) > 0 ? p.height : 200) : nn(p.height),
      controls: dlg && Array.isArray(p.controls) ? p.controls.map(normCtl) : [],
      paperWidth: pw,
      paperHeight: ph,
      orientation: pick(p.orientation, ORIENTATIONS, pw > ph ? 'Landscape' : 'Portrait'),
      margins: unk(m, { left: num(m.left, 10), right: num(m.right, 10), top: num(m.top, 10), bottom: num(m.bottom, 10) }),
      columns: Math.round(nn(p.columns)),
      columnWidth: nn(p.columnWidth),
      printOnPreviousPage: !!p.printOnPreviousPage,
      titleBeforeHeader: !!p.titleBeforeHeader,
      mirrorMargins: !!p.mirrorMargins,
      background: png(p.background),
      events: normEvents(p.events),
      bands: (Array.isArray(p.bands) ? p.bands : []).map(b => {
        if (!BAND_ORDER.includes(b.kind)) throw new Error(t(t('err.tipoDeBanda'), b.kind));
        return unk(b, {
          name: str(b.name, b.kind + '1'),
          kind: b.kind,
          height: num(b.height, BAND_H),
          dataset: DATA_BANDS.includes(b.kind) ? optStr(b.dataset) : null,
          condition: b.kind === 'GroupHeader' ? optStr(b.condition) : null,
          child: optStr(b.child),
          startNewPage: !!b.startNewPage,
          stretch: !!b.stretch,
          columns: Math.round(nn(b.columns)),
          columnWidth: nn(b.columnWidth),
          columnGap: nn(b.columnGap),
          rowCount: Math.round(nn(b.rowCount)),
          filter: optNe(b.filter),
          allowSplit: !!b.allowSplit,
          keepTogether: !!b.keepTogether,
          keepHeader: !!b.keepHeader,
          reprintOnNewPage: !!b.reprintOnNewPage,
          printOnFirstPage: bool(b.printOnFirstPage, true),
          printOnLastPage: bool(b.printOnLastPage, true),
          visible: bool(b.visible, true),
          events: normEvents(b.events),
          objects: (Array.isArray(b.objects) ? b.objects : []).map(normObj),
        });
      }),
    };
    if (Array.isArray(p.rawObjects) && p.rawObjects.length) out.rawObjects = p.rawObjects.map(x => normObj(Object.assign({}, x, { kind: 'Raw' })));
    const r = unk(p, out);
    if (!out.rawObjects) delete r.rawObjects;
    return r;
  });
  // nome de página único entre páginas, bandas e objetos
  const taken = new Set();
  pages.forEach(p => { p.bands.forEach(b => { taken.add(b.name); b.objects.forEach(o => taken.add(o.name)); }); ctlAll(p.controls).forEach(c => taken.add(c.name)); (p.rawObjects || []).forEach(o => taken.add(o.name)); });
  pages.forEach((p, i) => {
    let n = p.name, k = i + 1;
    while (!n || taken.has(n)) n = 'Page' + k++;
    taken.add(n);
    p.name = n;
  });
  const conns = (Array.isArray(raw.connections) ? raw.connections : []).filter(c => c && typeof c === 'object').map((c, i) => unk(c, {
    name: str(c.name, 'Conn' + (i + 1)),
    kind: pick(c.kind, CONNECTIONS.map(x => x[0]), 'Dbx'),
    databaseName: str(c.databaseName, ''),
    loginPrompt: bool(c.loginPrompt, false),
    params: strList(c.params),
  }));
  const dsets = raw.datasets.map(d => unk(d, {
    name: str(d.name, 'Query1'),
    connection: pick(d.connection, CONNECTIONS.map(c => c[0]), 'Dbx'),
    sql: str(d.sql, ''),
    fields: Array.isArray(d.fields) ? d.fields.map(String) : [],
    database: optNe(d.database),
    params: (Array.isArray(d.params) ? d.params : []).filter(x => x && typeof x === 'object' && typeof x.name === 'string' && x.name.trim()).map(x => unk(x, {
      name: x.name.trim(),
      dataType: pick(x.dataType, PARAM_TYPES, 'ftString'),
      expression: str(x.expression, ''),
    })),
    master: optNe(d.master),
    sample: Array.isArray(d.sample) ? d.sample.filter(x => x && typeof x === 'object' && !Array.isArray(x)) : [],
  }));
  dsets.forEach(d => {
    if (typeof d.component !== 'string' || !d.component) delete d.component;
    if (d.database && !conns.some(c => c.name === d.database)) d.database = null;
    if (d.master === d.name || (d.master && !dsets.some(x => x.name === d.master))) d.master = null;
  });
  const rep = unk(raw, {
    name: str(raw.name, 'Relatorio1'),
    variables: (Array.isArray(raw.variables) ? raw.variables : []).map(v => unk(v, { name: str(v && v.name, 'Var1'), value: str(v && v.value, '') })),
    connections: conns,
    datasets: dsets,
    pages,
    script: str(raw.script, ''),
    events: normEvents(raw.events),
    description: str(raw.description, ''),
    author: str(raw.author, ''),
    styles: (Array.isArray(raw.styles) ? raw.styles : []).filter(x => x && typeof x === 'object').map((x, i) => unk(x, {
      name: str(x.name, 'Style' + (i + 1)),
      font: x.font && typeof x.font === 'object' ? normFont(x.font) : null,
      border: x.border && typeof x.border === 'object' ? normBorder({ border: x.border }, '#000000') : null,
      fill: hex(x.fill, null),
    })),
  });
  delete rep.page;
  return rep;
}

// monta o texto a inserir: modo 'text' (memo/código de barras, entre colchetes), 'expr' (condições, campos entre <>) ou 'group' (campo puro)
function exprField(mode, ds, f) {
  const ref = ds + '."' + f + '"';
  return mode === 'text' ? '[' + ref + ']' : mode === 'expr' ? '<' + ref + '>' : ref;
}
function exprVar(mode, v) {
  return mode === 'text' ? '[' + v + ']' : mode === 'expr' ? '<' + v + '>' : v;
}
function exprFunc(mode, f) {
  const call = f[1].includes('(') ? f[0] + '()' : f[0];
  return mode === 'text' ? '[' + call + ']' : call;
}
// posição do cursor depois de inserir uma função: dentro do primeiro parêntese
function exprCaret(s) {
  const i = s.indexOf('(');
  return i >= 0 ? i + 1 : s.length;
}

function newPage(r, from) {
  const m = from ? from.margins : { left: 10, right: 10, top: 10, bottom: 10 };
  return {
    name: uniqueName(r, 'Page'),
    paperWidth: from ? from.paperWidth : 210,
    paperHeight: from ? from.paperHeight : 297,
    orientation: from ? from.orientation : 'Portrait',
    margins: { left: m.left, right: m.right, top: m.top, bottom: m.bottom },
    columns: 0,
    columnWidth: 0,
    printOnPreviousPage: false,
    titleBeforeHeader: false,
    mirrorMargins: false,
    background: null,
    events: {},
    bands: [],
    kind: 'Report',
    caption: '',
    width: 0,
    height: 0,
    controls: [],
  };
}

// página de diálogo: formulário em px (padrão do FR 300x200) com controles no lugar das bandas
function newDialogPage(r) {
  const p = newPage(r, null);
  p.name = uniqueName(r, 'Dialog');
  Object.assign(p, { kind: 'Dialog', caption: p.name, width: 300, height: 200, extra: [['DoubleBuffered', 'False'], ['Scaled', 'True']] });
  return p;
}

// id: entrada da CONTROL_PALETTE
function makeControl(r, id, left, top) {
  const d = CONTROL_PALETTE.find(x => x.id === id);
  const name = uniqueName(r, id);
  const c = {
    name, kind: d.kind, left, top, width: d.w, height: d.h,
    caption: d.caption ? name : '',
    text: d.text ? name : '', modalResult: 0, items: [], checked: false, events: {},
    extra: d.extra.map(([k, v]) => [k, v == null ? name : v]),
  };
  if (d.cls) c.class = d.cls;
  if (id === 'PageControl') c.children = [newSheet(r, c.width - 4, c.height - 26)];
  return c;
}
// aba do PageControl: TfrxTabSheetControl, com a área útil do PageControl
function newSheet(r, w, h) {
  const name = uniqueName(r, 'TabSheet');
  return { name, kind: 'Custom', class: 'TfrxTabSheetControl', left: 0, top: 0, width: w, height: h, caption: name, text: '', modalResult: 0, items: [], checked: false, events: {}, extra: [] };
}

// posição dentro do formulário, na grade
function placeControl(c, p, left, top) {
  c.left = Math.max(0, Math.min(snap(left), Math.max(0, p.width - c.width)));
  c.top = Math.max(0, Math.min(snap(top), Math.max(0, p.height - c.height)));
}

// s = {l, t, r, b} iniciais; hnd = combinação de n/s/e/w
function resizeControl(c, p, hnd, s, dx, dy) {
  let l = s.l, t = s.t, r = s.r, b = s.b;
  if (hnd.includes('w')) l = Math.max(0, snap(s.l + dx));
  if (hnd.includes('e')) r = Math.min(p.width, snap(s.r + dx));
  if (hnd.includes('n')) t = Math.max(0, snap(s.t + dy));
  if (hnd.includes('s')) b = Math.min(p.height, snap(s.b + dy));
  if (r - l < GRID) { if (hnd.includes('w')) l = r - GRID; else r = l + GRID; }
  if (b - t < GRID) { if (hnd.includes('n')) t = b - GRID; else b = t + GRID; }
  Object.assign(c, { left: l, top: t, width: r - l, height: b - t });
}

function procIndex(script, name) {
  const m = NAME_RE.test(name) ? new RegExp('^[ \\t]*procedure[ \\t]+' + name + '[ \\t]*[(;]', 'im').exec(script) : null;
  return m ? m.index : -1;
}

// script: procedure do evento. Cria antes do begin principal se faltar e devolve a posição do cursor dentro dela.
function insertProcedure(script, name) {
  let s = script || DEFAULT_SCRIPT;
  let at = procIndex(s, name);
  if (at < 0) {
    if (!/^[ \t]*begin\b/im.test(s)) s = (s.trim() ? s.trimEnd() + '\n\n' : '') + DEFAULT_SCRIPT;
    const end = s.search(/end\.\s*$/i);
    const mains = [...s.matchAll(/^[ \t]*begin\b/gim)].filter(m => end < 0 || m.index < end);
    const main = mains.length ? mains[mains.length - 1].index : s.length;
    s = s.slice(0, main) + 'procedure ' + name + '(Sender: TfrxComponent);\nbegin\n\nend;\n\n' + s.slice(main);
    at = main;
  }
  const nl = s.indexOf('\n', at + s.slice(at).search(/\bbegin\b/i));
  return { script: s, offset: nl < 0 ? s.length : nl + 1 };
}

// realce leve de PascalScript: palavras-chave e comentários; strings só para não colorir o que há dentro
const PAS_RE = /(\/\/[^\n]*|\{[^}]*\}|\(\*[\s\S]*?\*\))|('(?:[^'\n]|'')*')|\b(begin|end|procedure|function|var|const|if|then|else|for|to|downto|do|while|repeat|until|case|of|try|except|finally|and|or|not|true|false|nil)\b/gi;
function highlightPas(src) {
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let out = '', at = 0, m;
  PAS_RE.lastIndex = 0;
  while ((m = PAS_RE.exec(src))) {
    out += esc(src.slice(at, m.index));
    out += m[1] ? '<span class="tk-c">' + esc(m[0]) + '</span>' : m[3] ? '<span class="tk-k">' + esc(m[0]) + '</span>' : esc(m[0]);
    at = m.index + m[0].length;
  }
  return out + esc(src.slice(at));
}

// alinha à caixa envolvente da seleção: left/center/right/top/middle/bottom
function alignObjs(objs, mode) {
  if (objs.length < 2) return;
  const minL = Math.min(...objs.map(o => o.left)), maxR = Math.max(...objs.map(o => o.left + o.width));
  const minT = Math.min(...objs.map(o => o.top)), maxB = Math.max(...objs.map(o => o.top + o.height));
  objs.forEach(o => {
    if (mode === 'left') o.left = minL;
    else if (mode === 'right') o.left = maxR - o.width;
    else if (mode === 'center') o.left = (minL + maxR) / 2 - o.width / 2;
    else if (mode === 'top') o.top = minT;
    else if (mode === 'bottom') o.top = maxB - o.height;
    else if (mode === 'middle') o.top = (minT + maxB) / 2 - o.height / 2;
    o.left = round5(o.left);
    o.top = round5(o.top);
  });
}

// espaça igualmente (axis 'h' ou 'v'); o primeiro e o último, por posição, ficam onde estão
function distributeObjs(objs, axis) {
  if (objs.length < 3) return;
  const pos = axis === 'h' ? 'left' : 'top', size = axis === 'h' ? 'width' : 'height';
  const s = objs.slice().sort((a, b) => a[pos] - b[pos]);
  const first = s[0], last = s[s.length - 1];
  const gap = (last[pos] - first[pos] - s.slice(0, -1).reduce((t, o) => t + o[size], 0)) / (s.length - 1);
  let at = first[pos];
  s.forEach(o => { o[pos] = round5(at); at += o[size] + gap; });
}

// iguala 'width' ou 'height' ao do primeiro da lista
function sameSize(objs, dim) {
  objs.forEach(o => { o[dim] = objs[0][dim]; });
}

// move os `picked` para o fim (frente) ou o início (trás) de `arr`, mantendo a ordem relativa
function zOrder(arr, picked, front) {
  const keep = arr.filter(o => !picked.includes(o));
  const mine = arr.filter(o => picked.includes(o));
  arr.splice(0, arr.length, ...(front ? keep.concat(mine) : mine.concat(keep)));
}

// cola cópias de `objs` na banda, deslocadas de `d`, com nomes únicos no relatório
function pasteObjs(r, band, objs, d) {
  return objs.map(src => {
    const o = JSON.parse(JSON.stringify(src));
    o.name = uniqueName(r, o.kind);
    o.left = round5(o.left + d);
    o.top = round5(o.top + d);
    band.objects.push(o);
    return o;
  });
}

function serialize(r, pretty) {
  return JSON.stringify(normalizeReport(r), null, pretty ? 2 : 0);
}

// ---------- dados de exemplo ----------
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const GEN_FIRST = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabriela', 'Hugo', 'Isabela', 'João', 'Karina', 'Lucas', 'Marina', 'Nelson', 'Olívia', 'Paulo', 'Renata', 'Sérgio', 'Tânia', 'Vitor'];
const GEN_LAST = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Lima', 'Pereira', 'Ferreira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Carvalho', 'Gomes', 'Martins', 'Rocha'];
const GEN_CITY = ['São Paulo', 'Curitiba', 'Recife', 'Porto Alegre', 'Belo Horizonte', 'Salvador'];
const GEN_UF = ['SP', 'PR', 'PE', 'RS', 'MG', 'BA'];
const GEN_CAT = ['Alimentos', 'Bebidas', 'Limpeza', 'Higiene', 'Padaria'];
const GEN_STATUS = ['Ativo', 'Pendente', 'Concluído', 'Cancelado'];
const GEN_PROD = ['Arroz 5kg', 'Feijão 1kg', 'Café 500g', 'Leite integral', 'Sabão em pó', 'Detergente', 'Pão de forma', 'Açúcar 1kg', 'Macarrão', 'Óleo de soja'];
const GEN_STREET = ['das Flores', 'Paulista', 'XV de Novembro', 'Sete de Setembro', 'da Liberdade'];
const pad2 = n => String(n).padStart(2, '0');

// chave do objeto ignorando maiúsculas; undefined se não existe
function findKey(o, name) {
  if (!o || typeof o !== 'object') return undefined;
  if (name in o) return name;
  const l = String(name).toLowerCase();
  return Object.keys(o).find(k => k.toLowerCase() === l);
}

function rowGet(row, f) {
  const k = findKey(row, f);
  return k === undefined ? undefined : row[k];
}

// delimitador do CSV: o mais frequente entre , ; e tab na primeira linha
function csvDelim(text) {
  const first = text.split(/\r?\n/)[0];
  return [',', ';', '\t'].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
}

function csvRows(text, delim) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = ''; rows.push(row); row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ''));
}

// célula do CSV: número e booleano viram tipos de verdade (vírgula decimal só quando o delimitador não é vírgula)
function csvValue(s, delim) {
  const t = s.trim();
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(t)) return Number(t);
  if (delim !== ',' && /^-?(0|[1-9]\d*),\d+$/.test(t)) return Number(t.replace(',', '.'));
  if (/^(true|false)$/i.test(t)) return t.toLowerCase() === 'true';
  return t;
}

// texto da aba Dados -> { rows, error }; começa com `[` é JSON (array de objetos), senão CSV com cabeçalho
function parseSample(text) {
  const t = String(text == null ? '' : text).trim();
  if (!t) return { rows: [], error: '' };
  if (t[0] === '[') {
    let v;
    try { v = JSON.parse(t); } catch (e) { return { rows: [], error: tx(tx('err.jsonInvalido0'), e.message) }; }
    if (!v.every(x => x && typeof x === 'object' && !Array.isArray(x))) return { rows: [], error: tx('err.cadaItemDo') };
    return { rows: v, error: '' };
  }
  const delim = csvDelim(t);
  const cells = csvRows(t, delim);
  const head = cells[0].map(s => s.trim());
  if (head.some(s => !s)) return { rows: [], error: tx('err.oCabecalhoDo') };
  const rows = cells.slice(1).map(c => {
    const o = {};
    head.forEach((k, i) => { o[k] = csvValue(c[i] == null ? '' : c[i], delim); });
    return o;
  });
  return { rows, error: '' };
}

// uma linha por objeto, para o textarea
function sampleText(rows) {
  return rows && rows.length ? '[\n' + rows.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n]' : '';
}

// tipo plausível do campo pelo nome (e pelos valores, se houver): id, date, money, int, bool ou text
function fieldKind(name, rows) {
  const n = String(name);
  if (/^id$|^id_|_id$|^cod|^c[oó]digo|^seq/i.test(n)) return 'id';
  if (/data|^dt_?|date|nasc|vencimento|emiss|_em$|_at$/i.test(n)) return 'date';
  if (/valor|pre[cç]o|total|saldo|sal[aá]rio|custo|price|amount|desconto|receita|despesa|vlr|comiss|juros|multa/i.test(n)) return 'money';
  if (/^qt|quant|^num|n[uú]mero|idade|estoque|itens|count|^ano$|dias|parcela/i.test(n)) return 'int';
  if (/^ativo|^is_|^has_|pago|bloqueado|^flag/i.test(n)) return 'bool';
  const vals = (rows || []).map(r => rowGet(r, n)).filter(v => v !== undefined && v !== null && v !== '');
  if (vals.length && vals.every(v => typeof v === 'number')) return vals.every(Number.isInteger) ? 'int' : 'money';
  return 'text';
}

function genValue(f, i, rnd) {
  const kind = fieldKind(f), blk = Math.floor(i / 5), pick = (a, k) => a[k % a.length];
  if (kind === 'id') return i + 1;
  if (kind === 'date') {
    const d = /nasc/i.test(f) ? new Date(Date.UTC(1975 + (i % 25), i % 12, 1 + i)) : new Date(Date.UTC(2025, 0, 5 + i * 9));
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  if (kind === 'money') return Math.round((10 + rnd() * 4990) * 100) / 100;
  if (kind === 'int') return /idade/i.test(f) ? 18 + Math.floor(rnd() * 50) : 1 + Math.floor(rnd() * 20);
  if (kind === 'bool') return i % 3 !== 0;
  if (/nome|name|cliente|fornecedor|vendedor|funcion/i.test(f)) return pick(GEN_FIRST, i * 3 + 1) + ' ' + pick(GEN_LAST, i * 7 + 2);
  if (/cidade|city|munic/i.test(f)) return pick(GEN_CITY, blk);
  if (/^uf$|estado/i.test(f)) return pick(GEN_UF, blk);
  if (/categoria|grupo|tipo|setor|depto|departamento/i.test(f)) return pick(GEN_CAT, blk);
  if (/status|situa/i.test(f)) return pick(GEN_STATUS, blk);
  if (/mail/i.test(f)) return (pick(GEN_FIRST, i * 3 + 1) + '.' + pick(GEN_LAST, i * 7 + 2)).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '@exemplo.com.br';
  if (/fone|celular|^tel/i.test(f)) return '(11) 9' + String(1000 + Math.floor(rnd() * 9000)) + '-' + String(1000 + Math.floor(rnd() * 9000));
  if (/cnpj/i.test(f)) return String(10 + (i % 90)) + '.' + String(100 + Math.floor(rnd() * 900)) + '.' + String(100 + Math.floor(rnd() * 900)) + '/0001-' + pad2(i % 100);
  if (/cpf/i.test(f)) return String(100 + Math.floor(rnd() * 900)) + '.' + String(100 + Math.floor(rnd() * 900)) + '.' + String(100 + Math.floor(rnd() * 900)) + '-' + pad2(i % 100);
  if (/produto|descri|item|servi[cç]o/i.test(f)) return pick(GEN_PROD, i * 3);
  if (/endere|rua|logradouro/i.test(f)) return 'Rua ' + pick(GEN_STREET, i) + ', ' + (10 + i * 13);
  return f.charAt(0).toUpperCase() + f.slice(1) + ' ' + (i + 1);
}

// n linhas falsas (determinísticas) a partir dos nomes dos campos
function genSample(fields, n) {
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const rows = [];
  for (let i = 0; i < (n || 20); i++) {
    const o = {};
    fields.forEach(f => { o[f] = genValue(f, i, rnd); });
    rows.push(o);
  }
  return rows;
}

// ---------- prévia: formatação e expressões ----------
function toNumber(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean' || v == null || String(v).trim() === '') return NaN;
  return Number(String(v).trim().replace(',', '.'));
}

function toDate(v) {
  if (v instanceof Date) return v;
  const s = String(v == null ? '' : v).trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
  if (m) return new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  return m ? new Date(+m[3], m[2] - 1, +m[1]) : null;
}

// 1.234,50
function fmtNum(x, dec) {
  const t = x.toFixed(dec).split('.');
  return (x < 0 && +x.toFixed(dec) !== 0 ? '-' : '') + t[0].replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (t[1] ? ',' + t[1] : '');
}

// máscara Delphi: yyyy yy mmmm mmm mm m dd d hh nn ss e texto entre aspas
function fmtDate(d, fmt) {
  return fmt.replace(/"[^"]*"|yyyy|yy|mmmm|mmm|mm|m|dd|d|hh|nn|ss|[\s\S]/gi, t => {
    switch (t.toLowerCase()) {
      case 'yyyy': return String(d.getFullYear());
      case 'yy': return pad2(d.getFullYear() % 100);
      case 'mmmm': return MESES[d.getMonth()];
      case 'mmm': return MESES[d.getMonth()].slice(0, 3);
      case 'mm': return pad2(d.getMonth() + 1);
      case 'm': return String(d.getMonth() + 1);
      case 'dd': return pad2(d.getDate());
      case 'd': return String(d.getDate());
      case 'hh': return pad2(d.getHours());
      case 'nn': return pad2(d.getMinutes());
      case 'ss': return pad2(d.getSeconds());
      default: return t[0] === '"' ? t.slice(1, -1) : t;
    }
  });
}

// aplica o display_format do memo (Numeric %2.2n/%2.2m/%2.2f/%g, DateTime, Boolean "Não,Sim", Text)
function formatValue(v, fm) {
  if (v == null || v === '') return '';
  if (!fm) return String(v);
  if (fm.kind === 'Numeric') {
    const x = toNumber(v);
    if (!isFinite(x)) return String(v);
    const m = /%(\d*)\.?(\d*)([nmfg])/i.exec(fm.formatStr);
    if (!m) return String(x);
    const dec = m[2] === '' ? 2 : +m[2], k = m[3].toLowerCase();
    const body = k === 'g' ? String(x) : k === 'f' ? x.toFixed(dec).replace('.', ',') : (k === 'm' ? 'R$ ' : '') + fmtNum(x, dec);
    return fm.formatStr.replace(/%\d*\.?\d*[nmfg]/i, () => body).replace(/%%/g, '%');
  }
  if (fm.kind === 'DateTime') {
    const d = toDate(v);
    return d ? fmtDate(d, fm.formatStr) : String(v);
  }
  if (fm.kind === 'Boolean') {
    const p = fm.formatStr.split(',');
    const on = v === true || /^(true|1|sim|s|y|yes)$/i.test(String(v));
    return p.length > 1 ? p[on ? 1 : 0] : String(v);
  }
  return String(v);
}

const FIELD_RE = /^<?\s*([A-Za-z_]\w*)\."([^"]+)"\s*>?$/;
const AGG_RE = /^(SUM|COUNT|AVG|MIN|MAX)\s*\((.*)\)$/i;
const TOTAL_MARK = '\u0001TP\u0001';
const MAX_PAGES = 500;

function findDs(r, name) {
  return r.datasets.find(d => d.name === name) || r.datasets.find(d => d.name.toLowerCase() === String(name).toLowerCase());
}

// dados do banco da prévia: nome do dataset -> {key, rows, error}; só valem com liveOn
let liveOn = false;
let liveBusy = null;
const liveRows = new Map();
const LIVE_LIMIT = 1000, LIVE_MASTER_ROWS = 100, DB_TEST_LIMIT = 500;
const MASTER_RE = /<\s*([A-Za-z_]\w*)\."([^"]+)"\s*>/;

function liveHas(name) {
  const e = liveOn ? liveRows.get(name) : null;
  return !!(e && e.rows);
}

function sampleRows(r, name) {
  const d = findDs(r, name);
  if (!d) return [];
  const e = liveOn ? liveRows.get(d.name) : null;
  if (e && e.rows) return e.rows;
  return Array.isArray(d.sample) ? d.sample : [];
}

// valor de um param sem contexto de linha: constante, variável ou token; null se vazio, se cita outro dataset ou se falha
function paramValue(r, p) {
  const e = String(p.expression || '').trim();
  if (!e || MASTER_RE.test(e) || FIELD_RE.test(e)) return null;
  const q = /^'(.*)'$/.exec(e);
  if (q) return q[1];
  if (/^-?\d+(\.\d+)?$/.test(e)) return Number(e);
  const st = { report: r, now: new Date(), page: 0, stop: false }, ctx = { cur: {}, scope: {}, master: null, line: null };
  const tk = /^\[([^\[\]]+)\]$/.exec(e) || /^<([^<>]+)>$/.exec(e);
  let v;
  try { v = evalToken(tk ? tk[1] : e, ctx, st); if (v === undefined && e.includes('[')) v = evalText(e, ctx, st); } catch (err) { return null; }
  return v === undefined || v === '' || (typeof v === 'string' && v.includes(TOTAL_MARK)) ? null : v;
}

// texto/valor -> valor SQL pelo tipo do param; vazio = null
function typedValue(p, v) {
  if (v == null || v === '') return null;
  if (typeof v !== 'string') return v;
  if (['ftInteger', 'ftFloat', 'ftCurrency'].includes(p.dataType)) { const n = Number(v.replace(',', '.')); return v.trim() && isFinite(n) ? n : v; }
  if (p.dataType === 'ftBoolean') return /^(true|1|sim|yes)$/i.test(v.trim()) ? true : /^(false|0|n[aã]o|no)$/i.test(v.trim()) ? false : v;
  return v;
}

// vals: nome -> valor já resolvido (sobrepõe a expressão); o resto vem de paramValue
function dbParams(r, d, vals) {
  return d.params.map(p => ({ name: p.name, value: typedValue(p, Object.prototype.hasOwnProperty.call(vals, p.name) ? vals[p.name] : paramValue(r, p)) }));
}

function connOf(r, d) {
  const c = r.connections.find(x => x.name === d.database) || (r.connections.length === 1 ? r.connections[0] : null);
  return c ? { kind: c.kind, databaseName: c.databaseName, params: c.params } : null;
}

// assistente de conexão: tipo/servidor/porta/banco/usuário/senha -> campos de connection do modelo
const DB_TYPES = [['mssql', 'SQL Server', '1433'], ['pg', 'PostgreSQL', '5432'], ['fb', 'Firebird', '3050']];
function buildConn(s) {
  const q = v => (/[;"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
  const host = s.host.trim(), port = String(s.port).trim(), db = s.database.trim();
  if (s.type === 'fb') {
    return { kind: 'Ibx', databaseName: (host ? host + (port ? '/' + port : '') + ':' : '') + db, params: [s.user && 'user_name=' + s.user, s.password && 'password=' + s.password].filter(Boolean) };
  }
  const prov = s.type === 'pg' ? 'PostgreSQL OLE DB Provider' : 'SQLOLEDB.1';
  const ds = s.type === 'pg' ? host : host + (port ? ',' + port : '');
  const parts = ['Provider=' + prov, 'Data Source=' + ds];
  if (s.type === 'pg' && port) parts.push('Port=' + port);
  if (db) parts.push('Initial Catalog=' + db);
  if (s.user) parts.push('User ID=' + q(s.user));
  if (s.password) parts.push('Password=' + q(s.password));
  return { kind: 'Ado', databaseName: parts.join(';'), params: [] };
}

async function queryDb(r, d, params, limit) {
  const conn = connOf(r, d);
  if (!conn) throw new Error(t('data.escolhaConexao'));
  let res, text;
  try {
    res = await fetch('/api/query', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conn, sql: d.sql, params, limit }) });
    text = await res.text();
  } catch (err) { throw new Error(t('data.semBackend')); }
  if (res.status === 404) throw new Error(t('data.semBackend'));
  if (!res.ok) throw new Error(text || 'HTTP ' + res.status);
  let out;
  try { out = JSON.parse(text); } catch (err) { throw new Error(t('data.semBackend')); }
  if (!out || !Array.isArray(out.rows)) throw new Error(t('data.semBackend'));
  out.fields = Array.isArray(out.fields) ? out.fields.map(String) : [];
  return out;
}

// tabelas e campos do banco da conexão do dataset: [{schema, name, fields}]; em cache por conexão
const tablesCache = new Map();
async function queryTables(r, d, force) {
const conn = connOf(r, d);
if (!conn) throw new Error(t('data.escolhaConexao'));
const key = JSON.stringify(conn);
if (!force && tablesCache.has(key)) return tablesCache.get(key);
let res, text;
try {
res = await fetch('/api/tables', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conn, tables: true }) });
text = await res.text();
} catch (err) { throw new Error(t('data.semBackend')); }
if (res.status === 404) throw new Error(t('data.semBackend'));
if (!res.ok) throw new Error(text || 'HTTP ' + res.status);
let out;
try { out = JSON.parse(text); } catch (err) { throw new Error(t('data.semBackend')); }
if (!out || !Array.isArray(out.tables)) throw new Error(t('data.semBackend'));
tablesCache.set(key, out.tables);
return out.tables;
}

// mestre do dataset pelos params `<Mestre."campo">` (o primeiro) e os params ligados a ele
function liveLinks(r, d) {
  let master = null;
  const links = [];
  d.params.forEach(p => {
    const m = MASTER_RE.exec(p.expression);
    const md = m && findDs(r, m[1]);
    if (!md || md === d) return;
    if (!master) master = md;
    if (md === master) links.push({ p, field: m[2] });
  });
  return { master, links };
}

// chave que invalida o cache: conexão, SQL, params, variáveis e a chave do mestre
function liveKey(r, d) {
  const m = liveLinks(r, d).master, me = m && liveRows.get(m.name);
  return JSON.stringify([connOf(r, d), d.sql, d.params.map(p => [p.name, p.dataType, p.expression]), r.variables, me ? me.key : null]);
}

// datasets da página com SQL, mestres antes dos detalhes
function liveNames(r, pageIndex) {
  const pd = r.pages[pageIndex], out = [], seen = new Set();
  if (!pd) return out;
  const add = d => {
    if (!d || seen.has(d)) return;
    seen.add(d);
    add(liveLinks(r, d).master);
    if (d.sql.trim()) out.push(d);
  };
  pd.bands.forEach(b => { add(b.dataset && findDs(r, b.dataset)); b.objects.forEach(o => add(o.dataset && findDs(r, o.dataset))); });
  return out;
}

function liveNeeds(r, pageIndex) {
  return liveNames(r, pageIndex).filter(d => { const e = liveRows.get(d.name); return !e || e.key !== liveKey(r, d); });
}

// busca do banco os datasets da página; erro num dataset fica no cache e não barra os outros
async function liveLoad(r, pageIndex) {
  for (const d of liveNames(r, pageIndex)) {
    const key = liveKey(r, d), old = liveRows.get(d.name);
    if (old && old.key === key) continue;
    const { master, links } = liveLinks(r, d);
    try {
      let rows = [];
      if (!master) rows = (await queryDb(r, d, dbParams(r, d, {}), LIVE_LIMIT)).rows;
      else {
        const done = new Set();
        for (const mrow of sampleRows(r, master.name).slice(0, LIVE_MASTER_ROWS)) {
          const vals = {};
          links.forEach(l => { vals[l.p.name] = rowGet(mrow, l.field); });
          const k = JSON.stringify(vals);
          if (done.has(k)) continue;
          done.add(k);
          const res = await queryDb(r, d, dbParams(r, d, vals), LIVE_LIMIT);
          res.rows.forEach(x => {
            const o = Object.assign({}, x);
            links.forEach(l => { if (findKey(o, l.p.name) === undefined) o[l.p.name] = vals[l.p.name]; });
            rows.push(o);
          });
        }
      }
      liveRows.set(d.name, { key, rows });
    } catch (err) {
      liveRows.set(d.name, { key, rows: null, error: err.message });
    }
  }
}

// linhas do detalhe para o registro mestre: filtra pelos params cuja expressão cita o mestre; sem ligação, devolve tudo
function detailRows(r, det, masterName, mrow) {
  const rows = sampleRows(r, det), d = findDs(r, det);
  if (!d || !rows.length) return rows;
  const has = n => rows.some(x => findKey(x, n) !== undefined);
  const links = [];
  d.params.forEach(p => {
    const m = /<\s*([A-Za-z_]\w*)\."([^"]+)"\s*>/.exec(p.expression);
    if (!m || m[1].toLowerCase() !== String(masterName).toLowerCase()) return;
    const f = has(p.name) ? p.name : has(m[2]) ? m[2] : null;
    if (f) links.push([f, m[2]]);
  });
  return links.length ? rows.filter(x => links.every(l => String(rowGet(x, l[0])) === String(rowGet(mrow, l[1])))) : rows;
}

function fieldValue(ctx, r, ds, f) {
  const k = findKey(ctx.cur, ds);
  if (k !== undefined) return rowGet(ctx.cur[k], f);
  return findDs(r, ds) ? '' : undefined;
}

function aggregate(fn, arg, ctx, st) {
  const m = FIELD_RE.exec(arg);
  const ds = m ? m[1] : ctx.master;
  if (!ds) return undefined;
  const k = findKey(ctx.scope, ds);
  const rows = k !== undefined ? ctx.scope[k] : sampleRows(st.report, ds);
  if (fn === 'COUNT') return rows.length;
  if (!m) return undefined;
  const xs = rows.map(x => toNumber(rowGet(x, m[2]))).filter(isFinite);
  const sum = xs.reduce((a, b) => a + b, 0);
  if (fn === 'SUM') return sum;
  if (fn === 'AVG') return xs.length ? sum / xs.length : 0;
  return xs.length ? Math[fn === 'MIN' ? 'min' : 'max'](...xs) : 0;
}

// valor de um token FR (sem os colchetes); undefined = não reconhecido, o texto fica cru
function evalToken(tok, ctx, st) {
  const t = tok.trim(), low = t.toLowerCase();
  if (low === 'page#') return st.page;
  if (low === 'totalpages#') return TOTAL_MARK;
  if (low === 'date') return fmtDate(st.now, 'dd/mm/yyyy');
  if (low === 'time') return fmtDate(st.now, 'hh:nn:ss');
  if (low === 'line#') return ctx.line == null ? '' : ctx.line;
  let m = FIELD_RE.exec(t);
  if (m) return fieldValue(ctx, st.report, m[1], m[2]);
  m = AGG_RE.exec(t);
  if (m) return aggregate(m[1].toUpperCase(), m[2].trim(), ctx, st);
  if (st.rt) {
    const v = st.rt.getVar(t);
    if (v !== undefined) return v;
    const g = st.rt.getValue ? st.rt.getValue(t) : undefined;
    return g !== undefined ? g : st.rt.expr(t);
  }
  const v = st.report.variables.find(x => x.name === t);
  if (!v) return undefined;
  const s = v.value.trim(), q = /^'(.*)'$/.exec(s);
  return q ? q[1] : /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s;
}

function evalText(text, ctx, st, fm) {
  if (st.rt) st.rt.ctx = ctx;
  return String(text).replace(/\[([^\[\]]+)\]/g, (all, tok) => {
    const v = evalToken(tok, ctx, st);
    if (v === undefined) return all;
    if (fm) return formatValue(v, fm);
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    return typeof v === 'number' ? String(Math.round(v * 100) / 100) : v == null ? '' : String(v);
  });
}

function evalCond(cond, ctx, st) {
  const t = String(cond || '').trim().replace(/^\[|\]$/g, '');
  const m = FIELD_RE.exec(t);
  return m ? fieldValue(ctx, st.report, m[1], m[2]) : evalText(cond || '', ctx, st);
}

// altura do texto de um memo, em px (canvas no navegador; estimativa por caractere no node)
let measureCtx = null;
function textHeight(o, text) {
  const f = o.font, px = f.size * 96 / 72, lh = px * 1.15 + (o.lineSpacing || 0);
  if (!measureCtx && typeof document !== 'undefined') measureCtx = document.createElement('canvas').getContext('2d');
  if (measureCtx) measureCtx.font = (f.italic ? 'italic ' : '') + (f.bold ? '700 ' : '') + px + 'px "' + f.name + '", sans-serif';
  const w = s => (measureCtx ? measureCtx.measureText(s).width : s.length * px * 0.5);
  const max = Math.max(1, o.width - 2);
  let n = 0;
  String(text).split(/\r?\n/).forEach(p => {
    let line = '';
    if (o.wordWrap) p.split(/(\s+)/).forEach(wd => { const s = line + wd; if (line.trim() && w(s.trimEnd()) > max) { n++; line = wd.trimStart(); } else line = s; });
    n++;
  });
  return n * lh + 2;
}
const truthy = v => !(v === false || v === 0 || v == null || v === '' || String(v).toLowerCase() === 'false');
const pasLit = v => (typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(v) : "'" + String(v == null ? '' : v).replace(/'/g, "''") + "'");

const FLOW_KINDS = ['Header', 'GroupHeader', 'MasterData', 'DetailHeader', 'DetailData', 'DetailFooter', 'GroupFooter', 'Footer'];

// executa a página `pageIndex` com os `sample` dos datasets -> [página], cada página = [{left, top, width, height, text, kind, band, obj}] em px (origem no canto do papel)
// opts.rt: runtime do script (eventos de página, banda e objeto; Engine); opts.base: páginas já geradas antes; opts.keepTotal: TotalPages# fica para quem chamou
function runReport(report, pageIndex, opts) {
  opts = opts || {};
  const pd = report.pages[pageIndex || 0];
  if (!pd || pd.kind === 'Dialog') return [];
  const rt = opts.rt || null, base = opts.base || 0, sub = !!opts.sub, depth = opts.depth || 0;
  const st = { report, now: opts.now || new Date(), page: 0, stop: false, rt };
  // subrelatório: uma faixa contínua, sem margens nem bandas de página
  const H = sub ? 1e7 : pd.paperHeight * PX_PER_MM, ml = sub ? 0 : pd.margins.left * PX_PER_MM, mt = sub ? 0 : pd.margins.top * PX_PER_MM, mb = sub ? 0 : pd.margins.bottom * PX_PER_MM;
  const innerW = (pd.paperWidth - pd.margins.left - pd.margins.right) * PX_PER_MM;
  const halt = () => st.stop || !!(rt && rt.stopped);
  // a estrutura usa todas as bandas; a visibilidade vale na hora de imprimir, depois do OnBeforePrint
  const one = k => (sub && ['PageHeader', 'PageFooter', 'ColumnHeader', 'ColumnFooter', 'Overlay'].includes(k) ? null : pd.bands.find(b => b.kind === k));
  const childOf = b => (b.child ? pd.bands.find(x => x.kind === 'Child' && x.name === b.child) : null);
  const title = one('ReportTitle'), ph = one('PageHeader'), pf = one('PageFooter'), sum = one('ReportSummary'), chd = one('ColumnHeader'), cft = one('ColumnFooter'), ov = one('Overlay');
  const pfh = pf && pf.visible ? pf.height : 0, fh = pfh + (cft && cft.visible ? cft.height : 0), limit = H - mb - fh;
  // colunas da página: o fluxo enche uma coluna e passa à seguinte antes de virar a página
  const ncol = !sub && pd.columns > 1 ? pd.columns : 1, colW = pd.columnWidth > 0 ? pd.columnWidth * PX_PER_MM : innerW / ncol;
  const pages = [], reprint = [], outline = [], seen = new Map(), lvl = new Map();
  let items = null, y = 0, used = false, last = { cur: {}, scope: {}, master: null, line: null }, col = 0, colTop = 0, bcol = null;
  // expressão FR (filtro, destaque, OutlineText); `value` entra no lugar de Value
  const calc = (e, ctx, value) => {
    const src = value === undefined ? e : e.replace(/\bValue\b/gi, pasLit(value));
    if (rt) { rt.ctx = ctx; const v = rt.expr(src); if (v !== undefined) return v; }
    return evalCond(src, ctx, st);
  };
  const isFirst = () => pages.length === 1;
  // eventos e conteúdo de uma banda -> { b, h, out } ou null se não imprime; texto e geometria dos objetos voltam ao original depois (como o FR)
  const prep = (b, ctx) => {
    const h0 = b.height;
    if (rt) { rt.ctx = ctx; rt.fire(b, 'OnBeforePrint'); }
    const out = [];
    b.objects.forEach(o => {
      const save = rt && { text: o.text, left: o.left, top: o.top, width: o.width, height: o.height };
      if (rt) { rt.ctx = ctx; rt.fire(o, 'OnBeforePrint'); }
      if (o.visible) {
        let text = '', obj = rt ? JSON.parse(JSON.stringify(o)) : o;
        if (o.kind === 'Memo' || o.kind === 'SysMemo' || o.kind === 'Barcode') {
          text = evalText(o.text, ctx, st, o.format);
          if (o.hideZeros && /^\s*0([.,]0+)?\s*$/.test(text)) text = '';
          if (o.suppressRepeated) { const k = seen.get(o); seen.set(o, text); if (k === text) text = ''; }
          const hl = o.highlight;
          if (hl && hl.condition && String(hl.condition).trim()) {
            const raw = /^\s*\[([^\[\]]+)\]\s*$/.exec(o.text), v = raw ? evalToken(raw[1], ctx, st) : text;
            if (truthy(calc(hl.condition, ctx, v === undefined ? text : v))) {
              obj = JSON.parse(JSON.stringify(o));
              obj.font.color = hl.fontColor;
              if (hl.bold) obj.font.bold = true;
              if (hl.fill) obj.fill = hl.fill;
            }
          }
          if (rt) rt.fire(o, 'OnAfterData');
        }
        const it = { left: ml + o.left, top: o.top, width: o.width, height: o.height, text, kind: o.kind, band: b.kind, obj };
        const y0 = o.top, h0o = o.height;
        if (b.stretch && o.stretch && MEMO_KINDS.includes(o.kind)) it.height = Math.max(o.height, textHeight(o, text));
        if (o.kind === 'CrossTab' && o.dataset) it.rows = sampleRows(report, o.dataset);
        // subrelatório: a página citada roda inteira dentro da área do objeto
        let inner = null;
        if (o.kind === 'SubReport' && o.page && depth < 4) {
          const si = report.pages.findIndex(p => p.name === o.page && p.kind !== 'Dialog');
          if (si >= 0 && report.pages[si] !== pd) {
            const eng = rt && rt.eng;
            inner = runReport(report, si, { rt, now: st.now, sub: true, depth: depth + 1, keepTotal: true })[0] || [];
            if (rt) rt.eng = eng;
            inner.forEach(x => { x.left += it.left; x.top += o.top; });
            it.height = Math.max(o.height, inner.reduce((a, x) => Math.max(a, x.top + x.height), 0) - o.top);
          }
        }
        out.push({ it, y0, h0: h0o, shift: xval(o, 'ShiftMode'), inner });
      }
      if (rt) { rt.fire(o, 'OnAfterPrint'); Object.assign(o, save); }
    });
    // ShiftMode: o que está abaixo de um objeto que cresceu desce junto
    const grow = out.filter(x => x.it.height > x.h0 + 0.5);
    if (grow.length) out.forEach(x => {
      if (grow.includes(x) || /dontshift/i.test(x.shift || '')) return;
      x.it.top += grow.reduce((a, g) => (x.y0 >= g.y0 + g.h0 - 0.5 && x.it.left < g.it.left + g.it.width && x.it.left + x.it.width > g.it.left ? Math.max(a, g.it.height - g.h0) : a), 0);
    });
    const res = [];
    out.forEach(x => { res.push(x.it); if (x.inner) x.inner.forEach(s => { s.top += x.it.top - x.y0; res.push(s); }); });
    if (b.stretch || out.some(x => x.inner)) b.height = Math.max(b.height, ...res.map(it => it.top + it.height));
    if (rt) rt.fire(b, 'OnAfterCalcHeight');
    const h = b.height;
    b.height = h0;
    return b.visible && res.length ? { b, h, out: res } : null;
  };
  const chainPrep = (b, ctx) => {
    const out = [], first = prep(b, ctx);
    if (!first) return out;
    out.push(first);
    for (let c = childOf(b); c && out.length < 10 && !out.some(x => x.b === c); c = childOf(c)) { const x = prep(c, ctx); if (x) out.push(x); }
    return out;
  };
  // põe as bandas preparadas em `at` (ou em y, avançando), deslocadas `dx` na horizontal
  const lay = (ps, at, dx) => {
    let yy = at == null ? y : at;
    ps.forEach(p => { p.out.forEach(it => { it.top += yy; if (dx) it.left += dx; items.push(it); }); yy += p.h; });
    if (at == null) y = yy;
    if (rt) ps.forEach(p => rt.fire(p.b, 'OnAfterPrint'));
  };
  const place = (b, ctx, dx) => lay(chainPrep(b, ctx), null, dx);
  const closePage = fin => {
    if (cft) for (let c = 0; c < ncol; c++) lay(chainPrep(cft, last), H - mb - fh, c * colW);
    if (pf && !(isFirst() && !pf.printOnFirstPage) && !(fin && !pf.printOnLastPage)) lay(chainPrep(pf, last), H - mb - pfh);
    // Overlay: em toda página; por baixo do resto, salvo PrintOnTop
    if (ov) { const at = items.length; lay(chainPrep(ov, last), mt); if (!xbool(ov, 'PrintOnTop', false)) items.unshift(...items.splice(at)); }
  };
  const colStart = () => {
    if (chd) place(chd, last, col * colW);
    reprint.forEach(x => place(x.band, x.ctx, col * colW));
  };
  const startPage = () => {
    if (pages.length >= MAX_PAGES) { st.stop = true; return; }
    items = [];
    pages.push(items);
    st.page = base + pages.length;
    y = mt;
    col = 0;
    bcol = null;
    seen.clear();
    const head = () => { if (ph && !(isFirst() && !ph.printOnFirstPage)) place(ph, last); };
    const ttl = () => { if (st.page === 1 && title) place(title, last); };
    if (pd.titleBeforeHeader) { ttl(); head(); } else { head(); ttl(); }
    colTop = y;
    colStart();
    used = false;
  };
  const breakPage = () => {
    if (col < ncol - 1) { col++; y = colTop; bcol = null; colStart(); used = false; } else { closePage(); startPage(); }
  };
  // AllowSplit: o que passa do limite vai para a página seguinte
  const split = ps => {
    const tmp = [];
    let yy = y;
    ps.forEach(p => { p.out.forEach(it => { it.top += yy; tmp.push(it); }); yy += p.h; });
    tmp.filter(it => it.top < limit).forEach(it => { it.height = Math.min(it.height, limit - it.top); it.left += col * colW; items.push(it); });
    breakPage();
    if (halt()) return;
    const off = y - limit;
    tmp.filter(it => it.top >= limit).forEach(it => { it.top += off; it.left += col * colW; items.push(it); });
    y = Math.max(y, yy + off);
    if (rt) ps.forEach(p => rt.fire(p.b, 'OnAfterPrint'));
  };
  const outl = (b, ctx, top) => {
    const e = xval(b, 'OutlineText');
    if (!e || !e.trim()) return;
    const v = calc(e, ctx);
    if (v != null && v !== '') outline.push({ text: String(v), page: base + pages.length - 1, top, level: lvl.get(b) || 0 });
  };
  const emit = (b, ctx) => {
    if (halt()) return;
    const ps = chainPrep(b, ctx);
    if (!ps.length) return;
    const need = ps.reduce((a, x) => a + x.h, 0);
    let top = y;
    // colunas da banda: as linhas seguintes vão lado a lado na mesma faixa
    if (b.columns > 1 && bcol && bcol.b === b && bcol.i < b.columns - 1) {
      bcol.i++;
      top = bcol.top;
      lay(ps, top, col * colW + bcol.i * bcol.w);
      y = Math.max(y, top + need);
    } else {
      if (used && (b.startNewPage || y + need > limit)) {
        if (b.allowSplit && !b.startNewPage && limit - y > 1) { split(ps); used = true; last = ctx; return; }
        breakPage();
        if (halt()) return;
      }
      top = y;
      bcol = b.columns > 1 ? { b, i: 0, top, w: (b.columnWidth || innerW / b.columns) + (b.columnGap || 0) } : null;
      lay(ps, null, col * colW);
    }
    used = true;
    last = ctx;
    outl(b, ctx, top);
    if (b.reprintOnNewPage) reprint.push({ band: b, ctx });
  };
  const drop = b => { const i = reprint.findIndex(x => x.band === b); if (i >= 0) reprint.splice(i, 1); };
  // KeepTogether/KeepHeader: guarda o estado; se o bloco mudou de página (ou coluna), volta e recomeça na seguinte
  const snap = () => ({ n: pages.length, len: items.length, y, used, last, col, bcol, page: st.page, rep: reprint.slice(), ol: outline.length });
  const moved = s => s.used && (pages.length > s.n || col !== s.col);
  const back = s => {
    pages.length = s.n;
    items = pages[s.n - 1];
    items.length = s.len;
    Object.assign(st, { page: s.page });
    y = s.y; used = s.used; last = s.last; col = s.col; bcol = s.bcol;
    reprint.splice(0, reprint.length, ...s.rep);
    outline.length = s.ol;
    breakPage();
  };
  if (rt) rt.eng = {
    pageH: H, pageW: pd.paperWidth * PX_PER_MM,
    free: () => limit - y, getY: () => y - mt, setY: v => { y = mt + v; },
    page: () => st.page, total: () => base + pages.length,
    newPage: () => { closePage(); startPage(); },
    newColumn: breakPage,
    showBand: b => { if (pd.bands.includes(b)) emit(b, last); },
  };
  const gscope = {};
  if (rt) { rt.ctx = last; rt.fire(pd, 'OnBeforePrint'); }
  startPage();
  const segment = (lead, mb0, trail) => {
    const heads = lead.filter(x => x.kind === 'Header'), gh = lead.filter(x => x.kind === 'GroupHeader');
    const gf = trail.filter(x => x.kind === 'GroupFooter'), foots = trail.filter(x => x.kind === 'Footer');
    const ds = mb0.dataset;
    const cur = row => (ds ? { [ds]: row } : {});
    const ctx = (c, sc, line) => ({ cur: c, scope: sc, master: ds, line });
    const dets = trail.filter(x => x.kind === 'DetailData' && x.dataset);
    const detOf = (db, row) => {
      const dr = detailRows(report, db.dataset, ds, row);
      return db.filter ? dr.filter((x, j) => truthy(calc(db.filter, ctx(Object.assign({}, cur(row), { [db.dataset]: x }), {}, j + 1)))) : dr;
    };
    // sem dataset, RowCount diz quantas vezes a banda imprime
    let rows = ds ? sampleRows(report, ds) : Array.from({ length: Math.max(1, mb0.rowCount || 0) }, () => ({}));
    if (mb0.filter) rows = rows.filter((row, i) => truthy(calc(mb0.filter, ctx(cur(row), {}, i + 1))));
    // PrintIfDetailEmpty falso: mestre sem detalhe não imprime (só quando o detalhe tem dados carregados)
    if (dets.length && !xbool(mb0, 'PrintIfDetailEmpty', false) && dets.some(d => sampleRows(report, d.dataset).length)) rows = rows.filter(row => dets.some(d => detOf(d, row).length));
    if (!rows.length) return;
    gh.forEach((g, k) => lvl.set(g, k));
    lvl.set(mb0, gh.length);
    dets.forEach(d => lvl.set(d, gh.length + 1));
    const seg = ds ? { [ds]: rows } : {};
    const grp = gh.map(() => []);
    let prev = [], keep = null, retry = -1;
    const ss = () => ({ s: snap(), grp: grp.map(g => g.slice()), seg: Object.assign({}, seg), prev: prev.slice() });
    const undo = x => {
      back(x.s);
      x.grp.forEach((g, k) => { grp[k] = g; });
      Object.keys(seg).forEach(k => delete seg[k]);
      Object.assign(seg, x.seg);
      prev = x.prev;
    };
    const closeFrom = (lvl0, row) => {
      for (let k = gh.length - 1; k >= lvl0; k--) {
        const f = gf[gh.length - 1 - k];
        if (f) emit(f, ctx(cur(row), Object.assign({}, seg, ds ? { [ds]: grp[k] } : {}), null));
        drop(gh[k]);
        grp[k] = [];
      }
    };
    // grupo com KeepTogether que passou de página: volta ao cabeçalho dele
    const keepBack = (lvl0, r) => {
      if (!keep || keep.lvl < lvl0) return null;
      const k = keep;
      keep = null;
      if (!moved(k.x.s)) return null;
      undo(k.x);
      retry = k.r;
      return k.r - 1;
    };
    for (let r = 0; r <= rows.length && !halt(); r++) {
      if (r === rows.length) {
        closeFrom(0, rows[r - 1]);
        const j = keepBack(0, r);
        if (j == null) break;
        r = j;
        continue;
      }
      const row = rows[r];
      const vals = gh.map(g => { const v = evalCond(g.condition, ctx(cur(row), seg, r + 1), st); return String(v == null ? '' : v); });
      const ch = r === 0 ? 0 : vals.findIndex((v, k) => v !== prev[k]);
      if (r > 0 && ch >= 0 && r !== retry) {
        closeFrom(ch, rows[r - 1]);
        const j = keepBack(ch, r);
        if (j != null) { r = j; continue; }
      }
      const rk = r !== retry && (mb0.keepTogether || (r === 0 && mb0.keepHeader && heads.length)) ? ss() : null;
      if (r === 0) heads.forEach(x => emit(x, ctx(cur(row), seg, 0)));
      if (r === 0 || ch >= 0) for (let k = ch; k < gh.length; k++) {
        if (!keep && gh[k].keepTogether && r !== retry) keep = { lvl: k, r, x: ss() };
        grp[k] = [];
        emit(gh[k], ctx(cur(row), ds ? { [ds]: [row] } : {}, r + 1));
      }
      prev = vals;
      grp.forEach(g => g.push(row));
      emit(mb0, ctx(cur(row), ds ? { [ds]: [row] } : {}, r + 1));
      if (rt && dets.length) { rt.ctx = last; rt.fire(mb0, 'OnMasterDetail'); }
      trail.forEach((db, k) => {
        if (db.kind !== 'DetailData' || !db.dataset) return;
        const dh = trail.slice(0, k).reverse().find(x => x.kind === 'DetailHeader'), df = trail.slice(k + 1).find(x => x.kind === 'DetailFooter');
        const dr = detOf(db, row);
        if (!dr.length) return;
        const sc = Object.assign({}, ds ? { [ds]: [row] } : {}, { [db.dataset]: dr });
        seg[db.dataset] = (seg[db.dataset] || []).concat(dr);
        const cd = i => Object.assign({}, cur(row), { [db.dataset]: dr[i] });
        if (dh) emit(dh, ctx(cd(0), sc, 0));
        dr.forEach((x, j) => emit(db, ctx(cd(j), sc, j + 1)));
        if (df) emit(df, ctx(cd(dr.length - 1), sc, dr.length));
      });
      if (rk && moved(rk.s)) {
        undo(rk);
        if (keep && keep.r === r) keep = null;
        retry = r;
        r--;
      }
    }
    foots.forEach(x => emit(x, ctx(cur(rows[rows.length - 1]), seg, null)));
    heads.forEach(drop);
    Object.keys(seg).forEach(k => { gscope[k] = (gscope[k] || []).concat(seg[k]); });
  };
  // OnManualBuild troca o fluxo automático pelo script (Engine.ShowBand)
  if (rt && pd.events && pd.events.OnManualBuild) rt.fire(pd, 'OnManualBuild');
  else {
    let lead = [];
    const flow = pd.bands.filter(b => FLOW_KINDS.includes(b.kind));
    for (let i = 0; i < flow.length; i++) {
      const b = flow[i];
      if (b.kind === 'Header' || b.kind === 'GroupHeader') lead.push(b);
      else if (b.kind === 'MasterData') {
        const trail = [];
        while (i + 1 < flow.length && !['Header', 'GroupHeader', 'MasterData'].includes(flow[i + 1].kind)) trail.push(flow[++i]);
        segment(lead, b, trail);
        lead = [];
      }
    }
  }
  if (sum) emit(sum, Object.assign({}, last, { scope: gscope, line: null }));
  closePage(true);
  if (rt) { rt.fire(pd, 'OnAfterPrint'); rt.eng = null; }
  if (!opts.keepTotal) pages.forEach(p => p.forEach(it => { if (it.text.includes(TOTAL_MARK)) it.text = it.text.split(TOTAL_MARK).join(String(pages.length)); }));
  pages.outline = outline;
  return pages;
}

// ---------- script na prévia: o PascalScript roda sobre uma cópia do relatório; o export grava o Pascal intacto ----------
const PAS = typeof Pascal !== 'undefined' ? Pascal : require('./pascal.js');
const OJ = typeof OBJ !== 'undefined' ? OBJ : require('./objetos.js');
const REPORT_EVENTS = ['OnStartReport', 'OnStopReport', 'OnBeforePrint', 'OnAfterPrint', 'OnGetValue', 'OnUserFunction', 'OnProgressStart', 'OnProgress', 'OnProgressStop', 'OnPreview', 'OnClickObject', 'OnDblClickObject', 'OnMouseOverObject', 'OnPrintPage', 'OnPrintReport', 'OnAfterPrintReport', 'OnBeginDoc', 'OnEndDoc', 'OnRunDialogs'];
const BAND_EVENTS = ['OnBeforePrint', 'OnAfterPrint', 'OnAfterCalcHeight', 'OnMasterDetail'];
const PAGE_EVENTS = ['OnBeforePrint', 'OnAfterPrint', 'OnManualBuild'];
// atributo do FR guardado em extra, sem caixa no nome
function xval(tg, k) {
  const e = (tg.extra || []).find(x => x[0].toLowerCase() === k.toLowerCase());
  return e ? e[1] : undefined;
}
function xbool(tg, k, d) {
  const v = xval(tg, k);
  return v === undefined ? d : v.toLowerCase() === 'true';
}
function xnum(tg, k, d) {
  const v = xval(tg, k), n = v === undefined ? NaN : parseFloat(v.replace(',', '.'));
  return isFinite(n) ? n : d;
}
// cor Delphi (BGR; negativa = cor do sistema) <-> #rrggbb
const SYS_COLORS = { 5: '#ffffff', 8: '#000000', 15: '#f0f0f0', 18: '#000000' };
function bgrHex(n) {
  n = Math.trunc(n);
  if (n === 0x1FFFFFFF || n === 0x20000000) return null;
  if (n < 0) return SYS_COLORS[n & 0xFF] || '#ffffff';
  const hx = x => (x & 0xFF).toString(16).padStart(2, '0');
  return '#' + hx(n) + hx(n >> 8) + hx(n >> 16);
}
function hexBgr(s) {
  if (!HEX_RE.test(s || '')) return 0x1FFFFFFF;
  return parseInt(s.slice(5, 7) + s.slice(3, 5) + s.slice(1, 3), 16);
}
function scriptErr(x) {
  const ln = PAS.errLine(x);
  return (ln ? t('app.linhaDoScript', ln) + ': ' : '') + PAS.errText(x);
}
// EditMask do Delphi ("!99/99/0000;1;_"): 0 9 # dígito, L l letra, A a alfanumérico, C c qualquer, \x literal, > < caixa
const MASK_RE = { 0: /\d/, 9: /\d/, '#': /[\d+-]/, l: /\p{L}/u, a: /[\p{L}\d]/u, c: /./ };
function maskParse(mask) {
  const [pat, , blank] = String(mask || '').split(';'), slots = [];
  let cs = 0;
  for (let i = 0; i < (pat || '').length; i++) {
    const ch = pat[i];
    if (ch === '!') continue;
    if (ch === '<' && pat[i + 1] === '>') { cs = 0; i++; } else if (ch === '>') cs = 1; else if (ch === '<') cs = 2;
    else if (ch === '\\') slots.push({ lit: pat[++i] || '' });
    else if (/[09#LlAaCc]/.test(ch)) slots.push({ re: MASK_RE[ch.toLowerCase()], cs });
    else slots.push({ lit: ch });
  }
  return { slots, blank: blank || '_' };
}
// texto mascarado a partir de s (com ou sem os literais); campos sem caractere ficam com o branco da máscara
function maskFill(m, s) {
  let i = 0, out = '';
  s = String(s || '');
  for (const sl of m.slots) {
    if (sl.lit != null) { out += sl.lit; if (s[i] === sl.lit) i++; continue; }
    while (i < s.length && !sl.re.test(s[i])) i++;
    out += i < s.length ? (sl.cs === 1 ? s[i].toUpperCase() : sl.cs === 2 ? s[i].toLowerCase() : s[i]) : m.blank;
    if (i < s.length) i++;
  }
  return out;
}
// valor guardado: sem nenhum caractere digitado vira vazio; os brancos viram espaço
const maskText = (m, s) => { const f = maskFill(m, s); return m.slots.some((x, k) => x.lit == null && f[k] !== m.blank) ? f.split(m.blank).join(' ') : ''; };
const TIME_MASK = maskParse('00:00:00');
// "Picture.PropData" (stream do Delphi em hex) -> data URL do PNG dentro dele
function pngUrl(hex) {
  const b = (String(hex).match(/[0-9a-f]{2}/gi) || []).map(x => parseInt(x, 16));
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  let p = -1;
  for (let i = 0; i + 8 <= b.length && p < 0; i++) if (sig.every((v, k) => b[i + k] === v)) p = i;
  if (p < 0) return '';
  let e = b.length;
  for (let i = p; i + 4 <= b.length; i++) if (b[i] === 0x49 && b[i + 1] === 0x45 && b[i + 2] === 0x4e && b[i + 3] === 0x44) { e = Math.min(i + 8, b.length); break; }
  let s = '';
  for (let i = p; i < e; i++) s += String.fromCharCode(b[i]);
  return typeof btoa === 'function' ? 'data:image/png;base64,' + btoa(s) : '';
}
const MR = { mrok: 1, mrcancel: 2, mrabort: 3, mrretry: 4, mrignore: 5, mryes: 6, mrno: 7 };
// Bevel: estilo CSS do desenho (Shape bsBox/bsFrame/bsTopLine/..., Style bsLowered/bsRaised)
function bevelCss(c) {
  const shape = (xval(c, 'Shape') || 'bsBox').toLowerCase(), up = (xval(c, 'Style') || '').toLowerCase() === 'bsraised';
  const a = up ? '#fff' : '#808080', b = up ? '#808080' : '#fff', fr = shape === 'bsframe';
  const ln = (side, col) => ({ ['border' + side]: '1px solid ' + col });
  if (shape === 'bsspacer') return {};
  if (shape === 'bstopline') return Object.assign({ height: '2px' }, ln('Top', a), ln('Bottom', b));
  if (shape === 'bsbottomline') return Object.assign({ height: '2px', top: 'auto', bottom: '0' }, ln('Top', a), ln('Bottom', b));
  if (shape === 'bsleftline') return Object.assign({ width: '2px' }, ln('Left', a), ln('Right', b));
  if (shape === 'bsrightline') return Object.assign({ width: '2px', left: 'auto', right: '0' }, ln('Left', a), ln('Right', b));
  return fr ? { border: '1px solid ' + a, boxShadow: '1px 1px 0 ' + b + ', inset 1px 1px 0 ' + b } : Object.assign({}, ln('Top', a), ln('Left', a), ln('Bottom', b), ln('Right', b));
}
// cópia do relatório com o estado de execução dos controles e das páginas
function prepRun(report) {
  const r = JSON.parse(JSON.stringify(report));
  r.pages.forEach(p => {
    p.visible = xbool(p, 'Visible', true);
    ctlAll(p.controls).forEach(c => {
      // campos de data de terceiros (TfrxcxDateEdit, DateTimePicker) rodam como o DateEdit nativo
      if (c.kind === 'Custom' && /date(edit|timepicker|picker)/i.test(c.class || '')) c.kind = 'DateEdit';
      c.enabled = xbool(c, 'Enabled', true);
      c.visible = xbool(c, 'Visible', true);
      if (c.kind === 'ComboBox') c.index = Math.round(xnum(c, 'ItemIndex', c.items.indexOf(c.text)));
      if (c.kind === 'DateEdit') c.date = xnum(c, 'Date', Math.floor(PAS.fromJs(new Date())));
      if (c.kind === 'CheckBox' && xval(c, 'State')) c.checked = xval(c, 'State') === 'cbChecked';
      const ty = ctlType(c);
      if (ty) c.kind = ty;
      const k = c.kind, lines = s => (s || '').split(/\r?\n/).filter(Boolean);
      if (k === 'Memo') c.text = (xval(c, 'Lines.Text') ?? xval(c, 'Text') ?? c.text).replace(/\r\n/g, '\n');
      if (k === 'ListBox' || k === 'CheckListBox') {
        c.items = lines(xval(c, 'Items.Text'));
        c.index = Math.round(xnum(c, 'ItemIndex', -1));
        if (c.index >= c.items.length) c.index = -1;
        c.checks = [];
      }
      if (k === 'RadioButton') c.checked = xbool(c, 'Checked', false);
      if (k === 'SpeedButton') { const m = xval(c, 'ModalResult') || ''; c.modalResult = MR[m.toLowerCase()] || parseInt(m, 10) || 0; }
      if (k === 'PageControl') c.active = Math.round(xnum(c, 'ActivePageIndex', 0));
      if (k === 'MaskEdit') { c.mask = xval(c, 'EditMask') || ''; const s = xval(c, 'Text') ?? c.text; c.text = c.mask ? maskText(maskParse(c.mask), s) : s; }
      if (k === 'TimeEdit') c.date = xnum(c, 'Time', PAS.fromJs(new Date()) % 1);
      if (k === 'Image') c.image = pngUrl(xval(c, 'Picture.PropData') || '');
      if (k === 'DBLookup') { c.ls = xval(c, 'ListSource') || xval(c, 'DataSet') || ''; c.lf = xval(c, 'ListField') || ''; c.kf = xval(c, 'KeyField') || ''; c.kv = xval(c, 'KeyValue') ?? ''; }
    });
    // irmãos de cada pai: o RadioButton é exclusivo dentro deles
    const sibs = list => list.forEach(c => { Object.defineProperty(c, 'sibs', { value: list }); sibs(c.children || []); });
    sibs(p.controls);
  });
  return r;
}
// interpretador + componentes do relatório vistos pelo script; ui = { message, confirm, prompt }
function makeRuntime(r, ui) {
  const rt = { report: r, notes: [], ctx: null, eng: null, vars: new Map(), refresh: null, closeDlg: null, stopped: false, ui: ui || {} };
  const seen = new Set();
  const note = m => { if (!seen.has(m)) { seen.add(m); rt.notes.push(m); } };
  rt.note = note;
  const { num, str, truthy } = PAS;
  const pxOf = new Map(), byName = new Map(), cache = new Map();
  const px = tg => { if (!cache.has(tg)) { const make = pxOf.get(tg); const p = make ? make() : null; if (p) p.$t = tg; cache.set(tg, p); } return cache.get(tg); };
  const reg = (tg, make) => { pxOf.set(tg, make); if (tg.name) byName.set(tg.name.toLowerCase(), tg); };
  // setter de controle redesenha o diálogo aberto
  const ctlSet = (c, f) => v => { f(v); if (rt.refresh) rt.refresh(c); };
  const geo = (tg, set) => ({
    Left: [() => tg.left, set(v => { tg.left = num(v); })],
    Top: [() => tg.top, set(v => { tg.top = num(v); })],
    Width: [() => tg.width, set(v => { tg.width = num(v); })],
    Height: [() => tg.height, set(v => { tg.height = num(v); })],
  });
  const same = f => f;
  const STYLES = [['fsBold', 'bold'], ['fsItalic', 'italic'], ['fsUnderline', 'underline'], ['fsStrikeOut', 'strike']];
  const fontPx = o => PAS.obj({ name: 'Font', cls: ['TFont'], bag: new Map(), props: {
    Name: [() => o.font.name, v => { o.font.name = str(v); }],
    Size: [() => o.font.size, v => { o.font.size = num(v); }],
    Color: [() => hexBgr(o.font.color), v => { o.font.color = bgrHex(num(v)) || '#000000'; }],
    Style: [() => STYLES.filter(x => o.font[x[1]]).map(x => x[0]), v => { const s = (Array.isArray(v) ? v : []).map(x => String(x).toLowerCase()); STYLES.forEach(x => { o.font[x[1]] = s.includes(x[0].toLowerCase()); }); }],
  } });
  const strs = (get, set) => new PAS.PStrings(get(), set);
  const objPx = o => PAS.obj({ name: o.name, cls: ['Tfrx' + o.kind + 'View', 'TfrxView', 'TfrxMemoView'], bag: new Map(), props: Object.assign(geo(o, same), {
    Text: [() => o.text, v => { o.text = str(v); }],
    Memo: [() => strs(() => o.text === '' ? [] : o.text.split(/\r?\n/), xs => { o.text = xs.join('\n'); }), v => { o.text = v instanceof PAS.PStrings ? v.items.join('\n') : str(v); }],
    Lines: [() => strs(() => o.text === '' ? [] : o.text.split(/\r?\n/), xs => { o.text = xs.join('\n'); })],
    Visible: [() => o.visible, v => { o.visible = truthy(v); }],
    Font: [() => fontPx(o)],
    Color: [() => hexBgr(o.fill), v => { o.fill = bgrHex(num(v)); }],
    FillColor: [() => hexBgr(o.fill), v => { o.fill = bgrHex(num(v)); }],
    HAlign: [() => 'ha' + o.align, v => { const a = { haleft: 'Left', haright: 'Right', hacenter: 'Center', hablock: 'Justify' }[String(v).toLowerCase()]; if (a) o.align = a; }],
    VAlign: [() => 'va' + o.valign, v => { const a = { vatop: 'Top', vabottom: 'Bottom', vacenter: 'Center' }[String(v).toLowerCase()]; if (a) o.valign = a; }],
    DataField: [() => o.field || '', v => { o.field = str(v); }],
    TagStr: [() => o.tagStr, v => { o.tagStr = str(v); }],
    Checked: [() => o.checked, v => { o.checked = truthy(v); }],
  }) });
  const bandPx = b => PAS.obj({ name: b.name, cls: ['Tfrx' + b.kind, 'TfrxBand'], bag: new Map(), props: {
    Height: [() => b.height, v => { b.height = num(v); }],
    Visible: [() => b.visible, v => { b.visible = truthy(v); }],
    Top: [() => (rt.eng ? rt.eng.getY() : 0)],
    StartNewPage: [() => b.startNewPage, v => { b.startNewPage = truthy(v); }],
  } });
  const pagePx = p => PAS.obj({ name: p.name, cls: ['TfrxReportPage', 'TfrxPage'], bag: new Map(), props: {
    Visible: [() => p.visible, v => { p.visible = truthy(v); }],
    PaperWidth: [() => p.paperWidth], PaperHeight: [() => p.paperHeight],
    LeftMargin: [() => p.margins.left], RightMargin: [() => p.margins.right], TopMargin: [() => p.margins.top], BottomMargin: [() => p.margins.bottom],
  } });
  const dlgPx = p => PAS.obj({ name: p.name, cls: ['TfrxDialogPage', 'TfrxPage'], bag: new Map(), props: {
    Caption: [() => p.caption, v => { p.caption = str(v); if (rt.refresh) rt.refresh(p); }],
    Visible: [() => p.visible, v => { p.visible = truthy(v); }],
    Width: [() => p.width, v => { p.width = num(v); if (rt.refresh) rt.refresh(p); }],
    Height: [() => p.height, v => { p.height = num(v); if (rt.refresh) rt.refresh(p); }],
    ModalResult: [() => p.modal || 0, v => { p.modal = num(v); if (p.modal && rt.closeDlg) rt.closeDlg(p.modal); }],
  }, methods: { Close: () => { if (rt.closeDlg) rt.closeDlg(2); }, Hide: () => { if (rt.closeDlg) rt.closeDlg(2); }, Show: () => {}, ShowModal: () => 1 } });
  // DBLookupComboBox: linhas do ListSource, rótulo de ListField e chave de KeyField (c.kv = KeyValue)
  rt.lookup = c => {
    const rows = c.ls ? sampleRows(r, c.ls) : [], lf = String(c.lf || '').split(';')[0], kf = c.kf || lf;
    const lab = w => str(rowGet(w, lf) ?? ''), key = w => str(rowGet(w, kf) ?? '');
    return { rows, lab, key, index: rows.findIndex(w => key(w) === str(c.kv)) };
  };
  const ctlPx = c => {
    const set = f => ctlSet(c, f);
    const lk = () => { const q = rt.lookup(c); return q.index >= 0 ? q.lab(q.rows[q.index]) : ''; };
    const text = () => c.kind === 'ComboBox' ? (c.index >= 0 ? c.items[c.index] || '' : c.text) : c.kind === 'DateEdit' ? PAS.fmtDateTime('dd/mm/yyyy', c.date) : c.kind === 'TimeEdit' ? PAS.fmtDateTime('hh:nn:ss', c.date) : c.kind === 'DBLookup' ? lk() : c.kind === 'Memo' ? c.text.replace(/\n/g, '\r\n') : CAPTION_KINDS.includes(c.kind) && c.kind !== 'Edit' ? c.caption : c.text;
    const bag = new Map();
    if (c.class) (c.extra || []).forEach(x => bag.set(x[0].toLowerCase(), x[1]));
    return PAS.obj({ name: c.name, cls: [c.class || 'Tfrx' + c.kind + 'Control', 'TfrxDialogControl'], bag, props: Object.assign(geo(c, set), {
      Caption: [() => c.caption, set(v => { c.caption = str(v); })],
      Text: [text, set(v => {
        const s = str(v);
        if (c.kind === 'ComboBox') { c.text = s; c.index = c.items.indexOf(s); } else if (c.kind === 'DateEdit') { const d = PAS.parseDate(s); if (d != null) c.date = d; } else if (c.kind === 'TimeEdit') { const m = /^\s*(\d+):(\d+)(?::(\d+))?\s*$/.exec(s); if (m) c.date = ((+m[1] % 24) * 3600 + (+m[2] % 60) * 60 + (+m[3] || 0) % 60) / 86400; }
        else if (c.kind === 'DBLookup') { const q = rt.lookup(c), w = q.rows.find(x => q.lab(x) === s); c.kv = w ? q.key(w) : ''; }
        else if (c.kind === 'MaskEdit') c.text = c.mask ? maskText(maskParse(c.mask), s) : s;
        else if (c.kind === 'Memo') c.text = s.replace(/\r\n/g, '\n');
        else if (CAPTION_KINDS.includes(c.kind)) c.caption = s; else c.text = s;
      })],
      EditMask: [() => c.mask || '', set(v => { c.mask = str(v); c.text = c.mask ? maskText(maskParse(c.mask), c.text) : c.text; })],
      Checked: [() => c.kind === 'CheckListBox' ? new PAS.IProp(i => !!c.checks[Math.trunc(num(i))], (i, v) => { c.checks[Math.trunc(num(i))] = truthy(v); if (rt.refresh) rt.refresh(c); }) : !!c.checked, set(v => {
        c.checked = truthy(v);
        if (c.checked && c.kind === 'RadioButton') (c.sibs || []).forEach(k => { if (k !== c && k.kind === 'RadioButton') k.checked = false; });
      })],
      State: [() => (c.checked ? 'cbChecked' : 'cbUnchecked'), set(v => { c.checked = String(v).toLowerCase() === 'cbchecked'; })],
      ItemIndex: [() => c.kind === 'DBLookup' ? rt.lookup(c).index : c.index == null ? -1 : c.index, set(v => {
        c.index = Math.trunc(num(v));
        if (c.kind === 'DBLookup') { const q = rt.lookup(c); c.kv = q.rows[c.index] ? q.key(q.rows[c.index]) : ''; } else if (c.index >= c.items.length) c.index = -1;
      })],
      KeyValue: [() => c.kv ?? '', set(v => { c.kv = str(v); })],
      ListSource: [() => c.ls || '', set(v => { c.ls = str(v); })],
      DataSet: [() => c.ls || '', set(v => { c.ls = str(v); })],
      ListField: [() => c.lf || '', set(v => { c.lf = str(v); })],
      KeyField: [() => c.kf || '', set(v => { c.kf = str(v); })],
      ActivePageIndex: [() => c.active || 0, set(v => { c.active = Math.max(0, Math.trunc(num(v))); })],
      PageCount: [() => (c.children || []).length],
      ActivePage: [() => px((c.children || [])[c.active || 0]), set(v => { const k = (c.children || []).indexOf(v && v.$t); if (k >= 0) c.active = k; })],
      Items: [() => strs(() => c.items, set(() => {})), set(v => { c.items = v instanceof PAS.PStrings ? v.items.slice() : str(v).split(/\r?\n/).filter(Boolean); })],
      Lines: [() => strs(() => c.text === '' ? [] : c.text.split(/\r?\n/), set(xs => { c.text = xs.join('\n'); }))],
      Date: [() => c.date || 0, set(v => { c.date = Math.floor(num(v)); })],
      Time: [() => (c.date || 0) % 1, set(v => { c.date = Math.floor(c.date || 0) + (num(v) % 1); })],
      Enabled: [() => c.enabled, set(v => { c.enabled = truthy(v); })],
      Visible: [() => c.visible, set(v => { c.visible = truthy(v); })],
      ModalResult: [() => c.modalResult, set(v => { c.modalResult = Math.trunc(num(v)); })],
    }), methods: { SetFocus: () => { if (rt.focus) rt.focus(c); }, Clear: set(() => { c.text = ''; if (['ComboBox', 'ListBox', 'CheckListBox'].includes(c.kind)) { c.items = []; c.index = -1; c.checks = []; } }) } });
  };
  const dsPx = d => {
    const rows = () => sampleRows(r, d.name);
    let rec = 0;
    const fld = n => PAS.obj({ name: n, cls: ['TField'], props: { Value: [() => rowGet(rows()[rec] || {}, n)], AsString: [() => str(rowGet(rows()[rec] || {}, n) ?? '')], AsInteger: [() => Math.trunc(num(rowGet(rows()[rec] || {}, n) || 0))], AsFloat: [() => num(rowGet(rows()[rec] || {}, n) || 0)], IsNull: [() => rowGet(rows()[rec] || {}, n) == null] } });
    return PAS.obj({ name: d.name, cls: ['TfrxDBDataset', 'TfrxDataSet'], bag: new Map(), props: {
      RecordCount: [() => rows().length], RecNo: [() => rec + 1], Eof: [() => rec >= rows().length], Bof: [() => rec === 0], Active: [() => true, () => {}],
      Value: [() => new PAS.IProp(n => rowGet(rows()[rec] || {}, str(n)))],
    }, methods: { First: () => { rec = 0; }, Next: () => { rec++; }, Prior: () => { rec = Math.max(0, rec - 1); }, Last: () => { rec = Math.max(0, rows().length - 1); }, Open: () => {}, Close: () => {}, FieldByName: n => fld(str(n)), GetDisplayText: n => str(rowGet(rows()[rec] || {}, str(n)) ?? '') } });
  };
  r.datasets.forEach(d => reg(d, () => dsPx(d)));
  r.pages.forEach(p => {
    if (p.kind === 'Dialog') { reg(p, () => dlgPx(p)); ctlAll(p.controls).forEach(c => reg(c, () => ctlPx(c))); return; }
    reg(p, () => pagePx(p));
    p.bands.forEach(b => { reg(b, () => bandPx(b)); b.objects.forEach(o => reg(o, () => objPx(o))); });
  });
  let ip = null;
  const getting = new Set();
  // variável do relatório: valor posto pelo script, ou a expressão do editor avaliada
  rt.getVar = n => {
    const k = String(n).toLowerCase();
    if (rt.vars.has(k)) return rt.vars.get(k);
    const v = r.variables.find(x => x.name.toLowerCase() === k);
    if (!v) return undefined;
    const s = v.value.trim();
    if (!s) return '';
    if (!ip || getting.has(k)) return s.replace(/^'(.*)'$/, '$1');
    getting.add(k);
    try { return ip.evalExpr(s); } catch (x) { return s.replace(/^'(.*)'$/, '$1'); } finally { getting.delete(k); }
  };
  const engine = PAS.obj({ name: 'Engine', cls: ['TfrxEngine'], bag: new Map(), props: {
    FreeSpace: [() => (rt.eng ? rt.eng.free() : 0)],
    CurY: [() => (rt.eng ? rt.eng.getY() : 0), v => { if (rt.eng) rt.eng.setY(num(v)); }],
    PageNo: [() => (rt.eng ? rt.eng.page() : 0)],
    TotalPages: [() => (rt.eng ? rt.eng.total() : 0)],
    CurLine: [() => (rt.ctx && rt.ctx.line) || 0],
    PageHeight: [() => (rt.eng ? rt.eng.pageH : 0)],
    PageWidth: [() => (rt.eng ? rt.eng.pageW : 0)],
    FinalPass: [() => true], DoublePass: [() => false],
  }, methods: {
    NewPage: () => { if (rt.eng) rt.eng.newPage(); },
    NewColumn: () => { if (rt.eng) rt.eng.newColumn(); },
    StopReport: () => { rt.stopped = true; },
    ShowBand: b => { if (rt.eng && b && b.$t) rt.eng.showBand(b.$t); },
  } });
  const varsProp = new PAS.IProp(k => { const v = rt.getVar(str(k)); return v === undefined ? null : v; }, (k, v) => { rt.vars.set(str(k).toLowerCase(), v); });
  const reportPx = PAS.obj({ name: r.name, cls: ['TfrxReport'], bag: new Map(), props: {
    Variables: [() => varsProp], Engine: [() => engine],
    Terminated: [() => rt.stopped, v => { rt.stopped = truthy(v); }],
  }, methods: { FindObject: n => { const tg = byName.get(str(n).toLowerCase()); return tg ? px(tg) : null; }, Calc: e => rt.expr(str(e)) } });
  pxOf.set(r, () => reportPx);
  const angle = s => {
    const k = s.trim(), low = k.toLowerCase();
    if (low === 'line' || low === 'line#') return rt.ctx && rt.ctx.line != null ? rt.ctx.line : 0;
    if (low === 'page' || low === 'page#') return rt.eng ? rt.eng.page() : 0;
    if (low === 'totalpages' || low === 'totalpages#') return rt.eng ? rt.eng.total() : 0;
    if (low === 'date') return Math.floor(PAS.fromJs(new Date()));
    if (low === 'time') return PAS.fromJs(new Date()) % 1;
    const m = FIELD_RE.exec(k);
    if (m) {
      const cur = rt.ctx && findKey(rt.ctx.cur, m[1]);
      if (cur !== undefined) return rowGet(rt.ctx.cur[cur], m[2]) ?? '';
      if (findDs(r, m[1])) { const rows = sampleRows(r, m[1]); return rows.length ? rowGet(rows[0], m[2]) ?? '' : ''; }
    }
    const v = rt.getVar(k);
    if (v !== undefined) return v;
    note(t('app.scriptSemValor', k));
    return '';
  };
  const host = {
    ident: n => (n === 'engine' ? engine : n === 'report' ? reportPx : byName.has(n) ? px(byName.get(n)) : undefined),
    angle,
    func: n => (n === 'get' ? (k => { const v = rt.getVar(str(k)); return v === undefined ? null : v; }) : null),
    user: () => !!(r.events && r.events.OnUserFunction),
    unknown: (d, a) => {
      // OnUserFunction(MethodName: String; var Params: Variant): Variant
      const proc = r.events && r.events.OnUserFunction;
      if (proc && ip && ip.has(proc)) {
        try { const v = ip.call(proc, [d.toUpperCase(), a || []]); if (v != null) return v; } catch (x) { note(t('app.erroNoEvento', proc, scriptErr(x))); return ''; }
      }
      note(t('app.scriptSemFuncao', d)); return '';
    },
    skipped: x => note(t('app.scriptPulou', scriptErr(x))),
    message: m => { if (rt.ui.message) rt.ui.message(m); else note(t('app.scriptMensagem', m)); },
    confirm: m => (rt.ui.confirm ? rt.ui.confirm(m) : true),
    prompt: (l, d) => (rt.ui.prompt ? rt.ui.prompt(l, d) : d),
  };
  try { ip = new PAS.Interp(PAS.compile(r.script.trim() ? r.script : 'begin end.'), host); } catch (x) { note(t('app.erroNoScript', scriptErr(x))); }
  rt.ok = !!ip && !!r.script.trim();
  rt.px = px;
  // expressão de [ ] num memo; undefined = não avaliou
  rt.expr = src => {
    if (!ip) return undefined;
    ip.steps = 0;
    try { return ip.evalExpr(src); } catch (x) { note(t('app.erroNaExpressao', src, scriptErr(x))); return undefined; }
  };
  // OnGetValue(const VarName: String; var Value: Variant); undefined = sem handler ou Value vazio
  rt.getValue = n => {
    const proc = r.events && r.events.OnGetValue;
    if (!proc || !ip) return undefined;
    if (!ip.has(proc)) { note(t('app.scriptSemProc', proc)); return undefined; }
    let v = null;
    try { ip.call(proc, [str(n), { $ref: true, get: () => v, set: x => { v = x; } }]); } catch (x) { note(t('app.erroNoEvento', proc, scriptErr(x))); return undefined; }
    return v == null || v === '' ? undefined : v;
  };
  // dispara o evento `ev` de `tg`; erro vira aviso e a prévia segue
  rt.fire = (tg, ev, args) => {
    const proc = tg && tg.events && tg.events[ev];
    if (!proc || !ip) return;
    if (!ip.has(proc)) { note(t('app.scriptSemProc', proc)); return; }
    try { ip.call(proc, [px(tg)].concat(args || [])); } catch (x) { note(t('app.erroNoEvento', proc, scriptErr(x))); }
  };
  rt.start = () => {
    if (!ip) return;
    try { ip.start(); } catch (x) { note(t('app.erroNoScript', scriptErr(x))); }
    rt.fire(r, 'OnStartReport');
  };
  rt.click = c => {
    rt.fire(c, 'OnClick');
    if (c.modalResult && rt.closeDlg) rt.closeDlg(c.modalResult);
  };
  return rt;
}
// diálogo: OnShow, a janela (show) ou, sem tela, o clique no botão OK; devolve o ModalResult
async function runDialog(rt, p, show) {
  p.modal = 0;
  rt.fire(p, 'OnShow');
  if (p.modal) return p.modal;
  let res;
  if (show) res = await new Promise(done => show(p, rt, done));
  else {
    res = 0;
    rt.closeDlg = v => { res = res || v; };
    rt.fire(p, 'OnActivate');
    const ok = ctlAll(p.controls).find(c => c.modalResult === 1);
    if (!res && ok) rt.click(ok);
    rt.closeDlg = null;
    res = res || 1;
  }
  rt.fire(p, 'OnHide');
  return res;
}
// relatório inteiro, na ordem do FR: script principal, OnStartReport, diálogos, páginas visíveis, OnStopReport
// pageIndex >= 0 roda só aquela página, sem diálogos; opts = { dialog(p, rt, done), ui, now }
async function runFull(report, pageIndex, opts) {
  opts = opts || {};
  const r = prepRun(report), rt = makeRuntime(r, opts.ui), out = { pages: [], notes: rt.notes, cancelled: false };
  rt.start();
  const one = pageIndex >= 0;
  if (!one) {
    for (const p of r.pages) {
      if (p.kind !== 'Dialog' || !p.visible || rt.stopped) continue;
      if (await runDialog(rt, p, opts.dialog) !== 1) { out.cancelled = true; break; }
    }
  }
  if (!out.cancelled) {
    rt.fire(r, 'OnBeforePrint');
    rt.fire(r, 'OnProgressStart', ['ptRunning', 0]);
    // página citada por um SubReport só imprime dentro dele
    const subs = new Set(r.pages.flatMap(p => p.bands.flatMap(b => b.objects.filter(o => o.kind === 'SubReport' && o.page).map(o => o.page))));
    r.pages.forEach((p, i) => {
      if (p.kind === 'Dialog' || rt.stopped || (one ? i !== pageIndex : !p.visible || subs.has(p.name))) return;
      const ps = runReport(r, i, { rt, base: out.pages.length, now: opts.now, keepTotal: true });
      out.outline = (out.outline || []).concat(ps.outline || []);
      ps.forEach(items => out.pages.push({ items, pd: p }));
      rt.fire(r, 'OnProgress', ['ptRunning', out.pages.length]);
    });
    rt.fire(r, 'OnProgressStop', ['ptRunning', out.pages.length]);
    rt.fire(r, 'OnAfterPrint');
    out.pages.forEach(p => p.items.forEach(it => { if (it.text.includes(TOTAL_MARK)) it.text = it.text.split(TOTAL_MARK).join(String(out.pages.length)); }));
  }
  rt.fire(r, 'OnStopReport');
  return out;
}

// ---------- assistente de novo relatório ----------
function prettify(f) {
  const s = String(f).replace(/_/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// spec: { dataset, fields: [], groupBy, layout: 'list'|'form', paper, orientation, title } -> página nova (não mexe no relatório)
function wizardPage(spec, report) {
  const ds = report.datasets.find(d => d.name === spec.dataset);
  if (!ds) throw new Error(t(t('err.datasetNaoEncontrado'), spec.dataset));
  const fields = (spec.fields || []).map(String);
  const group = fields.includes(spec.groupBy) ? spec.groupBy : '';
  const tmp = { datasets: report.datasets, connections: report.connections || [], pages: report.pages.slice() };
  const page = newPage(tmp, null);
  tmp.pages.push(page);
  setPaper(page, spec.paper || 'A4');
  setOrientation(page, spec.orientation === 'Landscape' ? 'Landscape' : 'Portrait');
  const W = Math.round(contentWidth(page));
  const kinds = fields.map(f => fieldKind(f, ds.sample));
  const num = i => kinds[i] === 'money' || kinds[i] === 'int';
  const fmtOf = i => (kinds[i] === 'money' ? { kind: 'Numeric', formatStr: '%2.2n' } : kinds[i] === 'date' ? { kind: 'DateTime', formatStr: 'dd/mm/yyyy' } : null);
  const ref = f => ds.name + '."' + f + '"';
  const add = (kind, build) => {
    const b = makeBand(tmp, kind);
    insertBand(tmp, b, page);
    if (kind === 'MasterData') b.dataset = ds.name;
    build(b);
  };
  const line = side => Object.assign(defaultBorder(false), { lines: { left: false, right: false, top: side === 'top', bottom: side === 'bottom' } });
  const weight = { id: 0.5, int: 0.6, money: 1, date: 0.8, bool: 0.5, text: 2 };
  const tot = kinds.reduce((a, k) => a + weight[k], 0) || 1;
  let acc = 0;
  const cols = kinds.map((k, i) => {
    const left = acc, width = i === kinds.length - 1 ? W - acc : Math.floor(W * weight[k] / tot);
    acc += width;
    return { left, width };
  });
  const lw = Math.round(W * 0.28);
  add('ReportTitle', b => {
    const o = memo(tmp, 0, 4, W, spec.title || prettify(ds.name), { align: 'Center', font: { size: 16, bold: true } });
    o.height = 28.34646;
    b.objects.push(o);
  });
  if (spec.layout !== 'form') {
    add('PageHeader', b => fields.forEach((f, i) => b.objects.push(memo(tmp, cols[i].left, 2, cols[i].width, prettify(f), { font: { bold: true }, align: num(i) ? 'Right' : 'Left', border: line('bottom') }))));
  }
  if (group) {
    add('GroupHeader', b => {
      b.condition = ref(group);
      b.objects.push(memo(tmp, 0, 2, W, prettify(group) + ': [' + ref(group) + ']', { font: { bold: true, size: 11 }, fill: '#eeeeee' }));
    });
  }
  add('MasterData', b => {
    if (spec.layout === 'form') {
      b.height = fields.length * 20 + 12;
      fields.forEach((f, i) => {
        b.objects.push(memo(tmp, 0, 4 + i * 20, lw, prettify(f) + ':', { font: { bold: true } }));
        b.objects.push(memo(tmp, lw, 4 + i * 20, W - lw, '[' + ref(f) + ']', { format: fmtOf(i), align: num(i) ? 'Right' : 'Left' }));
      });
    } else fields.forEach((f, i) => b.objects.push(memo(tmp, cols[i].left, 2, cols[i].width, '[' + ref(f) + ']', { format: fmtOf(i), align: num(i) ? 'Right' : 'Left' })));
  });
  if (group) {
    add('GroupFooter', b => {
      const nums = fields.map((f, i) => i).filter(num);
      const sumTxt = i => '[SUM(<' + ref(fields[i]) + '>)]';
      const sumFmt = i => (kinds[i] === 'money' ? { kind: 'Numeric', formatStr: '%2.2n' } : { kind: 'Numeric', formatStr: '%2.0n' });
      if (!nums.length) b.objects.push(memo(tmp, 0, 2, W, 'Registros: [COUNT(<' + ref(group) + '>)]', { font: { bold: true } }));
      else if (spec.layout === 'form') {
        b.height = nums.length * 20 + 8;
        nums.forEach((i, k) => {
          b.objects.push(memo(tmp, 0, 4 + k * 20, lw, 'Total ' + prettify(fields[i]).toLowerCase() + ':', { font: { bold: true } }));
          b.objects.push(memo(tmp, lw, 4 + k * 20, W - lw, sumTxt(i), { font: { bold: true }, align: 'Right', format: sumFmt(i) }));
        });
      } else {
        if (!num(0)) b.objects.push(memo(tmp, cols[0].left, 2, cols[0].width, 'Total', { font: { bold: true }, border: line('top') }));
        nums.forEach(i => b.objects.push(memo(tmp, cols[i].left, 2, cols[i].width, sumTxt(i), { font: { bold: true }, align: 'Right', format: sumFmt(i), border: line('top') })));
      }
    });
  }
  add('PageFooter', b => b.objects.push(memo(tmp, 0, 4, W, 'Página [Page#] de [TotalPages#]', { align: 'Right' })));
  return page;
}

function safeFileName(name) {
  return (name || 'relatorio').replace(/[\\/:*?"<>|]/g, '_').trim() || 'relatorio';
}

// ---------- idioma ----------
const I18N = {
  pt: {
    'data.exFields': 'id, nome, cidade',
    'data.exSample': '[{"id": 1, "nome": "Ana"}]  ou  id;nome\n1;Ana',
    'tbl.tituloDoRelatorio': 'Título do relatório',
    'tbl.cabecalhoDePagina': 'Cabeçalho de página',
    'tbl.cabecalhoDeColuna': 'Cabeçalho de coluna',
    'tbl.cabecalho': 'Cabeçalho',
    'tbl.cabecalhoDeGrupo': 'Cabeçalho de grupo',
    'tbl.dadosMestre': 'Dados mestre',
    'tbl.cabecalhoDeDetalhe': 'Cabeçalho de detalhe',
    'tbl.dadosDeDetalhe': 'Dados de detalhe',
    'tbl.rodapeDeDetalhe': 'Rodapé de detalhe',
    'tbl.rodapeDeGrupo': 'Rodapé de grupo',
    'tbl.rodape': 'Rodapé',
    'tbl.resumoDoRelatorio': 'Resumo do relatório',
    'tbl.rodapeDeColuna': 'Rodapé de coluna',
    'tbl.rodapeDePagina': 'Rodapé de página',
    'tbl.sobreposicao': 'Sobreposição',
    'tbl.bandaFilha': 'Banda filha',
    'tbl.texto': 'Texto',
    'tbl.linha': 'Linha',
    'tbl.forma': 'Forma',
    'tbl.imagem': 'Imagem',
    'tbl.caixaDeSelecao': 'Caixa de seleção',
    'tbl.codigoDeBarras': 'Código de barras',
    'tbl.textoDoSistema': 'Texto do sistema',
    'tbl.gradiente': 'Gradiente',
    'tbl.textoRico': 'Texto rico',
    'tbl.tabelaCruzada': 'Tabela cruzada',
    'tbl.componente': 'Componente',
    'tbl.esquerda': 'Esquerda',
    'tbl.centro': 'Centro',
    'tbl.direita': 'Direita',
    'tbl.justificado': 'Justificado',
    'tbl.topo': 'Topo',
    'tbl.meio': 'Meio',
    'tbl.base': 'Base',
    'tbl.solida': 'Sólida',
    'tbl.tracejada': 'Tracejada',
    'tbl.pontilhada': 'Pontilhada',
    'tbl.tracoPonto': 'Traço-ponto',
    'tbl.tracoPontoPonto': 'Traço-ponto-ponto',
    'tbl.dupla': 'Dupla',
    'tbl.esq': 'Esq.',
    'tbl.dir': 'Dir.',
    'tbl.retangulo': 'Retângulo',
    'tbl.retanguloArredondado': 'Retângulo arredondado',
    'tbl.elipse': 'Elipse',
    'tbl.triangulo': 'Triângulo',
    'tbl.losango': 'Losango',
    'tbl.visto': 'Visto',
    'tbl.cruz': 'Cruz',
    'tbl.cruzEmLinha': 'Cruz em linha',
    'tbl.mais': 'Mais',
    'tbl.eliptico': 'Elíptico',
    'tbl.retangular': 'Retangular',
    'tbl.verticalDoCentro': 'Vertical do centro',
    'tbl.horizontalDoCentro': 'Horizontal do centro',
    'tbl.botao': 'Botão',
    'tbl.rotulo': 'Rótulo',
    'tbl.campoDeTexto': 'Campo de texto',
    'tbl.listaSuspensa': 'Lista suspensa',
    'tbl.data': 'Data',
    'tbl.moldura': 'Moldura',
    'tbl.botaoComGlifo': 'Botão com glifo',
    'tbl.botaoDeOpcao': 'Botão de opção',
    'tbl.lista': 'Lista',
    'tbl.painel': 'Painel',
    'tbl.abas': 'Abas',
    'tbl.chanfro': 'Chanfro',
    'tbl.botaoRapido': 'Botão rápido',
    'tbl.campoComMascara': 'Campo com máscara',
    'tbl.listaDeMarcacao': 'Lista de marcação',
    'tbl.listaDoBanco': 'Lista do banco',
    'tbl.numerico': 'Numérico',
    'tbl.numerico2Casas': 'Numérico, 2 casas (%2.2n)',
    'tbl.numericoInteiro2': 'Numérico, inteiro (%2.0n)',
    'tbl.numericoGeralG': 'Numérico, geral (%g)',
    'tbl.moeda': 'Moeda',
    'tbl.moeda22m': 'Moeda (%2.2m)',
    'tbl.percentual': 'Percentual',
    'tbl.percentual22f': 'Percentual (%2.2f%%)',
    'tbl.hora': 'Hora',
    'tbl.booleano': 'Booleano',
    'tbl.naoSim': 'Não / Sim',
    'tbl.agregados': 'Agregados',
    'tbl.somaDaExpressao': 'Soma da expressão nas linhas da banda de dados.',
    'tbl.mediaDaExpressao': 'Média da expressão.',
    'tbl.menorValorDa': 'Menor valor da expressão.',
    'tbl.maiorValorDa': 'Maior valor da expressão.',
    'tbl.quantidadeDeLinhas': 'Quantidade de linhas da banda de dados.',
    'tbl.numeroDeCaracteres': 'Número de caracteres do texto.',
    'tbl.trechoDoTexto': 'Trecho do texto a partir de uma posição (começa em 1).',
    'tbl.posicaoDaPrimeira': 'Posição da primeira ocorrência de parte em s (0 se não achar).',
    'tbl.removeEspacosDo': 'Remove espaços do início e do fim.',
    'tbl.converteParaMaiusculas': 'Converte para maiúsculas.',
    'tbl.converteParaMinusculas': 'Converte para minúsculas.',
    'tbl.primeiraLetraDe': 'Primeira letra de cada palavra em maiúscula.',
    'tbl.converteInteiroEm': 'Converte inteiro em texto.',
    'tbl.converteNumeroReal': 'Converte número real em texto.',
    'tbl.converteTextoEm': 'Converte texto em inteiro.',
    'tbl.converteTextoEm2': 'Converte texto em número real.',
    'tbl.formataNumeroCom': 'Formata número com máscara.',
    'tbl.formataValoresCom': 'Formata valores com especificadores Delphi.',
    'tbl.formataDataE': 'Formata data e hora com máscara.',
    'tbl.aplicaUmaMascara': 'Aplica uma máscara de edição ao texto.',
    'tbl.dataEHora': 'Data e hora',
    'tbl.dataComoTexto': 'Data como texto.',
    'tbl.horaComoTexto': 'Hora como texto.',
    'tbl.dataAtual': 'Data atual.',
    'tbl.horaAtual': 'Hora atual.',
    'tbl.dataEHora2': 'Data e hora atuais.',
    'tbl.diaDoMes': 'Dia do mês.',
    'tbl.mes1A': 'Mês (1 a 12).',
    'tbl.ano': 'Ano.',
    'tbl.diaDaSemana': 'Dia da semana (1 = domingo).',
    'tbl.somaNMeses': 'Soma n meses à data.',
    'tbl.verdadeiroSeO': 'Verdadeiro se o ano é bissexto.',
    'tbl.quantidadeDeDias': 'Quantidade de dias do mês.',
    'tbl.numeros': 'Números',
    'tbl.arredondaParaO': 'Arredonda para o inteiro mais próximo.',
    'tbl.descartaAParte': 'Descarta a parte decimal.',
    'tbl.parteInteiraDo': 'Parte inteira do número.',
    'tbl.parteFracionariaDo': 'Parte fracionária do número.',
    'tbl.valorAbsoluto': 'Valor absoluto.',
    'tbl.raizQuadrada': 'Raiz quadrada.',
    'tbl.outros': 'Outros',
    'tbl.devolveASe': 'Devolve a se a condição for verdadeira, senão b.',
    'tbl.caractereDoCodigo': 'Caractere do código n.',
    'tbl.codigoDoCaractere': 'Código do caractere.',
    'tbl.verdadeiroSeO2': 'Verdadeiro se o texto é um inteiro válido.',
    'tbl.verdadeiroSeO3': 'Verdadeiro se o texto é um número válido.',
    'tbl.verdadeiroSeO4': 'Verdadeiro se o texto é uma data válida.',
    'ui.selecioneUmaBanda': 'Selecione uma banda antes de inserir um objeto.',
    'ui.selecioneUmaBanda2': 'Selecione uma banda antes de criar a banda filha.',
    'ui.controlesSoEntram': 'Controles só entram em páginas de diálogo.',
    'ui.crieUmaBanda': 'Crie uma banda antes de colar.',
    'ui.removerPagina': 'Remover página',
    'ui.novaPagina': 'Nova página',
    'ui.paginaDeRelatorio': 'Página de relatório com as medidas da atual',
    'err.relatorio': 'Relatório',
    'ui.paginaDeDialogo': 'Página de diálogo (formulário)',
    'ui.dialogo': 'Diálogo',
    'ui.alinhar': 'Alinhar',
    'ui.alinhar2': 'Alinhar: ',
    'ui.distribuirEIgualar': 'Distribuir e igualar',
    'ui.distribuirHoriz': 'Distribuir horiz.',
    'ui.espacoHorizontalIgual': 'Espaço horizontal igual (3 ou mais)',
    'ui.distribuirVert': 'Distribuir vert.',
    'ui.espacoVerticalIgual': 'Espaço vertical igual (3 ou mais)',
    'ui.mesmaLargura': 'Mesma largura',
    'ui.larguraDoPrimeiro': 'Largura do primeiro selecionado',
    'ui.mesmaAltura': 'Mesma altura',
    'ui.alturaDoPrimeiro': 'Altura do primeiro selecionado',
    'ui.ordem': 'Ordem',
    'ui.trazerPFrente': 'Trazer p/ frente',
    'ui.ultimaPosicaoNa': 'Última posição na banda (desenhado por cima)',
    'ui.enviarPTras': 'Enviar p/ trás',
    'ui.primeiraPosicaoNa': 'Primeira posição na banda (desenhado por baixo)',
    'ui.semPagina': '(sem página)',
    'ui.coluna': 'Coluna',
    'ui.total': 'Total',
    'tbl.valor': 'Valor',
    'ui.alturaDaBanda': 'Altura da banda',
    'ui.controles': 'Controles',
    'ui.recursosExternos': 'Recursos externos',
    'ui.semRecursosExternos': 'Nenhum recurso em ~/.config/open-fast-report/local/',
    'ui.arrasteParaO': 'Arraste para o formulário ou clique para inserir',
    'ui.arrasteParaUma': 'Arraste para uma banda ou clique para inserir na banda selecionada',
    'ui.criaUmaBanda': 'Cria uma banda filha e a liga à banda selecionada',
    'ui.arrasteParaUma2': 'Arraste para uma banda',
    'ui.semCampos': 'Sem campos',
    'ui.nenhumDataset': 'Nenhum dataset',
    'ui.objetos': 'Objetos',
    'ui.adicionarBanda': 'Adicionar banda',
    'ui.campos': 'Campos',
    'props.editorDeExpressao': 'Editor de expressão',
    'props.variaveis': 'Variáveis',
    'props.funcoes': 'Funções',
    'props.aplicar': 'Aplicar',
    'props.cancelar': 'Cancelar',
    'err.nome': 'Nome',
    'props.semCor': 'Sem cor',
    'ui.largura': 'Largura',
    'props.cor': 'Cor',
    'props.estilo': 'Estilo',
    'props.borda': 'Borda',
    'props.todas': 'Todas',
    'props.nenhuma': 'Nenhuma',
    'tbl.campo': 'Campo',
    'props.personalizado': 'Personalizado',
    'props.formato': 'Formato',
    'err.tipo': 'Tipo',
    'props.mascara': 'Máscara',
    'props.destaque': 'Destaque',
    'props.destaqueCondicional': 'Destaque condicional',
    'props.condicao': 'Condição',
    'props.corDaFonte': 'Cor da fonte',
    'props.fundo': 'Fundo',
    'props.negrito': 'Negrito',
    'props.evento': 'Evento',
    'props.abreAAba': 'Abre a aba Código na procedure; cria se não existir',
    'props.ir': 'Ir',
    'props.criar': 'Criar',
    'props.removerEvento': 'Remover evento',
    'props.eventos': 'Eventos',
    'props.adicionarEvento': 'Adicionar evento',
    'props.atributosFrExtras': 'Atributos FR extras ({0})',
    'ui.guiaDica': 'Arraste para mover; solte sobre a régua para remover',
    'fmt.texto': 'Texto', 'fmt.moldura': 'Moldura', 'fmt.tamanho': 'Tamanho da fonte', 'fmt.negrito': 'Negrito', 'fmt.italico': 'Itálico', 'fmt.sublinhado': 'Sublinhado', 'fmt.corFonte': 'Cor da fonte',
    'fmt.esq': 'Esquerda', 'fmt.cen': 'Centro', 'fmt.dir': 'Direita', 'fmt.just': 'Justificado', 'fmt.topo': 'Topo', 'fmt.meio': 'Meio', 'fmt.base': 'Base',
    'fmt.bCima': 'Cima', 'fmt.bBaixo': 'Baixo', 'fmt.bEsq': 'Borda esq.', 'fmt.bDir': 'Borda dir.', 'fmt.bTodas': 'Todas', 'fmt.bNenhuma': 'Nenhuma', 'fmt.corBorda': 'Cor da borda', 'fmt.sombra': 'Sombra', 'fmt.preench': 'Preenchimento', 'fmt.semPreench': 'Sem preench.',
    'conn.assistente': 'Assistente de conexão…', 'conn.servidor': 'Servidor', 'conn.porta': 'Porta', 'conn.usuario': 'Usuário', 'conn.senha': 'Senha', 'conn.testar': 'Testar', 'conn.testando': 'Testando…', 'conn.ok': 'Conexão OK', 'conn.aplicar': 'Aplicar',
    'props.atributo': 'Atributo',
    'props.removerAtributo': 'Remover atributo',
    'props.adicionarAtributo': 'Adicionar atributo',
    'props.aImagemPrecisa': 'A imagem precisa ser PNG, JPEG, GIF ou BMP.',
    'props.carregarPng': 'Carregar imagem',
    'props.limpar': 'Limpar',
    'props.pngEmbutido0': 'Imagem embutida, {0} KB',
    'props.nenhumaImagem': 'Nenhuma imagem',
    'props.textoAvancado': 'Texto avançado',
    'props.rotacao': 'Rotação',
    'props.entrelinha': 'Entrelinha',
    'props.espLetras': 'Esp. letras',
    'props.espParagr': 'Esp. parágr.',
    'props.margemX': 'Margem X',
    'props.margemY': 'Margem Y',
    'props.sombra': 'Sombra',
    'props.visivel': 'Visível',
    'props.larguraAutomatica': 'Largura automática',
    'props.ocultarZeros': 'Ocultar zeros',
    'props.suprimirRepetidos': 'Suprimir repetidos',
    'props.cortar': 'Cortar',
    'props.nenhumStyle': 'Nenhum style.',
    'props.gerenciarEstilos': 'Gerenciar estilos',
    'props.herdaDe': 'Herda de {0}',
    'props.herdado': 'Herdado do relatório pai',
    'props.adicionarStyle': 'Adicionar style',
    'props.removerStyle': 'Remover style',
    'props.fonte': 'Fonte',
    'props.tamanho': 'Tamanho',
    'props.italico': 'Itálico',
    'props.sublinhado': 'Sublinhado',
    'props.tachado': 'Tachado',
    'props.preenchimento': 'Preenchimento',
    'props.paginaMm': 'Página (mm)',
    'props.papel': 'Papel',
    'props.orientacao': 'Orientação',
    'props.retrato': 'Retrato',
    'props.paisagem': 'Paisagem',
    'ui.altura': 'Altura',
    'props.margemEsq': 'Margem esq.',
    'props.margemDir': 'Margem dir.',
    'props.margemSup': 'Margem sup.',
    'props.margemInf': 'Margem inf.',
    'props.colunas': 'Colunas',
    'props.largColuna': 'Larg. coluna',
    'props.impressao': 'Impressão',
    'props.sobreAPagina': 'Sobre a página anterior',
    'props.tituloAntesDo': 'Título antes do cabeçalho',
    'props.espelharMargens': 'Espelhar margens',
    'props.descricao': 'Descrição',
    'props.autor': 'Autor',
    'props.controle0': 'Controle: {0}',
    'props.classe': 'Classe',
    'props.legenda': 'Legenda',
    'props.resultado': 'Resultado',
    'tbl.subrelatorio': 'Sub-relatório',
    'ui.nenhum': 'Nenhum',
    'props.itens': 'Itens',
    'props.novaAba': 'Nova aba',
    'props.marcada': 'Marcada',
    'props.removerControle': 'Remover controle',
    'props.paginaDeDialogo': 'Página de diálogo (px)',
    'props.arrasteUmControle': 'Arraste um controle para o formulário ou clique para inserir.',
    'props.0ObjetosSelecionados': '{0} objetos selecionados',
    'props.removerObjetos': 'Remover objetos',
    'props.objeto0': 'Objeto {0}',
    'props.alinhamento': 'Alinhamento',
    'props.quebraDeLinha': 'Quebra de linha',
    'props.esticarAltura': 'Esticar altura',
    'props.esticar': 'Esticar',
    'props.manterProporcao': 'Manter proporção',
    'props.centralizar': 'Centralizar',
    'props.arquivo': 'Arquivo',
    'props.expressao': 'Expressão',
    'props.conteudo': 'Conteúdo',
    'props.mostrarTexto': 'Mostrar texto',
    'tbl.traco': 'Traço',
    'props.corInicial': 'Cor inicial',
    'props.corFinal': 'Cor final',
    'props.textoPuroTambem': 'Texto puro também vale; o FastReport recebe RTF.',
    'props.componentePreservadoCo': 'Componente preservado como veio do arquivo.',
    'err.pagina': 'Página',
    'props.linhas': 'Linhas',
    'props.celulas': 'Células',
    'props.umCampoPor': 'Um campo por linha.',
    'props.setaNoInicio': 'Seta no início',
    'props.setaNoFim': 'Seta no fim',
    'props.removerObjeto': 'Remover objeto',
    'props.banda0': 'Banda {0}',
    'props.colunasELinhas': 'Colunas e linhas',
    'ui.espaco': 'Espaço',
    'props.noDeLinhas': 'Nº de linhas',
    'props.filtro': 'Filtro',
    'props.permitirQuebra': 'Permitir quebra',
    'props.manterJunto': 'Manter junto',
    'props.manterCabecalho': 'Manter cabeçalho',
    'props.repetirEmNova': 'Repetir em nova página',
    'props.naPrimeiraPagina': 'Na primeira página',
    'props.naUltimaPagina': 'Na última página',
    'props.removerBanda': 'Remover banda',
    'props.selecioneUmaBanda': 'Selecione uma banda ou um objeto para editar as propriedades.',
    'ui.adicionar': 'Adicionar',
    'ui.remover': 'Remover',
    'data.removerODataset': 'Remover o dataset {0}?',
    'data.consultando': 'Consultando...',
    'data.0CampoS': '{0} campo(s) detectado(s).',
    'data.falhaAoDetectar': 'Falha ao detectar campos: {0}',
    'data.adicioneUmDataset': 'Adicione um dataset para começar.',
    'data.conexoesVariaveis': 'Conexões e variáveis',
    'data.detectarCampos': 'Detectar campos',
    'data.padraoPeloTipo': 'padrão pelo tipo',
    'data.conexao': 'Conexão',
    'data.mestre': 'Mestre',
    'data.montarSql': 'Montar SQL',
    'data.parametros': 'Parâmetros',
    'data.useNomeNo': 'Use :nome no SQL. A expressão liga o parâmetro ao mestre, ex.: <Mestre."ID">.',
    'tbl.expressao': 'expressão',
    'data.removerParametro': 'Remover parâmetro',
    'data.adicionarParametro': 'Adicionar parâmetro',
    'data.sincronizarParams': 'Sincronizar params',
    'data.conexoes': 'Conexões',
    'data.adoStringDe': 'ADO: string de conexão; IBX/FIB: caminho do banco; DBX: ConnectionName. Parâmetros: um item por linha.',
    'data.banco': 'Banco',
    'data.pedirLogin': 'Pedir login',
    'data.removerConexao': 'Remover conexão',
    'data.adicionarConexao': 'Adicionar conexão',
    'data.informeATabela': 'Informe a tabela.',
    'data.idNomeVazio': 'id, nome (vazio = *)',
    'tbl.tabela': 'Tabela',
    'data.condicoesWhere': 'Condições (WHERE)',
    'data.valorParamOu': 'valor, :param ou 1, 2, 3 no IN',
    'data.adicionarCondicao': 'Adicionar condição',
    'data.ordenacaoOrderBy': 'Ordenação (ORDER BY)',
    'data.adicionarOrdenacao': 'Adicionar ordenação',
    'data.gerarSql': 'Gerar SQL',
    'data.variaveisDoRelatorio': 'Variáveis do relatório',
    'data.oValorE': 'O valor é uma expressão FR3; texto vai entre aspas simples, ex.: \'abc\'. Use no texto como [Nome].',
    'data.removerVariavel': 'Remover variável',
    'data.adicionarVariavel': 'Adicionar variável',
    'data.dadosDeExemplo': 'Dados de exemplo',
    'data.testarNoBanco': 'Testar no banco',
    'data.testeAjuda': 'Executa o SQL na conexão do dataset com os valores abaixo (vazio = nulo). Os valores não vão para o .fr3.',
    'data.executar': 'Executar',
    'data.executando': 'Executando…',
    'data.usarComoExemplo': 'Usar como exemplo',
    'data.0LinhasEmMs': '{0} linhas em {1} ms',
    'data.limitadoA': '(limitado a {0})',
    'data.exemploAtualizado': 'Exemplo atualizado: {0} linhas.',
    'data.escolhaConexao': 'Escolha a conexão do dataset',
    'data.semBackend': 'Consulta ao banco indisponível: abra pelo aplicativo, não pelo navegador.',
    'data.semParams': 'Sem parâmetros.',
    'app.dadosDoBanco': 'Dados do banco',
    'app.recarregar': 'Recarregar',
    'app.carregandoDados': 'Carregando dados…',
    'app.linhaDoScript': 'linha {0}',
    'app.relatorioInteiro': 'Relatório inteiro',
    'app.canceladoNoDialogo': 'Cancelado no diálogo',
    'app.erroNoScript': 'Script: {0}',
    'app.erroNoEvento': '{0}: {1}',
    'app.erroNaExpressao': '[{0}]: {1}',
    'app.scriptSemProc': 'Evento ligado a {0}, que não existe no script',
    'app.scriptSemFuncao': '{0} não existe na prévia; devolveu vazio',
    'app.scriptPulou': 'instrução pulada na prévia (o script chama funções que não existem aqui): {0}',
    'app.scriptSemValor': '<{0}> sem valor na prévia',
    'app.scriptMensagem': 'Mensagem: {0}',
    'app.erroDoDataset': '{0}: {1}',
    'data.soParaA': 'Só para a prévia: JSON (lista de objetos) ou CSV com cabeçalho. Não vai para o .fr3.',
    'data.0Linhas': '{0} linhas',
    'data.informeOsCampos': 'Informe os campos do dataset antes de gerar o exemplo.',
    'data.gerarExemplo': 'Gerar exemplo',
    'app.pagina0De': 'Página {0} de {1}',
    'app.semPaginas': 'Sem páginas',
    'app.semDadosDe': 'Sem dados de exemplo em: {0} (aba Dados).',
    'app.agruparPor': 'Agrupar por',
    'tbl.titulo': 'Título',
    'app.crieUmDataset': 'Crie um dataset na aba Dados antes de usar o assistente.',
    'app.oDatasetNao': 'O dataset não tem campos. Preencha os campos na aba Dados.',
    'app.subir': 'Subir',
    'app.descer': 'Descer',
    'app.semGrupo': '(sem grupo)',
    'app.listaEmColunas': 'Lista em colunas',
    'app.formulario': 'Formulário',
    'app.novoRelatorio0': 'Novo relatório: {0}/{1} {2}',
    'app.voltar': 'Voltar',
    'app.avancar': 'Avançar',
    'app.informeUmNome': 'Informe um nome de procedure válido (letras, números e _).',
    'app.falhaAoContatar': 'Falha ao contatar o servidor: {0}',
    'app.importacaoRecusada0': 'Importação recusada: {0}',
    'app.naoFoiPossivel': 'Não foi possível abrir {0}: {1}',
    'app.exportacaoRecusada0': 'Exportação recusada: {0}',
    'ui.removerABanda': 'Remover a banda {0} e seus {1} objeto(s)?',
    'ui.removerAPagina': 'Remover a página {0} e suas {1}?',
    'ui.0ControleS': '{0} controle(s)',
    'ui.0BandaS': '{0} banda(s)',
    'ui.subreport0': 'Subreport → {0}',
    'err.oArquivoNao': 'O arquivo não é um relatório válido.',
    'err.tipoDeControle': 'Tipo de controle inválido: {0}',
    'err.tipoDeBanda': 'Tipo de banda inválido: {0}',
    'err.jsonInvalido0': 'JSON inválido: {0}',
    'err.cadaItemDo': 'Cada item do JSON deve ser um objeto.',
    'err.oCabecalhoDo': 'O cabeçalho do CSV tem coluna sem nome.',
    'err.datasetNaoEncontrado': 'Dataset não encontrado: {0}',
    'app.desfazerCtrlZ': 'Desfazer (Ctrl+Z)',
    'app.desfazer': 'Desfazer',
    'app.refazerCtrlY': 'Refazer (Ctrl+Y)',
    'app.refazer': 'Refazer',
    'app.novoZerado': 'Novo zerado',
    'app.novoPadrao': 'Novo padrão',
    'app.assistenteDeNovo': 'Assistente de novo relatório',
    'app.novoRelatorio': 'Novo relatório',
    'app.abrir': 'Abrir…',
    'app.salvar': 'Salvar',
    'app.salvarComo': 'Salvar como…',
    'app.semTitulo': 'sem título',
    'app.descartarAlteracoes': 'Há alterações não salvas em {0}. Descartar?',
    'app.sairSemSalvar': 'Há alterações não salvas em {0}. Sair sem salvar?',
    'app.recuperarRascunho': 'Há um rascunho não salvo de {0} ({1}). Recuperar?',
    'app.fechar': 'Fechar',
    'app.arquivo': 'Arquivo',
    'app.idioma': 'Idioma',
    'app.ferramentas': 'Ferramentas',
    'app.propriedades': 'Propriedades',
    'app.reguas': 'Réguas',
    'app.exibir': 'Exibir',
    'app.paineisDica': 'Mostrar ou ocultar (Ctrl+\\ alterna os dois painéis)',
    'app.design': 'Design',
    'tbl.dados': 'Dados',
    'data.previa': 'Prévia',
    'tbl.codigo': 'Código',
    'ui.zoom': 'Zoom',
    'app.anterior': 'Anterior',
    'app.proxima': 'Próxima',
    'pv.painel': 'Painel',
    'pv.buscar': 'Buscar',
    'pv.proximo': 'Próximo',
    'pv.imprimir': 'Imprimir',
    'pv.exportar': 'Exportar…',
    'pv.miniaturas': 'Páginas',
    'pv.estrutura': 'Estrutura',
    'pv.naoEncontrado': 'Não encontrado: {0}',
    'pv.erro': 'Falha ao imprimir ou exportar: {0}',
    'app.scriptDoRelatorio': 'Script do relatório (PascalScript)',
  },
  en: {
    'data.exFields': 'id, name, city',
    'data.exSample': '[{"id": 1, "name": "Ana"}]  or  id;name\n1;Ana',
    'tbl.tituloDoRelatorio': 'Report title',
    'tbl.cabecalhoDePagina': 'Page header',
    'tbl.cabecalhoDeColuna': 'Column header',
    'tbl.cabecalho': 'Header',
    'tbl.cabecalhoDeGrupo': 'Group header',
    'tbl.dadosMestre': 'Master data',
    'tbl.cabecalhoDeDetalhe': 'Detail header',
    'tbl.dadosDeDetalhe': 'Detail data',
    'tbl.rodapeDeDetalhe': 'Detail footer',
    'tbl.rodapeDeGrupo': 'Group footer',
    'tbl.rodape': 'Footer',
    'tbl.resumoDoRelatorio': 'Report summary',
    'tbl.rodapeDeColuna': 'Column footer',
    'tbl.rodapeDePagina': 'Page footer',
    'tbl.sobreposicao': 'Overlay',
    'tbl.bandaFilha': 'Child band',
    'tbl.texto': 'Text',
    'tbl.linha': 'Line',
    'tbl.forma': 'Shape',
    'tbl.imagem': 'Image',
    'tbl.caixaDeSelecao': 'Checkbox',
    'tbl.codigoDeBarras': 'Barcode',
    'tbl.textoDoSistema': 'System text',
    'tbl.gradiente': 'Gradient',
    'tbl.textoRico': 'Rich text',
    'tbl.tabelaCruzada': 'Cross table',
    'tbl.componente': 'Component',
    'tbl.esquerda': 'Left',
    'tbl.centro': 'Center',
    'tbl.direita': 'Right',
    'tbl.justificado': 'Justified',
    'tbl.topo': 'Top',
    'tbl.meio': 'Middle',
    'tbl.base': 'Bottom',
    'tbl.solida': 'Solid',
    'tbl.tracejada': 'Dashed',
    'tbl.pontilhada': 'Dotted',
    'tbl.tracoPonto': 'Dash-dot',
    'tbl.tracoPontoPonto': 'Dash-dot-dot',
    'tbl.dupla': 'Double',
    'tbl.esq': 'Left',
    'tbl.dir': 'Right',
    'tbl.retangulo': 'Rectangle',
    'tbl.retanguloArredondado': 'Rounded rectangle',
    'tbl.elipse': 'Ellipse',
    'tbl.triangulo': 'Triangle',
    'tbl.losango': 'Diamond',
    'tbl.visto': 'Check mark',
    'tbl.cruz': 'Cross',
    'tbl.cruzEmLinha': 'Line cross',
    'tbl.mais': 'Plus',
    'tbl.eliptico': 'Elliptic',
    'tbl.retangular': 'Rectangular',
    'tbl.verticalDoCentro': 'Vertical from center',
    'tbl.horizontalDoCentro': 'Horizontal from center',
    'tbl.botao': 'Button',
    'tbl.rotulo': 'Label',
    'tbl.campoDeTexto': 'Text field',
    'tbl.listaSuspensa': 'Dropdown list',
    'tbl.data': 'Date',
    'tbl.moldura': 'Frame',
    'tbl.botaoComGlifo': 'Glyph button',
    'tbl.botaoDeOpcao': 'Radio button',
    'tbl.lista': 'List box',
    'tbl.painel': 'Panel',
    'tbl.abas': 'Page control',
    'tbl.chanfro': 'Bevel',
    'tbl.botaoRapido': 'Speed button',
    'tbl.campoComMascara': 'Masked edit',
    'tbl.listaDeMarcacao': 'Check list box',
    'tbl.listaDoBanco': 'DB lookup combo',
    'tbl.numerico': 'Numeric',
    'tbl.numerico2Casas': 'Numeric, 2 decimals (%2.2n)',
    'tbl.numericoInteiro2': 'Numeric, integer (%2.0n)',
    'tbl.numericoGeralG': 'Numeric, general (%g)',
    'tbl.moeda': 'Currency',
    'tbl.moeda22m': 'Currency (%2.2m)',
    'tbl.percentual': 'Percent',
    'tbl.percentual22f': 'Percent (%2.2f%%)',
    'tbl.hora': 'Time',
    'tbl.booleano': 'Boolean',
    'tbl.naoSim': 'No / Yes',
    'tbl.agregados': 'Aggregates',
    'tbl.somaDaExpressao': 'Sum of the expression over the data band rows.',
    'tbl.mediaDaExpressao': 'Average of the expression.',
    'tbl.menorValorDa': 'Smallest value of the expression.',
    'tbl.maiorValorDa': 'Largest value of the expression.',
    'tbl.quantidadeDeLinhas': 'Number of rows in the data band.',
    'tbl.numeroDeCaracteres': 'Number of characters in the text.',
    'tbl.trechoDoTexto': 'Part of the text from a position (starts at 1).',
    'tbl.posicaoDaPrimeira': 'Position of the first occurrence of part in s (0 if not found).',
    'tbl.removeEspacosDo': 'Removes spaces from the start and end.',
    'tbl.converteParaMaiusculas': 'Converts to uppercase.',
    'tbl.converteParaMinusculas': 'Converts to lowercase.',
    'tbl.primeiraLetraDe': 'First letter of each word in uppercase.',
    'tbl.converteInteiroEm': 'Converts integer to text.',
    'tbl.converteNumeroReal': 'Converts real number to text.',
    'tbl.converteTextoEm': 'Converts text to integer.',
    'tbl.converteTextoEm2': 'Converts text to real number.',
    'tbl.formataNumeroCom': 'Formats a number with a mask.',
    'tbl.formataValoresCom': 'Formats values with Delphi specifiers.',
    'tbl.formataDataE': 'Formats date and time with a mask.',
    'tbl.aplicaUmaMascara': 'Applies an edit mask to the text.',
    'tbl.dataEHora': 'Date and time',
    'tbl.dataComoTexto': 'Date as text.',
    'tbl.horaComoTexto': 'Time as text.',
    'tbl.dataAtual': 'Current date.',
    'tbl.horaAtual': 'Current time.',
    'tbl.dataEHora2': 'Current date and time.',
    'tbl.diaDoMes': 'Day of the month.',
    'tbl.mes1A': 'Month (1 to 12).',
    'tbl.ano': 'Year.',
    'tbl.diaDaSemana': 'Day of the week (1 = Sunday).',
    'tbl.somaNMeses': 'Adds n months to the date.',
    'tbl.verdadeiroSeO': 'True if the year is a leap year.',
    'tbl.quantidadeDeDias': 'Number of days in the month.',
    'tbl.numeros': 'Numbers',
    'tbl.arredondaParaO': 'Rounds to the nearest integer.',
    'tbl.descartaAParte': 'Discards the decimal part.',
    'tbl.parteInteiraDo': 'Integer part of the number.',
    'tbl.parteFracionariaDo': 'Fractional part of the number.',
    'tbl.valorAbsoluto': 'Absolute value.',
    'tbl.raizQuadrada': 'Square root.',
    'tbl.outros': 'Other',
    'tbl.devolveASe': 'Returns a if the condition is true, otherwise b.',
    'tbl.caractereDoCodigo': 'Character with code n.',
    'tbl.codigoDoCaractere': 'Character code.',
    'tbl.verdadeiroSeO2': 'True if the text is a valid integer.',
    'tbl.verdadeiroSeO3': 'True if the text is a valid number.',
    'tbl.verdadeiroSeO4': 'True if the text is a valid date.',
    'ui.selecioneUmaBanda': 'Select a band before inserting an object.',
    'ui.selecioneUmaBanda2': 'Select a band before creating the child band.',
    'ui.controlesSoEntram': 'Controls only go on dialog pages.',
    'ui.crieUmaBanda': 'Create a band before pasting.',
    'ui.removerPagina': 'Remove page',
    'ui.novaPagina': 'New page',
    'ui.paginaDeRelatorio': 'Report page with the current page\'s size',
    'err.relatorio': 'Report',
    'ui.paginaDeDialogo': 'Dialog page (form)',
    'ui.dialogo': 'Dialog',
    'ui.alinhar': 'Align',
    'ui.alinhar2': 'Align: ',
    'ui.distribuirEIgualar': 'Distribute and match',
    'ui.distribuirHoriz': 'Distribute horiz.',
    'ui.espacoHorizontalIgual': 'Equal horizontal spacing (3 or more)',
    'ui.distribuirVert': 'Distribute vert.',
    'ui.espacoVerticalIgual': 'Equal vertical spacing (3 or more)',
    'ui.mesmaLargura': 'Same width',
    'ui.larguraDoPrimeiro': 'Width of the first selected',
    'ui.mesmaAltura': 'Same height',
    'ui.alturaDoPrimeiro': 'Height of the first selected',
    'ui.ordem': 'Order',
    'ui.trazerPFrente': 'Bring to front',
    'ui.ultimaPosicaoNa': 'Last position in the band (drawn on top)',
    'ui.enviarPTras': 'Send to back',
    'ui.primeiraPosicaoNa': 'First position in the band (drawn underneath)',
    'ui.semPagina': '(no page)',
    'ui.coluna': 'Column',
    'ui.total': 'Total',
    'tbl.valor': 'Value',
    'ui.alturaDaBanda': 'Band height',
    'ui.controles': 'Controls',
    'ui.recursosExternos': 'External resources',
    'ui.semRecursosExternos': 'No resources in ~/.config/open-fast-report/local/',
    'ui.arrasteParaO': 'Drag onto the form or click to insert',
    'ui.arrasteParaUma': 'Drag onto a band or click to insert in the selected band',
    'ui.criaUmaBanda': 'Creates a child band linked to the selected band',
    'ui.arrasteParaUma2': 'Drag onto a band',
    'ui.semCampos': 'No fields',
    'ui.nenhumDataset': 'No dataset',
    'ui.objetos': 'Objects',
    'ui.adicionarBanda': 'Add band',
    'ui.campos': 'Fields',
    'props.editorDeExpressao': 'Expression editor',
    'props.variaveis': 'Variables',
    'props.funcoes': 'Functions',
    'props.aplicar': 'Apply',
    'props.cancelar': 'Cancel',
    'err.nome': 'Name',
    'props.semCor': 'No color',
    'ui.largura': 'Width',
    'props.cor': 'Color',
    'props.estilo': 'Style',
    'props.borda': 'Border',
    'props.todas': 'All',
    'props.nenhuma': 'None',
    'tbl.campo': 'Field',
    'props.personalizado': 'Custom',
    'props.formato': 'Format',
    'err.tipo': 'Type',
    'props.mascara': 'Mask',
    'props.destaque': 'Highlight',
    'props.destaqueCondicional': 'Conditional highlight',
    'props.condicao': 'Condition',
    'props.corDaFonte': 'Font color',
    'props.fundo': 'Background',
    'props.negrito': 'Bold',
    'props.evento': 'Event',
    'props.abreAAba': 'Opens the Code tab at the procedure; creates it if missing',
    'props.ir': 'Go',
    'props.criar': 'Create',
    'props.removerEvento': 'Remove event',
    'props.eventos': 'Events',
    'props.adicionarEvento': 'Add event',
    'props.atributosFrExtras': 'Extra FR attributes ({0})',
    'ui.guiaDica': 'Drag to move; drop on the ruler to remove',
    'fmt.texto': 'Text', 'fmt.moldura': 'Frame', 'fmt.tamanho': 'Font size', 'fmt.negrito': 'Bold', 'fmt.italico': 'Italic', 'fmt.sublinhado': 'Underline', 'fmt.corFonte': 'Font color',
    'fmt.esq': 'Left', 'fmt.cen': 'Center', 'fmt.dir': 'Right', 'fmt.just': 'Justify', 'fmt.topo': 'Top', 'fmt.meio': 'Middle', 'fmt.base': 'Bottom',
    'fmt.bCima': 'Top edge', 'fmt.bBaixo': 'Bottom edge', 'fmt.bEsq': 'Left edge', 'fmt.bDir': 'Right edge', 'fmt.bTodas': 'All', 'fmt.bNenhuma': 'None', 'fmt.corBorda': 'Border color', 'fmt.sombra': 'Shadow', 'fmt.preench': 'Fill', 'fmt.semPreench': 'No fill',
    'conn.assistente': 'Connection wizard…', 'conn.servidor': 'Server', 'conn.porta': 'Port', 'conn.usuario': 'User', 'conn.senha': 'Password', 'conn.testar': 'Test', 'conn.testando': 'Testing…', 'conn.ok': 'Connection OK', 'conn.aplicar': 'Apply',
    'props.atributo': 'Attribute',
    'props.removerAtributo': 'Remove attribute',
    'props.adicionarAtributo': 'Add attribute',
    'props.aImagemPrecisa': 'The image must be PNG, JPEG, GIF or BMP.',
    'props.carregarPng': 'Load image',
    'props.limpar': 'Clear',
    'props.pngEmbutido0': 'Embedded image, {0} KB',
    'props.nenhumaImagem': 'No image',
    'props.textoAvancado': 'Advanced text',
    'props.rotacao': 'Rotation',
    'props.entrelinha': 'Line spacing',
    'props.espLetras': 'Letter spacing',
    'props.espParagr': 'Paragraph spacing',
    'props.margemX': 'Margin X',
    'props.margemY': 'Margin Y',
    'props.sombra': 'Shadow',
    'props.visivel': 'Visible',
    'props.larguraAutomatica': 'Auto width',
    'props.ocultarZeros': 'Hide zeros',
    'props.suprimirRepetidos': 'Suppress repeated',
    'props.cortar': 'Clip',
    'props.nenhumStyle': 'No styles.',
    'props.gerenciarEstilos': 'Manage styles',
    'props.herdaDe': 'Inherits from {0}',
    'props.herdado': 'Inherited from the parent report',
    'props.adicionarStyle': 'Add style',
    'props.removerStyle': 'Remove style',
    'props.fonte': 'Font',
    'props.tamanho': 'Size',
    'props.italico': 'Italic',
    'props.sublinhado': 'Underline',
    'props.tachado': 'Strikethrough',
    'props.preenchimento': 'Fill',
    'props.paginaMm': 'Page (mm)',
    'props.papel': 'Paper',
    'props.orientacao': 'Orientation',
    'props.retrato': 'Portrait',
    'props.paisagem': 'Landscape',
    'ui.altura': 'Height',
    'props.margemEsq': 'Left margin',
    'props.margemDir': 'Right margin',
    'props.margemSup': 'Top margin',
    'props.margemInf': 'Bottom margin',
    'props.colunas': 'Columns',
    'props.largColuna': 'Column width',
    'props.impressao': 'Printing',
    'props.sobreAPagina': 'Over the previous page',
    'props.tituloAntesDo': 'Title before header',
    'props.espelharMargens': 'Mirror margins',
    'props.descricao': 'Description',
    'props.autor': 'Author',
    'props.controle0': 'Control: {0}',
    'props.classe': 'Class',
    'props.legenda': 'Caption',
    'props.resultado': 'Modal result',
    'tbl.subrelatorio': 'Subreport',
    'ui.nenhum': 'None',
    'props.itens': 'Items',
    'props.novaAba': 'New tab',
    'props.marcada': 'Checked',
    'props.removerControle': 'Remove control',
    'props.paginaDeDialogo': 'Dialog page (px)',
    'props.arrasteUmControle': 'Drag a control onto the form or click to insert.',
    'props.0ObjetosSelecionados': '{0} objects selected',
    'props.removerObjetos': 'Remove objects',
    'props.objeto0': 'Object {0}',
    'props.alinhamento': 'Alignment',
    'props.quebraDeLinha': 'Word wrap',
    'props.esticarAltura': 'Stretch height',
    'props.esticar': 'Stretch',
    'props.manterProporcao': 'Keep aspect ratio',
    'props.centralizar': 'Center',
    'props.arquivo': 'File',
    'props.expressao': 'Expression',
    'props.conteudo': 'Content',
    'props.mostrarTexto': 'Show text',
    'tbl.traco': 'Stroke',
    'props.corInicial': 'Start color',
    'props.corFinal': 'End color',
    'props.textoPuroTambem': 'Plain text works too; FastReport receives RTF.',
    'props.componentePreservadoCo': 'Component preserved as it came from the file.',
    'err.pagina': 'Page',
    'props.linhas': 'Rows',
    'props.celulas': 'Cells',
    'props.umCampoPor': 'One field per line.',
    'props.setaNoInicio': 'Arrow at start',
    'props.setaNoFim': 'Arrow at end',
    'props.removerObjeto': 'Remove object',
    'props.banda0': 'Band {0}',
    'props.colunasELinhas': 'Columns and rows',
    'ui.espaco': 'Gap',
    'props.noDeLinhas': 'Row count',
    'props.filtro': 'Filter',
    'props.permitirQuebra': 'Allow break',
    'props.manterJunto': 'Keep together',
    'props.manterCabecalho': 'Keep header',
    'props.repetirEmNova': 'Repeat on new page',
    'props.naPrimeiraPagina': 'On first page',
    'props.naUltimaPagina': 'On last page',
    'props.removerBanda': 'Remove band',
    'props.selecioneUmaBanda': 'Select a band or an object to edit its properties.',
    'ui.adicionar': 'Add',
    'ui.remover': 'Remove',
    'data.removerODataset': 'Remove dataset {0}?',
    'data.consultando': 'Querying...',
    'data.0CampoS': '{0} field(s) detected.',
    'data.falhaAoDetectar': 'Failed to detect fields: {0}',
    'data.adicioneUmDataset': 'Add a dataset to get started.',
    'data.conexoesVariaveis': 'Connections and variables',
    'data.detectarCampos': 'Detect fields',
    'data.padraoPeloTipo': 'default by type',
    'data.conexao': 'Connection',
    'data.mestre': 'Master',
    'data.montarSql': 'Build SQL',
    'data.parametros': 'Parameters',
    'data.useNomeNo': 'Use :name in the SQL. The expression links the parameter to the master, e.g. <Master."ID">.',
    'tbl.expressao': 'expression',
    'data.removerParametro': 'Remove parameter',
    'data.adicionarParametro': 'Add parameter',
    'data.sincronizarParams': 'Sync params',
    'data.conexoes': 'Connections',
    'data.adoStringDe': 'ADO: connection string; IBX/FIB: database path; DBX: ConnectionName. Parameters: one item per line.',
    'data.banco': 'Database',
    'data.pedirLogin': 'Ask for login',
    'data.removerConexao': 'Remove connection',
    'data.adicionarConexao': 'Add connection',
    'data.informeATabela': 'Enter the table.',
    'data.idNomeVazio': 'id, name (empty = *)',
    'tbl.tabela': 'Table',
    'data.condicoesWhere': 'Conditions (WHERE)',
    'data.valorParamOu': 'value, :param or 1, 2, 3 for IN',
    'data.adicionarCondicao': 'Add condition',
    'data.ordenacaoOrderBy': 'Ordering (ORDER BY)',
    'data.adicionarOrdenacao': 'Add ordering',
    'data.gerarSql': 'Generate SQL',
    'data.variaveisDoRelatorio': 'Report variables',
    'data.oValorE': 'The value is an FR3 expression; text goes in single quotes, e.g. \'abc\'. Use it in text as [Name].',
    'data.removerVariavel': 'Remove variable',
    'data.adicionarVariavel': 'Add variable',
    'data.dadosDeExemplo': 'Sample data',
    'data.testarNoBanco': 'Test on the database',
    'data.testeAjuda': 'Runs the SQL on the dataset connection with the values below (empty = null). Values are not saved to the .fr3.',
    'data.executar': 'Run',
    'data.executando': 'Running…',
    'data.usarComoExemplo': 'Use as sample',
    'data.0LinhasEmMs': '{0} rows in {1} ms',
    'data.limitadoA': '(limited to {0})',
    'data.exemploAtualizado': 'Sample updated: {0} rows.',
    'data.escolhaConexao': 'Choose the dataset connection',
    'data.semBackend': 'Database query unavailable: open it from the application, not the browser.',
    'data.semParams': 'No parameters.',
    'app.dadosDoBanco': 'Database data',
    'app.recarregar': 'Reload',
    'app.carregandoDados': 'Loading data…',
    'app.linhaDoScript': 'line {0}',
    'app.relatorioInteiro': 'Whole report',
    'app.canceladoNoDialogo': 'Cancelled in the dialog',
    'app.erroNoScript': 'Script: {0}',
    'app.erroNoEvento': '{0}: {1}',
    'app.erroNaExpressao': '[{0}]: {1}',
    'app.scriptSemProc': 'Event bound to {0}, which is not in the script',
    'app.scriptSemFuncao': '{0} does not exist in the preview; returned empty',
    'app.scriptPulou': 'statement skipped in the preview (the script calls functions missing here): {0}',
    'app.scriptSemValor': '<{0}> has no value in the preview',
    'app.scriptMensagem': 'Message: {0}',
    'app.erroDoDataset': '{0}: {1}',
    'data.soParaA': 'Preview only: JSON (list of objects) or CSV with a header. Not saved to the .fr3.',
    'data.0Linhas': '{0} rows',
    'data.informeOsCampos': 'Enter the dataset fields before generating the sample.',
    'data.gerarExemplo': 'Generate sample',
    'app.pagina0De': 'Page {0} of {1}',
    'app.semPaginas': 'No pages',
    'app.semDadosDe': 'No sample data in: {0} (Data tab).',
    'app.agruparPor': 'Group by',
    'tbl.titulo': 'Title',
    'app.crieUmDataset': 'Create a dataset in the Data tab before using the wizard.',
    'app.oDatasetNao': 'The dataset has no fields. Fill in the fields in the Data tab.',
    'app.subir': 'Move up',
    'app.descer': 'Move down',
    'app.semGrupo': '(no group)',
    'app.listaEmColunas': 'Column list',
    'app.formulario': 'Form',
    'app.novoRelatorio0': 'New report: {0}/{1} {2}',
    'app.voltar': 'Back',
    'app.avancar': 'Next',
    'app.informeUmNome': 'Enter a valid procedure name (letters, numbers and _).',
    'app.falhaAoContatar': 'Failed to contact the server: {0}',
    'app.importacaoRecusada0': 'Import refused: {0}',
    'app.naoFoiPossivel': 'Could not open {0}: {1}',
    'app.exportacaoRecusada0': 'Export refused: {0}',
    'ui.removerABanda': 'Remove band {0} and its {1} object(s)?',
    'ui.removerAPagina': 'Remove page {0} and its {1}?',
    'ui.0ControleS': '{0} control(s)',
    'ui.0BandaS': '{0} band(s)',
    'ui.subreport0': 'Subreport → {0}',
    'err.oArquivoNao': 'The file is not a valid report.',
    'err.tipoDeControle': 'Invalid control type: {0}',
    'err.tipoDeBanda': 'Invalid band type: {0}',
    'err.jsonInvalido0': 'Invalid JSON: {0}',
    'err.cadaItemDo': 'Each JSON item must be an object.',
    'err.oCabecalhoDo': 'The CSV header has an unnamed column.',
    'err.datasetNaoEncontrado': 'Dataset not found: {0}',
    'app.desfazerCtrlZ': 'Undo (Ctrl+Z)',
    'app.desfazer': 'Undo',
    'app.refazerCtrlY': 'Redo (Ctrl+Y)',
    'app.refazer': 'Redo',
    'app.novoZerado': 'New blank',
    'app.novoPadrao': 'New from template',
    'app.assistenteDeNovo': 'New report wizard',
    'app.novoRelatorio': 'New report',
    'app.abrir': 'Open…',
    'app.salvar': 'Save',
    'app.salvarComo': 'Save as…',
    'app.semTitulo': 'untitled',
    'app.descartarAlteracoes': '{0} has unsaved changes. Discard them?',
    'app.sairSemSalvar': '{0} has unsaved changes. Quit without saving?',
    'app.recuperarRascunho': 'There is an unsaved draft of {0} ({1}). Recover it?',
    'app.fechar': 'Close',
    'app.arquivo': 'File',
    'app.idioma': 'Language',
    'app.ferramentas': 'Tools',
    'app.propriedades': 'Properties',
    'app.reguas': 'Rulers',
    'app.exibir': 'View',
    'app.paineisDica': 'Show or hide (Ctrl+\\ toggles both panels)',
    'app.design': 'Design',
    'tbl.dados': 'Data',
    'data.previa': 'Preview',
    'tbl.codigo': 'Code',
    'ui.zoom': 'Zoom',
    'app.anterior': 'Previous',
    'app.proxima': 'Next',
    'pv.painel': 'Panel',
    'pv.buscar': 'Find',
    'pv.proximo': 'Next match',
    'pv.imprimir': 'Print',
    'pv.exportar': 'Export…',
    'pv.miniaturas': 'Pages',
    'pv.estrutura': 'Outline',
    'pv.naoEncontrado': 'Not found: {0}',
    'pv.erro': 'Print or export failed: {0}',
    'app.scriptDoRelatorio': 'Report script (PascalScript)',
  },
};
let LANG = 'pt';
function t(key, ...args) {
  const s = (I18N[LANG] && I18N[LANG][key] != null) ? I18N[LANG][key] : (I18N.pt[key] != null ? I18N.pt[key] : key);
  return s.replace(/\{(\d+)\}/g, (m, i) => (args[+i] == null ? m : args[+i]));
}
const tx = t;
// tabelas de rótulos que o código guarda prontas: reescritas no lugar a cada troca de idioma
const TR_TABLES = [BAND_LABEL, OBJ_LABEL, CONTROL_LABEL, PALETTE_LABEL, ALIGNS, VALIGNS, BORDER_STYLES, BORDER_SIDES, SHAPES, CHECK_STYLES, GRADIENTS, FORMAT_PRESETS, FR3_FUNCS];
const TR_SNAP = JSON.parse(JSON.stringify(TR_TABLES));
const TR_KEY = {};
Object.keys(I18N.pt).forEach(k => { TR_KEY[I18N.pt[k]] = k; });
function retranslate() {
  const walk = (live, snap) => {
    Object.keys(snap).forEach(k => {
      if (typeof snap[k] === 'string') { if (TR_KEY[snap[k]]) live[k] = t(TR_KEY[snap[k]]); } else if (snap[k] && typeof snap[k] === 'object') walk(live[k], snap[k]);
    });
  };
  TR_TABLES.forEach((tb, i) => walk(tb, TR_SNAP[i]));
}
function setLang(l) {
  LANG = I18N[l] ? l : 'pt';
  retranslate();
}

if (typeof module !== 'undefined') {
  module.exports = { buildConn, DB_TYPES, guidesOf, setGuides, snapGuide, I18N, t, setLang, OBJ_KINDS_ALL, CONTROL_KINDS_ALL, RAW_BAND, ctlAll, ctlFind, rawClass, EXTRA_KEYS, dropExtra, propSnap, dropChanged, gradientCss, rtfText, paperPreset, setOrientation, setPaper, PAPERS, GRADIENTS, OBJ_KINDS, newPage, alignObjs, distributeObjs, sameSize, zOrder, pasteObjs, allNames, sqlParams, buildSql, masterCandidates, ZOOMS, newDefaultReport, newBlankReport, normalizeReport, serialize, makeObject, makeBand, insertBand, uniqueName, snap, contentWidth, exprField, exprVar, exprFunc, exprCaret, FR3_FUNCS, FORMAT_PRESETS, BAND_ORDER, SINGLE_BANDS, CONTROL_KINDS, CONTROL_EVENTS, DIALOG_EVENTS, DEFAULT_SCRIPT, newDialogPage, procIndex, makeControl, placeControl, resizeControl, insertProcedure, highlightPas, parseSample, sampleText, genSample, fieldKind, formatValue, detailRows, runReport, wizardPage, memo, runFull, makeRuntime, prepRun, runDialog, bgrHex, hexBgr, xval, REPORT_EVENTS, BAND_EVENTS, PAGE_EVENTS, EVENT_NAMES };
}

// ---------- interface ----------
if (typeof document !== 'undefined') {
  let report;
  let sel = { band: null, obj: null, objs: [], ctl: null };
  let tab = 'design';
  let dsIndex = 0;
  let editing = null;
  let dragData = null;
  let areaEls = [];
  const objNode = new Map(), ctlNode = new Map(), tabSel = new Map();
  let pg = 0;
  let zoom = 1;
  let styleIdx = 0;
  let clip = null;
  let hist = { stack: [], i: -1 };
  let histTimer = null;
  // arquivo atual: caminho do .fr3 (só no app; null = nunca salvo) e a foto gravada nele
  let caminho = null, salvo = null, rascTimer = null, rascOn = false;
  const DESKTOP = !!window.__ofrTake;
  let pending = false;
  let typing = false;

  const $ = id => document.getElementById(id);

  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const k in props || {}) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k.startsWith('data-')) e.setAttribute(k, v);
      else if (k in e && k !== 'list') e[k] = v;
      else e.setAttribute(k, v);
    }
    kids.flat().forEach(c => { if (c != null && c !== false) e.append(c); });
    return e;
  }

  const curPage = () => report.pages[pg];
  // objetos Raw soltos na página (fora das bandas) ficam numa banda virtual só para a seleção
  const rawBand = () => ({ name: RAW_BAND, kind: 'Raw', virtual: true, height: 0, objects: curPage().rawObjects || [] });
  const findBand = n => (n === RAW_BAND ? (curPage().rawObjects ? rawBand() : null) : curPage().bands.find(b => b.name === n));
  const selBand = () => (sel.band ? findBand(sel.band) : null);
  const selBandReal = () => { const b = selBand(); return b && !b.virtual ? b : null; };
  const selObj = () => {
    const b = selBand();
    return b && sel.obj ? b.objects.find(o => o.name === sel.obj) : null;
  };
  const selCtl = () => {
    const f = curPage().kind === 'Dialog' && sel.ctl ? ctlFind(curPage(), sel.ctl) : null;
    return f ? f.c : null;
  };
  const bandOf = o => curPage().bands.find(b => b.objects.includes(o)) || ((curPage().rawObjects || []).includes(o) ? rawBand() : undefined);
  const isSel = o => sel.objs.includes(o);
  // y da banda no relatório (soma das alturas anteriores): referência das guias horizontais
  const bandTop = b => { let y = 0; for (const x of curPage().bands) { if (x === b) break; y += x.height; } return y; };
  const selObjs = () => sel.objs.filter(o => bandOf(o));
  // seleção simples; sel.objs guarda as referências (a última é a principal: sel.obj)
  function setSel(band, obj) {
    const b = band ? findBand(band) : null;
    const o = b && obj ? b.objects.find(x => x.name === obj) : null;
    sel = { band, obj: o ? obj : null, objs: o ? [o] : [], ctl: null };
  }
  function setSelMany(objs) {
    const last = objs[objs.length - 1];
    sel = last ? { band: bandOf(last).name, obj: last.name, objs, ctl: null } : { band: sel.band, obj: null, objs: [], ctl: null };
  }

  // ----- histórico (desfazer/refazer): pilha de snapshots de serialize(report) -----
  function updateHist() {
    $('btn-undo').disabled = hist.i <= 0 && !pending;
    $('btn-redo').disabled = hist.i >= hist.stack.length - 1;
    estadoArquivo();
  }
  const nomeAtual = () => (caminho ? caminho.split(/[\\/]/).pop() : report.name || t('app.semTitulo'));
  const sujo = () => { flushSnap(); return hist.stack[hist.i] !== salvo; };
  function marcaSalvo(c) {
    caminho = c;
    salvo = hist.stack[hist.i];
    estadoArquivo();
  }
  // título da janela com • enquanto há alteração; o rascunho é gravado 2 s depois da última
  function estadoArquivo() {
    const s = hist.stack[hist.i] !== salvo;
    document.title = (s ? '• ' : '') + nomeAtual() + ' — Open Fast Report';
    if (!DESKTOP || !rascOn) return;
    clearTimeout(rascTimer);
    rascTimer = setTimeout(() => {
      const body = s ? JSON.stringify({ caminho, quando: Date.now(), relatorio: hist.stack[hist.i] }) : '';
      fetch('/api/rascunho?op=' + (s ? 'gravar' : 'apagar'), { method: 'POST', body }).catch(() => {});
    }, s ? 2000 : 0);
  }
  function resetHist() {
    clearTimeout(histTimer);
    pending = false;
    hist = { stack: [serialize(report)], i: 0 };
    updateHist();
  }
  function flushSnap() {
    clearTimeout(histTimer);
    if (!pending) return;
    pending = false;
    const snap = serialize(report);
    if (hist.stack[hist.i] !== snap) {
      hist.stack.length = hist.i + 1;
      hist.stack.push(snap);
      if (hist.stack.length > 100) hist.stack.shift();
      hist.i = hist.stack.length - 1;
    }
    updateHist();
  }
  // edição em campo de texto (typing) agrupa num snapshot só, depois de uma pausa ou no 'change'
  // itens cujas props o painel edita; a foto anterior diz qual prop mudou e o extra homônimo sai
  const extraSnap = new WeakMap();
  const extraItems = () => (curPage() ? [report, curPage(), selBandReal(), selObj(), selCtl(), report.datasets[dsIndex]] : [report]).concat(report.connections).filter(Boolean);
  function trackExtra() { extraItems().forEach(it => extraSnap.set(it, propSnap(it))); }
  function syncExtra() { extraItems().forEach(it => extraSnap.set(it, dropChanged(it, extraSnap.get(it)))); }
  function changed() {
    syncExtra();
    pending = true;
    if (typing) { clearTimeout(histTimer); histTimer = setTimeout(flushSnap, 600); updateHist(); } else flushSnap();
  }
  function changedSoft() {
    typing = true;
    changed();
    typing = false;
  }
  function restore(i) {
    const keep = { page: curPage().name, band: sel.band, objs: sel.objs.map(o => o.name), ctl: sel.ctl };
    hist.i = i;
    report = normalizeReport(JSON.parse(hist.stack[i]));
    const k = report.pages.findIndex(p => p.name === keep.page);
    pg = k >= 0 ? k : Math.min(pg, report.pages.length - 1);
    const objs = [];
    curPage().bands.map(b => b.objects).concat([curPage().rawObjects || []]).forEach(a => a.forEach(o => { if (keep.objs.includes(o.name)) objs.push(o); }));
    setSelMany(objs);
    if (!objs.length) sel.band = findBand(keep.band) ? keep.band : null;
    if (keep.ctl && ctlFind(curPage(), keep.ctl)) sel.ctl = keep.ctl;
    editing = null;
    dsIndex = Math.max(0, Math.min(dsIndex, report.datasets.length - 1));
    renderAll();
    updateHist();
  }
  function undo() {
    flushSnap();
    if (hist.i > 0) restore(hist.i - 1);
  }
  function redo() {
    flushSnap();
    if (hist.i < hist.stack.length - 1) restore(hist.i + 1);
  }

  function showAviso(msg) {
    $('aviso-text').textContent = msg;
    $('aviso').hidden = false;
  }
  const hideAviso = () => { $('aviso').hidden = true; };

  function download(blob, filename) {
    const a = h('a', { href: URL.createObjectURL(blob), download: filename });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function track(onMove, onUp) {
    const mv = e => onMove(e);
    const up = e => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      onUp(e);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  }

  // ----- seleção e criação -----
  function select(band, obj) {
    const diff = sel.band !== band || sel.obj !== obj || sel.objs.length !== (obj ? 1 : 0) || !!sel.ctl;
    setSel(band, obj);
    if (diff) { renderLeft(); renderCanvas(); renderProps(); }
  }

  function addObject(band, kind, left, top, text) {
    const o = makeObject(report, kind, left, top, text);
    band.objects.push(o);
    setSel(band.name, o.name);
    changed();
    renderCanvas();
    renderProps();
  }

  function addObjectToSelected(kind, text) {
    const b = selBandReal();
    if (!b) { showAviso(t('ui.selecioneUmaBanda')); return; }
    hideAviso();
    addObject(b, kind, 0, 0, text);
  }

  function addBand(kind) {
    const b = makeBand(report, kind);
    insertBand(report, b, curPage());
    setSel(b.name, null);
    changed();
    renderLeft();
    renderCanvas();
    renderProps();
  }

  function addChild() {
    const parent = selBandReal();
    if (!parent) { showAviso(t('ui.selecioneUmaBanda2')); return; }
    hideAviso();
    const c = makeBand(report, 'Child');
    insertBand(report, c, curPage());
    parent.child = c.name;
    setSel(c.name, null);
    changed();
    renderLeft();
    renderCanvas();
    renderProps();
  }

  function removeBand(b) {
    if (b.objects.length && !confirm(t(t('ui.removerABanda'), b.name, b.objects.length))) return;
    curPage().bands.splice(curPage().bands.indexOf(b), 1);
    curPage().bands.forEach(x => { if (x.child === b.name) x.child = null; });
    setSel(null, null);
    changed();
    renderLeft();
    renderCanvas();
    renderProps();
  }

  function removeObject(b, o) {
    setSel(b.name, o.name);
    removeSelected();
  }

  function removeSelected() {
    const cc = selCtl();
    if (cc) { removeControl(cc); return; }
    const objs = selObjs();
    if (!objs.length) return;
    const band = sel.band;
    objs.forEach(o => { const b = bandOf(o); b.objects.splice(b.objects.indexOf(o), 1); });
    setSel(band === RAW_BAND ? null : band, null);
    changed();
    renderCanvas();
    renderProps();
  }

  // ----- controles de diálogo -----
  function addControl(kind, left, top, parent) {
    const p = curPage();
    if (p.kind !== 'Dialog') { showAviso(t('ui.controlesSoEntram')); return null; }
    hideAviso();
    const n = 8 + (ctlAll(p.controls).length % 8) * 16;
    const c = makeControl(report, kind, 0, 0);
    placeControl(c, parent || p, left == null ? n : left, top == null ? n : top);
    if (parent) (parent.children || (parent.children = [])).push(c); else p.controls.push(c);
    setSel(null, null);
    sel.ctl = c.name;
    changed();
    renderCanvas();
    renderProps();
    return c;
  }

  function removeControl(c) {
    const f = ctlFind(curPage(), c.name);
    f.list.splice(f.list.indexOf(c), 1);
    if (f.parent && !f.list.length) delete f.parent.children;
    setSel(null, null);
    changed();
    renderCanvas();
    renderProps();
  }

  function selectCtl(name) {
    if (sel.ctl === name) return;
    setSel(null, null);
    sel.ctl = name;
    renderCanvas();
    renderProps();
  }

  function startMoveCtl(ev, c) {
    selectCtl(c.name);
    const p = ctlFind(curPage(), c.name).parent || curPage(), s = { x: ev.clientX, y: ev.clientY, l: c.left, t: c.top };
    let moved = false;
    track(e => {
      const dx = (e.clientX - s.x) / zoom, dy = (e.clientY - s.y) / zoom;
      if (!moved && Math.hypot(dx, dy) * zoom < 3) return;
      moved = true;
      placeControl(c, p, s.l + dx, s.t + dy);
      const el = ctlNode.get(c);
      if (el) { el.style.left = c.left + 'px'; el.style.top = c.top + 'px'; }
    }, () => { if (moved) { changed(); renderCanvas(); renderProps(); } });
  }

  function startResizeCtl(ev, c, hnd) {
    selectCtl(c.name);
    const p = ctlFind(curPage(), c.name).parent || curPage(), s = { x: ev.clientX, y: ev.clientY, l: c.left, t: c.top, r: c.left + c.width, b: c.top + c.height };
    track(e => {
      resizeControl(c, p, hnd, s, (e.clientX - s.x) / zoom, (e.clientY - s.y) / zoom);
      const el = ctlNode.get(c);
      if (el) Object.assign(el.style, { left: c.left + 'px', top: c.top + 'px', width: c.width + 'px', height: c.height + 'px' }); else renderCanvas();
    }, () => { changed(); renderCanvas(); renderProps(); });
  }

  // ----- clipboard interno -----
  function copySel() {
    const objs = selObjs();
    if (!objs.length) return false;
    clip = { n: 1, items: objs.map(o => ({ band: bandOf(o).name, obj: JSON.parse(JSON.stringify(o)) })) };
    return true;
  }
  function cutSel() {
    if (copySel()) removeSelected();
  }
  function afterPaste(made) {
    setSelMany(made);
    changed();
    renderCanvas();
    renderProps();
  }
  function pasteSel() {
    if (!clip) return;
    const target = selBandReal() || findBand(clip.items[0].band) || curPage().bands[0];
    if (!target) { showAviso(t('ui.crieUmaBanda')); return; }
    hideAviso();
    afterPaste(pasteObjs(report, target, clip.items.map(i => i.obj), 8 * clip.n));
    clip.n++;
  }
  function duplicateSel() {
    const objs = selObjs();
    const made = [];
    curPage().bands.concat(curPage().rawObjects ? [rawBand()] : []).forEach(b => {
      const mine = objs.filter(o => b.objects.includes(o));
      if (mine.length) made.push(...pasteObjs(report, b, mine, 8));
    });
    if (made.length) afterPaste(made);
  }
  function toggleSel(o) {
    setSelMany(isSel(o) ? sel.objs.filter(x => x !== o) : sel.objs.concat(o));
    renderLeft();
    renderCanvas();
    renderProps();
  }

  // ----- páginas -----
  function switchPage(i, band, obj, ctl) {
    pg = i;
    editing = null;
    setSel(band || null, obj || null);
    if (ctl) sel.ctl = ctl;
    renderPageBar();
    renderLeft();
    renderCanvas();
    renderProps();
  }
  function addPage(kind) {
    report.pages.push(kind === 'Dialog' ? newDialogPage(report) : newPage(report, curPage()));
    changed();
    switchPage(report.pages.length - 1);
  }
  function removePage(i) {
    if (report.pages.length < 2) return;
    const p = report.pages[i];
    if (!confirm(t(t('ui.removerAPagina'), p.name, p.kind === 'Dialog' ? t(t('ui.0ControleS'), ctlAll(p.controls).length) : t(t('ui.0BandaS'), p.bands.length)))) return;
    report.pages.splice(i, 1);
    report.pages.forEach(pp => pp.bands.forEach(bb => bb.objects.forEach(oo => { if (oo.page === p.name) oo.page = null; })));
    changed();
    switchPage(Math.min(i, report.pages.length - 1));
  }
  function renderPageBar() {
    const box = $('page-tabs');
    box.textContent = '';
    report.pages.forEach((p, i) => box.append(h('div', { class: 'ptab' + (i === pg ? ' selected' : '') },
      h('button', { type: 'button', class: 'ptab-name', onclick: () => (i === pg ? select(null, null) : switchPage(i)) }, p.name),
      report.pages.length > 1 ? h('button', { type: 'button', class: 'ptab-x', title: t('ui.removerPagina'), onclick: () => removePage(i) }, '\u00d7') : null)));
    box.append(h('details', { class: 'menu ptab-new' }, h('summary', { title: t('ui.novaPagina') }, '+'),
      h('div', { class: 'menu-list left' },
        h('button', { type: 'button', title: t('ui.paginaDeRelatorio'), onclick: () => addPage('Report') }, t('err.relatorio')),
        h('button', { type: 'button', title: t('ui.paginaDeDialogo'), onclick: () => addPage('Dialog') }, t('ui.dialogo')))));
  }

  // ----- alinhamento e ordem -----
  const ALIGN_BTNS = [['left', t('tbl.esquerda')], ['center', t('tbl.centro')], ['right', t('tbl.direita')], ['top', t('tbl.topo')], ['middle', t('tbl.meio')], ['bottom', t('tbl.base')]];
  function objsAct(fn) {
    fn(selObjs());
    changed();
    renderCanvas();
    renderProps();
  }
  function orderAct(front) {
    const os = selObjs();
    objsAct(() => curPage().bands.forEach(b => {
      const mine = os.filter(o => b.objects.includes(o));
      if (mine.length) zOrder(b.objects, mine, front);
    }));
  }
  function alignBar() {
    const n = selObjs().length;
    const btn = (label, fn, off, title) => h('button', { type: 'button', title, disabled: off, onclick: fn }, label);
    const out = [];
    if (n >= 2) {
      out.push(
        grp(t('ui.alinhar')),
        h('div', { class: 'btn-grid' }, ALIGN_BTNS.map(a => btn(a[1], () => objsAct(os => alignObjs(os, a[0])), false, t('ui.alinhar2') + a[1].toLowerCase()))),
        grp(t('ui.distribuirEIgualar')),
        h('div', { class: 'btn-grid two' },
          btn(t('ui.distribuirHoriz'), () => objsAct(os => distributeObjs(os, 'h')), n < 3, t('ui.espacoHorizontalIgual')),
          btn(t('ui.distribuirVert'), () => objsAct(os => distributeObjs(os, 'v')), n < 3, t('ui.espacoVerticalIgual')),
          btn(t('ui.mesmaLargura'), () => objsAct(os => sameSize(os, 'width')), false, t('ui.larguraDoPrimeiro')),
          btn(t('ui.mesmaAltura'), () => objsAct(os => sameSize(os, 'height')), false, t('ui.alturaDoPrimeiro'))));
    }
    out.push(grp(t('ui.ordem')), h('div', { class: 'btn-grid two' },
      btn(t('ui.trazerPFrente'), () => orderAct(true), false, t('ui.ultimaPosicaoNa')),
      btn(t('ui.enviarPTras'), () => orderAct(false), false, t('ui.primeiraPosicaoNa'))));
    return out;
  }

  // ----- zoom e réguas -----
  // at = ponto da tela que fica parado; sem ele, o centro da área visível
  function setZoom(z, at) {
    if (!(z > 0) || z === zoom) return;
    const cv = $('canvas'), cr = cv.getBoundingClientRect(), pr = $('page').getBoundingClientRect();
    const px = at ? at.x : cr.left + cv.clientWidth / 2, py = at ? at.y : cr.top + cv.clientHeight / 2;
    const ux = (px - pr.left) / zoom, uy = (py - pr.top) / zoom;
    zoom = z;
    $('zoom').value = String(z);
    renderCanvas();
    const p2 = $('page').getBoundingClientRect();
    cv.scrollLeft += p2.left + ux * z - px;
    cv.scrollTop += p2.top + uy * z - py;
    renderRulers();
  }
  function zoomStep(dir, at) {
    const i = ZOOMS.indexOf(zoom);
    setZoom(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (i < 0 ? ZOOMS.indexOf(1) : i) + dir))], at);
  }

  function rulerSvg(w, hh, segs, vert) {
    const mm = PX_PER_MM * zoom;
    const T = 20;
    let out = '<svg width="' + w + '" height="' + hh + '" fill="currentColor" stroke="currentColor" stroke-width="1">';
    segs.forEach(g => {
      for (let k = 0; k <= g.len; k++) {
        const major = k % 10 === 0, half = k % 5 === 0;
        if (!major && !(half ? mm >= 2 : mm >= 4)) continue;
        const at = Math.round(g.o + k * mm) + 0.5;
        if (at < 0 || at > (vert ? hh : w)) continue;
        const l = major ? 12 : half ? 8 : 4;
        out += vert ? '<line x1="' + (T - l) + '" y1="' + at + '" x2="' + T + '" y2="' + at + '"/>' : '<line x1="' + at + '" y1="' + (T - l) + '" x2="' + at + '" y2="' + T + '"/>';
        if (major) out += vert ? '<text x="2" y="' + (at + 10) + '" stroke="none" font-size="9">' + k + '</text>' : '<text x="' + (at + 2) + '" y="9" stroke="none" font-size="9">' + k + '</text>';
      }
    });
    return out + '</svg>';
  }

  function renderRulers() {
    document.body.classList.toggle('pg-dialog', curPage().kind === 'Dialog');
    if (curPage().kind === 'Dialog') { $('ruler-h').innerHTML = ''; $('ruler-v').innerHTML = ''; return; }
    const cv = $('canvas');
    const W = cv.clientWidth || 0, H = cv.clientHeight || 0;
    const hb = $('ruler-h').getBoundingClientRect(), vb = $('ruler-v').getBoundingClientRect();
    const pr = $('page').getBoundingClientRect();
    $('ruler-h').innerHTML = rulerSvg(W, 20, [{ o: pr.left - hb.left, len: Math.floor(contentWidth(curPage()) / PX_PER_MM) }], false);
    $('ruler-v').innerHTML = rulerSvg(20, H, areaEls.map(a => ({ o: a.el.getBoundingClientRect().top - vb.top, len: Math.floor(a.band.height / PX_PER_MM) })), true);
  }

  // ----- linhas-guia: nascem na régua, voltam à régua para sair -----
  // V: x da página; H: y do relatório (alturas das bandas somadas), levado à tela pela área de cada banda
  function guideDom(ax, v) {
    if (ax === 'V' || !areaEls.length) return v;
    const pr = $('page').getBoundingClientRect();
    let cum = 0;
    for (const a of areaEls) {
      if (v < cum + a.band.height) return (a.el.getBoundingClientRect().top - pr.top) / zoom + v - cum;
      cum += a.band.height;
    }
    const l = areaEls[areaEls.length - 1];
    return (l.el.getBoundingClientRect().top - pr.top) / zoom + l.band.height + v - cum;
  }
  function guideAt(ax, e) {
    const pr = $('page').getBoundingClientRect();
    if (ax === 'V') return (e.clientX - pr.left) / zoom;
    let cum = 0, last = null;
    for (const a of areaEls) {
      const r = a.el.getBoundingClientRect();
      if (e.clientY < r.bottom) return cum + Math.max(0, (e.clientY - r.top) / zoom);
      cum += a.band.height;
      last = r;
    }
    return cum + (e.clientY - (last ? last.bottom : pr.top)) / zoom;
  }
  function startGuide(ev, ax, old, el) {
    ev.preventDefault();
    const p = curPage();
    const line = el || h('div', { class: 'guide guide-' + ax });
    if (!el) $('page').append(line);
    let v = old;
    const out = e => {
      const r = (ax === 'V' ? $('ruler-h') : $('ruler-v')).getBoundingClientRect();
      return ax === 'V' ? e.clientY < r.bottom : e.clientX < r.right;
    };
    const place = e => {
      v = Math.max(0, Math.round(guideAt(ax, e)));
      line.style[ax === 'V' ? 'left' : 'top'] = guideDom(ax, v) + 'px';
      line.classList.toggle('out', out(e));
    };
    place(ev);
    track(place, e => {
      const list = guidesOf(p, ax).filter(g => g !== old);
      if (!out(e) && !list.includes(v)) list.push(v);
      setGuides(p, ax, list.sort((a, b) => a - b));
      changed();
      renderCanvas();
    });
  }
  function renderGuides() {
    ['H', 'V'].forEach(ax => guidesOf(curPage(), ax).forEach(g => {
      const el = h('div', { class: 'guide guide-' + ax, title: t('ui.guiaDica') });
      el.style[ax === 'V' ? 'left' : 'top'] = guideDom(ax, g) + 'px';
      el.addEventListener('pointerdown', ev => { if (ev.button === 0) startGuide(ev, ax, g, el); });
      $('page').append(el);
    }));
  }

  // ----- barras de Texto e Moldura: valem para todos os objetos selecionados, um passo de desfazer por clique -----
  function applyFmt(fn) {
    const os = selObjs().filter(o => o.kind !== 'Raw');
    if (!os.length) return;
    os.forEach(fn);
    changed();
    renderCanvas();
    renderProps();
  }
  function renderFmtbar() {
    const bar = $('fmtbar');
    bar.textContent = '';
    const os = selObjs().filter(o => o.kind !== 'Raw');
    bar.hidden = !os.length || curPage().kind === 'Dialog';
    if (bar.hidden) return;
    const o = os[os.length - 1];
    const btn = (label, on, fn) => h('button', { type: 'button', class: 'fmt-btn' + (on ? ' on' : ''), title: t(label), onclick: fn }, t(label));
    const color = (title, val, fn) => h('input', { type: 'color', class: 'fmt-color', title: t(title), value: val, onchange: e => applyFmt(x => fn(x, e.target.value)) });
    const flag = (label, k) => btn(label, o.font[k], () => { const v = !o.font[k]; applyFmt(x => { x.font[k] = v; }); });
    const side = (label, k) => btn(label, o.border.lines[k], () => { const v = !os.every(x => x.border.lines[k]); applyFmt(x => { x.border.lines[k] = v; }); });
    const sides = (label, v) => btn(label, false, () => applyFmt(x => { Object.keys(x.border.lines).forEach(k => { x.border.lines[k] = v; }); }));
    const fonts = FONTS.includes(o.font.name) ? FONTS : FONTS.concat(o.font.name);
    bar.append(
      h('span', { class: 'fmt-group' }, h('b', null, t('fmt.texto')),
        selectEl(fonts.map(f => [f, f]), o.font.name, v => applyFmt(x => { x.font.name = v; })),
        h('input', { type: 'number', class: 'fmt-size', min: 1, max: 200, step: 1, title: t('fmt.tamanho'), value: o.font.size, onchange: e => { const v = Number(e.target.value); if (v >= 1) applyFmt(x => { x.font.size = v; }); } }),
        flag('fmt.negrito', 'bold'), flag('fmt.italico', 'italic'), flag('fmt.sublinhado', 'underline'),
        color('fmt.corFonte', o.font.color, (x, v) => { x.font.color = v; }),
        ['Left', 'Center', 'Right', 'Justify'].map((a, i) => btn(['fmt.esq', 'fmt.cen', 'fmt.dir', 'fmt.just'][i], o.align === a, () => applyFmt(x => { x.align = a; }))),
        ['Top', 'Center', 'Bottom'].map((a, i) => btn(['fmt.topo', 'fmt.meio', 'fmt.base'][i], o.valign === a, () => applyFmt(x => { x.valign = a; })))),
      h('span', { class: 'fmt-group' }, h('b', null, t('fmt.moldura')),
        side('fmt.bCima', 'top'), side('fmt.bBaixo', 'bottom'), side('fmt.bEsq', 'left'), side('fmt.bDir', 'right'),
        sides('fmt.bTodas', true), sides('fmt.bNenhuma', false),
        color('fmt.corBorda', o.border.color, (x, v) => { x.border.color = v; }),
        selectEl([0.5, 1, 2, 3, 4].map(w => [String(w), String(w)]).concat([[String(o.border.width), String(o.border.width)]]).filter((a, i, l) => l.findIndex(b => b[0] === a[0]) === i), String(o.border.width), v => applyFmt(x => { x.border.width = Number(v); })),
        selectEl(BORDER_STYLES, o.border.style, v => applyFmt(x => { x.border.style = v; })),
        btn('fmt.sombra', o.shadow > 0, () => { const v = os.every(x => x.shadow > 0) ? 0 : 4; applyFmt(x => { x.shadow = v; }); }),
        color('fmt.preench', o.fill || '#ffffff', (x, v) => { x.fill = v; }),
        btn('fmt.semPreench', !o.fill, () => applyFmt(x => { x.fill = null; }))));
  }

  // ----- árvore do relatório -----
  function renderTree() {
    const box = $('tree');
    if (!box) return;
    box.textContent = '';
    report.pages.forEach((p, i) => {
      box.append(h('div', { class: 'tree-item lvl0' + (i === pg && !sel.band && !sel.ctl ? ' selected' : ''), onclick: () => switchPage(i) }, p.name));
      const ctlRows = (list, depth) => list.forEach(c => {
        const it = h('div', {
          class: 'tree-item lvl1' + (i === pg && sel.ctl === c.name ? ' selected' : ''),
          onclick: () => (i === pg ? selectCtl(c.name) : switchPage(i, null, null, c.name)),
        }, c.name);
        it.style.paddingLeft = 16 + depth * 12 + 'px';
        box.append(it);
        ctlRows(c.children || [], depth + 1);
      });
      ctlRows(p.controls, 0);
      p.bands.forEach(b => {
        box.append(h('div', { class: 'tree-item lvl1' + (i === pg && sel.band === b.name && !sel.obj ? ' selected' : ''), onclick: () => switchPage(i, b.name, null) }, b.name));
        b.objects.forEach(o => box.append(h('div', {
          class: 'tree-item lvl2' + (i === pg && isSel(o) ? ' selected' : ''),
          onclick: ev => (ev.shiftKey && i === pg ? toggleSel(o) : switchPage(i, b.name, o.name)),
        }, o.name)));
      });
      (p.rawObjects || []).forEach(o => box.append(h('div', {
        class: 'tree-item lvl1' + (i === pg && isSel(o) ? ' selected' : ''),
        onclick: ev => (ev.shiftKey && i === pg ? toggleSel(o) : switchPage(i, RAW_BAND, o.name)),
      }, o.name)));
    });
  }

  // ----- arrastos no canvas (deltas do mouse divididos pelo zoom) -----
  function startMove(ev, b, o) {
    if (!(isSel(o) && sel.objs.length > 1)) select(b.name, o.name);
    const items = selObjs().map(x => ({ o: x, left: x.left, top: x.top }));
    const multi = items.length > 1;
    const s = { x: ev.clientX, y: ev.clientY };
    const a0 = areaEls.find(a => a.band === b);
    const rect0 = a0 && a0.el.getBoundingClientRect();
    let moved = false;
    track(e => {
      const dx = (e.clientX - s.x) / zoom;
      const dy = (e.clientY - s.y) / zoom;
      if (!moved && Math.hypot(dx, dy) * zoom < 3) return;
      if (!moved) { moved = true; $('canvas').classList.add('dragging'); }
      items.forEach(it => {
        it.o.left = Math.max(0, multi ? snap(it.left + dx) : snapGuide(it.left + dx, it.o.width, guidesOf(curPage(), 'V'), 0));
        it.o.top = multi ? snap(it.top + dy) : snapGuide(it.top + dy, it.o.height, guidesOf(curPage(), 'H'), bandTop(b));
        const el = objNode.get(it.o);
        if (el) { el.style.left = it.o.left + 'px'; el.style.top = it.o.top + 'px'; }
      });
    }, e => {
      $('canvas').classList.remove('dragging');
      if (!moved) { if (multi) select(b.name, o.name); return; }
      const target = multi || !a0 ? null : areaEls.find(a => {
        const r = a.el.getBoundingClientRect();
        return e.clientY >= r.top && e.clientY < r.bottom;
      });
      if (target && target.band !== b) {
        const r = target.el.getBoundingClientRect();
        o.top = Math.max(0, snap(o.top + (rect0.top - r.top) / zoom));
        b.objects.splice(b.objects.indexOf(o), 1);
        target.band.objects.push(o);
        setSel(target.band.name, o.name);
      } else {
        items.forEach(it => { it.o.top = Math.max(0, it.o.top); });
      }
      changed();
      renderCanvas();
      renderProps();
    });
  }

  // retângulo de seleção: área vazia de banda, ou Ctrl+arrasto de qualquer ponto; Shift/Ctrl somam à seleção
  // Ctrl+clique sem arrastar num objeto (o) liga/desliga ele na seleção
  function startMarquee(ev, b, o) {
    ev.preventDefault();
    const add = ev.shiftKey || ev.ctrlKey || ev.metaKey;
    const base = add ? sel.objs.slice() : [];
    if (!add) select(b.name, null);
    const page = $('page');
    const box = h('div', { class: 'marquee' });
    const x0 = ev.clientX, y0 = ev.clientY;
    let rc = null;
    track(e => {
      if (!rc && Math.hypot(e.clientX - x0, e.clientY - y0) < 3) return;
      if (!rc) page.append(box);
      rc = { l: Math.min(x0, e.clientX), t: Math.min(y0, e.clientY), r: Math.max(x0, e.clientX), b: Math.max(y0, e.clientY) };
      const pr = page.getBoundingClientRect();
      box.style.left = (rc.l - pr.left) / zoom + 'px';
      box.style.top = (rc.t - pr.top) / zoom + 'px';
      box.style.width = (rc.r - rc.l) / zoom + 'px';
      box.style.height = (rc.b - rc.t) / zoom + 'px';
    }, () => {
      box.remove();
      if (!rc) { if (o) toggleSel(o); return; }
      const hits = base;
      areaEls.forEach(a => {
        const ar = a.el.getBoundingClientRect();
        a.band.objects.forEach(o => {
          const l = ar.left + o.left * zoom, t = ar.top + o.top * zoom;
          if (l < rc.r && l + o.width * zoom > rc.l && t < rc.b && t + o.height * zoom > rc.t && !hits.includes(o)) hits.push(o);
        });
      });
      if (!hits.length) return;
      setSelMany(hits);
      renderLeft();
      renderCanvas();
      renderProps();
    });
  }

  function startResize(ev, b, o, hnd) {
    select(b.name, o.name);
    const s = { x: ev.clientX, y: ev.clientY, l: o.left, t: o.top, r: o.left + o.width, b: o.top + o.height };
    const minH = o.kind === 'Line' ? 0 : GRID;
    track(e => {
      const dx = (e.clientX - s.x) / zoom;
      const dy = (e.clientY - s.y) / zoom;
      let l = s.l, t = s.t, r = s.r, bt = s.b;
      const gv = guidesOf(curPage(), 'V'), gh = guidesOf(curPage(), 'H'), bt0 = bandTop(b);
      if (hnd.includes('w')) l = Math.max(0, snapGuide(s.l + dx, 0, gv, 0));
      if (hnd.includes('e')) r = snapGuide(s.r + dx, 0, gv, 0);
      if (hnd.includes('n')) t = snapGuide(s.t + dy, 0, gh, bt0);
      if (hnd.includes('s')) bt = snapGuide(s.b + dy, 0, gh, bt0);
      if (r - l < GRID) { if (hnd.includes('w')) l = r - GRID; else r = l + GRID; }
      if (bt - t < minH) { if (hnd.includes('n')) t = bt - minH; else bt = t + minH; }
      Object.assign(o, { left: l, top: Math.max(0, t), width: r - l, height: bt - Math.max(0, t) });
      const el = objNode.get(o);
      if (el && el.isConnected) el.replaceWith(objEl(b, o)); else renderCanvas();
    }, () => { changed(); renderCanvas(); renderProps(); });
  }

  function startBandResize(ev, b) {
    ev.preventDefault();
    select(b.name, null);
    const s = { y: ev.clientY, h: b.height };
    track(e => {
      b.height = Math.max(8, snap(s.h + (e.clientY - s.y) / zoom));
      renderCanvas();
    }, () => { changed(); renderProps(); });
  }

  function dropOnBand(ev, b, area) {
    ev.preventDefault();
    const d = dragData;
    dragData = null;
    if (!d) return;
    const rc = area.getBoundingClientRect();
    const x = Math.max(0, snap((ev.clientX - rc.left) / zoom));
    const y = Math.max(0, snap((ev.clientY - rc.top) / zoom));
    if (d.t === 'field') addObject(b, 'Memo', x, y, '[' + d.ds + '."' + d.field + '"]');
    else addObject(b, d.kind, x, y);
  }

  // ----- render do desenho -----
  const DASH = { Solid: '', Dash: '6 3', Dot: '1.5 2.5', DashDot: '6 3 1.5 3', DashDotDot: '6 3 1.5 3 1.5 3' };
  const CSS_LINE = { Solid: 'solid', Dash: 'dashed', Dot: 'dotted', DashDot: 'dashed', DashDotDot: 'dashed', Double: 'double' };
  const CHECK_GLYPH = { Check: '✓', Cross: '✗', LineCross: '╳', Plus: '+' };
  const ICON_IMG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="16"/><path d="M3 17l5-5 4 4 3-3 6 6"/><circle cx="9" cy="9" r="1.5"/></svg>';

  // borda por lado em CSS (Memo, Picture, CheckBox, Barcode)
  function cssBorder(e, bd) {
    const w = bd.style === 'Double' ? Math.max(3, bd.width * 3) : bd.width;
    BORDER_SIDES.forEach(s => {
      e.style['border' + s[0][0].toUpperCase() + s[0].slice(1)] = bd.lines[s[0]] ? w + 'px ' + CSS_LINE[bd.style] + ' ' + bd.color : '0';
    });
  }

  // camadas SVG de um traço; tag(attrs) devolve o elemento da forma
  function svgStroke(tag, bd, fill) {
    const w = bd.width;
    let s = fill ? tag('fill="' + fill + '" stroke="none"') : '';
    if (bd.style === 'Double') s += tag('fill="none" stroke="' + bd.color + '" stroke-width="' + w * 3 + '"') + tag('fill="none" stroke="#fff" stroke-width="' + w + '"');
    else s += tag('fill="none" stroke="' + bd.color + '" stroke-width="' + w + '"' + (DASH[bd.style] ? ' stroke-dasharray="' + DASH[bd.style] + '"' : ''));
    return s;
  }

  function shapeTag(o, q) {
    const w = Math.max(o.width, 1), g = Math.max(o.height, 1);
    const x1 = Math.max(w - q, q), y1 = Math.max(g - q, q), mx = w / 2, my = g / 2;
    const poly = pts => a => '<polygon points="' + pts + '" ' + a + '/>';
    return {
      Rectangle: a => '<rect x="' + q + '" y="' + q + '" width="' + (x1 - q) + '" height="' + (y1 - q) + '" ' + a + '/>',
      RoundRectangle: a => '<rect x="' + q + '" y="' + q + '" width="' + (x1 - q) + '" height="' + (y1 - q) + '" rx="10" ry="10" ' + a + '/>',
      Ellipse: a => '<ellipse cx="' + mx + '" cy="' + my + '" rx="' + (x1 - q) / 2 + '" ry="' + (y1 - q) / 2 + '" ' + a + '/>',
      Triangle: poly(mx + ',' + q + ' ' + x1 + ',' + y1 + ' ' + q + ',' + y1),
      Diamond: poly(mx + ',' + q + ' ' + x1 + ',' + my + ' ' + mx + ',' + y1 + ' ' + q + ',' + my),
      Diagonal1: a => '<line x1="' + q + '" y1="' + q + '" x2="' + x1 + '" y2="' + y1 + '" ' + a + '/>',
      Diagonal2: a => '<line x1="' + q + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + q + '" ' + a + '/>',
    }[o.shape];
  }

  function objEl(b, o) {
    const selected = isSel(o);
    const e = h('div', { class: 'obj ' + o.kind.toLowerCase() + (o.kind === 'SysMemo' ? ' memo' : '') + (o.visible ? '' : ' off') + (selected ? ' selected' : '') });
    objNode.set(o, e);
    e.style.left = o.left + 'px';
    e.style.top = o.top + 'px';
    e.style.width = o.width + 'px';
    e.style.height = o.height + 'px';
    if (o.kind !== 'Line' && o.kind !== 'Shape' && o.kind !== 'Raw') {
      if (o.fill) e.style.background = o.fill;
      cssBorder(e, o.border);
    }
    if (o.kind === 'Gradient') e.style.background = gradientCss(o);
    if (MEMO_KINDS.includes(o.kind)) {
      const f = o.font;
      Object.assign(e.style, {
        fontFamily: '"' + f.name + '", sans-serif',
        fontSize: f.size + 'pt',
        fontWeight: f.bold ? '700' : '400',
        fontStyle: f.italic ? 'italic' : 'normal',
        color: f.color,
        textAlign: o.align.toLowerCase(),
        textDecoration: [f.underline ? 'underline' : '', f.strike ? 'line-through' : ''].filter(Boolean).join(' ') || 'none',
        letterSpacing: o.charSpacing + 'px',
        lineHeight: o.lineSpacing ? 'calc(1.15em + ' + o.lineSpacing + 'px)' : '',
        boxShadow: o.shadow ? o.shadow + 'px ' + o.shadow + 'px 0 #000' : 'none',
        writingMode: o.rotation === 90 || o.rotation === 270 ? 'vertical-rl' : 'horizontal-tb',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: { Top: 'flex-start', Center: 'center', Bottom: 'flex-end' }[o.valign],
        whiteSpace: o.wordWrap ? 'pre-wrap' : 'pre',
      });
      if (editing === o.name) {
        const ta = h('textarea', { value: o.text, spellcheck: false });
        const done = commit => {
          if (editing !== o.name) return;
          editing = null;
          if (commit) { o.text = ta.value; changed(); }
          renderCanvas();
          renderProps();
        };
        ta.addEventListener('blur', () => done(true));
        ta.addEventListener('keydown', ev => {
          ev.stopPropagation();
          if (ev.key === 'Escape') done(false);
          else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) done(true);
        });
        ta.addEventListener('pointerdown', ev => ev.stopPropagation());
        e.append(ta);
        setTimeout(() => { ta.focus(); ta.select(); }, 0);
        return e;
      }
      if (o.rotation === 180 || o.rotation === 270) {
        const sp = h('span', null, o.text);
        sp.style.display = 'inline-block';
        sp.style.transform = 'rotate(180deg)';
        e.append(sp);
      } else e.textContent = o.text;
      e.addEventListener('dblclick', () => { editing = o.name; renderCanvas(); });
    } else if (o.kind === 'Line') {
      // Igual ao fr3: horizontal na borda de cima se largura >= altura, senão vertical na borda esquerda.
      const bd = o.border;
      const q = bd.style === 'Double' ? bd.width * 1.5 : bd.width / 2;
      const horiz = o.width >= o.height;
      let x1 = horiz ? 0 : q, y1 = horiz ? q : 0, x2 = horiz ? o.width : q, y2 = horiz ? q : o.height;
      if (o.diagonal) { x1 = 0; y1 = 0; x2 = o.width; y2 = o.height; }
      const mk = 'ar' + o.name;
      const mattr = (o.arrowStart ? ' marker-start="url(#' + mk + ')"' : '') + (o.arrowEnd ? ' marker-end="url(#' + mk + ')"' : '');
      const defs = mattr ? '<defs><marker id="' + mk + '" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10z" fill="' + bd.color + '"/></marker></defs>' : '';
      const tag = a => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" ' + a + mattr + '/>';
      e.innerHTML = '<svg width="' + Math.max(o.width, 1) + '" height="' + Math.max(o.height, 1) + '" style="overflow:visible">' + defs + svgStroke(tag, bd, null) + '</svg>';
    } else if (o.kind === 'Shape') {
      const bd = o.border;
      const q = bd.style === 'Double' ? bd.width * 1.5 : bd.width / 2;
      e.innerHTML = '<svg width="' + Math.max(o.width, 1) + '" height="' + Math.max(o.height, 1) + '">' + svgStroke(shapeTag(o, q), bd, o.fill) + '</svg>';
    } else if (o.kind === 'Picture' && o.image) {
      const img = h('img', { src: o.image, draggable: false });
      img.style.objectFit = o.stretched ? (o.keepAspect ? 'contain' : 'fill') : 'none';
      e.append(img);
    } else if (o.kind === 'Picture') {
      const ico = h('span', { class: 'pic-ico' });
      ico.innerHTML = ICON_IMG;
      e.append(ico, h('span', null, t('tbl.imagem')), o.field ? h('span', { class: 'pic-field' }, (o.dataset ? o.dataset + '.' : '') + o.field) : null);
    } else if (o.kind === 'CheckBox') {
      const glyph = o.checked ? CHECK_GLYPH[o.checkStyle] : '';
      const box = h('div', { class: 'cb-box' }, glyph);
      box.style.fontSize = Math.max(8, Math.min(o.width, o.height) * 0.8) + 'px';
      e.append(box);
    } else if (o.kind === 'Barcode') {
      const bc = OJ.barcodeHtml(o.barType, o.text, o.showText);
      if (bc) e.innerHTML = bc;
      else e.append(h('div', { class: 'bc-bars' }), o.showText ? h('div', { class: 'bc-text' }, o.text) : null);
    } else if (o.kind === 'Rich') {
      Object.assign(e.style, { fontFamily: '"' + o.font.name + '", sans-serif', fontSize: o.font.size + 'pt', color: o.font.color });
      e.innerHTML = OJ.rtfHtml(o.text);
    } else if (o.kind === 'Raw' && rawClass(o) === 'TfrxChartView') {
      e.style.background = '#fff';
      e.innerHTML = chartSvgFor(o, o.width, o.height);
    } else if (o.kind === 'Raw') {
      e.append(h('span', { class: 'raw-cls' }, rawClass(o)), h('span', { class: 'raw-name' }, o.name));
    } else if (o.kind === 'SubReport') {
      e.textContent = t(t('ui.subreport0'), o.page || t(t('ui.semPagina')));
    } else if (o.kind === 'CrossTab') {
      const rf = o.rowFields, cf = o.columnFields, ce = o.cellFields;
      const cells = [['', cf[0] || t('ui.coluna'), cf[1] || '\u2026'], [rf[0] || t('tbl.linha'), ce[0] || t('tbl.valor'), ce[1] || ce[0] || t('tbl.valor')], [rf[1] || '\u2026', ce[0] || t('tbl.valor'), ce[1] || ce[0] || t('tbl.valor')]];
      e.append(h('div', { class: 'cx-grid' }, cells.flat().map((t, i) => h('div', { class: i < 3 || i % 3 === 0 ? 'cx-head' : null }, t))));
    }
    if (selected && sel.objs.length === 1) ['nw', 'ne', 'sw', 'se'].forEach(k => e.append(h('div', { class: 'handle', 'data-h': k })));
    edges(e, o.kind === 'Line' && !o.height ? ['e', 'w'] : o.kind === 'Line' && !o.width ? ['n', 's'] : null);
    e.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      if ((ev.ctrlKey || ev.metaKey) && !b.virtual) { ev.stopPropagation(); startMarquee(ev, b, o); return; }
      const hnd = ev.target.getAttribute && ev.target.getAttribute('data-h');
      if (hnd) startResize(ev, b, o, hnd);
      else if (ev.shiftKey) { ev.preventDefault(); toggleSel(o); }
      else startMove(ev, b, o);
    });
    return e;
  }

  // faixas invisíveis nas bordas e cantos: arrastar redimensiona, mesmo sem selecionar
  function edges(e, only) {
    (only || ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se']).forEach(k => e.append(h('div', { class: 'edge', 'data-h': k })));
  }

  // el aceita soltar controle da paleta; parent recebe o filho
  function acceptDrop(el, parent) {
    el.addEventListener('dragover', ev => { ev.preventDefault(); ev.stopPropagation(); ev.dataTransfer.dropEffect = 'copy'; });
    el.addEventListener('drop', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      const d = dragData;
      dragData = null;
      if (!d || d.t !== 'ctl') return;
      const rc = el.getBoundingClientRect();
      addControl(d.kind, (ev.clientX - rc.left) / zoom - el.clientLeft, (ev.clientY - rc.top) / zoom - el.clientTop, parent);
    });
  }

  // aparência básica dos controles que o FR3 grava como componente: o que dá para reconhecer sem rodar
  function ctlDraw(e, c, ty) {
    const txt = s => h('span', { class: 'ctl-text' }, s), items = (xval(c, 'Items.Text') || '').split(/\r?\n/).filter(Boolean);
    if (ty === 'Memo') e.append(txt((xval(c, 'Lines.Text') ?? xval(c, 'Text') ?? '').replace(/\r\n/g, '\n')));
    else if (ty === 'RadioButton') e.append(h('span', { class: 'ctl-radio' }, xbool(c, 'Checked', false) ? '●' : ''), txt(c.caption));
    else if (ty === 'ListBox') items.forEach(s => e.append(h('div', { class: 'ctl-item' }, s)));
    else if (ty === 'CheckListBox') items.forEach(s => e.append(h('div', { class: 'ctl-item' }, h('span', { class: 'ctl-box' }), s)));
    else if (ty === 'Panel' || ty === 'SpeedButton') e.append(txt(c.caption));
    else if (ty === 'Image') { const u = pngUrl(xval(c, 'Picture.PropData') || ''); e.append(u ? h('img', { src: u, draggable: false }) : txt('▣')); }
    else if (ty === 'Bevel') { const b = h('div', { class: 'bevel-in' }); Object.assign(b.style, bevelCss(c)); e.append(b); }
    else if (ty === 'MaskEdit') e.append(txt(xval(c, 'EditMask') ? maskFill(maskParse(xval(c, 'EditMask')), xval(c, 'Text') ?? c.text) : xval(c, 'Text') ?? c.text));
    else if (ty === 'TimeEdit') e.append(txt(PAS.fmtDateTime('hh:nn:ss', xnum(c, 'Time', 0))), h('span', { class: 'ctl-arrow' }, '▴▾'));
    else if (ty === 'DBLookup') e.append(txt(xval(c, 'KeyValue') || ''), h('span', { class: 'ctl-arrow' }, '▾'));
    else if (ty === 'PageControl') {
      const sh = c.children || [], tabs = h('div', { class: 'ctl-tabs' }), body = h('div', { class: 'ctl-sheet' });
      const show = i => {
        tabSel.set(c.name, i);
        [...tabs.children].forEach((x, k) => x.classList.toggle('on', k === i));
        body.textContent = '';
        if (sh[i]) (sh[i].children || []).forEach(k => body.append(ctlEl(k)));
      };
      sh.forEach((k, i) => tabs.append(h('span', { class: 'ctl-tab', onclick: () => show(i) }, k.caption || k.name)));
      if (sh.length) { const i = Math.min(tabSel.get(c.name) ?? Math.round(xnum(c, 'ActivePageIndex', 0)), sh.length - 1); show(Math.max(i, 0)); acceptDrop(body, { get children() { return sh[tabSel.get(c.name)].children || (sh[tabSel.get(c.name)].children = []); }, get width() { return sh[tabSel.get(c.name)].width; }, get height() { return sh[tabSel.get(c.name)].height; } }); }
      e.append(tabs, body);
    }
  }

  function ctlEl(c) {
    const selected = sel.ctl === c.name;
    const ty = ctlType(c), e = h('div', { class: 'ctl ' + (ty || c.kind).toLowerCase() + (selected ? ' selected' : '') });
    ctlNode.set(c, e);
    Object.assign(e.style, { left: c.left + 'px', top: c.top + 'px', width: c.width + 'px', height: c.height + 'px' });
    if (ty && ty !== 'TabSheet') ctlDraw(e, c, ty);
    else if (c.kind === 'CheckBox') e.append(h('span', { class: 'ctl-box' }, c.checked ? '\u2713' : ''), h('span', { class: 'ctl-text' }, c.caption));
    else if (c.kind === 'ComboBox') e.append(h('span', { class: 'ctl-text' }, c.text || c.items[0] || ''), h('span', { class: 'ctl-arrow' }, '\u25be'));
    else if (c.kind === 'DateEdit') e.append(h('span', { class: 'ctl-text' }, c.text), h('span', { class: 'ctl-arrow' }, '\u25a4'));
    else if (c.kind === 'GroupBox') e.append(h('span', { class: 'ctl-legend' }, c.caption));
    else if (c.kind === 'Custom') e.append(h('span', { class: 'ctl-cls', title: c.class }, ctlClsLabel(c)), h('span', { class: 'ctl-text' }, c.caption));
    else e.append(h('span', { class: 'ctl-text' }, c.kind === 'Edit' ? c.text : c.caption));
    if (ty !== 'PageControl') (c.children || []).forEach(k => e.append(ctlEl(k)));
    if (isBox(c)) acceptDrop(e, c);
    if (selected) ['nw', 'ne', 'sw', 'se'].forEach(k => e.append(h('div', { class: 'handle', 'data-h': k })));
    edges(e);
    e.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      ev.stopPropagation();
      const hnd = ev.target.getAttribute && ev.target.getAttribute('data-h');
      if (hnd) startResizeCtl(ev, c, hnd);
      else startMoveCtl(ev, c);
    });
    return e;
  }

  function renderDialog(p) {
    const body = h('div', { class: 'dlg-body' });
    body.style.height = p.height + 'px';
    body.addEventListener('pointerdown', ev => { if (ev.target === body && ev.button === 0) select(null, null); });
    body.addEventListener('dragover', ev => { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; });
    body.addEventListener('drop', ev => {
      ev.preventDefault();
      const d = dragData;
      dragData = null;
      if (!d || d.t !== 'ctl') return;
      const rc = body.getBoundingClientRect();
      addControl(d.kind, (ev.clientX - rc.left) / zoom, (ev.clientY - rc.top) / zoom);
    });
    p.controls.forEach(c => body.append(ctlEl(c)));
    $('page').append(h('div', { class: 'dlg-title' }, h('span', null, p.caption || p.name), h('span', { class: 'dlg-x' }, '\u00d7')), body);
  }

  function renderCanvas() {
    const page = $('page');
    page.textContent = '';
    const p = curPage();
    if (p.kind === 'Dialog') {
      page.className = 'dialog';
      Object.assign(page.style, { width: p.width + 'px', minHeight: '', backgroundImage: '', backgroundPosition: '' });
      areaEls = [];
      renderDialog(p);
      fitPage();
      renderRulers();
      renderFmtbar();
      return;
    }
    page.className = '';
    page.style.width = contentWidth(p) + 'px';
    page.style.minHeight = contentHeight(p) + 'px';
    page.style.backgroundImage = p.background ? 'url(' + p.background + ')' : '';
    page.style.backgroundRepeat = 'no-repeat';
    page.style.backgroundPosition = p.background ? -Math.round(p.margins.left * PX_PER_MM) + 'px ' + -Math.round(p.margins.top * PX_PER_MM) + 'px' : '';
    areaEls = [];
    p.bands.forEach(b => {
      const strip = h('div', {
        class: 'band-strip' + (sel.band === b.name ? ' active' : '') + (sel.band === b.name && !sel.obj ? ' selected' : ''),
        onpointerdown: () => select(b.name, null),
      }, h('span', null, BAND_LABEL[b.kind]), h('span', { class: 'band-name' }, b.name), b.dataset ? h('span', { class: 'band-ds' }, b.dataset) : null, b.child ? h('span', { class: 'band-ds' }, '\u2192 ' + b.child) : null);
      const area = h('div', { class: 'band-area' });
      area.style.height = b.height + 'px';
      area.addEventListener('pointerdown', ev => { if (ev.target === area && ev.button === 0) startMarquee(ev, b); });
      area.addEventListener('dragover', ev => { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; });
      area.addEventListener('drop', ev => dropOnBand(ev, b, area));
      b.objects.forEach(o => area.append(objEl(b, o)));
      const handle = h('div', { class: 'band-handle', title: t('ui.alturaDaBanda'), onpointerdown: ev => startBandResize(ev, b) });
      page.append(h('div', { class: 'band' }, strip, area, handle));
      areaEls.push({ band: b, el: area });
    });
    if (p.rawObjects && p.rawObjects.length) {
      const layer = h('div', { class: 'raw-layer' });
      const vb = rawBand();
      p.rawObjects.forEach(o => layer.append(objEl(vb, o)));
      page.append(layer);
    }
    fitPage();
    renderGuides();
    renderRulers();
    renderFmtbar();
  }
  // Servo ignora a propriedade CSS zoom: escala com transform e dá à caixa o tamanho visual
  function fitPage() {
    const page = $('page');
    page.style.transform = zoom === 1 ? '' : 'scale(' + zoom + ')';
    Object.assign($('page-box').style, { width: page.offsetWidth * zoom + 'px', height: page.offsetHeight * zoom + 'px' });
  }

  // ----- coluna esquerda -----
  function renderLeft() {
    const box = $('left');
    box.textContent = '';
    if (curPage().kind === 'Dialog') {
      const btns = ext => CONTROL_PALETTE.filter(d => !d.ext === !ext).map(({ id: k }) => h('button', {
        type: 'button',
        class: 'tool',
        draggable: true,
        title: t('ui.arrasteParaO'),
        ondragstart: e => { dragData = { t: 'ctl', kind: k }; e.dataTransfer.setData('text/plain', k); e.dataTransfer.effectAllowed = 'copy'; },
        onclick: () => addControl(k),
      }, paletteLabel(k)));
      const ext = btns(true);
      box.append(
        fold('l:controles', t('ui.controles'), true, h('div', { class: 'btn-col' }, btns(false))),
        // recursos que não vêm do repositório: <config>/open-fast-report/local/
        fold('l:externos', t('ui.recursosExternos'), true, ext.length ? h('div', { class: 'btn-col' }, ext) : h('div', { class: 'muted' }, t('ui.semRecursosExternos'))),
        fold('l:arvore', t('err.relatorio'), true, h('section', { id: 'tree' })));
      renderTree();
      return;
    }
    const tools = OBJ_KINDS.map(k => h('button', {
      type: 'button',
      class: 'tool',
      draggable: true,
      title: t('ui.arrasteParaUma'),
      ondragstart: e => { dragData = { t: 'tool', kind: k }; e.dataTransfer.setData('text/plain', k); e.dataTransfer.effectAllowed = 'copy'; },
      onclick: () => addObjectToSelected(k),
    }, OBJ_LABEL[k]));
    const bands = BAND_ORDER.filter(k => k !== 'Child').map(k => h('button', {
      type: 'button',
      disabled: SINGLE_BANDS.includes(k) && curPage().bands.some(b => b.kind === k),
      onclick: () => addBand(k),
    }, BAND_LABEL[k]));
    bands.push(h('button', { type: 'button', id: 'btn-child', disabled: !selBandReal(), title: t('ui.criaUmaBanda'), onclick: addChild }, BAND_LABEL.Child));
    const tree = report.datasets.length ? report.datasets.map(d => h('div', null,
      h('div', { class: 'tree-ds' }, d.name),
      d.fields.length ? d.fields.map(f => h('div', {
        class: 'tree-field',
        draggable: true,
        title: t('ui.arrasteParaUma2'),
        ondragstart: e => { dragData = { t: 'field', ds: d.name, field: f }; e.dataTransfer.setData('text/plain', f); e.dataTransfer.effectAllowed = 'copy'; },
        onclick: () => addObjectToSelected('Memo', '[' + d.name + '."' + f + '"]'),
      }, f)) : h('div', { class: 'muted' }, t('ui.semCampos')))) : h('div', { class: 'muted' }, t('ui.nenhumDataset'));
    box.append(
      fold('l:objetos', t('ui.objetos'), true, h('div', { class: 'btn-col' }, tools)),
      fold('l:bandas', t('ui.adicionarBanda'), false, h('div', { class: 'btn-col' }, bands)),
      fold('l:campos', t('ui.campos'), true, tree),
      fold('l:arvore', t('err.relatorio'), true, h('section', { id: 'tree' })),
    );
    renderTree();
  }

  // ----- editor de expressão (ƒx) -----
  // modo: 'text' (memo/código de barras: campos entre colchetes), 'expr' (condições: campos entre <>) ou 'group' (campo puro)
  function openExpr(src, mode, apply) {
    const dlg = h('dialog', { class: 'expr-dlg' });
    const area = h('textarea', { class: 'mono', rows: 4, spellcheck: false, value: src.value });
    const pos = src.selectionStart == null ? area.value.length : src.selectionStart;
    area.setSelectionRange(pos, src.selectionEnd == null ? pos : src.selectionEnd);
    const put = (text, caret) => {
      const s = area.selectionStart;
      area.setRangeText(text, s, area.selectionEnd, 'end');
      if (caret != null) area.setSelectionRange(s + caret, s + caret);
      area.focus();
    };
    const item = (label, text, caret, sub, tip) => h('button', { type: 'button', class: 'item', title: tip || text, onclick: () => put(text, caret) },
      h('span', { class: 'mono' }, label), sub ? h('span', { class: 'muted' }, sub) : null);
    const fields = report.datasets.length ? report.datasets.map(d => h('div', null, h('div', { class: 'tree-ds' }, d.name),
      d.fields.length ? d.fields.map(f => item(f, exprField(mode, d.name, f))) : h('div', { class: 'muted' }, t('ui.semCampos')))) : h('div', { class: 'muted' }, t('ui.nenhumDataset'));
    const vars = SYSTEM_VARS.concat(report.variables.map(v => v.name)).map(v => item(v, exprVar(mode, v)));
    const funcs = FR3_FUNCS.map(g => h('div', null, h('div', { class: 'tree-ds' }, g[0]), g[1].map(f => {
      const t = exprFunc(mode, f);
      return item(f[1], t, exprCaret(t), f[2], f[2]);
    })));
    const close = () => { dlg.close(); dlg.remove(); };
    dlg.append(
      h('h2', null, t('props.editorDeExpressao')),
      area,
      h('div', { class: 'expr-cols' },
        h('div', null, h('h2', null, t('ui.campos')), fields),
        h('div', null, h('h2', null, t('props.variaveis')), vars),
        h('div', null, h('h2', null, t('props.funcoes')), funcs)),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'primary', onclick: () => { apply(area.value); close(); } }, t('props.aplicar')),
        h('button', { type: 'button', onclick: close }, t('props.cancelar'))));
    dlg.addEventListener('cancel', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
    area.focus();
  }

  // ----- propriedades -----
  const row = (label, ctl) => h('label', { class: 'row' }, h('span', null, label), ctl);
  const rowd = (label, ctl) => h('div', { class: 'row' }, h('span', null, label), ctl);
  const grp = t => h('h3', null, t);

  // ----- retráteis: o que não é essencial fica fechado até ser aberto, e o estado fica lembrado -----
  let folds = {};
  try { folds = JSON.parse(localStorage.getItem('ofr.folds')) || {}; } catch (e) { /* sem armazenamento */ }
  function keepFold(d, key, def) {
    d.open = key in folds ? folds[key] : def;
    d.addEventListener('toggle', () => {
      folds[key] = d.open;
      try { localStorage.setItem('ofr.folds', JSON.stringify(folds)); } catch (e) { /* sem armazenamento */ }
    });
    return d;
  }
  function fold(key, title, def, ...kids) {
    return keepFold(h('details', { class: 'fold' }, h('summary', null, h('h2', null, title)), ...kids), key, def);
  }
  // seção com h2 e grupo com h3 (e o que vem depois dele) viram <details>
  function foldGroups(box) {
    box.querySelectorAll('section, .report-opts').forEach(s => {
      const hd = s.firstElementChild;
      if (!hd || hd.tagName !== 'H2') return;
      const d = keepFold(h('details', { class: 'fold' }, h('summary', null, hd)), 's:' + (s.className || hd.textContent), false);
      while (s.firstChild) d.append(s.firstChild);
      s.append(d);
    });
    [box, ...box.querySelectorAll('details.fold')].forEach(c => [...c.children].forEach(el => {
      if (el.tagName !== 'H3') return;
      const d = keepFold(h('details', { class: 'fold sub' }, h('summary', null)), 'g:' + el.textContent, false);
      el.before(d);
      d.firstChild.append(el);
      let n = d.nextElementSibling;
      while (n && !/^(H2|H3|DETAILS|SECTION)$/.test(n.tagName) && !n.classList.contains('report-opts') && !(n.classList.contains('actions') && n.querySelector(':scope > .danger'))) {
        const nx = n.nextElementSibling;
        d.append(n);
        n = nx;
      }
    }));
    box.querySelectorAll('details.extra').forEach(d => keepFold(d, 'extra', false));
  }

  function selectEl(opts, value, onchange) {
    const s = h('select', { onchange: e => onchange(e.target.value) }, opts.map(o => h('option', { value: o[0] }, o[1])));
    s.value = value == null ? '' : value;
    return s;
  }

  function edited() {
    changed();
    renderCanvas();
  }

  function numField(label, target, key, min, step) {
    return row(label, h('input', {
      type: 'number',
      step: step || 1,
      value: target[key],
      oninput: e => {
        const v = parseFloat(e.target.value);
        if (!isNaN(v)) { target[key] = round5(Math.max(min, v)); edited(); }
      },
    }));
  }

  function nameField(target, kind) {
    return row(t('err.nome'), h('input', {
      type: 'text',
      value: target.name,
      spellcheck: false,
      oninput: e => {
        const v = e.target.value.trim();
        const taken = allNames(report);
        taken.delete(target.name);
        const ok = NAME_RE.test(v) && !taken.has(v);
        e.target.classList.toggle('invalid', !ok);
        if (!ok) return;
        if (kind === 'band') {
          sel.band = v;
          curPage().bands.forEach(x => { if (x.child === target.name) x.child = v; });
        } else if (kind === 'obj') sel.obj = v;
        else if (kind === 'ctl') sel.ctl = v;
        else if (kind === 'page') report.pages.forEach(pp => pp.bands.forEach(bb => bb.objects.forEach(oo => { if (oo.page === target.name) oo.page = v; })));
        target.name = v;
        edited();
        if (kind === 'page') renderPageBar();
        renderTree();
      },
    }));
  }

  const chk = (label, obj, key, after) => h('label', { class: 'check' },
    h('input', { type: 'checkbox', checked: obj[key], onchange: e => { obj[key] = e.target.checked; edited(); if (after) after(); } }), label);

  // texto/expressão com botão ƒx; kind 'area' ou 'input'
  function exprRow(label, obj, key, mode, area) {
    const ctl = h(area ? 'textarea' : 'input', { type: area ? null : 'text', rows: area ? 3 : null, value: obj[key] == null ? '' : obj[key], spellcheck: false, oninput: e => { obj[key] = (mode === 'group' && !e.target.value) ? null : e.target.value; edited(); } });
    const fx = h('button', { type: 'button', class: 'fx', title: t('props.editorDeExpressao'), onclick: () => openExpr(ctl, mode, v => { ctl.value = v; obj[key] = v; edited(); }) }, 'ƒx');
    return rowd(label, h('div', { class: 'with-fx' }, ctl, fx));
  }

  // cor opcional (string "#rrggbb" ou null) com caixa "sem cor"
  function optColor(label, obj, key) {
    const color = h('input', { type: 'color', value: obj[key] || '#ffffff', disabled: obj[key] == null, oninput: e => { obj[key] = e.target.value; edited(); } });
    const none = h('label', { class: 'check' }, h('input', {
      type: 'checkbox',
      checked: obj[key] == null,
      onchange: e => { obj[key] = e.target.checked ? null : color.value; color.disabled = e.target.checked; edited(); },
    }), t('props.semCor'));
    return rowd(label, h('div', { class: 'with-fx' }, color, none));
  }

  function colorField(label, obj, key, also) {
    return row(label, h('input', { type: 'color', value: obj[key], oninput: e => { obj[key] = e.target.value; if (also) also(e.target.value); edited(); } }));
  }

  function strokeFields(o) {
    const bd = o.border;
    return [
      numField(t('ui.largura'), bd, 'width', 0.5, 0.5),
      colorField(t('props.cor'), bd, 'color', v => { if (o.font) o.font.color = v; }),
      row(t('props.estilo'), selectEl(BORDER_STYLES, bd.style, v => { bd.style = v; edited(); })),
    ];
  }

  function borderGroup(o) {
    const bd = o.border;
    const all = v => { BORDER_SIDES.forEach(s => { bd.lines[s[0]] = v; }); edited(); renderProps(); };
    return [
      grp(t('props.borda')),
      h('div', { class: 'checks' }, BORDER_SIDES.map(s => chk(s[1], bd.lines, s[0]))),
      h('div', { class: 'actions tight' },
        h('button', { type: 'button', onclick: () => all(true) }, t('props.todas')),
        h('button', { type: 'button', onclick: () => all(false) }, t('props.nenhuma'))),
      ...strokeFields(o),
    ];
  }

  function dsFieldRows(o) {
    const ds = report.datasets.find(d => d.name === o.dataset);
    const fields = ds ? ds.fields.slice() : [];
    if (o.field && !fields.includes(o.field)) fields.push(o.field);
    return [
      row('Dataset', selectEl([['', '(nenhum)']].concat(report.datasets.map(d => [d.name, d.name])), o.dataset, v => { o.dataset = v || null; o.field = null; edited(); renderProps(); })),
      row(t('tbl.campo'), selectEl([['', '(nenhum)']].concat(fields.map(f => [f, f])), o.field, v => { o.field = v || null; edited(); })),
    ];
  }

  function formatGroup(o) {
    const fm = o.format;
    const idx = fm ? FORMAT_PRESETS.findIndex(p => p[2] === fm.kind && p[3] === fm.formatStr) : -1;
    const opts = [['', '(nenhum)']].concat(FORMAT_PRESETS.map((p, i) => [String(i), p[0] + ': ' + p[1]]), [['custom', t('props.personalizado')]]);
    const out = [grp(t('props.formato')), row(t('props.formato'), selectEl(opts, !fm ? '' : idx >= 0 ? String(idx) : 'custom', v => {
      if (v === '') o.format = null;
      else if (v === 'custom') o.format = { kind: fm ? fm.kind : 'Numeric', formatStr: fm ? fm.formatStr : '' };
      else o.format = { kind: FORMAT_PRESETS[+v][2], formatStr: FORMAT_PRESETS[+v][3] };
      edited();
      renderProps();
    }))];
    if (fm && idx < 0) {
      out.push(
        row(t('err.tipo'), selectEl(FORMAT_KINDS.map(k => [k, k]), fm.kind, v => { fm.kind = v; edited(); })),
        row(t('props.mascara'), h('input', { type: 'text', class: 'mono', value: fm.formatStr, spellcheck: false, oninput: e => { fm.formatStr = e.target.value; edited(); } })));
    }
    return out;
  }

  function highlightGroup(o) {
    const hl = o.highlight;
    const out = [grp(t('props.destaque')), h('label', { class: 'check' }, h('input', {
      type: 'checkbox',
      checked: !!hl,
      onchange: e => { o.highlight = e.target.checked ? { condition: '', fontColor: '#ff0000', fill: null, bold: false } : null; edited(); renderProps(); },
    }), t('props.destaqueCondicional'))];
    if (hl) {
      out.push(exprRow(t('props.condicao'), hl, 'condition', 'expr', true), colorField(t('props.corDaFonte'), hl, 'fontColor'), optColor(t('props.fundo'), hl, 'fill'), h('div', { class: 'checks' }, chk(t('props.negrito'), hl, 'bold')));
    }
    return out;
  }

  const optText = (label, obj, key, ph) => row(label, h('input', { type: 'text', value: obj[key] == null ? '' : obj[key], placeholder: ph, spellcheck: false, oninput: e => { obj[key] = e.target.value || null; edited(); } }));

  const optNum = (label, obj, key, ph) => row(label, h('input', {
    type: 'number',
    min: 0,
    step: 1,
    placeholder: ph,
    value: obj[key] == null ? '' : obj[key],
    oninput: e => { const v = parseFloat(e.target.value); obj[key] = isNaN(v) ? null : Math.max(0, v); edited(); },
  }));

  // lista de strings, uma por linha
  const linesField = (label, obj, key) => rowd(label, h('textarea', {
    rows: 3,
    class: 'mono',
    value: obj[key].join('\n'),
    spellcheck: false,
    oninput: e => { obj[key] = e.target.value.split('\n').map(x => x.trim()).filter(Boolean); edited(); },
  }));

  // escolher o estilo copia fonte, preenchimento e moldura para o objeto, como o designer do FR
  const aplicaStyle = (o, nome) => {
    o.style = nome || null;
    const s = report.styles.find(x => x.name === nome);
    if (!s) return;
    if (s.font) o.font = Object.assign({}, o.font, s.font);
    if (s.fill) o.fill = s.fill;
    if (s.border) o.border = JSON.parse(JSON.stringify(s.border));
  };
  const styleRow = o => row('Style', selectEl([['', '(nenhum)']].concat(report.styles.map(x => [x.name, x.name])), o.style, v => { aplicaStyle(o, v); edited(); renderProps(); }));

  // eventos NomeEvento → procedure; as linhas ficam na closure para aceitar linha ainda vazia
  function eventsEditor(target, names) {
    names = names || EVENT_NAMES;
    const rows = Object.entries(target.events || {});
    const box = h('div', { class: 'events' });
    const commit = () => {
      target.events = {};
      rows.forEach(r => { if (r[0].trim() && r[1].trim()) target.events[r[0].trim()] = r[1].trim(); });
      edited();
    };
    const fill = () => {
      box.textContent = '';
      rows.forEach((r, i) => box.append(h('div', { class: 'ev-row' },
        selectEl(names.concat(names.includes(r[0]) ? [] : [r[0]]).map(n => [n, n]), r[0], v => { if (r[1] === (target.name || 'frxReport1') + r[0]) r[1] = (target.name || 'frxReport1') + v; r[0] = v; fill(); commit(); }),
        h('button', { type: 'button', title: t('props.abreAAba'), onclick: () => openProcedure(r[1].trim()) }, procIndex(report.script, r[1].trim()) >= 0 ? t('props.ir') : t('props.criar')),
        h('button', { type: 'button', class: 'danger', title: t('props.removerEvento'), onclick: () => { rows.splice(i, 1); fill(); commit(); } }, '\u00d7'))));
    };
    fill();
    const add = () => {
      const n = names.find(x => !rows.some(r => r[0] === x));
      if (!n) return;
      rows.push([n, (target.name || 'frxReport1') + n]);
      fill();
      commit();
    };
    return [grp(t('props.eventos')), box,
      h('div', { class: 'actions' }, h('button', { type: 'button', onclick: add }, t('props.adicionarEvento')))];
  }

  // atributos do FR que o editor não mapeia: pares chave/valor que o export reemite
  function extraEditor(target) {
    const rows = (target.extra || []).map(r => [r[0], r[1]]);
    const box = h('div', { class: 'events' });
    const sum = h('summary', null, t(t('props.atributosFrExtras'), rows.length));
    const commit = () => {
      const v = rows.filter(r => r[0].trim());
      if (v.length) target.extra = v.map(r => [r[0].trim(), r[1]]); else delete target.extra;
      sum.textContent = t(t('props.atributosFrExtras'), v.length);
      edited();
    };
    const fill = () => {
      box.textContent = '';
      rows.forEach((r, i) => box.append(h('div', { class: 'ev-row ex-row' },
        h('input', { type: 'text', class: 'mono', value: r[0], placeholder: t('props.atributo'), spellcheck: false, oninput: e => { r[0] = e.target.value; commit(); } }),
        h('input', { type: 'text', class: 'mono', value: r[1], placeholder: t('tbl.valor'), spellcheck: false, oninput: e => { r[1] = e.target.value; commit(); } }),
        h('button', { type: 'button', class: 'danger', title: t('props.removerAtributo'), onclick: () => { rows.splice(i, 1); fill(); commit(); } }, '\u00d7'))));
    };
    fill();
    return [h('details', { class: 'extra' }, sum, box,
      h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => { rows.push(['', '']); fill(); } }, t('props.adicionarAtributo'))))];
  }

  // carrega um PNG como data URL em obj[key]
  function pngPicker(label, obj, key) {
    const file = h('input', {
      type: 'file',
      accept: '.png,.jpg,.jpeg,.gif,.bmp',
      hidden: true,
      onchange: e => {
        const f = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          if (!PNG_RE.test(String(rd.result))) { showAviso(t('props.aImagemPrecisa')); return; }
          hideAviso();
          obj[key] = rd.result;
          edited();
          renderProps();
        };
        rd.readAsDataURL(f);
      },
    });
    return [
      rowd(label, h('div', { class: 'with-fx' }, file,
        h('button', { type: 'button', onclick: () => file.click() }, t('props.carregarPng')),
        h('button', { type: 'button', disabled: !obj[key], onclick: () => { obj[key] = null; edited(); renderProps(); } }, t('props.limpar')))),
      h('p', { class: 'muted pad' }, obj[key] ? t(t('props.pngEmbutido0'), Math.round(obj[key].length * 0.75 / 1024)) : t('props.nenhumaImagem')),
    ];
  }

  function memoFine(o) {
    return [
      grp(t('props.textoAvancado')),
      row(t('props.rotacao'), selectEl(ROTATIONS.map(r => [r, r + '°']), o.rotation, v => { o.rotation = +v; edited(); })),
      numField(t('props.entrelinha'), o, 'lineSpacing', 0, 0.5), numField(t('props.espLetras'), o, 'charSpacing', 0, 0.5), numField(t('props.espParagr'), o, 'paragraphGap', 0, 0.5),
      optNum(t('props.margemX'), o, 'gapX', '2'), optNum(t('props.margemY'), o, 'gapY', '1'), numField(t('props.sombra'), o, 'shadow', 0, 1),
      optText('URL', o, 'url'),
      row('Tag', h('input', { type: 'text', value: o.tagStr, spellcheck: false, oninput: e => { o.tagStr = e.target.value; edited(); } })),
      styleRow(o),
      h('div', { class: 'checks' }, chk(t('props.visivel'), o, 'visible'), chk('HTML', o, 'allowHtml'), chk(t('props.larguraAutomatica'), o, 'autoWidth'),
        chk(t('props.ocultarZeros'), o, 'hideZeros'), chk(t('props.suprimirRepetidos'), o, 'suppressRepeated'), chk(t('props.cortar'), o, 'clipped')),
    ];
  }

  // diálogo de estilos do relatório; redo redesenha o conteúdo
  function openStyleDialog() {
    const dlg = h('dialog', { class: 'expr-dlg' });
    const close = () => { dlg.close(); dlg.remove(); renderProps(); renderCanvas(); };
    const draw = () => dlg.replaceChildren(h('h2', null, t('props.gerenciarEstilos')), ...styleEditor(draw),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'primary', onclick: close }, t('app.fechar'))));
    dlg.addEventListener('cancel', () => { dlg.remove(); renderProps(); renderCanvas(); });
    draw();
    document.body.append(dlg);
    dlg.showModal();
  }

  function styleEditor(redo) {
    const ss = report.styles;
    styleIdx = Math.max(0, Math.min(styleIdx, ss.length - 1));
    const st = ss[styleIdx];
    const refs = (from, to) => report.pages.forEach(p => p.bands.forEach(b => b.objects.forEach(x => { if (x.style === from) x.style = to; })));
    const items = ss.map((x, i) => h('div', { class: 'tree-item' + (i === styleIdx ? ' selected' : ''), onclick: () => { styleIdx = i; redo(); } }, x.name));
    const out = [ss.length ? h('div', null, items) : h('p', { class: 'muted' }, t('props.nenhumStyle')),
      h('div', { class: 'actions' },
        h('button', { type: 'button', onclick: () => {
          let n = 1;
          while (ss.some(x => x.name === 'Style' + n)) n++;
          ss.push({ name: 'Style' + n, font: defaultFont(), border: null, fill: null });
          styleIdx = ss.length - 1;
          changed();
          redo();
        } }, t('props.adicionarStyle')),
        h('button', { type: 'button', class: 'danger', disabled: !st, onclick: () => {
          refs(st.name, null);
          ss.splice(styleIdx, 1);
          changed();
          redo();
        } }, t('props.removerStyle')))];
    if (!st) return out;
    const f = st.font, bd = st.border;
    out.push(row(t('err.nome'), h('input', {
      type: 'text',
      value: st.name,
      spellcheck: false,
      oninput: e => {
        const v = e.target.value.trim();
        const ok = !!v && !ss.some(x => x !== st && x.name === v);
        e.target.classList.toggle('invalid', !ok);
        if (!ok) return;
        refs(st.name, v);
        st.name = v;
        items[styleIdx].textContent = v;
        changed();
      },
    })));
    out.push(h('div', { class: 'checks' }, h('label', { class: 'check' }, h('input', {
      type: 'checkbox',
      checked: !!f,
      onchange: e => { st.font = e.target.checked ? defaultFont() : null; edited(); redo(); },
    }), t('props.fonte'))));
    if (f) {
      out.push(
        row(t('props.fonte'), h('input', { type: 'text', value: f.name, list: 'fonts', oninput: e => { f.name = e.target.value || 'Segoe UI'; edited(); } })),
        h('datalist', { id: 'fonts' }, FONTS.map(n => h('option', { value: n }))),
        row(t('props.tamanho'), h('input', { type: 'number', min: 1, step: 1, value: f.size, oninput: e => { const v = parseFloat(e.target.value); if (v > 0) { f.size = v; edited(); } } })),
        colorField(t('props.cor'), f, 'color'),
        h('div', { class: 'checks' }, chk(t('props.negrito'), f, 'bold'), chk(t('props.italico'), f, 'italic'), chk(t('props.sublinhado'), f, 'underline'), chk(t('props.tachado'), f, 'strike')));
    }
    out.push(optColor(t('props.preenchimento'), st, 'fill'));
    out.push(h('div', { class: 'checks' }, h('label', { class: 'check' }, h('input', {
      type: 'checkbox',
      checked: !!bd,
      onchange: e => { st.border = e.target.checked ? defaultBorder(true) : null; edited(); redo(); },
    }), t('props.borda'))));
    if (bd) {
      out.push(h('div', { class: 'checks' }, BORDER_SIDES.map(x => chk(x[1], bd.lines, x[0]))),
        numField(t('ui.largura'), bd, 'width', 0.5, 0.5), colorField(t('props.cor'), bd, 'color'), row(t('props.estilo'), selectEl(BORDER_STYLES, bd.style, v => { bd.style = v; edited(); })));
    }
    return out;
  }

  function pageGroups(p) {
    const preset = paperPreset(p);
    return [
      h('h2', null, t('props.paginaMm')), nameField(p, 'page'),
      row(t('props.papel'), selectEl(PAPERS.map(x => [x[0], x[0]]).concat([['', t('props.personalizado')]]), preset, v => { if (v) setPaper(p, v); edited(); renderProps(); })),
      row(t('props.orientacao'), selectEl([['Portrait', t('props.retrato')], ['Landscape', t('props.paisagem')]], p.orientation, v => { setOrientation(p, v); edited(); renderProps(); })),
      numField(t('ui.largura'), p, 'paperWidth', 50), numField(t('ui.altura'), p, 'paperHeight', 50),
      numField(t('props.margemEsq'), p.margins, 'left', 0), numField(t('props.margemDir'), p.margins, 'right', 0),
      numField(t('props.margemSup'), p.margins, 'top', 0), numField(t('props.margemInf'), p.margins, 'bottom', 0),
      grp(t('props.colunas')), numField(t('props.colunas'), p, 'columns', 0), numField(t('props.largColuna'), p, 'columnWidth', 0, 0.5),
      grp(t('props.impressao')),
      h('div', { class: 'checks' }, chk(t('props.sobreAPagina'), p, 'printOnPreviousPage'), chk(t('props.tituloAntesDo'), p, 'titleBeforeHeader'), chk(t('props.espelharMargens'), p, 'mirrorMargins')),
      grp(t('props.fundo')), ...pngPicker(t('tbl.imagem'), p, 'background'),
      ...eventsEditor(p, PAGE_EVENTS), ...extraEditor(p),
      report.pages.length > 1 ? h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: () => removePage(pg) }, t('ui.removerPagina'))) : null,
    ];
  }

  function reportGroups() {
    return h('div', { class: 'report-opts' }, h('h2', null, t('err.relatorio')),
      rowd(t('props.descricao'), h('textarea', { rows: 3, value: report.description, oninput: e => { report.description = e.target.value; changed(); } })),
      row(t('props.autor'), h('input', { type: 'text', value: report.author, spellcheck: false, oninput: e => { report.author = e.target.value; changed(); } })),
      report.parent ? h('p', { class: 'muted' }, t('props.herdaDe', report.parent)) : null,
      h('div', { class: 'actions' }, h('button', { type: 'button', onclick: openStyleDialog }, t('props.gerenciarEstilos'))),
      ...eventsEditor(report, REPORT_EVENTS), ...extraEditor(report));
  }

  function dialogProps() {
    const p = curPage(), c = selCtl();
    if (c) {
      const k = c.kind;
      return [h('h2', null, t(t('props.controle0'), ctlLabel(c).toLowerCase())), nameField(c, 'ctl'),
        numField(t('tbl.esquerda'), c, 'left', 0), numField(t('tbl.topo'), c, 'top', 0), numField(t('ui.largura'), c, 'width', GRID), numField(t('ui.altura'), c, 'height', GRID),
        k === 'Custom' ? row(t('props.classe'), h('input', { type: 'text', value: c.class || '', title: c.class || '', readOnly: true })) : null,
        CAPTION_KINDS.includes(k) ? row(t('props.legenda'), h('input', { type: 'text', value: c.caption, spellcheck: false, oninput: e => { c.caption = e.target.value; edited(); } })) : null,
        ['Edit', 'ComboBox', 'DateEdit'].includes(k) ? row(t('tbl.texto'), h('input', { type: 'text', value: c.text, spellcheck: false, oninput: e => { c.text = e.target.value; edited(); } })) : null,
        k === 'Button' || k === 'BitBtn' ? row(t('props.resultado'), selectEl([['0', t('ui.nenhum')], ['1', 'OK'], ['2', 'Cancel']], String(c.modalResult), v => { c.modalResult = parseInt(v, 10); edited(); })) : null,
        k === 'ComboBox' ? rowd(t('props.itens'), h('textarea', { rows: 5, spellcheck: false, value: c.items.join('\n'), oninput: e => { c.items = e.target.value.split('\n').filter(x => x !== ''); edited(); } })) : null,
        k === 'CheckBox' ? h('div', { class: 'checks' }, chk(t('props.marcada'), c, 'checked')) : null,
        ...eventsEditor(c, CONTROL_EVENTS), ...extraEditor(c),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: () => removeControl(c) }, t('props.removerControle')))];
    }
    return [h('h2', null, t('props.paginaDeDialogo')), nameField(p, 'page'),
      row(t('props.legenda'), h('input', { type: 'text', value: p.caption, spellcheck: false, oninput: e => { p.caption = e.target.value; edited(); } })),
      numField(t('ui.largura'), p, 'width', 40), numField(t('ui.altura'), p, 'height', 40),
      ...eventsEditor(p, DIALOG_EVENTS), ...extraEditor(p),
      report.pages.length > 1 ? h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: () => removePage(pg) }, t('ui.removerPagina'))) : null,
      h('p', { class: 'muted' }, t('props.arrasteUmControle')),
      reportGroups()];
  }

  function renderProps() {
    fillProps($('props'));
    if (selObjs().length < 2) foldGroups($('props'));
  }

  // campos que valem para todos os selecionados; valor diferente entre eles aparece vazio
  function multiProps(os) {
    const same = get => { const v = get(os[0]); return os.every(x => get(x) === v) ? v : null; };
    const all = (f, ok) => { os.filter(ok || (() => true)).forEach(f); edited(); };
    const num = (label, key, min) => row(label, h('input', { type: 'number', step: 1, value: same(o => o[key]) ?? '', placeholder: '\u2014',
      oninput: e => { const v = parseFloat(e.target.value); if (!isNaN(v)) all(o => { o[key] = round5(Math.max(min, v)); }); } }));
    const box = (label, get, set, ok) => {
      const v = same(get);
      const i = h('input', { type: 'checkbox', checked: v === true, onchange: e => all(o => set(o, e.target.checked), ok) });
      i.indeterminate = v == null;
      return h('label', { class: 'check' }, i, label);
    };
    const out = [num(t('tbl.esquerda'), 'left', 0), num(t('tbl.topo'), 'top', 0), num(t('ui.largura'), 'width', GRID), num(t('ui.altura'), 'height', 0),
      h('div', { class: 'checks' }, box(t('props.visivel'), o => !!o.visible, (o, v) => { o.visible = v; }))];
    const memos = os.filter(o => o.font);
    if (memos.length === os.length) {
      const f = g => same(o => g(o.font));
      const st = k => box(t('props.' + k[1]), o => !!(o.font && o.font[k[0]]), (o, v) => { o.font[k[0]] = v; }, o => o.font);
      out.push(grp(t('props.fonte')),
        row(t('props.fonte'), h('input', { type: 'text', value: f(x => x.name) ?? '', placeholder: '\u2014', list: 'fonts', oninput: e => { if (e.target.value) all(o => { o.font.name = e.target.value; }); } })),
        h('datalist', { id: 'fonts' }, FONTS.map(n => h('option', { value: n }))),
        row(t('props.tamanho'), h('input', { type: 'number', min: 1, step: 1, value: f(x => x.size) ?? '', placeholder: '\u2014', oninput: e => { const v = parseFloat(e.target.value); if (v > 0) all(o => { o.font.size = v; }); } })),
        row(t('props.cor'), h('input', { type: 'color', value: f(x => x.color) || '#000000', oninput: e => all(o => { o.font.color = e.target.value; }) })),
        h('div', { class: 'checks' }, [['bold', 'negrito'], ['italic', 'italico'], ['underline', 'sublinhado'], ['strike', 'tachado']].map(st)));
      if (os.every(o => 'align' in o)) out.push(row(t('props.alinhamento'), selectEl(ALIGNS, same(o => o.align), v => all(o => { o.align = v; }))),
        row('Vertical', selectEl(VALIGNS, same(o => o.valign), v => all(o => { o.valign = v; }))));
    }
    if (os.every(o => 'fill' in o)) out.push(grp(t('props.preenchimento')), row(t('props.cor'), h('div', { class: 'with-fx' },
      h('input', { type: 'color', value: same(o => o.fill) || '#ffffff', oninput: e => all(o => { o.fill = e.target.value; }) }),
      h('button', { type: 'button', onclick: () => { all(o => { o.fill = null; }); renderProps(); } }, t('props.semCor')))));
    if (os.every(o => o.border)) out.push(grp(t('props.borda')),
      row(t('ui.largura'), h('input', { type: 'number', min: 0.5, step: 0.5, value: same(o => o.border.width) ?? '', placeholder: '\u2014', oninput: e => { const v = parseFloat(e.target.value); if (v > 0) all(o => { o.border.width = v; }); } })),
      row(t('props.cor'), h('input', { type: 'color', value: same(o => o.border.color) || '#000000', oninput: e => all(o => { o.border.color = e.target.value; }) })),
      row(t('props.estilo'), selectEl(BORDER_STYLES, same(o => o.border.style), v => all(o => { o.border.style = v; }))));
    if (os.every(o => o.border && o.border.lines)) out.push(h('div', { class: 'checks' }, BORDER_SIDES.map(sd => box(sd[1], o => !!o.border.lines[sd[0]], (o, v) => { o.border.lines[sd[0]] = v; }))));
    return out;
  }

  function fillProps(box) {
    box.textContent = '';
    renderTree();
    trackExtra();
    if (curPage().kind === 'Dialog') { box.append(...dialogProps().filter(Boolean)); return; }
    const b = selBand();
    const o = selObj();
    if (selObjs().length > 1) {
      box.append(h('h2', null, t(t('props.0ObjetosSelecionados'), selObjs().length)), ...multiProps(selObjs()), ...alignBar(),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: removeSelected }, t('props.removerObjetos'))));
      return;
    }
    if (o) {
      box.append(h('h2', null, t(t('props.objeto0'), OBJ_LABEL[o.kind].toLowerCase())), nameField(o, 'obj'),
        (report.inherited || []).includes(o.name) ? h('p', { class: 'muted' }, t('props.herdado')) : null,
        numField(t('tbl.esquerda'), o, 'left', 0), numField(t('tbl.topo'), o, 'top', 0),
        numField(t('ui.largura'), o, 'width', GRID), numField(t('ui.altura'), o, 'height', o.kind === 'Line' ? 0 : GRID));
      if (MEMO_KINDS.includes(o.kind)) {
        const f = o.font;
        box.append(
          exprRow(t('tbl.texto'), o, 'text', 'text', true),
          row(t('props.fonte'), h('input', { type: 'text', value: f.name, list: 'fonts', oninput: e => { f.name = e.target.value || 'Segoe UI'; edited(); } })),
          h('datalist', { id: 'fonts' }, FONTS.map(n => h('option', { value: n }))),
          row(t('props.tamanho'), h('input', { type: 'number', min: 1, step: 1, value: f.size, oninput: e => { const v = parseFloat(e.target.value); if (v > 0) { f.size = v; edited(); } } })),
          colorField(t('props.cor'), f, 'color'),
          row(t('props.alinhamento'), selectEl(ALIGNS, o.align, v => { o.align = v; edited(); })),
          row('Vertical', selectEl(VALIGNS, o.valign, v => { o.valign = v; edited(); })),
          h('div', { class: 'checks' }, chk(t('props.negrito'), f, 'bold'), chk(t('props.italico'), f, 'italic'), chk(t('props.sublinhado'), f, 'underline'), chk(t('props.tachado'), f, 'strike'), chk(t('props.quebraDeLinha'), o, 'wordWrap'), chk(t('props.esticarAltura'), o, 'stretch')),
          ...memoFine(o),
          grp(t('props.preenchimento')), optColor(t('props.cor'), o, 'fill'),
          ...borderGroup(o), ...formatGroup(o), ...highlightGroup(o));
      } else if (o.kind === 'Picture') {
        box.append(...dsFieldRows(o),
          h('div', { class: 'checks' }, chk(t('props.esticar'), o, 'stretched'), chk(t('props.manterProporcao'), o, 'keepAspect'), chk(t('props.centralizar'), o, 'center')),
          grp(t('tbl.imagem')), ...pngPicker(t('props.arquivo'), o, 'image'),
          grp(t('props.preenchimento')), optColor(t('props.cor'), o, 'fill'), ...borderGroup(o));
      } else if (o.kind === 'CheckBox') {
        box.append(...dsFieldRows(o),
          row(t('props.estilo'), selectEl(CHECK_STYLES, o.checkStyle, v => { o.checkStyle = v; edited(); })),
          h('div', { class: 'checks' }, chk(t('props.marcada'), o, 'checked')),
          exprRow(t('props.expressao'), o, 'text', 'expr', false),
          grp(t('props.preenchimento')), optColor(t('props.cor'), o, 'fill'), ...borderGroup(o));
      } else if (o.kind === 'Barcode') {
        box.append(
          row(t('err.tipo'), selectEl(BAR_TYPES.map(t => [t, t]), o.barType, v => { o.barType = v; edited(); })),
          exprRow(t('props.conteudo'), o, 'text', 'text', false),
          h('div', { class: 'checks' }, chk(t('props.mostrarTexto'), o, 'showText')),
          ...borderGroup(o));
      } else if (o.kind === 'Shape') {
        box.append(row(t('tbl.forma'), selectEl(SHAPES, o.shape, v => { o.shape = v; edited(); })),
          grp(t('props.preenchimento')), optColor(t('props.cor'), o, 'fill'), grp(t('tbl.traco')), ...strokeFields(o));
      } else if (o.kind === 'Gradient') {
        box.append(row(t('props.estilo'), selectEl(GRADIENTS, o.gradient, v => { o.gradient = v; edited(); })),
          optColor(t('props.corInicial'), o, 'fill'), optColor(t('props.corFinal'), o, 'endColor'), ...borderGroup(o));
      } else if (o.kind === 'Rich') {
        box.append(exprRow('RTF', o, 'text', 'text', true),
          h('p', { class: 'muted pad' }, t('props.textoPuroTambem')),
          grp(t('props.preenchimento')), optColor(t('props.cor'), o, 'fill'), ...borderGroup(o));
      } else if (o.kind === 'Raw') {
        box.append(h('p', { class: 'muted pad' }, t('props.componentePreservadoCo')), h('p', { class: 'muted pad mono' }, rawClass(o)));
      } else if (o.kind === 'SubReport') {
        const names = report.pages.filter(p => p.kind === 'Report').map(p => p.name).filter(n => n !== curPage().name);
        if (o.page && !names.includes(o.page)) names.push(o.page);
        box.append(row(t('err.pagina'), selectEl([['', '(nenhuma)']].concat(names.map(n => [n, n])), o.page, v => { o.page = v || null; edited(); })));
      } else if (o.kind === 'CrossTab') {
        box.append(row('Dataset', selectEl([['', '(nenhum)']].concat(report.datasets.map(d => [d.name, d.name])), o.dataset, v => { o.dataset = v || null; edited(); })),
          linesField(t('props.linhas'), o, 'rowFields'), linesField(t('props.colunas'), o, 'columnFields'), linesField(t('props.celulas'), o, 'cellFields'),
          h('p', { class: 'muted pad' }, t('props.umCampoPor')));
      } else {
        box.append(grp(t('tbl.traco')), ...strokeFields(o),
          h('div', { class: 'checks' }, chk(t('props.setaNoInicio'), o, 'arrowStart'), chk(t('props.setaNoFim'), o, 'arrowEnd'), chk('Diagonal', o, 'diagonal')));
      }
      if (o.kind !== 'Raw') box.append(...eventsEditor(o), ...extraEditor(o));
      box.append(...alignBar(), h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: () => removeObject(b, o) }, t('props.removerObjeto'))));
    } else if (b && !b.virtual) {
      box.append(h('h2', null, t(t('props.banda0'), BAND_LABEL[b.kind].toLowerCase())), nameField(b, 'band'), numField(t('ui.altura'), b, 'height', 8));
      if (DATA_BANDS.includes(b.kind)) {
        box.append(row('Dataset', selectEl([['', '(nenhum)']].concat(report.datasets.map(d => [d.name, d.name])), b.dataset, v => { b.dataset = v || null; edited(); renderCanvas(); })));
      }
      if (b.kind === 'GroupHeader') box.append(exprRow(t('props.condicao'), b, 'condition', 'group', false));
      const kids = curPage().bands.filter(x => x.kind === 'Child' && x !== b);
      box.append(
        row(t('tbl.bandaFilha'), selectEl([['', '(nenhuma)']].concat(kids.map(x => [x.name, x.name])), b.child, v => { b.child = v || null; edited(); })),
        h('div', { class: 'checks' }, chk(t('ui.novaPagina'), b, 'startNewPage'), chk(t('props.esticar'), b, 'stretch')));
      if (DATA_BANDS.includes(b.kind)) {
        box.append(grp(t('props.colunasELinhas')), numField(t('props.colunas'), b, 'columns', 0), numField(t('props.largColuna'), b, 'columnWidth', 0), numField(t('ui.espaco'), b, 'columnGap', 0),
          numField(t('props.noDeLinhas'), b, 'rowCount', 0), exprRow(t('props.filtro'), b, 'filter', 'expr', false));
      }
      box.append(grp(t('props.impressao')),
        h('div', { class: 'checks' }, chk(t('props.visivel'), b, 'visible'), chk(t('props.permitirQuebra'), b, 'allowSplit'), chk(t('props.manterJunto'), b, 'keepTogether'), chk(t('props.manterCabecalho'), b, 'keepHeader'),
          chk(t('props.repetirEmNova'), b, 'reprintOnNewPage'), chk(t('props.naPrimeiraPagina'), b, 'printOnFirstPage'), chk(t('props.naUltimaPagina'), b, 'printOnLastPage')),
        ...eventsEditor(b, BAND_EVENTS), ...extraEditor(b),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: () => removeBand(b) }, t('props.removerBanda'))));
    } else {
      box.append(h('p', { class: 'muted' }, t('props.selecioneUmaBanda')),
        ...pageGroups(curPage()).filter(Boolean),
        reportGroups());
    }
  }

  // ----- aba Dados -----
  function renderDataList() {
    const box = $('data-list');
    box.textContent = '';
    box.append(h('h2', null, 'Datasets'));
    report.datasets.forEach((d, i) => box.append(h('button', {
      type: 'button',
      class: 'item' + (i === dsIndex ? ' selected' : ''),
      onclick: () => { dsIndex = i; renderDataList(); renderDataDetail(); },
    }, d.name)));
    box.append(h('div', { class: 'actions' },
      h('button', { type: 'button', onclick: addDataset }, t('ui.adicionar')),
      h('button', { type: 'button', class: 'danger', disabled: !report.datasets[dsIndex], onclick: removeDataset }, t('ui.remover'))),
      h('h2', null, t('err.relatorio')),
      h('button', { type: 'button', class: 'item' + (dsIndex < 0 ? ' selected' : ''), onclick: () => { dsIndex = -1; renderDataList(); renderDataDetail(); } }, t('data.conexoesVariaveis')));
  }

  function addDataset() {
    let i = 1;
    while (report.datasets.some(d => d.name === 'Query' + i)) i++;
    report.datasets.push({ name: 'Query' + i, connection: 'Dbx', sql: '', fields: [], database: null, params: [], master: null });
    dsIndex = report.datasets.length - 1;
    changed();
    renderLeft();
    renderDataList();
    renderDataDetail();
  }

  function removeDataset() {
    const d = report.datasets[dsIndex];
    if (!d || !confirm(t(t('data.removerODataset'), d.name))) return;
    report.datasets.splice(dsIndex, 1);
    report.datasets.forEach(x => { if (x.master === d.name) x.master = null; });
    report.pages.forEach(p => p.bands.forEach(b => {
      if (b.dataset === d.name) b.dataset = null;
      b.objects.forEach(x => { if (x.dataset === d.name) { x.dataset = null; x.field = null; } });
    }));
    dsIndex = Math.max(0, Math.min(dsIndex, report.datasets.length - 1));
    changed();
    renderAll();
  }

  async function detectFields(d, status, btn) {
    status.className = 'status';
    status.textContent = t('data.consultando');
    btn.disabled = true;
    try {
      const res = await fetch('/api/fields', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sql: d.sql }) });
      const text = await res.text();
      if (!res.ok) throw new Error(text || 'HTTP ' + res.status);
      d.fields = JSON.parse(text).map(String);
      changed();
      renderLeft();
      renderDataDetail();
      const st = $('data-detail').querySelector('.status');
      st.textContent = t(t('data.0CampoS'), d.fields.length);
    } catch (err) {
      status.className = 'status err';
      status.textContent = t(t('data.falhaAoDetectar'), err.message);
      btn.disabled = false;
    }
  }

  function renderDataDetail() {
    const box = $('data-detail');
    box.textContent = '';
    const d = report.datasets[dsIndex];
    trackExtra();
    if (!d) { if (!report.datasets.length) box.append(h('p', { class: 'muted' }, t('data.adicioneUmDataset'))); box.append(connectionsSection(), variablesSection()); foldGroups(box); return; }
    const status = h('span', { class: 'status' });
    const btn = h('button', { type: 'button', onclick: () => detectFields(d, status, btn) }, t('data.detectarCampos'));
    box.append(
      h('h2', null, 'Dataset'),
      row(t('err.nome'), h('input', {
        type: 'text',
        value: d.name,
        spellcheck: false,
        oninput: e => {
          const v = e.target.value.trim();
          const ok = NAME_RE.test(v) && !report.datasets.some(x => x !== d && x.name === v);
          e.target.classList.toggle('invalid', !ok);
          if (!ok) return;
          report.pages.forEach(p => p.bands.forEach(b => {
            if (b.dataset === d.name) b.dataset = v;
            b.objects.forEach(x => { if (x.dataset === d.name) x.dataset = v; });
          }));
          report.datasets.forEach(x => { if (x.master === d.name) x.master = v; });
          d.name = v;
          changed();
          renderDataList();
          renderLeft();
          renderCanvas();
          renderProps();
        },
      })),
      row(t('err.tipo'), selectEl(CONNECTIONS, d.connection, v => { d.connection = v; changed(); })),
      row(t('tbl.componente'), h('input', { type: 'text', value: d.component || '', list: 'dscomp', placeholder: t('data.padraoPeloTipo'), spellcheck: false, oninput: e => { const v = e.target.value.trim(); if (v) d.component = v; else delete d.component; changed(); } })),
      h('datalist', { id: 'dscomp' }, h('option', { value: 'TfrxFDQuery' })),
      row(t('data.conexao'), selectEl([['', '(nenhuma)']].concat(report.connections.map(c => [c.name, c.name])), d.database, v => { d.database = v || null; changed(); })),
      row(t('data.mestre'), selectEl([['', '(nenhum)']].concat(masterCandidates(report, d).filter(x => x !== d).map(x => [x.name, x.name])), d.master, v => { d.master = v || null; changed(); })),
      h('label', { class: 'row top' }, h('span', null, 'SQL'), h('textarea', { class: 'mono', spellcheck: false, value: d.sql, oninput: e => { d.sql = e.target.value; changed(); } })),
      h('div', { class: 'actions' }, btn, h('button', { type: 'button', onclick: () => openQueryBuilder(d) }, t('data.montarSql')), status),
      paramsSection(d),
      h('p', null),
      row(t('ui.campos'), h('input', {
        type: 'text',
        class: 'mono',
        value: d.fields.join(', '),
        placeholder: t('data.exFields'),
        spellcheck: false,
        oninput: e => { d.fields = e.target.value.split(',').map(s => s.trim()).filter(Boolean); changed(); renderLeft(); },
      })),
      dbTestSection(d),
      sampleSection(d),
      ...extraEditor(d),
    );
    foldGroups(box);
  }

  function paramsSection(d) {
    const sec = h('section', { class: 'params' }, h('h2', null, t('data.parametros')),
      h('p', { class: 'muted' }, t('data.useNomeNo')));
    d.params.forEach((p, i) => {
      const ctl = h('input', { type: 'text', class: 'mono', value: p.expression, spellcheck: false, placeholder: t('tbl.expressao'), oninput: e => { p.expression = e.target.value; changed(); } });
      sec.append(h('div', { class: 'param-row' },
        h('input', {
          type: 'text',
          value: p.name,
          spellcheck: false,
          placeholder: t('err.nome'),
          oninput: e => {
            const n = e.target.value.trim();
            const ok = NAME_RE.test(n) && !d.params.some(x => x !== p && x.name === n);
            e.target.classList.toggle('invalid', !ok);
            if (ok) { p.name = n; changed(); }
          },
        }),
        selectEl(PARAM_TYPES.map(t => [t, t]), p.dataType, v => { p.dataType = v; changed(); }),
        ctl,
        h('button', { type: 'button', class: 'fx', title: t('props.editorDeExpressao'), onclick: () => openExpr(ctl, 'expr', t => { ctl.value = t; p.expression = t; changed(); }) }, 'ƒx'),
        h('button', { type: 'button', class: 'danger', title: t('data.removerParametro'), onclick: () => { d.params.splice(i, 1); changed(); renderDataDetail(); } }, t('ui.remover'))));
    });
    sec.append(h('div', { class: 'actions' },
      h('button', { type: 'button', onclick: () => {
        let n = 1;
        while (d.params.some(x => x.name === 'Param' + n)) n++;
        d.params.push({ name: 'Param' + n, dataType: 'ftString', expression: '' });
        changed();
        renderDataDetail();
      } }, t('data.adicionarParametro')),
      h('button', { type: 'button', onclick: () => {
        const miss = sqlParams(d.sql).filter(n => !d.params.some(x => x.name === n));
        miss.forEach(n => d.params.push({ name: n, dataType: 'ftString', expression: '' }));
        if (miss.length) { changed(); renderDataDetail(); }
      } }, t('data.sincronizarParams'))));
    return sec;
  }

  // assistente de conexão: preenche a conexão c (ou cria uma nova) e testa com um SELECT trivial
  function openConnWizard(c) {
    const s = { type: 'mssql', host: '', port: '1433', database: '', user: '', password: '' };
    const dlg = h('dialog', { class: 'expr-dlg conn-dlg' });
    const close = () => { dlg.close(); dlg.remove(); };
    const out = h('p', { class: 'muted' });
    const inp = (k, type) => h('input', { type: type || 'text', value: s[k], spellcheck: false, autocomplete: 'off', oninput: e => { s[k] = e.target.value; } });
    const port = inp('port');
    const kind = selectEl(DB_TYPES.map(x => [x[0], x[1]]), s.type, v => { s.type = v; s.port = port.value = DB_TYPES.find(x => x[0] === v)[2]; });
    dlg.append(
      h('h2', null, t('conn.assistente')),
      row(t('err.tipo'), kind),
      row(t('conn.servidor'), inp('host')),
      row(t('conn.porta'), port),
      row(t('data.banco'), inp('database')),
      row(t('conn.usuario'), inp('user')),
      row(t('conn.senha'), inp('password', 'password')),
      out,
      h('div', { class: 'actions' },
        h('button', { type: 'button', onclick: async () => {
          out.textContent = t('conn.testando');
          try {
            await queryDb({ connections: [Object.assign({ name: 'T' }, buildConn(s))] }, { database: 'T', sql: s.type === 'fb' ? 'SELECT 1 FROM RDB$DATABASE' : 'SELECT 1' }, [], 1);
            out.textContent = t('conn.ok');
          } catch (e) { out.textContent = e.message; }
        } }, t('conn.testar')),
        h('button', { type: 'button', class: 'primary', onclick: () => {
          const v = buildConn(s);
          if (c) Object.assign(c, v);
          else {
            let n = 1;
            while (allNames(report).has('Conn' + n)) n++;
            report.connections.push(Object.assign({ name: 'Conn' + n, loginPrompt: false }, v));
          }
          changed();
          close();
          renderDataDetail();
        } }, t('conn.aplicar')),
        h('button', { type: 'button', onclick: close }, t('props.cancelar'))));
    dlg.addEventListener('cancel', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }

  function connectionsSection() {
    const sec = h('section', { class: 'conns' }, h('h2', null, t('data.conexoes')),
      h('p', { class: 'muted' }, t('data.adoStringDe')));
    report.connections.forEach((c, i) => {
      sec.append(h('div', { class: 'conn-card' },
        row(t('err.nome'), h('input', {
          type: 'text',
          value: c.name,
          spellcheck: false,
          oninput: e => {
            const v = e.target.value.trim();
            const ok = NAME_RE.test(v) && (v === c.name || !allNames(report).has(v));
            e.target.classList.toggle('invalid', !ok);
            if (!ok) return;
            report.datasets.forEach(x => { if (x.database === c.name) x.database = v; });
            c.name = v;
            changed();
          },
        })),
        row(t('err.tipo'), selectEl(CONNECTIONS, c.kind, v => { c.kind = v; changed(); })),
        row(t('data.banco'), h('input', { type: 'text', class: 'mono', value: c.databaseName, spellcheck: false, oninput: e => { c.databaseName = e.target.value; changed(); } })),
        row('Login', h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: c.loginPrompt, onchange: e => { c.loginPrompt = e.target.checked; changed(); } }), t('data.pedirLogin'))),
        row('Params', h('textarea', { class: 'mono', rows: 3, spellcheck: false, value: c.params.join('\n'), placeholder: 'Provider=...', oninput: e => { c.params = e.target.value.split('\n').map(x => x.trim()).filter(Boolean); changed(); } })),
        ...extraEditor(c),
        h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => openConnWizard(c) }, t('conn.assistente')), h('button', { type: 'button', class: 'danger', onclick: () => {
          report.datasets.forEach(x => { if (x.database === c.name) x.database = null; });
          report.connections.splice(i, 1);
          changed();
          renderDataDetail();
        } }, t('data.removerConexao')))));
    });
    sec.append(h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => {
      let n = 1;
      while (allNames(report).has('Conn' + n)) n++;
      report.connections.push({ name: 'Conn' + n, kind: 'Dbx', databaseName: '', loginPrompt: false, params: [] });
      changed();
      renderDataDetail();
    } }, t('data.adicionarConexao')), h('button', { type: 'button', onclick: () => openConnWizard(null) }, t('conn.assistente'))));
    return sec;
  }

// montador de SELECT: tabelas do banco, campos, junções, WHERE e ORDER BY; "Gerar" grava o SQL no dataset
function openQueryBuilder(d) {
const st = { tables: [], fields: [], where: [], order: [] };
let catalog = [], status = '';
const dlg = h('dialog', { class: 'expr-dlg qb-dlg' });
const tn = c => (c.schema && !['public', 'dbo'].includes(c.schema) ? sqlIdent(c.schema) + '.' : '') + sqlIdent(c.name);
// campos conhecidos da tabela: catálogo do banco; sem ele, os do dataset quando há uma tabela só
const fieldsOf = name => { const c = catalog.find(x => tn(x) === name); return c ? c.fields : st.tables.length === 1 ? d.fields : []; };
const cols = tabs => tabs.flatMap(x => fieldsOf(x.name).map(f => x.name + '.' + sqlIdent(f)));
const pick = (opts, val, on, ph) => opts.length
? selectEl([['', ph]].concat(opts.map(o => [o, o])), val, on)
: h('input', { type: 'text', class: 'mono', value: val, spellcheck: false, placeholder: ph, oninput: e => on(e.target.value) });
const close = () => { dlg.close(); dlg.remove(); };
const load = async force => {
status = t('data.consultando');
draw();
try { catalog = await queryTables(report, d, force); status = t('data.0Tabelas', catalog.length); } catch (err) { status = err.message; }
draw();
};
const draw = () => {
dlg.textContent = '';
const sql = () => buildSql(qbSpec(st)) || t('data.informeATabela');
const pre = h('pre', { class: 'mono qb-sql' }, sql());
const upd = () => { pre.textContent = sql(); };
const all = cols(st.tables);
const newTable = h('input', { type: 'text', class: 'mono', spellcheck: false, placeholder: t('data.nomeDaTabela'), list: 'qb-tabelas' });
const addTable = () => {
const name = newTable.value.trim();
if (!name || st.tables.some(x => x.name === name)) return;
st.tables.push({ name, join: { type: 'INNER', left: '', right: '' } });
draw();
};
newTable.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addTable(); } });
dlg.append(
h('h2', null, t('data.montarSql')),
h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => load(true) }, t('data.carregarTabelas')), h('span', { class: 'muted' }, status)),
h('h2', null, t('data.tabelasJuncoes')),
st.tables.map((x, i) => h('div', { class: 'qb-row qb-join' },
h('span', { class: 'mono' }, x.name),
i ? selectEl(JOIN_TYPES.map(o => [o, o]), x.join.type, v => { x.join.type = v; upd(); }) : h('span'),
i ? pick(cols(st.tables.slice(0, i)), x.join.left, v => { x.join.left = v; upd(); }, '(campo)') : h('span'),
i ? pick(cols([x]), x.join.right, v => { x.join.right = v; upd(); }, '(campo)') : h('span'),
h('button', { type: 'button', class: 'danger', onclick: () => { qbRemoveTable(st, i); draw(); } }, t('ui.remover')))),
h('datalist', { id: 'qb-tabelas' }, catalog.map(c => h('option', { value: tn(c) }))),
h('div', { class: 'qb-row qb-add' }, newTable, h('button', { type: 'button', onclick: addTable }, t('data.adicionarTabela'))),
h('h2', null, t('ui.campos')),
st.tables.map(x => {
const fs = fieldsOf(x.name);
return row(x.name, fs.length
? h('div', { class: 'checks qb-fields' }, fs.map(f => h('label', { class: 'check' },
h('input', { type: 'checkbox', checked: st.fields.some(y => y.t === x.name && y.f === f), onchange: e => {
const i = st.fields.findIndex(y => y.t === x.name && y.f === f);
if (e.target.checked && i < 0) st.fields.push({ t: x.name, f });
else if (!e.target.checked && i >= 0) st.fields.splice(i, 1);
upd();
} }), f)))
: h('input', { type: 'text', class: 'mono', value: st.fields.filter(y => y.t === x.name).map(y => y.f).join(', '), placeholder: t('data.idNomeVazio'), spellcheck: false, oninput: e => {
st.fields = st.fields.filter(y => y.t !== x.name).concat(e.target.value.split(',').map(y => y.trim()).filter(Boolean).map(f => ({ t: x.name, f, raw: true })));
upd();
} }));
}),
h('h2', null, t('data.condicoesWhere')),
st.where.map((w, i) => h('div', { class: 'qb-row' },
pick(all, w.field, v => { w.field = v; upd(); }, '(campo)'),
selectEl(WHERE_OPS.map(o => [o, o]), w.op, v => { w.op = v; upd(); }),
h('input', { type: 'text', class: 'mono', value: w.value, spellcheck: false, placeholder: t('data.valorParamOu'), oninput: e => { w.value = e.target.value; upd(); } }),
h('button', { type: 'button', class: 'danger', onclick: () => { st.where.splice(i, 1); draw(); } }, t('ui.remover')))),
h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => { st.where.push({ field: '', op: '=', value: '' }); draw(); } }, t('data.adicionarCondicao'))),
h('h2', null, t('data.ordenacaoOrderBy')),
st.order.map((o, i) => h('div', { class: 'qb-row qb-order' },
pick(all, o.field, v => { o.field = v; upd(); }, '(campo)'),
selectEl([['ASC', 'ASC'], ['DESC', 'DESC']], o.dir, v => { o.dir = v; upd(); }),
h('button', { type: 'button', class: 'danger', onclick: () => { st.order.splice(i, 1); draw(); } }, t('ui.remover')))),
h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => { st.order.push({ field: '', dir: 'ASC' }); draw(); } }, t('data.adicionarOrdenacao'))),
pre,
h('div', { class: 'actions' },
h('button', { type: 'button', class: 'primary', onclick: () => {
const q = buildSql(qbSpec(st));
if (!q) return;
d.sql = q;
changed();
close();
renderDataDetail();
} }, t('data.gerarSql')),
h('button', { type: 'button', onclick: close }, t('props.cancelar'))));
};
dlg.addEventListener('cancel', () => dlg.remove());
document.body.append(dlg);
draw();
dlg.showModal();
if (connOf(report, d)) load(false);
}

  function variablesSection() {
    const sec = h('section', { class: 'vars' }, h('h2', null, t('data.variaveisDoRelatorio')),
      h('p', { class: 'muted' }, t('data.oValorE')));
    report.variables.forEach((v, i) => {
      const ctl = h('input', { type: 'text', class: 'mono', value: v.value, spellcheck: false, placeholder: t('tbl.expressao'), oninput: e => { v.value = e.target.value; changed(); } });
      sec.append(h('div', { class: 'var-row' },
        h('input', {
          type: 'text',
          value: v.name,
          spellcheck: false,
          placeholder: t('err.nome'),
          oninput: e => {
            const n = e.target.value.trim();
            const ok = NAME_RE.test(n) && !report.variables.some(x => x !== v && x.name === n);
            e.target.classList.toggle('invalid', !ok);
            if (ok) { v.name = n; changed(); }
          },
        }),
        ctl,
        h('button', { type: 'button', class: 'fx', title: t('props.editorDeExpressao'), onclick: () => openExpr(ctl, 'expr', t => { ctl.value = t; v.value = t; changed(); }) }, '\u0192x'),
        h('button', { type: 'button', class: 'danger', title: t('data.removerVariavel'), onclick: () => { report.variables.splice(i, 1); changed(); renderDataDetail(); } }, t('ui.remover'))));
    });
    sec.append(h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => {
      let n = 1;
      while (report.variables.some(x => x.name === 'Var' + n)) n++;
      report.variables.push({ name: 'Var' + n, value: '' });
      changed();
      renderDataDetail();
    } }, t('data.adicionarVariavel'))));
    return sec;
  }

  // ----- geral -----
  // ----- testar a query no banco -----
  const dbTest = new Map();
  function dbTestSection(d) {
    let s = dbTest.get(d.name);
    if (!s) { s = { vals: new Map(), res: null, err: '' }; dbTest.set(d.name, s); }
    const sec = h('section', { class: 'dbtest' }, h('h2', null, t('data.testarNoBanco')), h('p', { class: 'muted' }, t('data.testeAjuda')));
    const inputs = d.params.map(p => {
      const v = s.vals.has(p.name) ? s.vals.get(p.name) : paramValue(report, p);
      const inp = h('input', { type: 'text', class: 'mono', value: v == null ? '' : String(v), placeholder: 'NULL', spellcheck: false, oninput: e => { s.vals.set(p.name, e.target.value); } });
      sec.append(row(p.name, inp));
      return inp;
    });
    if (!inputs.length) sec.append(h('p', { class: 'muted' }, t('data.semParams')));
    const status = h('span', { class: 'status' });
    const grid = h('div', { class: 'dbtest-grid' });
    const run = h('button', { type: 'button' }, t('data.executar'));
    const use = h('button', { type: 'button', disabled: !s.res }, t('data.usarComoExemplo'));
    const cell = v => (v == null ? h('td', { class: 'null' }, 'NULL') : h('td', null, typeof v === 'object' ? JSON.stringify(v) : String(v)));
    const show = () => {
      status.className = 'status' + (s.err ? ' err' : '');
      status.textContent = s.err || (s.res ? t('data.0LinhasEmMs', s.res.rows.length, Math.round(s.res.ms || 0)) + (s.res.truncated ? ' ' + t('data.limitadoA', DB_TEST_LIMIT) : '') : '');
      use.disabled = !s.res;
      grid.textContent = '';
      grid.hidden = !s.res;
      if (s.res) grid.append(h('table', { class: 'dbtest-table mono' },
        h('thead', null, h('tr', null, s.res.fields.map(f => h('th', null, f)))),
        h('tbody', null, s.res.rows.slice(0, DB_TEST_LIMIT).map(rw => h('tr', null, s.res.fields.map(f => cell(rw[f])))))));
    };
    run.onclick = async () => {
      run.disabled = true;
      use.disabled = true;
      status.className = 'status';
      status.textContent = t('data.executando');
      try {
        const vals = {};
        d.params.forEach((p, i) => { vals[p.name] = inputs[i].value; });
        s.res = await queryDb(report, d, dbParams(report, d, vals), DB_TEST_LIMIT);
        s.err = '';
      } catch (err) {
        s.res = null;
        s.err = err.message;
      }
      run.disabled = false;
      show();
    };
    use.onclick = () => {
      if (!s.res) return;
      d.fields = s.res.fields.slice();
      d.sample = s.res.rows;
      changed();
      renderLeft();
      renderDataDetail();
      const st = $('data-detail').querySelector('.dbtest .status');
      if (st) st.textContent = t('data.exemploAtualizado', d.sample.length);
    };
    show();
    sec.append(h('div', { class: 'actions' }, run, use, status), grid);
    return sec;
  }

  // ----- dados de exemplo -----
  function sampleSection(d) {
    const sec = h('section', { class: 'sample' }, h('h2', null, t('data.dadosDeExemplo')),
      h('p', { class: 'muted' }, t('data.soParaA')));
    const st = h('span', { class: 'status sample-status' });
    const count = () => { st.className = 'status sample-status'; st.textContent = t(t('data.0Linhas'), (d.sample || []).length); };
    const ta = h('textarea', {
      class: 'mono sample-text',
      spellcheck: false,
      wrap: 'off',
      placeholder: t('data.exSample'),
      oninput: e => {
        const r = parseSample(e.target.value);
        if (r.error) { st.className = 'status sample-status err'; st.textContent = r.error; return; }
        d.sample = r.rows;
        changed();
        count();
      },
    });
    ta.value = sampleText(d.sample || []);
    count();
    const fill = rows => { d.sample = rows; ta.value = sampleText(rows); changed(); count(); };
    sec.append(ta, h('div', { class: 'actions' },
      h('button', { type: 'button', onclick: () => {
        const fs = d.fields.length ? d.fields : Object.keys((d.sample || [])[0] || {});
        if (!fs.length) { showAviso(t('data.informeOsCampos')); return; }
        hideAviso();
        fill(genSample(fs, 20));
      } }, t('data.gerarExemplo')),
      h('button', { type: 'button', onclick: () => fill([]) }, t('props.limpar')), st));
    return sec;
  }

  // ----- aba Prévia -----
  let pvPage = -1;
  let pvN = 0;
  let pvZoom = 1;
  // gráfico do TfrxChartView: linhas de sampleRows ou exemplo fixo
  function chartSvgFor(o, w, hh) {
    const info = OJ.chartInfo(o.rawXml);
    return OJ.chartSvg(info.type, OJ.chartData(info, n => sampleRows(report, n)), w, hh);
  }
  function previewEl(it) {
    const o = it.obj;
    const chart = o.kind === 'Raw' && rawClass(o) === 'TfrxChartView';
    const e = h('div', { class: 'pv-obj' + (o.kind === 'Raw' && !chart ? ' pv-raw' : '') });
    Object.assign(e.style, { left: it.left + 'px', top: it.top + 'px', width: it.width + 'px', height: it.height + 'px' });
    if (o.kind !== 'Line' && o.kind !== 'Shape' && o.kind !== 'Raw') {
      if (o.fill) e.style.background = o.fill;
      cssBorder(e, o.border);
    }
    if (o.kind === 'Gradient') e.style.background = gradientCss(o);
    if (MEMO_KINDS.includes(o.kind)) {
      const f = o.font;
      Object.assign(e.style, {
        fontFamily: '"' + f.name + '", sans-serif',
        fontSize: f.size + 'pt',
        fontWeight: f.bold ? '700' : '400',
        fontStyle: f.italic ? 'italic' : 'normal',
        color: f.color,
        textAlign: o.align.toLowerCase(),
        textDecoration: [f.underline ? 'underline' : '', f.strike ? 'line-through' : ''].filter(Boolean).join(' ') || 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: { Top: 'flex-start', Center: 'center', Bottom: 'flex-end' }[o.valign],
        whiteSpace: o.wordWrap ? 'pre-wrap' : 'pre',
      });
      e.textContent = it.text;
    } else if (o.kind === 'Barcode') {
      e.classList.add('pv-bc');
      const bc = OJ.barcodeHtml(o.barType, it.text, o.showText);
      if (bc) e.innerHTML = bc; else e.textContent = it.text;
    } else if (o.kind === 'Rich') {
      e.classList.add('pv-rich');
      Object.assign(e.style, { fontFamily: '"' + o.font.name + '", sans-serif', fontSize: o.font.size + 'pt', color: o.font.color });
      e.innerHTML = OJ.rtfHtml(o.text);
    } else if (o.kind === 'CrossTab') {
      e.innerHTML = OJ.crossHtml(OJ.crossTable(sampleRows(report, o.dataset), o.rowFields, o.columnFields, o.cellFields, t('ui.total')));
    } else if (chart) {
      e.style.background = '#fff';
      e.innerHTML = chartSvgFor(o, it.width, it.height);
    }
    return e;
  }
  // páginas de relatório que a prévia roda: todas (-1) ou a escolhida
  const pvIdxs = () => (pvPage < 0 ? report.pages.map((p, i) => i).filter(i => report.pages[i].kind !== 'Dialog') : [pvPage]);
  let pvRun = null, pvToken = 0, pvLoading = false;
  // executa o relatório (script, diálogos, páginas) e desenha; o diálogo do FR abre por cima da prévia
  function renderPreview() {
    const reports = report.pages.map((p, i) => [i, p]).filter(x => x[1].kind !== 'Dialog');
    if (pvPage >= 0 && !reports.some(x => x[0] === pvPage)) pvPage = -1;
    const sel = $('prev-page');
    sel.textContent = '';
    sel.append(h('option', { value: '-1' }, t('app.relatorioInteiro')));
    reports.forEach(x => sel.append(h('option', { value: String(x[0]) }, x[1].name)));
    sel.value = String(pvPage);
    const idxs = pvIdxs();
    pvLoading = liveOn && idxs.some(i => liveNeeds(report, i).length > 0);
    if (pvLoading && !liveBusy) liveBusy = idxs.reduce((a, i) => a.then(() => liveLoad(report, i)), Promise.resolve()).catch(() => {}).then(() => { liveBusy = null; if (tab === 'preview') renderPreview(); });
    $('prev-reload').disabled = !!liveBusy;
    const tok = ++pvToken;
    pvRun = null;
    closePvDialog();
    drawPreview();
    if (pvLoading) return;
    runFull(report, pvPage, { dialog: showPvDialog, ui: { message: m => alert(m), confirm: m => confirm(m), prompt: (l, d) => { const v = prompt(l, d); return v == null ? d : v; } } }).catch(x => ({ pages: [], notes: [String(x && x.message || x)], cancelled: false })).then(o => {
      if (tok !== pvToken) return;
      pvRun = o;
      drawPreview();
    });
  }
  // só desenha o último resultado (troca de página, zoom)
  function drawPreview() {
    const pages = pvRun ? pvRun.pages : [];
    pvN = Math.max(0, Math.min(pvN, pages.length - 1));
    $('prev-info').textContent = !pvRun ? '' : pvRun.cancelled ? t('app.canceladoNoDialogo') : pages.length ? t(t('app.pagina0De'), pvN + 1, pages.length) : t(t('app.semPaginas'));
    $('prev-prev').disabled = pvN <= 0;
    $('prev-next').disabled = pvN >= pages.length - 1;
    const idxs = pvIdxs(), pds = idxs.map(i => report.pages[i]);
    const empty = report.datasets.filter(d => pds.some(pd => pd.bands.some(b => b.dataset === d.name)) && !(d.sample || []).length && !liveHas(d.name)).map(d => d.name);
    const seen = new Set(), names = [];
    if (liveOn && !pvLoading) idxs.forEach(i => liveNames(report, i).forEach(d => { if (!seen.has(d)) { seen.add(d); names.push(d); } }));
    const errs = names.filter(d => liveRows.has(d.name) && liveRows.get(d.name).error).map(d => t('app.erroDoDataset', d.name, liveRows.get(d.name).error));
    const note = pvLoading ? t('app.carregandoDados') : errs.concat(empty.length ? [t('app.semDadosDe', empty.join(', '))] : [], pvRun ? pvRun.notes : []).join(' · ');
    $('prev-note').textContent = note;
    $('prev-note').title = note.split(' · ').join('\n');
    $('prev-note').classList.toggle('err', errs.length > 0 || !!(pvRun && pvRun.notes.length));
    pvSide(pages);
    const paper = $('prev-paper');
    paper.textContent = '';
    paper.hidden = !pages.length;
    if (!pages.length) return;
    const pd = pages[pvN].pd, w = pd.paperWidth * PX_PER_MM, hh = pd.paperHeight * PX_PER_MM;
    Object.assign(paper.style, { width: w * pvZoom + 'px', height: hh * pvZoom + 'px' });
    const inner = h('div', { class: 'pv-inner' });
    Object.assign(inner.style, { width: w + 'px', height: hh + 'px', transform: 'scale(' + pvZoom + ')' });
    pages[pvN].items.forEach(it => { const e = previewEl(it); if (it === pvHit) e.classList.add('pv-hit'); inner.append(e); });
    paper.append(inner);
    pvScrollNow(paper);
  }
  function prevGo(n) { pvN = Math.max(0, n); drawPreview(); }
  // busca, painel lateral (miniaturas e estrutura), impressão e exportação da prévia
  let pvHit = null, pvScroll = null, pvSideFor = null, pvIO = null;
  const pvNorm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  // rola até a ocorrência (centrada) ou até a posição `top` (px do papel) da página atual
  function pvScrollNow(paper) {
    const s = pvScroll, area = $('prev-area');
    pvScroll = null;
    if (s == null) return;
    if (s === 'hit') {
      if (!pvHit) return;
      area.scrollTop = paper.offsetTop + (pvHit.top + pvHit.height / 2) * pvZoom - area.clientHeight / 2;
      area.scrollLeft = paper.offsetLeft + (pvHit.left + pvHit.width / 2) * pvZoom - area.clientWidth / 2;
    } else area.scrollTop = Math.max(0, paper.offsetTop + s * pvZoom - 24);
  }
  function pvFind() {
    const q = pvNorm($('prev-find').value), pages = pvRun ? pvRun.pages : [];
    if (!q || !pages.length) return;
    const flat = [];
    pages.forEach((p, pi) => p.items.filter(it => it.text && pvNorm(it.text).includes(q)).sort((a, b) => a.top - b.top || a.left - b.left).forEach(it => flat.push([pi, it])));
    if (!flat.length) {
      pvHit = null;
      drawPreview();
      $('prev-note').textContent = t('pv.naoEncontrado', $('prev-find').value);
      return;
    }
    let k = pvHit ? flat.findIndex(x => x[1] === pvHit) + 1 : flat.findIndex(x => x[0] >= pvN);
    if (k < 0 || k >= flat.length) k = 0;
    pvHit = flat[k][1];
    pvN = flat[k][0];
    pvScroll = 'hit';
    drawPreview();
  }
  function pvSide(pages) {
    const side = $('prev-side');
    if (pvSideFor !== pvRun) {
      pvSideFor = pvRun;
      if (pvIO) pvIO.disconnect();
      pvIO = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting && x.target._fill) x.target._fill(); }), { root: side }) : null;
      side.textContent = '';
      if (pages.length) side.append(h('h4', null, t('pv.miniaturas')));
      const TW = 120;
      pages.forEach((p, i) => {
        const w = p.pd.paperWidth * PX_PER_MM, hh = p.pd.paperHeight * PX_PER_MM, sc = TW / w;
        const th = h('div', { class: 'pv-th', onclick: () => prevGo(i) }, h('span', { class: 'pv-th-n' }, String(i + 1)));
        Object.assign(th.style, { width: TW + 'px', height: hh * sc + 'px' });
        th._fill = () => {
          th._fill = null;
          const inner = h('div', { class: 'pv-inner' });
          Object.assign(inner.style, { width: w + 'px', height: hh + 'px', transform: 'scale(' + sc + ')' });
          p.items.forEach(it => inner.append(previewEl(it)));
          th.prepend(inner);
        };
        if (pvIO) pvIO.observe(th); else if (i < 20) th._fill();
        side.append(th);
      });
      const ol = pages.outline || [];
      if (ol.length) {
        side.append(h('h4', null, t('pv.estrutura')));
        ol.forEach(o => {
          const b = h('button', { type: 'button', class: 'pv-ol', title: o.text, onclick: () => { pvN = Math.max(0, o.page); pvScroll = o.top || 0; drawPreview(); } }, o.text);
          b.style.paddingLeft = 4 + (o.level || 0) * 12 + 'px';
          side.append(b);
        });
      }
    }
    side.querySelectorAll('.pv-th').forEach((e, i) => e.classList.toggle('on', i === pvN));
    $('prev-find').placeholder = t('pv.buscar');
  }
  async function pvSaida(fmt) {
    const pages = pvRun && pvRun.pages;
    if (!pages || !pages.length) return;
    const nome = safeFileName(report.name);
    const buf = d => d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength);
    hideAviso();
    try {
      if (fmt === 'print') {
        const pdf = await EXPORTAR.pdf(pages);
        if (DESKTOP) await api('/api/imprimir', buf(pdf));
        else window.open(URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' })), '_blank');
        return;
      }
      const data = fmt === 'pdf' ? await EXPORTAR.pdf(pages) : new TextEncoder().encode(EXPORTAR[fmt](pages, nome));
      if (DESKTOP) await api('/api/salvar-arquivo?nome=' + encodeURIComponent(nome) + '&ext=' + fmt, buf(data));
      else download(new Blob([data], { type: { pdf: 'application/pdf', html: 'text/html', csv: 'text/csv', txt: 'text/plain' }[fmt] }), nome + '.' + fmt);
    } catch (err) {
      showAviso(t('pv.erro', err.message));
    }
  }
  function closePvDialog() { const d = document.querySelector('.pv-dlg-wrap'); if (d) d.remove(); }
  // página de diálogo viva: controles reais ligados ao estado que o script lê e escreve
  function showPvDialog(p, rt, done) {
    closePvDialog();
    let fin = false, queued = false;
    const body = h('div', { class: 'dlg-body' }), ttl = h('span');
    const box = h('div', { class: 'pv-dlg' }, h('div', { class: 'dlg-title' }, ttl, h('button', { type: 'button', class: 'dlg-x', onclick: () => close(2) }, '×')), body);
    const wrap = h('div', { class: 'pv-dlg-wrap' }, box);
    wrap.addEventListener('scroll', () => document.querySelectorAll('.pv-cal').forEach(x => x.remove()));
    const close = v => {
      if (fin) return;
      fin = true;
      rt.refresh = rt.closeDlg = rt.focus = null;
      wrap.remove();
      document.querySelectorAll('.pv-cal').forEach(x => x.remove());
      done(v);
    };
    const keys = (el, tg) => {
      el.addEventListener('keydown', e => rt.fire(tg, 'OnKeyDown', [e.keyCode, []]));
      el.addEventListener('keypress', e => rt.fire(tg, 'OnKeyPress', [e.key]));
      el.addEventListener('keyup', e => rt.fire(tg, 'OnKeyUp', [e.keyCode, []]));
      el.addEventListener('mousedown', e => rt.fire(tg, 'OnMouseDown', [e.button, [], e.offsetX, e.offsetY]));
      el.addEventListener('mouseup', e => rt.fire(tg, 'OnMouseUp', [e.button, [], e.offsetX, e.offsetY]));
      el.addEventListener('mousemove', e => rt.fire(tg, 'OnMouseMove', [[], e.offsetX, e.offsetY]));
      el.addEventListener('dblclick', e => { e.stopPropagation(); rt.fire(tg, 'OnDblClick'); });
    };
    const dmy = d => { const x = PAS.toJs(d || 0); return String(x.getDate()).padStart(2, '0') + '/' + String(x.getMonth() + 1).padStart(2, '0') + '/' + x.getFullYear(); };
    const dateEdit = (c, dis, input) => {
      const setDate = v => { c.date = Math.floor(v); txt.value = dmy(c.date); rt.fire(c, 'OnChange'); };
      const txt = input(h('input', { type: 'text', value: dmy(c.date) }), ['change', ev => {
        let v = null;
        try { v = PAS.parseDate(ev.target.value); } catch (x) {}
        if (v == null || !isFinite(v)) { txt.value = dmy(c.date); return; }
        setDate(v);
      }]);
      // máscara fixa dd/mm/aaaa: só dígitos, as barras entram sozinhas
      txt.maxLength = 10;
      txt.placeholder = '__/__/____';
      txt.addEventListener('keydown', ev => {
        if (ev.altKey && ev.key === 'ArrowDown' || ev.key === 'F4') { ev.preventDefault(); btn.click(); return; }
        if (ev.key === 'Escape' && cal) { ev.preventDefault(); close(); return; }
        if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !/\d/.test(ev.key)) ev.preventDefault();
      });
      txt.addEventListener('input', () => {
        const d = txt.value.replace(/\D/g, '').slice(0, 8);
        txt.value = d.length > 4 ? d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
        if (d.length === 8) { const v = PAS.parseDate(txt.value); if (v != null) { c.date = Math.floor(v); rt.fire(c, 'OnChange'); } }
      });
      const box = h('div', { class: 'pv-date' }, txt);
      let cal = null, ym = null;
      const close = () => { if (cal) cal.remove(); cal = null; document.removeEventListener('pointerdown', off, true); };
      const off = ev => { if (cal && !box.contains(ev.target) && !cal.contains(ev.target)) close(); };
      const drawCal = () => {
        cal.textContent = '';
        const first = new Date(ym[0], ym[1], 1), days = new Date(ym[0], ym[1] + 1, 0).getDate(), cur = PAS.toJs(c.date || 0);
        const nav = d => ev => { ev.stopPropagation(); ym = [ym[0], ym[1] + d]; if (ym[1] < 0) ym = [ym[0] - 1, 11]; if (ym[1] > 11) ym = [ym[0] + 1, 0]; drawCal(); };
        cal.append(h('div', { class: 'pv-cal-head' }, h('button', { type: 'button', onclick: nav(-1) }, '‹'), h('span', null, first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })), h('button', { type: 'button', onclick: nav(1) }, '›')));
        const grid = h('div', { class: 'pv-cal-grid' });
        ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach(d => grid.append(h('span', { class: 'pv-cal-wd' }, d)));
        for (let i = 0; i < first.getDay(); i++) grid.append(h('span'));
        for (let d = 1; d <= days; d++) {
          const on = cur.getFullYear() === ym[0] && cur.getMonth() === ym[1] && cur.getDate() === d;
          grid.append(h('button', { type: 'button', class: on ? 'on' : '', onclick: ev => { ev.stopPropagation(); close(); setDate(PAS.fromJs(new Date(ym[0], ym[1], d))); } }, String(d)));
        }
        cal.append(grid);
      };
      const btn = h('button', { type: 'button', class: 'pv-date-btn', tabIndex: -1, disabled: dis, onclick: ev => {
        ev.stopPropagation();
        if (cal && cal.isConnected) return close();
        close();
        const x = PAS.toJs(c.date || 0);
        ym = [x.getFullYear(), x.getMonth()];
        // o controle e o diálogo cortam o que transborda: o calendário vai para o body, fixo sob o campo
        document.querySelectorAll('.pv-cal').forEach(x => x.remove());
        cal = h('div', { class: 'pv-cal', onpointerdown: ev => ev.stopPropagation() });
        drawCal();
        document.body.append(cal);
        const r = box.getBoundingClientRect(), ch = cal.offsetHeight, cw = cal.offsetWidth;
        cal.style.left = Math.max(4, Math.min(r.left, innerWidth - cw - 4)) + 'px';
        cal.style.top = (r.bottom + ch + 4 > innerHeight ? Math.max(4, r.top - ch - 2) : r.bottom + 2) + 'px';
        document.addEventListener('pointerdown', off, true);
      } }, '▾');
      box.append(btn);
      return box;
    };
    const ctl = (c, off) => {
      const e = h('div', { class: 'ctl pv-ctl ' + c.kind.toLowerCase(), 'data-name': c.name });
      Object.assign(e.style, { left: c.left + 'px', top: c.top + 'px', width: c.width + 'px', height: c.height + 'px' });
      const dis = off || !c.enabled;
      const input = (el, ev) => { el.disabled = dis; el.dataset.name = c.name; el.addEventListener('focus', () => rt.fire(c, 'OnEnter')); el.addEventListener('blur', () => rt.fire(c, 'OnExit')); if (ev) el.addEventListener(ev[0], ev[1]); keys(el, c); return el; };
      if (c.kind === 'Label') e.append(h('span', { class: 'ctl-text' }, c.caption));
      else if (c.kind === 'Button' || c.kind === 'BitBtn') e.append(input(h('button', { type: 'button' }, c.caption), ['click', () => rt.click(c)]));
      else if (c.kind === 'Edit') e.append(input(h('input', { type: 'text', value: c.text }), ['input', ev => { c.text = ev.target.value; rt.fire(c, 'OnChange'); }]));
      else if (c.kind === 'CheckBox') e.append(h('label', null, input(h('input', { type: 'checkbox', checked: !!c.checked }), ['change', ev => { c.checked = ev.target.checked; rt.fire(c, 'OnClick'); }]), h('span', null, c.caption)));
      else if (c.kind === 'ComboBox') {
        const s = input(h('select', null, c.index < 0 ? h('option', { value: '-1' }, c.text) : null, c.items.map((x, i) => h('option', { value: String(i) }, x))), ['change', ev => { c.index = +ev.target.value; c.text = c.items[c.index] || ''; rt.fire(c, 'OnChange'); }]);
        s.value = String(c.index < 0 ? -1 : c.index);
        e.append(s);
      } else if (c.kind === 'DateEdit') e.append(dateEdit(c, dis, input));
      else if (c.kind === 'GroupBox') e.append(h('span', { class: 'ctl-legend' }, c.caption));
      else if (c.kind === 'Custom') e.append(h('span', { class: 'ctl-cls', title: c.class }, ctlClsLabel(c)), h('span', { class: 'ctl-text' }, c.caption));
      else if (c.kind === 'SpeedButton') e.append(input(h('button', { type: 'button' }, c.caption), ['click', () => rt.click(c)]));
      else if (c.kind === 'Panel') e.append(h('span', { class: 'ctl-legend' }, c.caption));
      else if (c.kind === 'Memo') e.append(input(h('textarea', { spellcheck: false }, c.text), ['input', ev => { c.text = ev.target.value; rt.fire(c, 'OnChange'); }]));
      else if (c.kind === 'RadioButton') e.append(h('label', null, input(h('input', { type: 'radio', name: 'rg' + c.sibs.find(x => x.kind === 'RadioButton').name, checked: !!c.checked }), ['change', ev => { c.sibs.forEach(x => { if (x.kind === 'RadioButton') x.checked = x === c; }); rt.fire(c, 'OnClick'); }]), h('span', null, c.caption)));
      else if (c.kind === 'ListBox' || c.kind === 'CheckListBox') {
        const rows = c.items.map((s, i) => h('div', { class: 'pv-item' + (i === c.index ? ' on' : ''), onclick: () => pick(i) }, c.kind === 'CheckListBox' ? h('input', { type: 'checkbox', checked: !!c.checks[i], disabled: dis, onclick: ev => ev.stopPropagation(), onchange: ev => { c.checks[i] = ev.target.checked; } }) : null, s)), pick = i => {
          if (dis || i < 0 || i >= rows.length) return;
          c.index = i;
          rows.forEach((r, k) => r.classList.toggle('on', k === i));
          rt.fire(c, 'OnClick');
        };
        const lst = input(h('div', { class: 'pv-list', tabIndex: 0 }, rows));
        lst.addEventListener('keydown', ev => { if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); pick(Math.max(0, c.index + (ev.key === 'ArrowDown' ? 1 : -1))); } });
        e.append(lst);
      } else if (c.kind === 'PageControl') {
        const sh = c.children || [], a = Math.max(0, Math.min(c.active || 0, sh.length - 1)), pane = h('div', { class: 'ctl-sheet' });
        if (sh[a]) (sh[a].children || []).forEach(k => { if (k.visible) pane.append(ctl(k, dis)); });
        e.append(h('div', { class: 'ctl-tabs' }, sh.map((k, i) => h('span', { class: 'ctl-tab' + (i === a ? ' on' : ''), onclick: () => { if (dis || i === a) return; c.active = i; rt.fire(c, 'OnChange'); rt.refresh(); } }, k.caption || k.name))), pane);
      } else if (c.kind === 'Image') e.append(c.image ? h('img', { src: c.image, draggable: false, style: 'width:100%;height:100%;object-fit:' + (xbool(c, 'Stretch', false) ? (xbool(c, 'Proportional', false) ? 'contain' : 'fill') : 'none') }) : null);
      else if (c.kind === 'Bevel') { const b = h('div', { class: 'bevel-in' }); Object.assign(b.style, bevelCss(c)); e.append(b); }
      else if (c.kind === 'MaskEdit' || c.kind === 'TimeEdit') {
        const m = c.kind === 'TimeEdit' ? TIME_MASK : c.mask ? maskParse(c.mask) : null;
        const el = input(h('input', { type: 'text', value: m ? maskFill(m, c.kind === 'TimeEdit' ? PAS.fmtDateTime('hh:nn:ss', c.date) : c.text) : c.text }));
        el.addEventListener('input', () => {
          if (!m) { c.text = el.value; rt.fire(c, 'OnChange'); return; }
          const f = maskFill(m, el.value.split(m.blank).join(''));
          el.value = f;
          const n = m.slots.reduce((q, x, k) => x.lit == null && f[k] !== m.blank ? k + 1 : q, 0);
          el.setSelectionRange(n, n);
          if (c.kind === 'MaskEdit') { c.text = maskText(m, f); rt.fire(c, 'OnChange'); }
        });
        if (c.kind === 'TimeEdit') el.addEventListener('change', () => {
          const [hh, nn, ss] = el.value.split(':').map(x => parseInt(x, 10) || 0);
          if (hh < 24 && nn < 60 && ss < 60) { c.date = (hh * 3600 + nn * 60 + ss) / 86400; rt.fire(c, 'OnChange'); }
          else el.value = PAS.fmtDateTime('hh:nn:ss', c.date);
        });
        e.append(el);
      } else if (c.kind === 'DBLookup') {
        const lk = rt.lookup(c), s = input(h('select', null, lk.index < 0 ? h('option', { value: '-1' }, '') : null, lk.rows.map((r, i) => h('option', { value: String(i) }, lk.lab(r)))), ['change', ev => { const r = lk.rows[+ev.target.value]; if (r) { c.kv = lk.key(r); rt.fire(c, 'OnChange'); } }]);
        s.value = String(lk.index);
        e.append(s);
      }
      if (['Label', 'GroupBox', 'Custom', 'Panel', 'Image', 'Bevel', 'PageControl'].includes(c.kind)) { e.addEventListener('click', ev => { ev.stopPropagation(); if (!dis) rt.click(c); }); keys(e, c); }
      if (dis) e.classList.add('off');
      if (c.kind !== 'PageControl') (c.children || []).forEach(k => { if (k.visible) e.append(ctl(k, dis)); });
      return e;
    };
    const draw = () => {
      queued = false;
      if (fin) return;
      const act = document.activeElement, focus = act && box.contains(act) ? act.dataset.name : null;
      ttl.textContent = p.caption || p.name;
      box.style.width = p.width + 'px';
      body.style.height = p.height + 'px';
      body.textContent = '';
      document.querySelectorAll('.pv-cal').forEach(x => x.remove());
      p.controls.forEach(c => { if (c.visible) body.append(ctl(c, false)); });
      const f = focus && body.querySelector('[data-name="' + focus + '"]:not(.ctl)');
      if (f) f.focus();
    };
    rt.refresh = () => { if (!queued) { queued = true; queueMicrotask(draw); } };
    rt.closeDlg = v => close(v);
    rt.focus = c => { const f = body.querySelector('[data-name="' + c.name + '"]:not(.ctl)'); if (f) f.focus(); };
    body.addEventListener('click', e => { if (e.target === body) rt.fire(p, 'OnClick'); });
    keys(body, p);
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') close(2); });
    draw();
    $('prev-area').append(wrap);
    rt.fire(p, 'OnActivate');
  }

  // ----- assistente de novo relatório -----
  const WIZ_STEPS = ['Dataset', t('ui.campos'), t('app.agruparPor'), 'Layout', t('props.papel'), t('tbl.titulo')];
  function applyWizard(spec) {
    const page = wizardPage(spec, report);
    report.pages.push(page);
    pg = report.pages.length - 1;
    select(null, null);
    changed();
    renderAll();
    setTab('design');
  }
  function openWizard() {
    if (!report.datasets.length) { showAviso(t('app.crieUmDataset')); return; }
    hideAviso();
    const spec = { dataset: report.datasets[0].name, fields: [], groupBy: '', layout: 'list', paper: 'A4', orientation: 'Portrait', title: '' };
    let order = [], on = new Set(), step = 0;
    const ds = () => report.datasets.find(d => d.name === spec.dataset);
    const loadFields = () => {
      const d = ds();
      order = d.fields.length ? d.fields.slice() : Object.keys((d.sample || [])[0] || {});
      on = new Set(order);
      spec.groupBy = '';
      spec.title = prettify(d.name);
    };
    loadFields();
    const dlg = h('dialog', { class: 'expr-dlg wiz-dlg' });
    const close = () => { dlg.close(); dlg.remove(); };
    const draw = () => {
      dlg.textContent = '';
      spec.fields = order.filter(f => on.has(f));
      if (!spec.fields.includes(spec.groupBy)) spec.groupBy = '';
      const body = h('div', { class: 'wiz-body' });
      if (step === 0) {
        body.append(row('Dataset', selectEl(report.datasets.map(d => [d.name, d.name]), spec.dataset, v => { spec.dataset = v; loadFields(); draw(); })));
      } else if (step === 1) {
        if (!order.length) body.append(h('p', { class: 'muted' }, t('app.oDatasetNao')));
        order.forEach((f, i) => body.append(h('div', { class: 'wiz-field' },
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: on.has(f), onchange: e => { if (e.target.checked) on.add(f); else on.delete(f); spec.fields = order.filter(x => on.has(x)); } }), f),
          h('button', { type: 'button', title: t('app.subir'), disabled: i === 0, onclick: () => { [order[i - 1], order[i]] = [order[i], order[i - 1]]; draw(); } }, t('app.subir')),
          h('button', { type: 'button', title: t('app.descer'), disabled: i === order.length - 1, onclick: () => { [order[i + 1], order[i]] = [order[i], order[i + 1]]; draw(); } }, t('app.descer')))));
      } else if (step === 2) {
        body.append(row(t('app.agruparPor'), selectEl([['', t('app.semGrupo')]].concat(spec.fields.map(f => [f, f])), spec.groupBy, v => { spec.groupBy = v; })));
      } else if (step === 3) {
        [['list', t('app.listaEmColunas')], ['form', t('app.formulario')]].forEach(x => body.append(h('label', { class: 'check' },
          h('input', { type: 'radio', name: 'wiz-layout', checked: spec.layout === x[0], onchange: () => { spec.layout = x[0]; } }), x[1])));
      } else if (step === 4) {
        body.append(
          row(t('props.papel'), selectEl(PAPERS.map(p => [p[0], p[0]]), spec.paper, v => { spec.paper = v; })),
          row(t('props.orientacao'), selectEl([['Portrait', t('props.retrato')], ['Landscape', t('props.paisagem')]], spec.orientation, v => { spec.orientation = v; })));
      } else {
        body.append(row(t('tbl.titulo'), h('input', { type: 'text', value: spec.title, oninput: e => { spec.title = e.target.value; } })));
      }
      const last = step === WIZ_STEPS.length - 1;
      dlg.append(
        h('h2', null, t(t('app.novoRelatorio0'), step + 1, WIZ_STEPS.length, WIZ_STEPS[step])),
        body,
        h('div', { class: 'actions' },
          h('button', { type: 'button', disabled: step === 0, onclick: () => { step--; draw(); } }, t('app.voltar')),
          last
            ? h('button', { type: 'button', class: 'primary', disabled: !spec.fields.length, onclick: () => { close(); applyWizard(spec); } }, t('props.criar'))
            : h('button', { type: 'button', class: 'primary', disabled: step === 1 && !spec.fields.length, onclick: () => { step++; draw(); } }, t('app.avancar')),
          h('button', { type: 'button', onclick: close }, t('props.cancelar'))));
    };
    draw();
    dlg.addEventListener('cancel', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }

  function setTab(t) {
    tab = t;
    document.body.dataset.tab = t;
    ['design', 'data', 'preview', 'code'].forEach(n => {
      $('tab-' + n).classList.toggle('selected', t === n);
      $('view-' + n).hidden = t !== n;
    });
    if (t === 'design') { renderLeft(); renderCanvas(); renderProps(); } else if (t === 'data') { renderDataList(); renderDataDetail(); } else if (t === 'preview') renderPreview(); else renderCode();
  }

  // ----- aba Código -----
  const codeLh = () => { const g = $('code-gutter'); return (g.scrollHeight - 16) / Math.max(1, g.textContent.split('\n').length) || 18; };
  function codeScroll() {
    const ta = $('code-text');
    [$('code-hl'), $('code-gutter')].forEach(el => { el.scrollTop = ta.scrollTop; });
    $('code-hl').scrollLeft = ta.scrollLeft;
  }
  function codeSync() {
    const v = $('code-text').value;
    $('code-gutter').textContent = Array.from({ length: v.split('\n').length }, (_, i) => i + 1).join('\n');
    $('code-hl').innerHTML = highlightPas(v) + '\n';
    codeScroll();
  }
  function renderCode() {
    const ta = $('code-text');
    const v = report.script || DEFAULT_SCRIPT;
    if (ta.value !== v) ta.value = v;
    codeSync();
  }
  function onCodeInput() {
    const v = $('code-text').value;
    report.script = v === DEFAULT_SCRIPT ? '' : v;
    changed();
    codeSync();
  }
  // vai até a procedure do evento, criando-a no script se faltar
  function openProcedure(name) {
    if (!NAME_RE.test(name)) { showAviso(t('app.informeUmNome')); return; }
    hideAviso();
    const r = insertProcedure(report.script, name);
    if (r.script !== report.script) { report.script = r.script; changed(); }
    setTab('code');
    const ta = $('code-text');
    ta.focus();
    ta.setSelectionRange(r.offset, r.offset);
    ta.scrollTop = Math.max(0, (ta.value.slice(0, r.offset).split('\n').length - 4) * codeLh());
    codeScroll();
  }

  function renderAll() {
    $('report-name').value = report.name;
    renderPageBar();
    renderLeft();
    renderCanvas();
    renderProps();
    renderDataList();
    renderDataDetail();
    renderCode();
  }

  function load(r) {
    report = r;
    pg = 0;
    setSel(null, null);
    dsIndex = 0;
    editing = null;
    renderAll();
    resetHist();
  }

  // extras locais, fora do repositório: <config>/open-fast-report/local/paleta.json
  // ([rótulo, id, kind, classe, w, h, 'c'|'t'|'', [[prop, valor]...]] por controle) e padrao.fr3
  async function carregaLocal() {
    try {
      const res = await fetch('/local/paleta.json');
      if (res.ok) {
        (await res.json()).forEach(([label, ...row]) => { CONTROL_PALETTE.push({ ...paletteDef(row), ext: true }); PALETTE_LABEL[row[0]] = label; });
        renderAll();
      }
    } catch (err) {
      showAviso(t(t('app.naoFoiPossivel'), 'paleta.json', err.message));
    }
    try {
      if ((await fetch('/local/padrao.fr3', { method: 'HEAD' })).ok) $('btn-new-padrao').hidden = false;
    } catch (err) { /* sem servidor local */ }
  }

  async function novoPadrao() {
    if (!podeDescartar()) return;
    caminho = null;
    try {
      const res = await fetch('/local/padrao.fr3');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      importFr3(new File([await res.arrayBuffer()], 'padrao.fr3'));
    } catch (err) {
      showAviso(t(t('app.naoFoiPossivel'), 'padrao.fr3', err.message));
    }
  }

  // .fr3 cru -> /api/import -> relatório; substitui o atual mantendo o histórico (desfazer volta)
  async function importFr3(file) {
    hideAviso();
    let res;
    try {
      res = await fetch('/api/import', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: await file.arrayBuffer() });
    } catch (err) {
      showAviso(t(t('app.falhaAoContatar'), err.message));
      return;
    }
    const text = await res.text();
    if (!res.ok) { showAviso(t(t('app.importacaoRecusada0'), text || 'HTTP ' + res.status)); return; }
    try {
      report = normalizeReport(JSON.parse(text));
    } catch (err) {
      showAviso(t(t('app.naoFoiPossivel'), file.name, err.message));
      return;
    }
    pg = 0;
    setSel(null, null);
    dsIndex = 0;
    editing = null;
    renderAll();
    changed();
  }

  async function exportFr3() {
    hideAviso();
    let res;
    try {
      res = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: serialize(report) });
    } catch (err) {
      showAviso(t(t('app.falhaAoContatar'), err.message));
      return;
    }
    const text = await res.text();
    if (!res.ok) { showAviso(t(t('app.exportacaoRecusada0'), text || 'HTTP ' + res.status)); return; }
    download(new Blob([text], { type: 'application/xml' }), safeFileName(report.name) + '.fr3');
  }

  // ----- arquivo: no app, diálogos nativos e o caminho atual; no navegador, input de arquivo e download -----
  const podeDescartar = () => !sujo() || confirm(t('app.descartarAlteracoes', nomeAtual()));
  async function api(url, body) {
    const res = await fetch(url, { method: 'POST', body });
    const text = await res.text();
    if (!res.ok) throw new Error(text || 'HTTP ' + res.status);
    return JSON.parse(text);
  }
  function novo() {
    if (!podeDescartar()) return;
    load(newBlankReport());
    marcaSalvo(null);
  }
  // sem arq, pergunta o arquivo; .json antigo abre sem caminho, e o próximo Salvar pede onde gravar o .fr3
  async function abrir(arq) {
    if (!arq && !podeDescartar()) return;
    if (!DESKTOP) { $('file-open').click(); return; }
    hideAviso();
    try {
      const r = await api('/api/abrir' + (arq ? '?caminho=' + encodeURIComponent(arq) : ''));
      if (!r) return;
      load(normalizeReport(r.relatorio));
      marcaSalvo(r.json ? null : r.caminho);
      if (r.avisos && r.avisos.length) showAviso(r.avisos.join(' '));
    } catch (err) {
      showAviso(t('app.naoFoiPossivel', arq || '', err.message));
    }
  }
  async function salvar(como) {
    flushSnap();
    if (!DESKTOP) { await exportFr3(); marcaSalvo(null); return; }
    hideAviso();
    try {
      const q = !como && caminho ? 'caminho=' + encodeURIComponent(caminho) : 'nome=' + encodeURIComponent(safeFileName(report.name));
      const c = await api('/api/salvar?' + q, serialize(report));
      if (c) marcaSalvo(c);
    } catch (err) {
      showAviso(t('app.exportacaoRecusada0', err.message));
    }
  }
  // na abertura: oferece o rascunho que sobrou; senão abre o arquivo da linha de comando
  async function abreInicio() {
    marcaSalvo(null);
    if (DESKTOP) {
      try {
        const d = await api('/api/rascunho?op=ler');
        if (d && confirm(t('app.recuperarRascunho', d.caminho ? d.caminho.split(/[\\/]/).pop() : t('app.semTitulo'), new Date(d.quando).toLocaleString()))) {
          load(normalizeReport(JSON.parse(d.relatorio)));
          caminho = d.caminho;
        } else {
          const a = await api('/api/argumento');
          if (a) await abrir(a);
        }
      } catch (err) {
        showAviso(err.message);
      }
    }
    rascOn = true;
    estadoArquivo();
  }
  // a janela pergunta antes de fechar (src/janela.rs); false mantém aberta
  window.__ofrFechar = () => !sujo() || confirm(t('app.sairSemSalvar', nomeAtual()));

  function applyStatic() {
    if (!document.querySelectorAll) return;
    document.documentElement.lang = LANG === 'en' ? 'en' : 'pt-BR';
    document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
    document.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(e => { e.placeholder = t(e.dataset.i18nPlaceholder); });
    document.querySelectorAll('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
  }

  // painéis laterais e réguas ocultáveis (menu Exibir); menus fecham ao escolher ou ao clicar fora
  const VIEW_KEYS = { 'view-left': 'sem-esq', 'view-props': 'sem-props', 'view-rulers': 'sem-reguas' };
  function initChrome() {
    let hid = [];
    try { hid = JSON.parse(localStorage.getItem('ofr.ocultos')) || []; } catch (e) { /* sem armazenamento */ }
    const sync = () => Object.entries(VIEW_KEYS).forEach(([id, cls]) => $(id).setAttribute('aria-pressed', String(!document.body.classList.contains(cls))));
    const save = () => { try { localStorage.setItem('ofr.ocultos', JSON.stringify(Object.values(VIEW_KEYS).filter(c => document.body.classList.contains(c)))); } catch (e) { /* sem armazenamento */ } };
    hid.forEach(c => document.body.classList.add(c));
    Object.entries(VIEW_KEYS).forEach(([id, cls]) => $(id).addEventListener('click', () => { document.body.classList.toggle(cls); sync(); save(); renderRulers(); }));
    document.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.key !== '\\') return;
      e.preventDefault();
      const show = document.body.classList.contains('sem-esq') && document.body.classList.contains('sem-props');
      ['sem-esq', 'sem-props'].forEach(c => document.body.classList.toggle(c, !show));
      sync(); save(); renderRulers();
    });
    sync();
    document.addEventListener('click', e => document.querySelectorAll('details.menu[open]').forEach(m => {
      const b = e.target.closest('button');
      if (!m.contains(e.target) || (b && m.contains(b) && !b.classList.contains('toggle'))) m.open = false;
    }));
    document.addEventListener('keydown', e => {
      const m = e.key === 'Escape' && e.target.closest && e.target.closest('details.menu[open]');
      if (m) { m.open = false; m.querySelector('summary').focus(); }
    });
  }

  function init() {
    try { setLang(localStorage.getItem('ofr.lang') || 'pt'); } catch (e) { /* sem armazenamento */ }
    try { liveOn = localStorage.getItem('ofr.live') === '1'; } catch (e) { /* sem armazenamento */ }
    $('prev-note').before(
      h('label', { class: 'check', title: t('app.dadosDoBanco') },
        h('input', { type: 'checkbox', id: 'prev-live', checked: liveOn, onchange: e => {
          liveOn = e.target.checked;
          try { localStorage.setItem('ofr.live', liveOn ? '1' : '0'); } catch (err) { /* sem armazenamento */ }
          renderPreview();
        } }),
        h('span', { 'data-i18n': 'app.dadosDoBanco' }, t('app.dadosDoBanco'))),
      h('button', { id: 'prev-reload', type: 'button', 'data-i18n': 'app.recarregar', onclick: () => { if (liveOn) liveRows.clear(); renderPreview(); } }, t('app.recarregar')));
    applyStatic();
    $('lang').value = LANG;
    $('lang').addEventListener('change', e => {
      setLang(e.target.value);
      try { localStorage.setItem('ofr.lang', LANG); } catch (err) { /* sem armazenamento */ }
      applyStatic();
      renderAll();
      if (tab === 'preview') renderPreview();
    });
    initChrome();
    report = newBlankReport();
    resetHist();
    $('report-name').addEventListener('input', e => { report.name = e.target.value; changed(); });
    $('btn-new').addEventListener('click', novo);
    $('btn-new-padrao').addEventListener('click', novoPadrao);
    $('btn-open').addEventListener('click', () => abrir());
    $('file-open').addEventListener('change', async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (/\.fr3$/i.test(f.name)) { importFr3(f); return; }
      try {
        load(normalizeReport(JSON.parse(await f.text())));
        marcaSalvo(null);
        hideAviso();
      } catch (err) {
        showAviso(t(t('app.naoFoiPossivel'), f.name, err.message));
      }
    });
    $('btn-save').addEventListener('click', () => salvar(false));
    $('btn-save-as').addEventListener('click', () => salvar(true));
    $('btn-save-main').addEventListener('click', () => salvar(false));
    document.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const fn = { s: () => salvar(e.shiftKey), o: () => abrir(), n: novo }[e.key.toLowerCase()];
      if (fn) { e.preventDefault(); fn(); }
    }, true);
    $('ruler-h').addEventListener('pointerdown', ev => { if (ev.button === 0) startGuide(ev, 'V', null, null); });
    $('ruler-v').addEventListener('pointerdown', ev => { if (ev.button === 0) startGuide(ev, 'H', null, null); });
    $('btn-undo').addEventListener('click', undo);
    $('btn-redo').addEventListener('click', redo);
    $('zoom').addEventListener('change', e => setZoom(parseFloat(e.target.value)));
    $('canvas').addEventListener('scroll', renderRulers);
    $('canvas').addEventListener('wheel', e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomStep(e.deltaY < 0 ? 1 : -1, { x: e.clientX, y: e.clientY });
    }, { passive: false });
    // Ctrl+Espaço segurado: ferramenta de zoom (clique aproxima; com Alt, afasta)
    let spaceDown = false, lastPt = null;
    $('canvas').addEventListener('pointermove', e => { lastPt = { x: e.clientX, y: e.clientY }; });
    $('canvas').addEventListener('pointerleave', () => { lastPt = null; });
    const zoomCursor = e => {
      const on = tab === 'design' && spaceDown && (e.ctrlKey || e.metaKey);
      $('canvas').classList.toggle('zoom-in', on && !e.altKey);
      $('canvas').classList.toggle('zoom-out', on && e.altKey);
    };
    document.addEventListener('keydown', e => {
      if (e.key === ' ' || e.code === 'Space') {
        if (!(e.ctrlKey || e.metaKey) || tab !== 'design' || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable) return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) zoomStep(e.altKey ? -1 : 1, lastPt || undefined);
        spaceDown = true;
      }
      zoomCursor(e);
    }, true);
    document.addEventListener('keyup', e => {
      if (e.key === ' ' || e.code === 'Space') spaceDown = false;
      zoomCursor(e);
    }, true);
    window.addEventListener('blur', () => { spaceDown = false; $('canvas').classList.remove('zoom-in', 'zoom-out'); });
    $('canvas').addEventListener('pointerdown', e => {
      if (!spaceDown || !(e.ctrlKey || e.metaKey) || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      zoomStep(e.altKey ? -1 : 1, { x: e.clientX, y: e.clientY });
    }, true);
    window.addEventListener('resize', renderRulers);
    document.addEventListener('input', () => { typing = true; }, true);
    document.addEventListener('input', () => { typing = false; });
    document.addEventListener('change', flushSnap);
    $('aviso-close').addEventListener('click', hideAviso);
    $('tab-design').addEventListener('click', () => setTab('design'));
    $('tab-data').addEventListener('click', () => setTab('data'));
    $('tab-preview').addEventListener('click', () => { pvN = 0; setTab('preview'); });
    $('tab-code').addEventListener('click', () => setTab('code'));
    $('btn-wizard').addEventListener('click', openWizard);
    $('prev-page').addEventListener('change', e => { pvPage = +e.target.value; pvN = 0; renderPreview(); });
    $('prev-prev').addEventListener('click', () => prevGo(pvN - 1));
    $('prev-next').addEventListener('click', () => prevGo(pvN + 1));
    $('prev-zoom').addEventListener('change', e => { pvZoom = +e.target.value; drawPreview(); });
    $('prev-find').addEventListener('input', () => { pvHit = null; });
    $('prev-find').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); pvFind(); } });
    $('prev-find-next').addEventListener('click', pvFind);
    $('prev-side-btn').addEventListener('click', () => { $('prev-side').hidden = !$('prev-side').hidden; });
    $('prev-print').addEventListener('click', () => pvSaida('print'));
    $('prev-export').addEventListener('change', e => { const f = e.target.value; e.target.value = ''; if (f) pvSaida(f); });
    $('code-text').addEventListener('input', onCodeInput);
    $('code-text').addEventListener('scroll', codeScroll);
    $('code-text').addEventListener('keydown', e => {
      if (e.key !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      const ta = $('code-text'), v = ta.value, a = ta.selectionStart, z = ta.selectionEnd, top = ta.scrollTop;
      if (!e.shiftKey && !v.slice(a, z).includes('\n')) {
        ta.value = v.slice(0, a) + '  ' + v.slice(z);
        ta.setSelectionRange(a + 2, a + 2);
      } else {
        const ls = v.lastIndexOf('\n', a - 1) + 1, end = z > a && v[z - 1] === '\n' ? z - 1 : z;
        const lines = v.slice(ls, end).split('\n');
        const out = lines.map(l => e.shiftKey ? l.replace(/^ {1,2}/, '') : '  ' + l);
        const txt = out.join('\n');
        ta.value = v.slice(0, ls) + txt + v.slice(end);
        ta.setSelectionRange(Math.max(ls, a + out[0].length - lines[0].length), z + txt.length - (end - ls));
      }
      ta.scrollTop = top;
      onCodeInput();
    });
    document.addEventListener('keydown', e => {
      if (editing || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && (k === 'z' || k === 'y')) { e.preventDefault(); if (k === 'y' || e.shiftKey) redo(); else undo(); return; }
      if (tab !== 'design') return;
      if (mod && (e.key === '=' || e.key === '+' || e.key === '-' || e.key === '0')) {
        e.preventDefault();
        if (e.key === '0') setZoom(1); else zoomStep(e.key === '-' ? -1 : 1);
        return;
      }
      if (curPage().kind === 'Dialog') {
        const c = selCtl();
        if (!c) return;
        if (e.key === 'Delete') { e.preventDefault(); removeControl(c); return; }
        const st = e.shiftKey ? GRID : 1;
        const dd = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
        if (!dd) return;
        e.preventDefault();
        c.left = Math.max(0, Math.min(c.left + dd[0], curPage().width - c.width));
        c.top = Math.max(0, Math.min(c.top + dd[1], curPage().height - c.height));
        changedSoft();
        renderCanvas();
        renderProps();
        return;
      }
      const fn = mod && { c: copySel, x: cutSel, v: pasteSel, d: duplicateSel }[k];
      if (fn) { e.preventDefault(); fn(); return; }
      const objs = selObjs();
      if (!objs.length) return;
      if (e.key === 'Delete') { e.preventDefault(); removeSelected(); return; }
      const step = e.shiftKey ? GRID : 1;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      objs.forEach(o => {
        o.left = Math.max(0, o.left + d[0]);
        o.top = Math.max(0, o.top + d[1]);
      });
      changedSoft();
      renderCanvas();
      renderProps();
    });
    renderAll();
    carregaLocal();
    abreInicio();
  }

  init();
}
