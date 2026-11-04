'use strict';

// Exportação da prévia: PDF (escritor próprio), HTML, CSV e TXT.
// `pages` = pvRun.pages: [{items, pd}] (ou direto o array de itens); itens em px a 96 dpi.
const EXPORTAR = (() => {
const PT = 0.75;
const MM_PT = 72 / 25.4;

// larguras AFM (1/1000 em) de ' ' a '~'
const W_HELV = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const W_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
// o que não é letra acentuada nem ASCII
const W_EXTRA = { 'ß': [611, 611], 'æ': [889, 889], 'Æ': [1000, 1000], 'ø': [611, 611], 'Ø': [778, 778], '×': [584, 584], '÷': [584, 584], '©': [737, 737], '®': [737, 737], '™': [1000, 1000], '°': [400, 400], '±': [584, 584], 'º': [365, 365], 'ª': [370, 370], '«': [556, 556], '»': [556, 556], '¿': [611, 611], '¡': [333, 333], '€': [556, 556], '“': [333, 500], '”': [333, 500], '‘': [222, 278], '’': [222, 278], '–': [556, 556], '—': [1000, 1000], '•': [350, 350], '…': [1000, 1000], ' ': [278, 278], '£': [556, 556], '¥': [556, 556], '¢': [556, 556], '§': [556, 556], 'µ': [556, 611], '¶': [537, 556] };
// WinAnsi 0x80..0x9F
const WIN = { '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f };
const FONTS = ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique', 'Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic', 'Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique'];

const code = ch => {
  const c = ch.charCodeAt(0);
  return c < 128 || (c >= 160 && c < 256) ? c : WIN[ch] || 63;
};
const baseWidth = (ch, bold) => {
  if (W_EXTRA[ch]) return W_EXTRA[ch][bold ? 1 : 0];
  const c = ch.charCodeAt(0);
  if (c >= 32 && c < 127) return (bold ? W_BOLD : W_HELV)[c - 32];
  const b = ch.normalize('NFD')[0];
  return b !== ch && b.charCodeAt(0) < 127 ? baseWidth(b, bold) : 556;
};
const fontIdx = f => {
  const n = String(f.name || '');
  const fam = /courier|consolas|mono|lucida console/i.test(n) ? 2 : /times|serif|georgia|cambria|garamond|palatino|book/i.test(n) && !/sans/i.test(n) ? 1 : 0;
  return fam * 4 + (f.bold ? 1 : 0) + (f.italic ? 2 : 0);
};
const strW = (s, fi, size) => {
  const fam = fi >> 2, bold = fi & 1;
  let w = 0;
  for (const ch of s) w += fam === 2 ? 600 : baseWidth(ch, bold) * (fam === 1 ? 0.9 : 1);
  return w * size / 1000;
};

const num = n => (Math.round(n * 100) / 100).toString();
const hex = s => { let r = ''; for (const ch of s) r += code(ch).toString(16).padStart(2, '0'); return '<' + r + '>'; };

const NAMED = { black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', gray: '#808080', grey: '#808080', silver: '#c0c0c0', maroon: '#800000', navy: '#000080', olive: '#808000', purple: '#800080', teal: '#008080', lime: '#00ff00', aqua: '#00ffff', fuchsia: '#ff00ff', orange: '#ffa500' };
// cor CSS -> [r,g,b] 0..1, ou null (sem cor / transparente)
function rgb(c) {
  if (!c || c === 'transparent') return null;
  let s = String(c).trim().toLowerCase();
  if (NAMED[s]) s = NAMED[s];
  let m = /^#([0-9a-f]{3})$/.exec(s);
  if (m) s = '#' + m[1].replace(/./g, d => d + d);
  m = /^#([0-9a-f]{6})/.exec(s);
  if (m) return [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16) / 255);
  m = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)(?:[ ,\/]+([\d.]+))?/.exec(s);
  if (m) return m[4] != null && +m[4] === 0 ? null : [m[1], m[2], m[3]].map(v => v / 255);
  return null;
}
const hexOf = c => { const v = rgb(c); return v ? '#' + v.map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('') : null; };
const col = (c, op) => { const v = rgb(c); return v ? v.map(num).join(' ') + ' ' + op + '\n' : ''; };

const DASH = { Dash: '[6 3] 0 d', Dot: '[1.5 2.5] 0 d', DashDot: '[6 3 1.5 3] 0 d', DashDotDot: '[6 3 1.5 3 1.5 3] 0 d' };
const itemsOf = p => (Array.isArray(p) ? p : p.items) || [];
const MEMOS = ['Memo', 'SysMemo', 'Rich'];
const textOf = it => {
  const o = it.obj || {};
  const s = it.text == null ? '' : String(it.text);
  return o.kind === 'Rich' && typeof rtfText === 'function' && /^\{\\rtf/.test(s) ? rtfText(s) : s;
};

// elipse em 4 bézieres dentro de (x,y,w,h)
function ellipse(x, y, w, h) {
  const k = 0.5523, rx = w / 2, ry = h / 2, cx = x + rx, cy = y + ry;
  return [num(cx + rx) + ' ' + num(cy) + ' m',
    [cx + rx, cy + k * ry, cx + k * rx, cy + ry, cx, cy + ry].map(num).join(' ') + ' c',
    [cx - k * rx, cy + ry, cx - rx, cy + k * ry, cx - rx, cy].map(num).join(' ') + ' c',
    [cx - rx, cy - k * ry, cx - k * rx, cy - ry, cx, cy - ry].map(num).join(' ') + ' c',
    [cx + k * rx, cy - ry, cx + rx, cy - k * ry, cx + rx, cy].map(num).join(' ') + ' c h'].join('\n') + '\n';
}

function wrap(text, fi, size, avail, doWrap) {
  const out = [];
  text.replace(/\r/g, '').split('\n').forEach(par => {
    if (!doWrap) return out.push({ s: par, last: true });
    let line = '';
    par.split(' ').forEach((wd, i) => {
      const cand = i ? line + ' ' + wd : wd;
      if (strW(cand, fi, size) <= avail) { line = cand; return; }
      if (i) out.push({ s: line, last: false });
      line = wd;
      while (line.length > 1 && strW(line, fi, size) > avail) {
        let n = line.length - 1;
        while (n > 1 && strW(line.slice(0, n), fi, size) > avail) n--;
        out.push({ s: line.slice(0, n), last: false });
        line = line.slice(n);
      }
    });
    out.push({ s: line, last: true });
  });
  return out;
}

// texto em coordenadas locais (origem no canto inferior esquerdo da caixa lw x lh, em pt)
function memoOps(it, lw, lh) {
  const o = it.obj, f = o.font || {}, size = (f.size || 10), fi = fontIdx(f);
  const text = textOf(it);
  if (!text) return '';
  const pad = (o.gapX == null ? 2 : o.gapX) * PT, padY = (o.gapY == null ? 1 : o.gapY) * PT;
  const avail = Math.max(1, lw - 2 * pad), LH = size * 1.15;
  const lines = wrap(text, fi, size, avail, o.wordWrap !== false);
  const H = lines.length * LH;
  const al = String(o.align || 'Left').toLowerCase(), va = String(o.valign || 'Top').toLowerCase();
  const start = va === 'center' ? (lh + H) / 2 : va === 'bottom' ? H + padY : lh - padY;
  let s = 'q\n0 0 ' + num(lw) + ' ' + num(lh) + ' re W n\n' + col(f.color || '#000000', 'rg') + col(f.color || '#000000', 'RG');
  const rule = Math.max(0.4, size * 0.06);
  lines.forEach((l, i) => {
    const w = strW(l.s, fi, size);
    const spaces = l.s.split(' ').length - 1;
    const just = al === 'block' && !l.last && spaces > 0 && o.wordWrap !== false;
    const x = al === 'right' ? pad + avail - w : al === 'center' ? pad + (avail - w) / 2 : pad;
    const by = start - i * LH - size * 0.92;
    if (l.s) s += 'BT /F' + fi + ' ' + num(size) + ' Tf ' + (just ? num((avail - w) / spaces) + ' Tw ' : '') + num(x) + ' ' + num(by) + ' Td ' + hex(l.s) + ' Tj ET\n';
    const lw2 = just ? avail : w;
    if (f.underline && l.s) s += num(rule) + ' w ' + num(x) + ' ' + num(by - size * 0.12) + ' m ' + num(x + lw2) + ' ' + num(by - size * 0.12) + ' l S\n';
    if (f.strike && l.s) s += num(rule) + ' w ' + num(x) + ' ' + num(by + size * 0.3) + ' m ' + num(x + lw2) + ' ' + num(by + size * 0.3) + ' l S\n';
  });
  return s + 'Q\n';
}

function dataBytes(dataUrl) {
  const i = dataUrl.indexOf(',');
  const head = dataUrl.slice(0, i), body = dataUrl.slice(i + 1);
  if (/;base64/.test(head)) return atob(body);
  return decodeURIComponent(body);
}

// data URL -> {w, h, data(latin1 binário)} em JPEG, ou null
function jpegOf(url) {
  return new Promise(res => {
    if (typeof Image === 'undefined' || typeof document === 'undefined') return res(null);
    const im = new Image();
    im.onload = () => {
      try {
        const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
        if (!w || !h) return res(null);
        let data;
        if (/^data:image\/jpe?g/i.test(url)) data = dataBytes(url);
        else {
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const cx = cv.getContext('2d');
          cx.fillStyle = '#fff';
          cx.fillRect(0, 0, w, h);
          cx.drawImage(im, 0, 0);
          data = dataBytes(cv.toDataURL('image/jpeg', 0.92));
        }
        res({ w, h, data });
      } catch (e) { res(null); }
    };
    im.onerror = () => res(null);
    im.src = url;
  });
}

function barsOf(o, text) {
  const OBJ_ = typeof OBJ !== 'undefined' ? OBJ : null;
  try { return OBJ_ && OBJ_.barcodeBars ? OBJ_.barcodeBars(o.barType, text) : null; } catch (e) { return null; }
}

// traço de uma borda (um lado) com estilo
function sideLine(x1, y1, x2, y2, bd) {
  const w = bd.width * PT;
  const dash = DASH[bd.style] || '[] 0 d';
  if (bd.style === 'Double') {
    const dx = x2 === x1 ? 1 : 0, dy = y2 === y1 ? 1 : 0, g = w * 1.2;
    return '[] 0 d ' + num(w * 0.8) + ' w ' + num(x1 + dx * g) + ' ' + num(y1 + dy * g) + ' m ' + num(x2 + dx * g) + ' ' + num(y2 + dy * g) + ' l S ' + num(x1 - dx * g) + ' ' + num(y1 - dy * g) + ' m ' + num(x2 - dx * g) + ' ' + num(y2 - dy * g) + ' l S\n';
  }
  return dash + ' ' + num(w) + ' w ' + num(x1) + ' ' + num(y1) + ' m ' + num(x2) + ' ' + num(y2) + ' l S\n';
}

function shapePath(o, w, h) {
  const k = o.shape;
  if (k === 'Ellipse') return ellipse(0, 0, w, h);
  if (k === 'Triangle') return '0 0 m ' + num(w) + ' 0 l ' + num(w / 2) + ' ' + num(h) + ' l h\n';
  if (k === 'Diamond') return num(w / 2) + ' 0 m ' + num(w) + ' ' + num(h / 2) + ' l ' + num(w / 2) + ' ' + num(h) + ' l 0 ' + num(h / 2) + ' l h\n';
  if (k === 'Diagonal1') return '0 ' + num(h) + ' m ' + num(w) + ' 0 l\n';
  if (k === 'Diagonal2') return '0 0 m ' + num(w) + ' ' + num(h) + ' l\n';
  if (k === 'RoundRectangle') {
    const r = Math.min(w, h) / 4, c = 0.5523 * r;
    return num(r) + ' 0 m ' + num(w - r) + ' 0 l ' + [w - r + c, 0, w, r - c, w, r].map(num).join(' ') + ' c ' + num(w) + ' ' + num(h - r) + ' l ' + [w, h - r + c, w - r + c, h, w - r, h].map(num).join(' ') + ' c ' + num(r) + ' ' + num(h) + ' l ' + [r - c, h, 0, h - r + c, 0, h - r].map(num).join(' ') + ' c 0 ' + num(r) + ' l ' + [0, r - c, r - c, 0, r, 0].map(num).join(' ') + ' c h\n';
  }
  return '0 0 ' + num(w) + ' ' + num(h) + ' re\n';
}

// um item -> operadores de página; imgs: Map(url -> {id, w, h}); H = altura da página em pt
function itemOps(it, H, imgs) {
  const o = it.obj;
  if (!o) return '';
  const w = it.width * PT, h = it.height * PT, x = it.left * PT, y = H - (it.top + it.height) * PT;
  const bd = o.border;
  const kind = o.kind;
  let s = 'q\n' + num(1) + ' 0 0 1 ' + num(x) + ' ' + num(y) + ' cm\n';
  const sides = () => {
    if (!bd || !bd.lines) return '';
    let r = col(bd.color, 'RG');
    if (bd.lines.left) r += sideLine(0, 0, 0, h, bd);
    if (bd.lines.right) r += sideLine(w, 0, w, h, bd);
    if (bd.lines.top) r += sideLine(0, h, w, h, bd);
    if (bd.lines.bottom) r += sideLine(0, 0, w, 0, bd);
    return r;
  };
  if (kind === 'Gradient') {
    const a = rgb(o.fill || '#ffffff'), z = rgb(o.endColor || '#ffffff');
    if (a && z) s += a.map((v, i) => num((v + z[i]) / 2)).join(' ') + ' rg\n0 0 ' + num(w) + ' ' + num(h) + ' re f\n' + sides();
  } else if (kind === 'Line') {
    if (bd) {
      const horiz = it.width >= it.height, bw = bd.width * PT / 2;
      const p = o.diagonal ? [0, h, w, 0] : horiz ? [0, h - bw, w, h - bw] : [bw, 0, bw, h];
      s += col(bd.color, 'RG') + sideLine(p[0], p[1], p[2], p[3], bd);
      if (o.arrowStart || o.arrowEnd) {
        const arrow = (ax, ay, bx, by) => {
          const a = Math.atan2(ay - by, ax - bx), L = Math.max(6, bd.width * PT * 4);
          return col(bd.color, 'rg') + num(ax) + ' ' + num(ay) + ' m ' + num(ax - L * Math.cos(a - 0.4)) + ' ' + num(ay - L * Math.sin(a - 0.4)) + ' l ' + num(ax - L * Math.cos(a + 0.4)) + ' ' + num(ay - L * Math.sin(a + 0.4)) + ' l f\n';
        };
        if (o.arrowEnd) s += arrow(p[2], p[3], p[0], p[1]);
        if (o.arrowStart) s += arrow(p[0], p[1], p[2], p[3]);
      }
    }
  } else if (kind === 'Shape') {
    const path = shapePath(o, w, h), fill = rgb(o.fill), open = o.shape === 'Diagonal1' || o.shape === 'Diagonal2';
    if (fill && !open) s += col(o.fill, 'rg') + path + 'f\n';
    if (bd) s += col(bd.color, 'RG') + (DASH[bd.style] || '[] 0 d') + ' ' + num(bd.width * PT) + ' w\n' + path + 'S\n';
  } else {
    const fill = rgb(o.fill);
    if (fill) s += col(o.fill, 'rg') + '0 0 ' + num(w) + ' ' + num(h) + ' re f\n';
    s += sides();
    if (MEMOS.includes(kind)) {
      const rot = (((Math.round((o.rotation || 0) / 90) * 90) % 360) + 360) % 360;
      const m = rot === 90 ? [0, 1, -1, 0, w, 0] : rot === 180 ? [-1, 0, 0, -1, w, h] : rot === 270 ? [0, -1, 1, 0, 0, h] : [1, 0, 0, 1, 0, 0];
      const swap = rot === 90 || rot === 270;
      s += 'q ' + m.map(num).join(' ') + ' cm\n' + memoOps(it, swap ? h : w, swap ? w : h) + 'Q\n';
    } else if (kind === 'Picture') {
      const im = o.image && imgs.get(o.image);
      if (im) {
        let dw = w, dh = h;
        if (!o.stretched) { dw = im.w * PT; dh = im.h * PT; }
        else if (o.keepAspect) { const r = Math.min(w / im.w, h / im.h); dw = im.w * r; dh = im.h * r; }
        const cen = o.stretched ? o.keepAspect : o.center;
        const dx = cen ? (w - dw) / 2 : 0, dy = cen ? (h - dh) / 2 : o.stretched ? 0 : h - dh;
        s += 'q 0 0 ' + num(w) + ' ' + num(h) + ' re W n ' + num(dw) + ' 0 0 ' + num(dh) + ' ' + num(dx) + ' ' + num(dy) + ' cm /Im' + im.id + ' Do Q\n';
      }
    } else if (kind === 'CheckBox') {
      if (o.checked) {
        const m = Math.min(w, h) * 0.2, st = o.checkStyle;
        s += col('#000000', 'RG') + num(Math.max(0.8, Math.min(w, h) * 0.08)) + ' w [] 0 d\n';
        if (st === 'Cross' || st === 'LineCross') s += num(m) + ' ' + num(m) + ' m ' + num(w - m) + ' ' + num(h - m) + ' l S ' + num(m) + ' ' + num(h - m) + ' m ' + num(w - m) + ' ' + num(m) + ' l S\n';
        else if (st === 'Plus') s += num(w / 2) + ' ' + num(m) + ' m ' + num(w / 2) + ' ' + num(h - m) + ' l S ' + num(m) + ' ' + num(h / 2) + ' m ' + num(w - m) + ' ' + num(h / 2) + ' l S\n';
        else s += num(m) + ' ' + num(h * 0.5) + ' m ' + num(w * 0.42) + ' ' + num(m) + ' l ' + num(w - m) + ' ' + num(h - m) + ' l S\n';
      }
    } else if (kind === 'Barcode') {
      const text = textOf(it) || o.text || '';
      const b = barsOf(o, text);
      const th = o.showText !== false && text ? 9 : 0;
      if (b && b.bars) {
        s += '0 0 0 rg\n';
        b.bars.forEach(r => { s += num(r[0] * w) + ' ' + num(th) + ' ' + num(Math.max(0.3, (r[1] - r[0]) * w)) + ' ' + num(Math.max(0, h - th)) + ' re f\n'; });
      }
      if (th) {
        const tw = strW(b && b.text != null ? b.text : text, 0, 8);
        s += '0 0 0 rg BT /F0 8 Tf ' + num(Math.max(0, (w - tw) / 2)) + ' ' + num(b && b.bars ? 1 : (h - 8) / 2) + ' Td ' + hex(b && b.text != null ? b.text : text) + ' Tj ET\n';
      }
    }
  }
  return s + 'Q\n';
}

const bin = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };

async function pdf(pages) {
  const imgs = new Map();
  const urls = new Set();
  pages.forEach(p => itemsOf(p).forEach(it => { if (it.obj && it.obj.kind === 'Picture' && it.obj.image) urls.add(it.obj.image); }));
  const list = [];
  for (const u of urls) {
    const j = await jpegOf(u);
    if (j) { j.id = list.length; imgs.set(u, j); list.push(j); }
  }
  const objs = []; // índice = id - 1
  const put = (id, body) => { objs[id - 1] = body; };
  const nImg = list.length, firstPage = 16 + nImg;
  const cont = [];
  const kids = [];
  pages.forEach((p, k) => {
    const pd = p.pd || {};
    const W = (pd.paperWidth || 210) * MM_PT, H = (pd.paperHeight || 297) * MM_PT;
    let c = '';
    itemsOf(p).forEach(it => { c += itemOps(it, H, imgs); });
    const pid = firstPage + 2 * k;
    kids.push(pid + ' 0 R');
    put(pid, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + num(W) + ' ' + num(H) + '] /Resources 15 0 R /Contents ' + (pid + 1) + ' 0 R >>');
    put(pid + 1, '<< /Length ' + c.length + ' >>\nstream\n' + c + 'endstream');
  });
  put(1, '<< /Type /Catalog /Pages 2 0 R >>');
  put(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>');
  FONTS.forEach((n, i) => put(3 + i, '<< /Type /Font /Subtype /Type1 /BaseFont /' + n + ' /Encoding /WinAnsiEncoding >>'));
  put(15, '<< /Font << ' + FONTS.map((n, i) => '/F' + i + ' ' + (3 + i) + ' 0 R').join(' ') + ' >> /XObject << ' + list.map(j => '/Im' + j.id + ' ' + (16 + j.id) + ' 0 R').join(' ') + ' >> /ProcSet [/PDF /Text /ImageC] >>');
  list.forEach(j => put(16 + j.id, '<< /Type /XObject /Subtype /Image /Width ' + j.w + ' /Height ' + j.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.data.length + ' >>\nstream\n' + j.data + '\nendstream'));
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const off = [];
  objs.forEach((b, i) => { off[i] = out.length; out += (i + 1) + ' 0 obj\n' + b + '\nendobj\n'; });
  const xr = out.length;
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
  return bin(out);
}

// ----- HTML -----
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function htmlItem(it) {
  const o = it.obj;
  if (!o) return '';
  const w = it.width, h = it.height;
  let st = 'position:absolute;box-sizing:border-box;overflow:hidden;left:' + it.left + 'px;top:' + it.top + 'px;width:' + w + 'px;height:' + h + 'px;';
  let inner = '';
  const bd = o.border;
  const border = () => {
    if (!bd || !bd.lines) return '';
    const cw = bd.style === 'Double' ? Math.max(3, bd.width * 3) : bd.width;
    const sty = { Solid: 'solid', Dash: 'dashed', Dot: 'dotted', DashDot: 'dashed', DashDotDot: 'dashed', Double: 'double' }[bd.style] || 'solid';
    return ['left', 'right', 'top', 'bottom'].map(s => 'border-' + s + ':' + (bd.lines[s] ? cw + 'px ' + sty + ' ' + bd.color : '0') + ';').join('');
  };
  const k = o.kind;
  if (k === 'Gradient') {
    const a = hexOf(o.fill || '#ffffff'), z = hexOf(o.endColor || '#ffffff');
    st += 'background:' + (o.gradient === 'Vertical' ? 'linear-gradient(to bottom,' : 'linear-gradient(to right,') + a + ',' + z + ');' + border();
  } else if (k === 'Line' && bd) {
    const horiz = w >= h;
    inner = '<svg width="' + Math.max(w, 1) + '" height="' + Math.max(h, 1) + '" style="overflow:visible"><line x1="' + (o.diagonal ? 0 : horiz ? 0 : bd.width / 2) + '" y1="' + (o.diagonal ? 0 : horiz ? bd.width / 2 : 0) + '" x2="' + (o.diagonal ? w : horiz ? w : bd.width / 2) + '" y2="' + (o.diagonal ? h : horiz ? bd.width / 2 : h) + '" stroke="' + esc(bd.color) + '" stroke-width="' + bd.width + '"/></svg>';
  } else if (k === 'Shape' && bd) {
    const f = hexOf(o.fill) || 'none', c = esc(bd.color), q = bd.width / 2;
    const sh = {
      Ellipse: '<ellipse cx="' + w / 2 + '" cy="' + h / 2 + '" rx="' + Math.max(0, w / 2 - q) + '" ry="' + Math.max(0, h / 2 - q) + '"',
      Triangle: '<polygon points="' + q + ',' + (h - q) + ' ' + (w - q) + ',' + (h - q) + ' ' + w / 2 + ',' + q + '"',
      Diamond: '<polygon points="' + w / 2 + ',' + q + ' ' + (w - q) + ',' + h / 2 + ' ' + w / 2 + ',' + (h - q) + ' ' + q + ',' + h / 2 + '"',
      Diagonal1: '<line x1="0" y1="0" x2="' + w + '" y2="' + h + '"',
      Diagonal2: '<line x1="0" y1="' + h + '" x2="' + w + '" y2="0"',
      RoundRectangle: '<rect x="' + q + '" y="' + q + '" width="' + Math.max(0, w - bd.width) + '" height="' + Math.max(0, h - bd.width) + '" rx="' + Math.min(w, h) / 4 + '"'
    }[o.shape] || '<rect x="' + q + '" y="' + q + '" width="' + Math.max(0, w - bd.width) + '" height="' + Math.max(0, h - bd.width) + '"';
    inner = '<svg width="' + Math.max(w, 1) + '" height="' + Math.max(h, 1) + '">' + sh + ' fill="' + f + '" stroke="' + c + '" stroke-width="' + bd.width + '"/></svg>';
  } else {
    if (o.fill) st += 'background:' + esc(o.fill) + ';';
    st += border();
    if (MEMOS.includes(k)) {
      const f = o.font || {};
      const rot = (((Math.round((o.rotation || 0) / 90) * 90) % 360) + 360) % 360;
      const swap = rot === 90 || rot === 270;
      const tr = { 90: 'translate(0,' + h + 'px) rotate(-90deg)', 180: 'translate(' + w + 'px,' + h + 'px) rotate(180deg)', 270: 'translate(' + w + 'px,0) rotate(90deg)' }[rot];
      st += 'color:' + esc(f.color || '#000') + ';font-family:"' + esc(f.name || 'Arial') + '",sans-serif;font-size:' + (f.size || 10) + 'pt;font-weight:' + (f.bold ? 700 : 400) + ';font-style:' + (f.italic ? 'italic' : 'normal') + ';text-decoration:' + ([f.underline ? 'underline' : '', f.strike ? 'line-through' : ''].filter(Boolean).join(' ') || 'none') + ';';
      const ts = 'display:flex;flex-direction:column;justify-content:' + ({ center: 'center', bottom: 'flex-end' }[String(o.valign).toLowerCase()] || 'flex-start') + ';text-align:' + ({ block: 'justify', right: 'right', center: 'center' }[String(o.align).toLowerCase()] || 'left') + ';white-space:' + (o.wordWrap === false ? 'pre' : 'pre-wrap') + ';';
      inner = '<div style="' + ts + (tr ? 'position:absolute;left:0;top:0;transform-origin:0 0;transform:' + tr + ';width:' + (swap ? h : w) + 'px;height:' + (swap ? w : h) + 'px;' : 'width:100%;height:100%;') + '">' + esc(textOf(it)) + '</div>';
    } else if (k === 'Picture' && o.image) {
      inner = '<img src="' + esc(o.image) + '" style="width:100%;height:100%;object-fit:' + (o.stretched ? (o.keepAspect ? 'contain' : 'fill') : 'none') + '">';
    } else if (k === 'CheckBox' && o.checked) {
      inner = '<div style="text-align:center;font-size:' + Math.max(8, Math.min(w, h) * 0.8) + 'px;line-height:' + h + 'px">' + ({ Check: '✓', Cross: '✗', LineCross: '╳', Plus: '+' }[o.checkStyle] || '✓') + '</div>';
    } else if (k === 'Barcode') {
      const text = textOf(it) || o.text || '', b = barsOf(o, text), th = o.showText !== false && text ? 12 : 0;
      inner = '<svg width="' + w + '" height="' + h + '">' + (b && b.bars ? b.bars.map(r => '<rect x="' + r[0] * w + '" y="0" width="' + Math.max(0.4, (r[1] - r[0]) * w) + '" height="' + Math.max(0, h - th) + '"/>').join('') : '') + (th ? '<text x="' + w / 2 + '" y="' + (h - 2) + '" font-size="10" text-anchor="middle" font-family="sans-serif">' + esc(b && b.text != null ? b.text : text) + '</text>' : '') + '</svg>';
    }
  }
  return '<div style="' + st + '">' + inner + '</div>';
}
function html(pages, titulo) {
  const body = pages.map((p, i) => {
    const pd = p.pd || {};
    return '<div class="pg" style="width:' + (pd.paperWidth || 210) * 96 / 25.4 + 'px;height:' + (pd.paperHeight || 297) * 96 / 25.4 + 'px"><!-- ' + (i + 1) + ' -->' + itemsOf(p).map(htmlItem).join('') + '</div>';
  }).join('\n');
  return '<!DOCTYPE html>\n<html><head><meta charset="utf-8"><title>' + esc(titulo || 'Relatório') + '</title><style>body{margin:0;background:#888;padding:12px}.pg{position:relative;background:#fff;margin:0 auto 12px;overflow:hidden;box-shadow:0 1px 6px rgba(0,0,0,.4)}@media print{body{background:none;padding:0}.pg{margin:0;box-shadow:none;page-break-after:always}}</style></head><body>\n' + body + '\n</body></html>\n';
}

// ----- CSV e TXT: itens com texto agrupados em linhas pelo top, ordenados pelo left -----
function rowsOf(p) {
  const its = itemsOf(p).filter(it => it.obj && MEMOS.includes(it.obj.kind) && textOf(it) !== '').slice().sort((a, b) => a.top - b.top || a.left - b.left);
  const rows = [];
  its.forEach(it => {
    const r = rows[rows.length - 1];
    if (r && Math.abs(it.top - r.top) <= 2) r.items.push(it);
    else rows.push({ top: it.top, items: [it] });
  });
  rows.forEach(r => r.items.sort((a, b) => a.left - b.left));
  return rows;
}
function csv(pages) {
  const q = s => /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  const out = [];
  pages.forEach(p => rowsOf(p).forEach(r => out.push(r.items.map(it => q(textOf(it).replace(/\r/g, ''))).join(';'))));
  return '﻿' + out.join('\r\n') + '\r\n';
}
function txt(pages) {
  const CW = 7.5;
  return pages.map(p => rowsOf(p).map(r => {
    let line = '';
    r.items.forEach(it => {
      const s = textOf(it).replace(/\r?\n/g, ' ');
      const c = Math.round(it.left / CW);
      line += ' '.repeat(Math.max(line.length ? 1 : 0, c - line.length)) + s;
    });
    return line;
  }).join('\n')).join('\n\f\n') + '\n';
}

const api = { pdf, html, csv, txt };
if (typeof module !== 'undefined') module.exports = api;
return api;
})();
