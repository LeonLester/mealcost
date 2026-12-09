/* Compare products: spreadsheet import and export (CSV and Excel .xlsx), and adding foods from your logs.
   Loaded before app.js and after shop.js; uses app globals only when called. No libraries: the .xlsx file is built and read here. */
'use strict';

/* ---------- columns ---------- */
// Same order as the table. `in` columns are typed, `calc` columns are formulas in the Excel file.
const SHIO_COLS = ['name', 'price', 'pack', 'pro', 'per100', 'ppc', 'carb', 'cpc', 'fat', 'fpc', 'fiber', 'bpc', 'kcal', 'kpc'];
const SHIO_SRC = { ppc: 'pro', cpc: 'carb', fpc: 'fat', bpc: 'fiber', kpc: 'kcal' };
function shioHead(k, sym) {
  return { name: 'Name', price: `Price (${sym})`, pack: 'Pack (g)', pro: 'Protein /100 g', carb: 'Carbs /100 g', fat: 'Fat /100 g', fiber: 'Fiber /100 g', kcal: 'Kcal /100 g',
    per100: 'Price / kg', ppc: `Protein g/${sym}`, cpc: `Carbs g/${sym}`, fpc: `Fat g/${sym}`, bpc: `Fiber g/${sym}`, kpc: `Kcal/${sym}` }[k];
}
const shioRound = v => Math.round(v * 1000) / 1000;
function shioValue(it, k) {
  if (k === 'name') return it.name || '';
  if (['price', 'pack', 'pro', 'carb', 'fat', 'fiber', 'kcal'].includes(k)) return it[k] > 0 ? shioRound(it[k]) : (k === 'price' || k === 'pack' ? '' : 0);
  const m = shMetrics(it); if (!m.ok) return '';
  return shioRound(k === 'per100' ? m.per100 * 10 : m[k]);
}
const shioStamp = () => new Date().toISOString().slice(0, 10);

/* ---------- CSV ---------- */
function shioCsv() {
  const sym = currencySymbol(), q = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [SHIO_COLS.map(k => shioHead(k, sym))].concat(shRanked().map(it => SHIO_COLS.map(k => shioValue(it, k))));
  download(`compare-foods-${shioStamp()}.csv`, new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
}

/* ---------- zip, written and read by hand ---------- */
const SHIO_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const shioCrc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = SHIO_CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function shioZip(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const [name, text] of files) {
    const nm = enc.encode(name), data = enc.encode(text), crc = shioCrc(data);
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nm.length, true);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    parts.push(new Uint8Array(lh.buffer), nm, data); central.push(new Uint8Array(ch.buffer), nm); off += 30 + nm.length + data.length;
  }
  const cdSize = central.reduce((n, p) => n + p.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
// Returns { 'path/in/zip': async () => text } for every file in a zip.
function shioUnzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder(), out = {};
  let e = -1; for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('This is not a spreadsheet file.');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl)), start = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true);
    out[name] = async () => {
      const raw = u8.slice(start, start + csize);
      if (method === 0) return dec.decode(raw);
      if (method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('This browser cannot open that Excel file. Save it as CSV and import that.');
      return dec.decode(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    };
    p += 46 + nl + xl + cl;
  }
  return out;
}

