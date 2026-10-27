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
const OBJ_KINDS = ['Memo', 'Line', 'Shape', 'Picture', 'CheckBox', 'Barcode'];
const OBJ_LABEL = { Memo: 'Texto', Line: 'Linha', Shape: 'Forma', Picture: 'Imagem', CheckBox: 'Caixa de seleção', Barcode: 'Código de barras' };
const OBJ_SIZE = { Memo: [120, 18.89765], Line: [120, 0], Shape: [120, 40], Picture: [100, 100], CheckBox: [16, 16], Barcode: [160, 60] };
const CONNECTIONS = [['Ado', 'ADO'], ['Ibx', 'IBX'], ['Dbx', 'DBX'], ['Fib', 'FIB']];
const ALIGNS = [['Left', 'Esquerda'], ['Center', 'Centro'], ['Right', 'Direita']];
const VALIGNS = [['Top', 'Topo'], ['Center', 'Meio'], ['Bottom', 'Base']];
const BORDER_STYLES = [['Solid', 'Sólida'], ['Dash', 'Tracejada'], ['Dot', 'Pontilhada'], ['DashDot', 'Traço-ponto'], ['DashDotDot', 'Traço-ponto-ponto'], ['Double', 'Dupla']];
const BORDER_SIDES = [['left', 'Esq.'], ['right', 'Dir.'], ['top', 'Topo'], ['bottom', 'Base']];
const SHAPES = [['Rectangle', 'Retângulo'], ['RoundRectangle', 'Retângulo arredondado'], ['Ellipse', 'Elipse'], ['Triangle', 'Triângulo'], ['Diamond', 'Losango'], ['Diagonal1', 'Diagonal \\'], ['Diagonal2', 'Diagonal /']];
const CHECK_STYLES = [['Check', 'Visto'], ['Cross', 'Cruz'], ['LineCross', 'Cruz em linha'], ['Plus', 'Mais']];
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
const FONTS = ['Arial', 'Tahoma', 'Verdana', 'Calibri', 'Times New Roman', 'Courier New'];
const MEMO_H = OBJ_SIZE.Memo[1];
const BAND_H = 22.67718;
const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

const snap = v => Math.round(v / GRID) * GRID;
const round5 = v => Math.round(v * 1e5) / 1e5;
const contentWidth = r => (r.page.paperWidth - r.page.margins.left - r.page.margins.right) * PX_PER_MM;
const contentHeight = r => (r.page.paperHeight - r.page.margins.top - r.page.margins.bottom) * PX_PER_MM;

function allNames(r) {
  const s = new Set();
  r.page.bands.forEach(b => { s.add(b.name); b.objects.forEach(o => s.add(o.name)); });
  return s;
}

function uniqueName(r, prefix) {
  const s = allNames(r);
  let i = 1;
  while (s.has(prefix + i)) i++;
  return prefix + i;
}

function defaultFont() {
  return { name: 'Arial', size: 10, bold: false, italic: false, color: '#000000' };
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
    text: kind === 'Memo' ? (text === undefined ? 'Texto' : text) : (kind === 'Barcode' ? (text === undefined ? '123456789' : text) : ''),
    font: defaultFont(),
    align: 'Left',
    valign: 'Top',
    wordWrap: true,
    stretch: false,
    fill: null,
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
    objects: [],
  };
}

// ordem canônica; faixa do mesmo tipo entra depois da última igual
function insertBand(r, band) {
  const rank = BAND_ORDER.indexOf(band.kind);
  let at = 0;
  r.page.bands.forEach((b, i) => { if (BAND_ORDER.indexOf(b.kind) <= rank) at = i + 1; });
  r.page.bands.splice(at, 0, band);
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
    datasets: [{ name: 'Clientes', connection: 'Ado', sql: 'select id, nome, cidade from clientes', fields: ['id', 'nome', 'cidade'] }],
    page: { paperWidth: 210, paperHeight: 297, margins: { left: 10, right: 10, top: 10, bottom: 10 }, bands: [] },
  };
  const W = Math.round(contentWidth(r));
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
  return r;
}

function newBlankReport() {
  return {
    name: 'Relatorio1',
    variables: [],
    datasets: [],
    page: { paperWidth: 210, paperHeight: 297, margins: { left: 10, right: 10, top: 10, bottom: 10 }, bands: [] },
  };
}

