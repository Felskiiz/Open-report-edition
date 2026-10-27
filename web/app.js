'use strict';

// ---------- constantes e funções puras (testáveis em node) ----------
const PX_PER_MM = 3.77953;
const GRID = 4;
const BAND_ORDER = ['ReportTitle', 'PageHeader', 'Header', 'MasterData', 'Footer', 'ReportSummary', 'PageFooter'];
const SINGLE_BANDS = ['ReportTitle', 'PageHeader', 'PageFooter', 'ReportSummary'];
const BAND_LABEL = {
  ReportTitle: 'Título do relatório',
  PageHeader: 'Cabeçalho de página',
  Header: 'Cabeçalho',
  MasterData: 'Dados mestre',
  Footer: 'Rodapé',
  ReportSummary: 'Resumo do relatório',
  PageFooter: 'Rodapé de página',
};
const OBJ_KINDS = ['Memo', 'Line', 'Shape'];
const OBJ_LABEL = { Memo: 'Texto', Line: 'Linha', Shape: 'Retângulo' };
const CONNECTIONS = [['Ado', 'ADO'], ['Ibx', 'IBX'], ['Dbx', 'DBX'], ['Fib', 'FIB']];
const ALIGNS = [['Left', 'Esquerda'], ['Center', 'Centro'], ['Right', 'Direita']];
const FONTS = ['Arial', 'Tahoma', 'Verdana', 'Calibri', 'Times New Roman', 'Courier New'];
const MEMO_H = 18.89765;
const BAND_H = 22.67718;
const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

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

function makeObject(r, kind, left, top, text) {
  const size = { Memo: [120, MEMO_H], Line: [120, 0], Shape: [120, 40] }[kind];
  return {
    name: uniqueName(r, kind),
    kind,
    left,
    top,
    width: size[0],
    height: size[1],
    text: kind === 'Memo' ? (text === undefined ? 'Texto' : text) : '',
    font: defaultFont(),
    align: 'Left',
    frame: false,
  };
}

function makeBand(r, kind) {
  return {
    name: uniqueName(r, kind),
    kind,
    height: kind === 'ReportTitle' ? 37.79528 : BAND_H,
    dataset: kind === 'MasterData' && r.datasets.length ? r.datasets[0].name : null,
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
    datasets: [],
    page: { paperWidth: 210, paperHeight: 297, margins: { left: 10, right: 10, top: 10, bottom: 10 }, bands: [] },
  };
}

// valida e devolve o relatório com exatamente os campos do contrato
function normalizeReport(raw) {
  if (!raw || typeof raw !== 'object' || !raw.page || !Array.isArray(raw.page.bands) || !Array.isArray(raw.datasets)) {
    throw new Error('O arquivo não é um relatório válido.');
  }
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const str = (v, d) => (typeof v === 'string' ? v : d);
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const p = raw.page;
  const m = p.margins || {};
  const normObj = o => {
    const f = o.font || {};
    return {
      name: str(o.name, 'Objeto1'),
      kind: pick(o.kind, OBJ_KINDS, 'Memo'),
      left: num(o.left, 0),
      top: num(o.top, 0),
      width: num(o.width, 120),
      height: num(o.height, MEMO_H),
      text: str(o.text, ''),
      font: {
        name: str(f.name, 'Arial'),
        size: num(f.size, 10),
        bold: !!f.bold,
        italic: !!f.italic,
        color: /^#[0-9a-fA-F]{6}$/.test(f.color) ? f.color : '#000000',
      },
      align: pick(o.align, ALIGNS.map(a => a[0]), 'Left'),
      frame: !!o.frame,
    };
  };
  return {
    name: str(raw.name, 'Relatorio1'),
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
          dataset: b.kind === 'MasterData' && typeof b.dataset === 'string' ? b.dataset : null,
          objects: (Array.isArray(b.objects) ? b.objects : []).map(normObj),
        };
      }),
    },
  };
}

function serialize(r, pretty) {
  return JSON.stringify(normalizeReport(r), null, pretty ? 2 : 0);
}