/* ---------- Excel ---------- */
const shioXe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const shioLetter = i => String.fromCharCode(65 + i);
function shioXlsx() {
  const sym = currencySymbol(), items = shRanked(), last = items.length + 1, c = i => shioLetter(SHIO_COLS.indexOf(i));
  const isCalc = k => k === 'per100' || SHIO_SRC[k];
  let rows = '<row r="1">' + SHIO_COLS.map((k, i) => `<c r="${shioLetter(i)}1" s="${isCalc(k) ? 2 : 1}" t="inlineStr"><is><t>${shioXe(shioHead(k, sym))}</t></is></c>`).join('') + '</row>';
  items.forEach((it, ri) => {
    const r = ri + 2, ok = `AND(${c('price')}${r}>0,${c('pack')}${r}>0)`;
    rows += `<row r="${r}">` + SHIO_COLS.map((k, i) => {
      const ref = shioLetter(i) + r, val = shioValue(it, k);
      if (k === 'per100' || SHIO_SRC[k]) {
        const f = k === 'per100' ? `${c('price')}${r}/${c('pack')}${r}*1000` : `${c(SHIO_SRC[k])}${r}*${c('pack')}${r}/100/${c('price')}${r}`;
        return `<c r="${ref}" s="3"${val === '' ? ' t="str"' : ''}><f>IF(${shioXe(ok)},${shioXe(f)},"")</f><v>${val}</v></c>`;
      }
      if (k === 'name') return `<c r="${ref}" t="inlineStr"><is><t>${shioXe(val)}</t></is></c>`;
      return val === '' ? '' : `<c r="${ref}"><v>${val}</v></c>`;
    }).join('') + '</row>';
  });
  const widths = SHIO_COLS.map((k, i) => `<col min="${i + 1}" max="${i + 1}" width="${k === 'name' ? 30 : 15}" customWidth="1"/>`).join('');
  const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  return shioZip([
    ['[Content_Types].xml', `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${ct}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${ct}.styles+xml"/></Types>`],
    ['_rels/.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${xml}<workbook ${ns} xmlns:r="${rel}"><sheets><sheet name="Compare foods" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${xml}<styleSheet ${ns}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE8D5"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFA9C79B"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ['xl/worksheets/sheet1.xml', `${xml}<worksheet ${ns}><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData>${rows}</sheetData><autoFilter ref="A1:${shioLetter(SHIO_COLS.length - 1)}${last}"/></worksheet>`]
  ]);
}

/* ---------- reading a file ---------- */
function shioXlsxRows(text, shared) {
  const doc = new DOMParser().parseFromString(text, 'application/xml'), rows = [];
  const colOf = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  for (const row of doc.getElementsByTagName('row')) {
    const arr = [], ri = Number(row.getAttribute('r')) - 1;
    for (const c of row.getElementsByTagName('c')) {
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], ci = colOf(c.getAttribute('r') || 'A1');
      let val = v ? v.textContent : '';
      if (t === 's') val = shared[Number(val)] ?? ''; else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
      arr[ci] = val;
    }
    if (Number.isFinite(ri)) rows[ri] = arr;
  }
  return [...rows].map(r => r ? [...r].map(x => x ?? '') : []);
}
async function shioReadXlsx(buf) {
  const z = shioUnzip(buf), sheet = Object.keys(z).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))[0];
  if (!sheet) throw new Error('No sheet found in that file.');
  let shared = [];
  if (z['xl/sharedStrings.xml']) {
    const d = new DOMParser().parseFromString(await z['xl/sharedStrings.xml'](), 'application/xml');
    shared = [...d.getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join(''));
  }
  return shioXlsxRows(await z[sheet](), shared);
}