// valida e devolve o relatório com exatamente os campos do contrato (v2); `frame:true` antigo vira border com 4 lados
function normalizeReport(raw) {
  if (!raw || typeof raw !== 'object' || !raw.page || !Array.isArray(raw.page.bands) || !Array.isArray(raw.datasets)) {
    throw new Error('O arquivo não é um relatório válido.');
  }
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const str = (v, d) => (typeof v === 'string' ? v : d);
  const bool = (v, d) => (typeof v === 'boolean' ? v : d);
  const optStr = v => (typeof v === 'string' ? v : null);
  const hex = (v, d) => (HEX_RE.test(v) ? v : d);
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const p = raw.page;
  const m = p.margins || {};
  const normBorder = (o, fontColor) => {
    const bd = o.border && typeof o.border === 'object' ? o.border : null;
    const ln = (bd && bd.lines) || {};
    const lines = bd
      ? { left: !!ln.left, right: !!ln.right, top: !!ln.top, bottom: !!ln.bottom }
      : { left: !!o.frame, right: !!o.frame, top: !!o.frame, bottom: !!o.frame };
    return {
      lines,
      width: Math.max(0.1, num(bd && bd.width, 1)),
      color: hex(bd && bd.color, fontColor),
      style: pick(bd && bd.style, BORDER_STYLES.map(s => s[0]), 'Solid'),
    };
  };
  const normObj = o => {
    const f = o.font || {};
    const kind = pick(o.kind, OBJ_KINDS, 'Memo');
    const size = OBJ_SIZE[kind];
    const fontColor = hex(f.color, '#000000');
    const hl = o.highlight && typeof o.highlight === 'object' ? o.highlight : null;
    const fm = o.format && typeof o.format === 'object' && FORMAT_KINDS.includes(o.format.kind) ? o.format : null;
    return {
      name: str(o.name, 'Objeto1'),
      kind,
      left: num(o.left, 0),
      top: num(o.top, 0),
      width: num(o.width, size[0]),
      height: num(o.height, size[1]),
      text: str(o.text, ''),
      font: {
        name: str(f.name, 'Arial'),
        size: num(f.size, 10),
        bold: !!f.bold,
        italic: !!f.italic,
        color: fontColor,
      },
      align: pick(o.align, ALIGNS.map(a => a[0]), 'Left'),
      valign: pick(o.valign, VALIGNS.map(a => a[0]), 'Top'),
      wordWrap: bool(o.wordWrap, true),
      stretch: !!o.stretch,
      fill: hex(o.fill, null),
      // Line e Shape sem border herdam a cor da fonte (cor do traço no formato antigo)
      border: normBorder(o, kind === 'Line' || kind === 'Shape' ? fontColor : '#000000'),
      format: kind === 'Memo' && fm ? { kind: fm.kind, formatStr: str(fm.formatStr, '') } : null,
      highlight: kind === 'Memo' && hl ? { condition: str(hl.condition, ''), fontColor: hex(hl.fontColor, '#ff0000'), fill: hex(hl.fill, null), bold: !!hl.bold } : null,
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
    };
  };
  return {
    name: str(raw.name, 'Relatorio1'),
    variables: (Array.isArray(raw.variables) ? raw.variables : []).map(v => ({ name: str(v && v.name, 'Var1'), value: str(v && v.value, '') })),
    datasets: raw.datasets.map(d => ({
      name: str(d.name, 'Query1'),
      connection: pick(d.connection, CONNECTIONS.map(c => c[0]), 'Ado'),
      sql: str(d.sql, ''),
      fields: Array.isArray(d.fields) ? d.fields.map(String) : [],
    })),
    page: {
      paperWidth: num(p.paperWidth, 210),
      paperHeight: num(p.paperHeight, 297),
      margins: { left: num(m.left, 10), right: num(m.right, 10), top: num(m.top, 10), bottom: num(m.bottom, 10) },
      bands: p.bands.map(b => {
        if (!BAND_ORDER.includes(b.kind)) throw new Error('Tipo de banda inválido: ' + b.kind);
        return {
          name: str(b.name, b.kind + '1'),
          kind: b.kind,
          height: num(b.height, BAND_H),
          dataset: DATA_BANDS.includes(b.kind) ? optStr(b.dataset) : null,
          condition: b.kind === 'GroupHeader' ? optStr(b.condition) : null,
          child: optStr(b.child),
          startNewPage: !!b.startNewPage,
          stretch: !!b.stretch,
          objects: (Array.isArray(b.objects) ? b.objects : []).map(normObj),
        };
      }),
    },
  };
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

function serialize(r, pretty) {
  return JSON.stringify(normalizeReport(r), null, pretty ? 2 : 0);
}

function safeFileName(name) {
  return (name || 'relatorio').replace(/[\\/:*?"<>|]/g, '_').trim() || 'relatorio';
}

if (typeof module !== 'undefined') {
  module.exports = { newDefaultReport, newBlankReport, normalizeReport, serialize, makeObject, makeBand, insertBand, uniqueName, snap, contentWidth, exprField, exprVar, exprFunc, exprCaret, FR3_FUNCS, FORMAT_PRESETS, BAND_ORDER, SINGLE_BANDS };
}

// ---------- interface ----------
if (typeof document !== 'undefined') {
  let report;
  let sel = { band: null, obj: null };
  let tab = 'design';
  let dsIndex = 0;
  let editing = null;
  let dragData = null;
  let areaEls = [];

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

  const findBand = n => report.page.bands.find(b => b.name === n);
  const selBand = () => (sel.band ? findBand(sel.band) : null);
  const selObj = () => {
    const b = selBand();
    return b && sel.obj ? b.objects.find(o => o.name === sel.obj) : null;
  };

  function saveDraft() {
    try { localStorage.setItem('ofr.draft', serialize(report)); } catch (e) { /* sem armazenamento */ }
  }
  function loadDraft() {
    try {
      const t = localStorage.getItem('ofr.draft');
      return t ? normalizeReport(JSON.parse(t)) : null;
    } catch (e) { return null; }
  }
  const changed = saveDraft;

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
    const diff = sel.band !== band || sel.obj !== obj;
    sel = { band, obj };
    if (diff) { renderLeft(); renderCanvas(); renderProps(); }
  }

  function addObject(band, kind, left, top, text) {
    const o = makeObject(report, kind, left, top, text);
    band.objects.push(o);
    sel = { band: band.name, obj: o.name };
    changed();
    renderCanvas();
    renderProps();
  }

  function addObjectToSelected(kind, text) {
    const b = selBand();
    if (!b) { showAviso('Selecione uma banda antes de inserir um objeto.'); return; }
    hideAviso();
    addObject(b, kind, 0, 0, text);
  }

  function addBand(kind) {
    const b = makeBand(report, kind);
    insertBand(report, b);
    sel = { band: b.name, obj: null };
    changed();
    renderLeft();
    renderCanvas();
    renderProps();
  }

  function addChild() {
    const parent = selBand();
    if (!parent) { showAviso('Selecione uma banda antes de criar a banda filha.'); return; }
    hideAviso();
    const c = makeBand(report, 'Child');
    insertBand(report, c);
    parent.child = c.name;
    sel = { band: c.name, obj: null };
    changed();
    renderLeft();
    renderCanvas();
    renderProps();
  }

  function removeBand(b) {
    if (b.objects.length && !confirm('Remover a banda ' + b.name + ' e seus ' + b.objects.length + ' objeto(s)?')) return;
    report.page.bands.splice(report.page.bands.indexOf(b), 1);
    report.page.bands.forEach(x => { if (x.child === b.name) x.child = null; });
    sel = { band: null, obj: null };
    changed();
    renderLeft();
    renderCanvas();
    renderProps();
  }

  function removeObject(b, o) {
    b.objects.splice(b.objects.indexOf(o), 1);
    sel = { band: b.name, obj: null };
    changed();
    renderCanvas();
    renderProps();
  }

  // ----- arrastos no canvas -----
  function startMove(ev, b, o) {
    select(b.name, o.name);
    const s = { x: ev.clientX, y: ev.clientY, left: o.left, top: o.top };
    const rect0 = areaEls.find(a => a.band === b).el.getBoundingClientRect();
    let moved = false;
    track(e => {
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      if (!moved) { moved = true; $('canvas').classList.add('dragging'); }
      o.left = Math.max(0, snap(s.left + dx));
      o.top = snap(s.top + dy);
      renderCanvas();
    }, e => {
      $('canvas').classList.remove('dragging');
      if (!moved) return;
      const target = areaEls.find(a => {
        const r = a.el.getBoundingClientRect();
        return e.clientY >= r.top && e.clientY < r.bottom;
      });
      if (target && target.band !== b) {
        const r = target.el.getBoundingClientRect();
        o.top = Math.max(0, snap(rect0.top + o.top - r.top));
        b.objects.splice(b.objects.indexOf(o), 1);
        target.band.objects.push(o);
        sel = { band: target.band.name, obj: o.name };
      } else {
        o.top = Math.max(0, o.top);
      }
      changed();
      renderCanvas();
      renderProps();
    });
  }

  function startResize(ev, b, o, hnd) {
    select(b.name, o.name);
    const s = { x: ev.clientX, y: ev.clientY, l: o.left, t: o.top, r: o.left + o.width, b: o.top + o.height };
    const minH = o.kind === 'Line' ? 0 : GRID;
    track(e => {
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      let l = s.l, t = s.t, r = s.r, bt = s.b;
      if (hnd.includes('w')) l = Math.max(0, snap(s.l + dx));
      if (hnd.includes('e')) r = snap(s.r + dx);
      if (hnd.includes('n')) t = snap(s.t + dy);
      if (hnd.includes('s')) bt = snap(s.b + dy);
      if (r - l < GRID) { if (hnd.includes('w')) l = r - GRID; else r = l + GRID; }
      if (bt - t < minH) { if (hnd.includes('n')) t = bt - minH; else bt = t + minH; }
      Object.assign(o, { left: l, top: Math.max(0, t), width: r - l, height: bt - Math.max(0, t) });
      renderCanvas();
    }, () => { changed(); renderProps(); });
  }

  function startBandResize(ev, b) {
    ev.preventDefault();
    select(b.name, null);
    const s = { y: ev.clientY, h: b.height };
    track(e => {
      b.height = Math.max(8, snap(s.h + e.clientY - s.y));
      renderCanvas();
    }, () => { changed(); renderProps(); });
  }

  function dropOnBand(ev, b, area) {
    ev.preventDefault();
    const d = dragData;
    dragData = null;
    if (!d) return;
    const rc = area.getBoundingClientRect();
    const x = Math.max(0, snap(ev.clientX - rc.left));
    const y = Math.max(0, snap(ev.clientY - rc.top));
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
    const selected = sel.band === b.name && sel.obj === o.name;
    const e = h('div', { class: 'obj ' + o.kind.toLowerCase() + (selected ? ' selected' : '') });
    e.style.left = o.left + 'px';
    e.style.top = o.top + 'px';
    e.style.width = o.width + 'px';
    e.style.height = o.height + 'px';
    if (o.kind !== 'Line' && o.kind !== 'Shape') {
      if (o.fill) e.style.background = o.fill;
      cssBorder(e, o.border);
    }
    if (o.kind === 'Memo') {
      const f = o.font;
      Object.assign(e.style, {
        fontFamily: '"' + f.name + '", sans-serif',
        fontSize: f.size + 'pt',
        fontWeight: f.bold ? '700' : '400',
        fontStyle: f.italic ? 'italic' : 'normal',
        color: f.color,
        textAlign: o.align.toLowerCase(),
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
      e.textContent = o.text;
      e.addEventListener('dblclick', () => { editing = o.name; renderCanvas(); });
    } else if (o.kind === 'Line') {
      // Igual ao fr3: horizontal na borda de cima se largura >= altura, senão vertical na borda esquerda.
      const bd = o.border;
      const q = bd.style === 'Double' ? bd.width * 1.5 : bd.width / 2;
      const horiz = o.width >= o.height;
      const x2 = horiz ? o.width : q, y2 = horiz ? q : o.height;
      const tag = a => '<line x1="' + (horiz ? 0 : q) + '" y1="' + (horiz ? q : 0) + '" x2="' + x2 + '" y2="' + y2 + '" ' + a + '/>';
      e.innerHTML = '<svg width="' + Math.max(o.width, 1) + '" height="' + Math.max(o.height, 1) + '" style="overflow:visible">' + svgStroke(tag, bd, null) + '</svg>';
    } else if (o.kind === 'Shape') {
      const bd = o.border;
      const q = bd.style === 'Double' ? bd.width * 1.5 : bd.width / 2;
      e.innerHTML = '<svg width="' + Math.max(o.width, 1) + '" height="' + Math.max(o.height, 1) + '">' + svgStroke(shapeTag(o, q), bd, o.fill) + '</svg>';
    } else if (o.kind === 'Picture') {
      const ico = h('span', { class: 'pic-ico' });
      ico.innerHTML = ICON_IMG;
      e.append(ico, h('span', null, 'Imagem'), o.field ? h('span', { class: 'pic-field' }, (o.dataset ? o.dataset + '.' : '') + o.field) : null);
    } else if (o.kind === 'CheckBox') {
      const glyph = o.checked ? CHECK_GLYPH[o.checkStyle] : '';
      const box = h('div', { class: 'cb-box' }, glyph);
      box.style.fontSize = Math.max(8, Math.min(o.width, o.height) * 0.8) + 'px';
      e.append(box);
    } else if (o.kind === 'Barcode') {
      e.append(h('div', { class: 'bc-bars' }), o.showText ? h('div', { class: 'bc-text' }, o.text) : null);
    }
    if (selected) ['nw', 'ne', 'sw', 'se'].forEach(k => e.append(h('div', { class: 'handle', 'data-h': k })));
    e.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      const hnd = ev.target.getAttribute && ev.target.getAttribute('data-h');
      if (hnd) startResize(ev, b, o, hnd);
      else startMove(ev, b, o);
    });
    return e;
  }

  function renderCanvas() {
    const page = $('page');
    page.textContent = '';
    page.style.width = contentWidth(report) + 'px';
    page.style.minHeight = contentHeight(report) + 'px';
    areaEls = [];
    report.page.bands.forEach(b => {
      const strip = h('div', {
        class: 'band-strip' + (sel.band === b.name ? ' active' : '') + (sel.band === b.name && !sel.obj ? ' selected' : ''),
        onpointerdown: () => select(b.name, null),
      }, h('span', null, BAND_LABEL[b.kind]), h('span', { class: 'band-name' }, b.name), b.dataset ? h('span', { class: 'band-ds' }, b.dataset) : null, b.child ? h('span', { class: 'band-ds' }, '\u2192 ' + b.child) : null);
      const area = h('div', { class: 'band-area' });
      area.style.height = b.height + 'px';
      area.addEventListener('pointerdown', ev => { if (ev.target === area) select(b.name, null); });
      area.addEventListener('dragover', ev => { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; });
      area.addEventListener('drop', ev => dropOnBand(ev, b, area));
      b.objects.forEach(o => area.append(objEl(b, o)));
      const handle = h('div', { class: 'band-handle', title: 'Altura da banda', onpointerdown: ev => startBandResize(ev, b) });
      page.append(h('div', { class: 'band' }, strip, area, handle));
      areaEls.push({ band: b, el: area });
    });
  }

  // ----- coluna esquerda -----
  function renderLeft() {
    const box = $('left');
    box.textContent = '';
    const tools = OBJ_KINDS.map(k => h('button', {
      type: 'button',
      class: 'tool',
      draggable: true,
      title: 'Arraste para uma banda ou clique para inserir na banda selecionada',
      ondragstart: e => { dragData = { t: 'tool', kind: k }; e.dataTransfer.setData('text/plain', k); e.dataTransfer.effectAllowed = 'copy'; },
      onclick: () => addObjectToSelected(k),
    }, OBJ_LABEL[k]));
    const bands = BAND_ORDER.filter(k => k !== 'Child').map(k => h('button', {
      type: 'button',
      disabled: SINGLE_BANDS.includes(k) && report.page.bands.some(b => b.kind === k),
      onclick: () => addBand(k),
    }, BAND_LABEL[k]));
    bands.push(h('button', { type: 'button', id: 'btn-child', disabled: !selBand(), title: 'Cria uma banda filha e a liga à banda selecionada', onclick: addChild }, BAND_LABEL.Child));
    const tree = report.datasets.length ? report.datasets.map(d => h('div', null,
      h('div', { class: 'tree-ds' }, d.name),
      d.fields.length ? d.fields.map(f => h('div', {
        class: 'tree-field',
        draggable: true,
        title: 'Arraste para uma banda',
        ondragstart: e => { dragData = { t: 'field', ds: d.name, field: f }; e.dataTransfer.setData('text/plain', f); e.dataTransfer.effectAllowed = 'copy'; },
        onclick: () => addObjectToSelected('Memo', '[' + d.name + '."' + f + '"]'),
      }, f)) : h('div', { class: 'muted' }, 'Sem campos'))) : h('div', { class: 'muted' }, 'Nenhum dataset');
    box.append(
      h('section', null, h('h2', null, 'Objetos'), h('div', { class: 'btn-col' }, tools)),
      h('section', null, h('h2', null, 'Adicionar banda'), h('div', { class: 'btn-col' }, bands)),
      h('section', null, h('h2', null, 'Campos'), tree),
    );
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
      d.fields.length ? d.fields.map(f => item(f, exprField(mode, d.name, f))) : h('div', { class: 'muted' }, 'Sem campos'))) : h('div', { class: 'muted' }, 'Nenhum dataset');
    const vars = SYSTEM_VARS.concat(report.variables.map(v => v.name)).map(v => item(v, exprVar(mode, v)));
    const funcs = FR3_FUNCS.map(g => h('div', null, h('div', { class: 'tree-ds' }, g[0]), g[1].map(f => {
      const t = exprFunc(mode, f);
      return item(f[1], t, exprCaret(t), f[2], f[2]);
    })));
    const close = () => { dlg.close(); dlg.remove(); };
    dlg.append(
      h('h2', null, 'Editor de expressão'),
      area,
      h('div', { class: 'expr-cols' },
        h('div', null, h('h2', null, 'Campos'), fields),
        h('div', null, h('h2', null, 'Variáveis'), vars),
        h('div', null, h('h2', null, 'Funções'), funcs)),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'primary', onclick: () => { apply(area.value); close(); } }, 'Aplicar'),
        h('button', { type: 'button', onclick: close }, 'Cancelar')));
    dlg.addEventListener('cancel', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
    area.focus();
  }

  // ----- propriedades -----
  const row = (label, ctl) => h('label', { class: 'row' }, h('span', null, label), ctl);
  const rowd = (label, ctl) => h('div', { class: 'row' }, h('span', null, label), ctl);
  const grp = t => h('h3', null, t);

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

  function nameField(target, isBand) {
    return row('Nome', h('input', {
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
        if (isBand) {
          sel.band = v;
          report.page.bands.forEach(x => { if (x.child === target.name) x.child = v; });
        } else sel.obj = v;
        target.name = v;
        edited();
      },
    }));
  }

  const chk = (label, obj, key, after) => h('label', { class: 'check' },
    h('input', { type: 'checkbox', checked: obj[key], onchange: e => { obj[key] = e.target.checked; edited(); if (after) after(); } }), label);

  // texto/expressão com botão ƒx; kind 'area' ou 'input'
  function exprRow(label, obj, key, mode, area) {
    const ctl = h(area ? 'textarea' : 'input', { type: area ? null : 'text', rows: area ? 3 : null, value: obj[key] == null ? '' : obj[key], spellcheck: false, oninput: e => { obj[key] = (mode === 'group' && !e.target.value) ? null : e.target.value; edited(); } });
    const fx = h('button', { type: 'button', class: 'fx', title: 'Editor de expressão', onclick: () => openExpr(ctl, mode, v => { ctl.value = v; obj[key] = v; edited(); }) }, 'ƒx');
    return rowd(label, h('div', { class: 'with-fx' }, ctl, fx));
  }

  // cor opcional (string "#rrggbb" ou null) com caixa "sem cor"
  function optColor(label, obj, key) {
    const color = h('input', { type: 'color', value: obj[key] || '#ffffff', disabled: obj[key] == null, oninput: e => { obj[key] = e.target.value; edited(); } });
    const none = h('label', { class: 'check' }, h('input', {
      type: 'checkbox',
      checked: obj[key] == null,
      onchange: e => { obj[key] = e.target.checked ? null : color.value; color.disabled = e.target.checked; edited(); },
    }), 'Sem cor');
    return rowd(label, h('div', { class: 'with-fx' }, color, none));
  }

  function colorField(label, obj, key, also) {
    return row(label, h('input', { type: 'color', value: obj[key], oninput: e => { obj[key] = e.target.value; if (also) also(e.target.value); edited(); } }));
  }

  function strokeFields(o) {
    const bd = o.border;
    return [
      numField('Largura', bd, 'width', 0.5, 0.5),
      colorField('Cor', bd, 'color', v => { o.font.color = v; }),
      row('Estilo', selectEl(BORDER_STYLES, bd.style, v => { bd.style = v; edited(); })),
    ];
  }

  function borderGroup(o) {
    const bd = o.border;
    const all = v => { BORDER_SIDES.forEach(s => { bd.lines[s[0]] = v; }); edited(); renderProps(); };
    return [
      grp('Borda'),
      h('div', { class: 'checks' }, BORDER_SIDES.map(s => chk(s[1], bd.lines, s[0]))),
      h('div', { class: 'actions tight' },
        h('button', { type: 'button', onclick: () => all(true) }, 'Todas'),
        h('button', { type: 'button', onclick: () => all(false) }, 'Nenhuma')),
      ...strokeFields(o),
    ];
  }

  function dsFieldRows(o) {
    const ds = report.datasets.find(d => d.name === o.dataset);
    const fields = ds ? ds.fields.slice() : [];
    if (o.field && !fields.includes(o.field)) fields.push(o.field);
    return [
      row('Dataset', selectEl([['', '(nenhum)']].concat(report.datasets.map(d => [d.name, d.name])), o.dataset, v => { o.dataset = v || null; o.field = null; edited(); renderProps(); })),
      row('Campo', selectEl([['', '(nenhum)']].concat(fields.map(f => [f, f])), o.field, v => { o.field = v || null; edited(); })),
    ];
  }

  function formatGroup(o) {
    const fm = o.format;
    const idx = fm ? FORMAT_PRESETS.findIndex(p => p[2] === fm.kind && p[3] === fm.formatStr) : -1;
    const opts = [['', '(nenhum)']].concat(FORMAT_PRESETS.map((p, i) => [String(i), p[0] + ': ' + p[1]]), [['custom', 'Personalizado']]);
    const out = [grp('Formato'), row('Formato', selectEl(opts, !fm ? '' : idx >= 0 ? String(idx) : 'custom', v => {
      if (v === '') o.format = null;
      else if (v === 'custom') o.format = { kind: fm ? fm.kind : 'Numeric', formatStr: fm ? fm.formatStr : '' };
      else o.format = { kind: FORMAT_PRESETS[+v][2], formatStr: FORMAT_PRESETS[+v][3] };
      edited();
      renderProps();
    }))];
    if (fm && idx < 0) {
      out.push(
        row('Tipo', selectEl(FORMAT_KINDS.map(k => [k, k]), fm.kind, v => { fm.kind = v; edited(); })),
        row('Máscara', h('input', { type: 'text', class: 'mono', value: fm.formatStr, spellcheck: false, oninput: e => { fm.formatStr = e.target.value; edited(); } })));
    }
    return out;
  }

  function highlightGroup(o) {
    const hl = o.highlight;
    const out = [grp('Destaque'), h('label', { class: 'check' }, h('input', {
      type: 'checkbox',
      checked: !!hl,
      onchange: e => { o.highlight = e.target.checked ? { condition: '', fontColor: '#ff0000', fill: null, bold: false } : null; edited(); renderProps(); },
    }), 'Destaque condicional')];
    if (hl) {
      out.push(exprRow('Condição', hl, 'condition', 'expr', true), colorField('Cor da fonte', hl, 'fontColor'), optColor('Fundo', hl, 'fill'), h('div', { class: 'checks' }, chk('Negrito', hl, 'bold')));
    }
    return out;
  }

  function renderProps() {
    const box = $('props');
    box.textContent = '';
    const b = selBand();
    const o = selObj();
    if (o) {
      box.append(h('h2', null, 'Objeto ' + OBJ_LABEL[o.kind].toLowerCase()), nameField(o, false),
        numField('Esquerda', o, 'left', 0), numField('Topo', o, 'top', 0),
        numField('Largura', o, 'width', GRID), numField('Altura', o, 'height', o.kind === 'Line' ? 0 : GRID));
      if (o.kind === 'Memo') {
        const f = o.font;
        box.append(
          exprRow('Texto', o, 'text', 'text', true),
          row('Fonte', h('input', { type: 'text', value: f.name, list: 'fonts', oninput: e => { f.name = e.target.value || 'Arial'; edited(); } })),
          h('datalist', { id: 'fonts' }, FONTS.map(n => h('option', { value: n }))),
          row('Tamanho', h('input', { type: 'number', min: 1, step: 1, value: f.size, oninput: e => { const v = parseFloat(e.target.value); if (v > 0) { f.size = v; edited(); } } })),
          colorField('Cor', f, 'color'),
          row('Alinhamento', selectEl(ALIGNS, o.align, v => { o.align = v; edited(); })),
          row('Vertical', selectEl(VALIGNS, o.valign, v => { o.valign = v; edited(); })),
          h('div', { class: 'checks' }, chk('Negrito', f, 'bold'), chk('Itálico', f, 'italic'), chk('Quebra de linha', o, 'wordWrap'), chk('Esticar altura', o, 'stretch')),
          grp('Preenchimento'), optColor('Cor', o, 'fill'),
          ...borderGroup(o), ...formatGroup(o), ...highlightGroup(o));
      } else if (o.kind === 'Picture') {
        box.append(...dsFieldRows(o),
          h('div', { class: 'checks' }, chk('Esticar', o, 'stretched'), chk('Manter proporção', o, 'keepAspect'), chk('Centralizar', o, 'center')),
          grp('Preenchimento'), optColor('Cor', o, 'fill'), ...borderGroup(o));
      } else if (o.kind === 'CheckBox') {
        box.append(...dsFieldRows(o),
          row('Estilo', selectEl(CHECK_STYLES, o.checkStyle, v => { o.checkStyle = v; edited(); })),
          h('div', { class: 'checks' }, chk('Marcada', o, 'checked')),
          exprRow('Expressão', o, 'text', 'expr', false),
          grp('Preenchimento'), optColor('Cor', o, 'fill'), ...borderGroup(o));
      } else if (o.kind === 'Barcode') {
        box.append(
          row('Tipo', selectEl(BAR_TYPES.map(t => [t, t]), o.barType, v => { o.barType = v; edited(); })),
          exprRow('Conteúdo', o, 'text', 'text', false),
          h('div', { class: 'checks' }, chk('Mostrar texto', o, 'showText')),
          ...borderGroup(o));
      } else if (o.kind === 'Shape') {
        box.append(row('Forma', selectEl(SHAPES, o.shape, v => { o.shape = v; edited(); })),
          grp('Preenchimento'), optColor('Cor', o, 'fill'), grp('Traço'), ...strokeFields(o));
      } else {
        box.append(grp('Traço'), ...strokeFields(o));
      }
      box.append(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: () => removeObject(b, o) }, 'Remover objeto')));
    } else if (b) {
      box.append(h('h2', null, 'Banda ' + BAND_LABEL[b.kind].toLowerCase()), nameField(b, true), numField('Altura', b, 'height', 8));
      if (DATA_BANDS.includes(b.kind)) {
        box.append(row('Dataset', selectEl([['', '(nenhum)']].concat(report.datasets.map(d => [d.name, d.name])), b.dataset, v => { b.dataset = v || null; edited(); renderCanvas(); })));
      }
      if (b.kind === 'GroupHeader') box.append(exprRow('Condição', b, 'condition', 'group', false));
      const kids = report.page.bands.filter(x => x.kind === 'Child' && x !== b);
      box.append(
        row('Banda filha', selectEl([['', '(nenhuma)']].concat(kids.map(x => [x.name, x.name])), b.child, v => { b.child = v || null; edited(); })),
        h('div', { class: 'checks' }, chk('Nova página', b, 'startNewPage'), chk('Esticar', b, 'stretch')),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: () => removeBand(b) }, 'Remover banda')));
    } else {
      const p = report.page;
      box.append(h('h2', null, 'Página (mm)'),
        numField('Largura', p, 'paperWidth', 50), numField('Altura', p, 'paperHeight', 50),
        numField('Margem esq.', p.margins, 'left', 0), numField('Margem dir.', p.margins, 'right', 0),
        numField('Margem sup.', p.margins, 'top', 0), numField('Margem inf.', p.margins, 'bottom', 0),
        h('p', { class: 'muted' }, 'Selecione uma banda ou um objeto para editar as propriedades.'));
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
      h('button', { type: 'button', onclick: addDataset }, 'Adicionar'),
      h('button', { type: 'button', class: 'danger', disabled: !report.datasets.length, onclick: removeDataset }, 'Remover')));
  }

  function addDataset() {
    let i = 1;
    while (report.datasets.some(d => d.name === 'Query' + i)) i++;
    report.datasets.push({ name: 'Query' + i, connection: 'Ado', sql: '', fields: [] });
    dsIndex = report.datasets.length - 1;
    changed();
    renderLeft();
    renderDataList();
    renderDataDetail();
  }

  function removeDataset() {
    const d = report.datasets[dsIndex];
    if (!d || !confirm('Remover o dataset ' + d.name + '?')) return;
    report.datasets.splice(dsIndex, 1);
    report.page.bands.forEach(b => {
      if (b.dataset === d.name) b.dataset = null;
      b.objects.forEach(x => { if (x.dataset === d.name) { x.dataset = null; x.field = null; } });
    });
    dsIndex = Math.max(0, Math.min(dsIndex, report.datasets.length - 1));
    changed();
    renderAll();
  }

  async function detectFields(d, status, btn) {
    status.className = 'status';
    status.textContent = 'Consultando...';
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
      st.textContent = d.fields.length + ' campo(s) detectado(s).';
    } catch (err) {
      status.className = 'status err';
      status.textContent = 'Falha ao detectar campos: ' + err.message;
      btn.disabled = false;
    }
  }

  function renderDataDetail() {
    const box = $('data-detail');
    box.textContent = '';
    const d = report.datasets[dsIndex];
    if (!d) { box.append(h('p', { class: 'muted' }, 'Adicione um dataset para começar.'), variablesSection()); return; }
    const status = h('span', { class: 'status' });
    const btn = h('button', { type: 'button', onclick: () => detectFields(d, status, btn) }, 'Detectar campos');
    box.append(
      h('h2', null, 'Dataset'),
      row('Nome', h('input', {
        type: 'text',
        value: d.name,
        spellcheck: false,
        oninput: e => {
          const v = e.target.value.trim();
          const ok = NAME_RE.test(v) && !report.datasets.some(x => x !== d && x.name === v);
          e.target.classList.toggle('invalid', !ok);
          if (!ok) return;
          report.page.bands.forEach(b => {
            if (b.dataset === d.name) b.dataset = v;
            b.objects.forEach(x => { if (x.dataset === d.name) x.dataset = v; });
          });
          d.name = v;
          changed();
          renderDataList();
          renderLeft();
          renderCanvas();
          renderProps();
        },
      })),
      row('Conexão', selectEl(CONNECTIONS, d.connection, v => { d.connection = v; changed(); })),
      row('SQL', h('textarea', { class: 'mono', spellcheck: false, value: d.sql, oninput: e => { d.sql = e.target.value; changed(); } })),
      h('div', { class: 'actions' }, btn, status),
      h('p', null),
      row('Campos', h('input', {
        type: 'text',
        class: 'mono',
        value: d.fields.join(', '),
        placeholder: 'id, nome, cidade',
        spellcheck: false,
        oninput: e => { d.fields = e.target.value.split(',').map(s => s.trim()).filter(Boolean); changed(); renderLeft(); },
      })),
      variablesSection(),
    );
  }

  function variablesSection() {
    const sec = h('section', { class: 'vars' }, h('h2', null, 'Variáveis do relatório'),
      h('p', { class: 'muted' }, "O valor é uma expressão FR3; texto vai entre aspas simples, ex.: 'abc'. Use no texto como [Nome]."));
    report.variables.forEach((v, i) => {
      const ctl = h('input', { type: 'text', class: 'mono', value: v.value, spellcheck: false, placeholder: 'expressão', oninput: e => { v.value = e.target.value; changed(); } });
      sec.append(h('div', { class: 'var-row' },
        h('input', {
          type: 'text',
          value: v.name,
          spellcheck: false,
          placeholder: 'Nome',
          oninput: e => {
            const n = e.target.value.trim();
            const ok = NAME_RE.test(n) && !report.variables.some(x => x !== v && x.name === n);
            e.target.classList.toggle('invalid', !ok);
            if (ok) { v.name = n; changed(); }
          },
        }),
        ctl,
        h('button', { type: 'button', class: 'fx', title: 'Editor de expressão', onclick: () => openExpr(ctl, 'expr', t => { ctl.value = t; v.value = t; changed(); }) }, '\u0192x'),
        h('button', { type: 'button', class: 'danger', title: 'Remover variável', onclick: () => { report.variables.splice(i, 1); changed(); renderDataDetail(); } }, 'Remover')));
    });
    sec.append(h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => {
      let n = 1;
      while (report.variables.some(x => x.name === 'Var' + n)) n++;
      report.variables.push({ name: 'Var' + n, value: '' });
      changed();
      renderDataDetail();
    } }, 'Adicionar variável')));
    return sec;
  }

  // ----- geral -----
  function setTab(t) {
    tab = t;
    document.body.dataset.tab = t;
    $('tab-design').classList.toggle('selected', t === 'design');
    $('tab-data').classList.toggle('selected', t === 'data');
    $('view-design').hidden = t !== 'design';
    $('view-data').hidden = t !== 'data';
    if (t === 'design') { renderLeft(); renderCanvas(); renderProps(); } else { renderDataList(); renderDataDetail(); }
  }

  function renderAll() {
    $('report-name').value = report.name;
    renderLeft();
    renderCanvas();
    renderProps();
    renderDataList();
    renderDataDetail();
  }

  function load(r) {
    report = r;
    sel = { band: null, obj: null };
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
      showAviso('Falha ao contatar o servidor: ' + err.message);
      return;
    }
    const text = await res.text();
    if (!res.ok) { showAviso('Exportação recusada: ' + (text || 'HTTP ' + res.status)); return; }
    download(new Blob([text], { type: 'application/xml' }), safeFileName(report.name) + '.fr3');
  }

  function init() {
    report = loadDraft() || newDefaultReport();
    $('report-name').addEventListener('input', e => { report.name = e.target.value; changed(); });
    $('btn-new').addEventListener('click', () => { if (confirm('Descartar o relatório atual e começar um novo?')) load(newBlankReport()); });
    $('btn-open').addEventListener('click', () => $('file-open').click());
    $('file-open').addEventListener('change', async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        load(normalizeReport(JSON.parse(await f.text())));
        hideAviso();
      } catch (err) {
        showAviso('Não foi possível abrir ' + f.name + ': ' + err.message);
      }
    });
    $('btn-save').addEventListener('click', () => download(new Blob([serialize(report, true)], { type: 'application/json' }), safeFileName(report.name) + '.ofr.json'));
    $('btn-export').addEventListener('click', exportFr3);
    $('aviso-close').addEventListener('click', hideAviso);
    $('tab-design').addEventListener('click', () => setTab('design'));
    $('tab-data').addEventListener('click', () => setTab('data'));
    document.addEventListener('keydown', e => {
      if (tab !== 'design' || editing || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const b = selBand();
      const o = selObj();
      if (!o) return;
      if (e.key === 'Delete') { e.preventDefault(); removeObject(b, o); return; }
      const step = e.shiftKey ? GRID : 1;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      o.left = Math.max(0, o.left + d[0]);
      o.top = Math.max(0, o.top + d[1]);
      changed();
      renderCanvas();
      renderProps();
    });
    renderAll();
  }

  init();
}