function safeFileName(name) {
  return (name || 'relatorio').replace(/[\\/:*?"<>|]/g, '_').trim() || 'relatorio';
}

if (typeof module !== 'undefined') {
  module.exports = { newDefaultReport, newBlankReport, normalizeReport, serialize, makeObject, makeBand, insertBand, uniqueName, snap, contentWidth };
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
    if (diff) { renderCanvas(); renderProps(); }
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

  function removeBand(b) {
    if (b.objects.length && !confirm('Remover a banda ' + b.name + ' e seus ' + b.objects.length + ' objeto(s)?')) return;
    report.page.bands.splice(report.page.bands.indexOf(b), 1);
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
  function objEl(b, o) {
    const selected = sel.band === b.name && sel.obj === o.name;
    const e = h('div', { class: 'obj ' + o.kind.toLowerCase() + (selected ? ' selected' : '') + (o.kind === 'Memo' && o.frame ? ' frame' : '') });
    e.style.left = o.left + 'px';
    e.style.top = o.top + 'px';
    e.style.width = o.width + 'px';
    e.style.height = o.height + 'px';
    if (o.kind === 'Memo') {
      const f = o.font;
      Object.assign(e.style, {
        fontFamily: '"' + f.name + '", sans-serif',
        fontSize: f.size + 'pt',
        fontWeight: f.bold ? '700' : '400',
        fontStyle: f.italic ? 'italic' : 'normal',
        color: f.color,
        textAlign: o.align.toLowerCase(),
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
      const horiz = o.width >= o.height;
      const x2 = horiz ? o.width : 0.5, y2 = horiz ? 0.5 : o.height;
      e.innerHTML = '<svg width="' + Math.max(o.width, 1) + '" height="' + Math.max(o.height, 1) + '" style="overflow:visible"><line x1="0.5" y1="0.5" x2="' + x2 + '" y2="' + y2 + '" stroke="' + o.font.color + '" stroke-width="1"/></svg>';
    } else {
      e.style.borderColor = o.font.color;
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
      }, h('span', null, BAND_LABEL[b.kind]), h('span', { class: 'band-name' }, b.name), b.dataset ? h('span', { class: 'band-ds' }, b.dataset) : null);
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
    const bands = BAND_ORDER.map(k => h('button', {
      type: 'button',
      disabled: SINGLE_BANDS.includes(k) && report.page.bands.some(b => b.kind === k),
      onclick: () => addBand(k),
    }, BAND_LABEL[k]));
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

  // ----- propriedades -----
  const row = (label, ctl) => h('label', { class: 'row' }, h('span', null, label), ctl);

  function selectEl(opts, value, onchange) {
    const s = h('select', { onchange: e => onchange(e.target.value) }, opts.map(o => h('option', { value: o[0] }, o[1])));
    s.value = value == null ? '' : value;
    return s;
  }

  function edited() {
    changed();
    renderCanvas();
  }

  function numField(label, target, key, min) {
    return row(label, h('input', {
      type: 'number',
      step: 1,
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
        if (isBand) sel.band = v; else sel.obj = v;
        target.name = v;
        edited();
      },
    }));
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
        const chk = (label, obj, key) => h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: obj[key], onchange: e => { obj[key] = e.target.checked; edited(); } }), label);
        box.append(
          row('Texto', h('textarea', { rows: 3, value: o.text, spellcheck: false, oninput: e => { o.text = e.target.value; edited(); } })),
          row('Fonte', h('input', { type: 'text', value: f.name, list: 'fonts', oninput: e => { f.name = e.target.value || 'Arial'; edited(); } })),
          h('datalist', { id: 'fonts' }, FONTS.map(n => h('option', { value: n }))),
          row('Tamanho', h('input', { type: 'number', min: 1, step: 1, value: f.size, oninput: e => { const v = parseFloat(e.target.value); if (v > 0) { f.size = v; edited(); } } })),
          row('Cor', h('input', { type: 'color', value: f.color, oninput: e => { f.color = e.target.value; edited(); } })),
          row('Alinhamento', selectEl(ALIGNS, o.align, v => { o.align = v; edited(); })),
          h('div', { class: 'checks' }, chk('Negrito', f, 'bold'), chk('Itálico', f, 'italic'), chk('Moldura', o, 'frame')),
        );
      } else {
        box.append(row('Cor', h('input', { type: 'color', value: o.font.color, oninput: e => { o.font.color = e.target.value; edited(); } })));
      }
      box.append(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: () => removeObject(b, o) }, 'Remover objeto')));
    } else if (b) {
      box.append(h('h2', null, 'Banda ' + BAND_LABEL[b.kind].toLowerCase()), nameField(b, true), numField('Altura', b, 'height', 8));
      if (b.kind === 'MasterData') {
        box.append(row('Dataset', selectEl([['', '(nenhum)']].concat(report.datasets.map(d => [d.name, d.name])), b.dataset, v => { b.dataset = v || null; edited(); })));
      }
      box.append(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'danger', onclick: () => removeBand(b) }, 'Remover banda')));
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
    report.page.bands.forEach(b => { if (b.dataset === d.name) b.dataset = null; });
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
    if (!d) { box.append(h('p', { class: 'muted' }, 'Adicione um dataset para começar.')); return; }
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
          report.page.bands.forEach(b => { if (b.dataset === d.name) b.dataset = v; });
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
    );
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