// Which field a header belongs to. Computed columns (per kg, per currency) are ignored: they are worked out again.
function shioField(h) {
  const l = String(h || '').toLowerCase().replace(/\s+/g, ' ').trim(); if (!l) return null;
  if (/per (kg|eur|€|\$|£|unit|100 ?g)\b|\/ ?(kg|eur|euro|€|\$|£|usd|czk|kč)\b|g ?\/ ?\S+$|\bkcal ?\/ ?\S+$/.test(l) && !/^(protein|carbs?|fat|fib(er|re)|kcal|calories) ?\/ ?100 ?g/.test(l)) return null;
  if (/^(name|food|product|item|title)\b/.test(l)) return 'name';
  if (/^(price|cost)\b/.test(l)) return 'price';
  if (/^(pack|weight|size|amount|quantity|net|package)/.test(l)) return 'pack';
  if (/^(kcal|calor|energy)/.test(l)) return 'kcal';
  if (/^prot/.test(l)) return 'pro';
  if (/^carb/.test(l)) return 'carb';
  if (/^(fat|lipid)\b/.test(l)) return 'fat';
  if (/^fib/.test(l)) return 'fiber';
  return null;
}
function shioImportRows(rows) {
  let hi = -1, map = [];
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const m = (rows[i] || []).map(shioField), found = new Set(m.filter(Boolean));
    if (found.size >= 2 && (found.has('name') || found.has('pro') || found.has('price'))) { hi = i; map = m; break; }
  }
  if (hi < 0) throw new Error('Could not find the column headings. Use Name, Price, Pack (g), Protein, Carbs, Fat, Fiber and Kcal.');
  const head = rows[hi], body = rows.slice(hi + 1).filter(r => r && r.some(x => String(x).trim() !== ''));
  const seen = new Set(), items = [];
  // A column headed "%" holds 0.18 for 18 %: read it as per 100 g.
  const scale = {};
  map.forEach((k, ci) => {
    if (!k) return; const h = String(head[ci]).toLowerCase(); scale[ci] = 1;
    if (k === 'pack' && /\bkg\b/.test(h)) scale[ci] = 1000;
    if (/%/.test(h) && k !== 'name') { const vs = body.map(r => String(r[ci] ?? '')).filter(Boolean); if (vs.length && !vs.some(x => x.includes('%')) && vs.every(x => num(x) <= 1)) scale[ci] = 100; }
  });
  for (const r of body) {
    const o = { id: '', name: '', kcal: 0, pro: 0, carb: 0, fat: 0, fiber: 0, pack: 0, price: 0, src: 'Import' };
    map.forEach((k, ci) => { if (!k) return; const v = r[ci]; if (k === 'name') o.name = String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, 60); else o[k] = Math.max(0, Math.round(num(v) * scale[ci] * 1000) / 1000); });
    if (!o.name && !(o.price > 0 || o.pro > 0 || o.pack > 0)) continue;
    if (!o.name) o.name = 'Unnamed';
    items.push(o);
  }
  if (!items.length) throw new Error('No rows found under the headings.');
  return items;
}
// Rows with a name that is already in the table replace it; the rest are added.
function shioMerge(items) {
  let added = 0, updated = 0;
  items.forEach((o, i) => {
    const same = SH.items.find(x => x.name.toLowerCase() === o.name.toLowerCase());
    if (same) { Object.assign(same, o, { id: same.id }); updated++; } else { SH.items.push({ ...o, id: String(Date.now() + i) }); added++; }
  });
  return { added, updated };
}
async function shioImport(file) {
  if (!file) return;
  try {
    let rows;
    if (/\.xlsx$/i.test(file.name) || /spreadsheetml/.test(file.type)) rows = await shioReadXlsx(await file.arrayBuffer());
    else if (/\.xls$/i.test(file.name)) throw new Error('Old .xls files are not supported. Save it as .xlsx or CSV.');
    else { const t = await file.text(), first = t.split(/\r?\n/).find(l => l.trim()) || ''; rows = parseCSV(t, (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? '\t' : ','); }
    const r = shioMerge(shioImportRows(rows));
    SH.io = `Imported ${r.added} new${r.updated ? ` and updated ${r.updated}` : ''} from ${file.name}.`; shSave(); render();
  } catch (e) { SH.io = String(e && e.message || 'Could not read that file.').slice(0, 200); const el = $('#sh-io'); if (el) el.textContent = SH.io; }
}

/* ---------- foods from your logs ---------- */
// Foods you have logged, per 100 g, with the price per kg from your price list.
function shioLogFoods() {
  const out = [];
  for (const [name, m] of IDX.meta) {
    if (!(m.n > 0) || S.recipes[name]) continue;
    const o = perUnit(name, 'g'); if (!o || !(o.k > 0 || o.p > 0)) continue;
    const p = S.prices[name] || {}, pr = p.price === '' || p.price == null ? NaN : Number(p.price), gpu = Number(p.gpu) || 0;
    const kg = !(pr >= 0) ? 0 : p.basis === '100' ? pr * 10 : p.basis === 'kg' ? pr : gpu > 0 ? pr / gpu * 1000 : 0;
    out.push({ name, n: m.n, kcal: o.k * 100, pro: o.p * 100, carb: o.c * 100, fat: o.f * 100, fiber: (o.b || 0) * 100, kg });
  }
  return out.sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
}
function shioLogHtml() {
  const q = (SH.logQ || '').toLowerCase().split(/\s+/).filter(Boolean), have = new Set(SH.items.map(i => i.name.toLowerCase()));
  const all = shioLogFoods().filter(f => !have.has(f.name.toLowerCase())), list = all.filter(f => q.every(w => f.name.toLowerCase().includes(w))).slice(0, 60), sym = currencySymbol();
  if (!all.length) return '<p class="muted sh-sugm">Every logged food is already in the table, or nothing is logged yet.</p>';
  return `<div class="sh-logs">${list.map(f => `<label class="sh-logrow"><input type="checkbox" data-lg="${esc(f.name)}"${SH.logSel.has(f.name) ? ' checked' : ''}><span class="sh-logn">${esc(f.name)}<small class="muted">P ${n0(f.pro)} · C ${n0(f.carb)} · F ${n0(f.fat)} · ${n0(f.kcal)} kcal per 100 g</small></span><span class="sh-logp">${f.kg > 0 ? `${esc(money(f.kg))}/kg<small class="muted">${shFmt(f.pro * 10 / f.kg)} g protein/${esc(sym)}</small>` : '<small class="muted">no price</small>'}</span></label>`).join('') || '<p class="muted sh-sugm">No match.</p>'}</div>
  <div class="sh-btns" style="margin-top:12px"><button type="button" class="btn primary" data-act="sh-logadd">Add selected (${SH.logSel.size})</button><button type="button" class="btn" data-act="sh-logpriced">Add all ${all.filter(f => f.kg > 0).length} with a price</button></div>
  <p class="muted" style="font-size:13px;margin-top:8px">Nutrition per 100 g and price per kg, from your diary and price list. Rows are added with a 1000 g pack, so the price is per kg.</p>`;
}
function shioAddLogs(names) {
  const by = new Map(shioLogFoods().map(f => [f.name, f])); let n = 0;
  names.forEach((nm, i) => { const f = by.get(nm); if (!f) return; SH.items.push({ id: String(Date.now() + i), name: f.name.slice(0, 60), kcal: r1(f.kcal), pro: r1(f.pro), carb: r1(f.carb), fat: r1(f.fat), fiber: r1(f.fiber), pack: 1000, price: f.kg > 0 ? Math.round(f.kg * 100) / 100 : 0, src: 'Logs' }); n++; });
  SH.logSel = new Set(); SH.io = n ? `Added ${n} food${n === 1 ? '' : 's'} from your logs. The price is per kg.` : ''; shSave(); render();
}

/* ---------- clicks ---------- */
function shioAct(a) {
  switch (a) {
    case 'sh-csv': shioCsv(); SH.io = 'CSV downloaded.'; { const el = $('#sh-io'); if (el) el.textContent = SH.io; } return true;
    case 'sh-xlsx': download(`compare-foods-${shioStamp()}.xlsx`, shioXlsx()); SH.io = 'Excel file downloaded.'; { const el = $('#sh-io'); if (el) el.textContent = SH.io; } return true;
    case 'sh-import': { const f = $('#sh-imp'); if (f) f.click(); return true; }
    case 'sh-logadd': shioAddLogs([...SH.logSel]); return true;
    case 'sh-logpriced': shioAddLogs(shioLogFoods().filter(f => f.kg > 0 && !SH.items.some(i => i.name.toLowerCase() === f.name.toLowerCase())).map(f => f.name)); return true;
  }
  return false;
}
document.addEventListener('change', e => {
  const t = e.target; if (!t) return;
  if (t.id === 'sh-imp') { const f = t.files[0]; t.value = ''; shioImport(f); }
  else if (t.dataset && t.dataset.lg != null) { if (t.checked) SH.logSel.add(t.dataset.lg); else SH.logSel.delete(t.dataset.lg); const b = document.querySelector('[data-act=sh-logadd]'); if (b) b.textContent = `Add selected (${SH.logSel.size})`; }
});
document.addEventListener('input', e => { if (e.target && e.target.id === 'sh-lq') { SH.logQ = e.target.value; const el = $('#sh-loglist'); if (el) el.innerHTML = shioLogHtml(); } });
