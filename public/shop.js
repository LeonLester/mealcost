/* Shop: compare products at the supermarket. Scan a barcode (or photo the nutrition table), add the price, and rank by
   protein per currency unit, calories per currency unit and more. Loaded before app.js; uses app globals only when called.
   The nutrition table photo is read on the device (Tesseract, files in /vendor/tesseract): the image never leaves the phone. */
'use strict';

// app.js loads after this file, so the saved list is read the first time the page opens.
const SH = { items: null, sort: 'ppc', draft: null, busy: '', msg: '', worker: null, view: '', io: '', logQ: '', logSel: new Set(), q: '', sug: [], sugBusy: false, sugMsg: '', seq: 0, timer: 0, min: 0, lists: null, active: '', known: null, tq: '' };
const SH_SORTS = [['ppc', 'Protein per'], ['cpc', 'Carbs per'], ['fpc', 'Fat per'], ['bpc', 'Fiber per'], ['kpc', 'Calories per'], ['p100k', 'Protein per 100 kcal'], ['pshare', 'Protein % of calories'], ['lean', 'Lean protein per'], ['per100', 'Price per 100 g']];
const SH_MACRO = { ppc: 'protein', cpc: 'carbs', fpc: 'fat', bpc: 'fiber' };
// Lists: every list has its own products, the ticked rows and a 'selected only' switch. They are saved in the account (sync).
const shCur = () => SH.lists.find(l => l.id === SH.active) || SH.lists[0];
function shLoad() {
  let ls = store.get('shopLists', null);
  if (!Array.isArray(ls) || !ls.length) ls = [{ id: 'l1', name: 'My list', items: store.get('shop', []), sel: [], only: false }];
  SH.lists = ls.map(l => ({ id: String(l.id), name: String(l.name || ''), items: Array.isArray(l.items) ? l.items : [], sel: Array.isArray(l.sel) ? l.sel : [], only: !!l.only }));
  const a = store.get('shopActive', ''); SH.active = SH.lists.some(l => l.id === a) ? a : SH.lists[0].id;
  SH.items = shCur().items; SH.known = new Set(SH.items.map(i => i.id));
}
function shSwitch(id) { shSave(); SH.active = id; SH.items = shCur().items; SH.known = new Set(SH.items.map(i => i.id)); SH.tq = ''; SH.draft = null; SH.msg = ''; SH.io = ''; shSave(); }
const shSave = () => {
  const c = shCur(); c.items = SH.items;
  // New rows (typed, imported, added from the logs) must not be hidden by the search or by 'selected only'.
  const fresh = SH.items.filter(i => !SH.known.has(i.id)); fresh.forEach(i => SH.known.add(i.id));
  if (fresh.length) { SH.tq = ''; if (c.only) c.sel = c.sel.concat(fresh.map(i => i.id)); }
  const ids = new Set(SH.items.map(i => i.id)); c.sel = c.sel.filter(id => ids.has(id));
  store.set('shopLists', SH.lists); store.set('shopActive', SH.active); store.set('shopSort', SH.sort); store.set('shopView', SH.view); store.set('shopMin', SH.min); };
const shNew = () => ({ id: '', name: '', basis: '100', kcal: '', pro: '', carb: '', fat: '', fiber: '', pack: '', price: '', src: '' });

/* ---------- numbers ---------- */
// Everything is stored per 100 g (or 100 ml). The entered values are for `basis` grams, so scale them.
function shNorm(d) {
  const b = num(d.basis) > 0 ? num(d.basis) : 100, k = 100 / b;
  return { id: d.id || String(Date.now()), name: d.name.trim().replace(/\s+/g, ' '), kcal: r1(num(d.kcal) * k), pro: r1(num(d.pro) * k), carb: r1(num(d.carb) * k), fat: r1(num(d.fat) * k), fiber: r1(num(d.fiber) * k), pack: num(d.pack), price: num(d.price), src: d.src || '' };
}
function shMetrics(it) {
  const pk = it.pack > 0 && it.price > 0;
  const proPack = it.pack > 0 ? it.pro * it.pack / 100 : 0, kcalPack = it.pack > 0 ? it.kcal * it.pack / 100 : 0;
  const pp = k => pk ? (it[k] || 0) * it.pack / 100 / it.price : 0;
  return {
    ok: pk,
    ppc: pk ? proPack / it.price : 0,
    cpc: pp('carb'), fpc: pp('fat'), bpc: pp('fiber'),
    kpc: pk ? kcalPack / it.price : 0,
    p100k: it.kcal > 0 ? it.pro / it.kcal * 100 : 0,
    pshare: it.kcal > 0 ? Math.min(100, it.pro * 4 / it.kcal * 100) : 0,
    lean: pk && it.kcal > 0 ? proPack / it.price * Math.min(1, it.pro * 4 / it.kcal) : 0,
    per100: pk ? it.price / it.pack * 100 : 0,
    costPro: pk && proPack > 0 ? it.price / proPack * 100 : 0,
    proPack, kcalPack
  };
}
// Protein share of calories and protein per 100 kcal need no price. Everything else needs a price and a pack size.
const SH_FREE = ['p100k', 'pshare'];
// How good a protein source a food is, from the share of its calories that come from protein.
const SH_RATES = [[50, 'Excellent'], [30, 'Good'], [15, 'Fair'], [0.01, 'Weak']];
const shRate = ps => (SH_RATES.find(([t]) => ps >= t) || ['', ''])[1];
// The rows the table shows: the search, and 'selected only'.
const shShown = () => { const c = shCur(), q = SH.tq.trim().toLowerCase(), sel = new Set(c.sel); return shRanked().filter(it => (!c.only || sel.has(it.id)) && (!q || it.name.toLowerCase().includes(q))); };
const shLow = it => SH.min > 0 && shMetrics(it).pshare < SH.min; // below the chosen minimum protein share
const shVal = (it, key) => { const m = shMetrics(it); return key === 'per100' ? (m.ok ? m.per100 : Infinity) : (SH_FREE.includes(key) ? m[key] : m.ok ? m[key] : -1); };
const shRanked = () => {
  const lowBest = SH.sort === 'per100';
  return [...SH.items].sort((a, b) => (shLow(a) - shLow(b)) || (lowBest ? shVal(a, SH.sort) - shVal(b, SH.sort) : shVal(b, SH.sort) - shVal(a, SH.sort)));
};
const shFmt = v => v >= 100 ? String(Math.round(v)) : v >= 10 ? String(r1(v)) : String(Math.round(v * 100) / 100);

/* ---------- label text parser ---------- */
const N_ = '(\\d+(?:[.,]\\d+)?)';
const nv = s => parseFloat(String(s).replace(',', '.'));
// Reads the text of a nutrition table photo. Returns the values it is fairly sure about, for the user to check.
function shParseLabel(text) {
  const lines = String(text || '').split(/\r?\n/).map(l => l.replace(/[|]/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean), low = lines.map(l => l.toLowerCase());
  const out = {}, firstNum = (l, after) => { const i = after ? l.search(after) : 0; const m = new RegExp(N_).exec(i > 0 ? l.slice(i) : l); return m ? nv(m[1]) : null; };
  const grams = (l, re) => { const m = re.exec(l); if (!m) return null; const rest = l.slice(m.index + m[0].length); const v = new RegExp(N_ + '\\s*(g|mg|µg|mcg)?\\b').exec(rest); if (!v) return null;
    // Labels print at most one decimal. A second decimal 9 is the letter g misread (4.5 g read as 4.59).
    let x = v[1]; if (!v[2] && /[.,]\d9$/.test(x)) x = x.slice(0, -1);
    return { v: nv(x), u: v[2] || 'g' }; };
  for (const l of low) {
    if (out.kcal === undefined) { const k = new RegExp(N_ + '\\s*kcal').exec(l) || new RegExp('calories(?!\\s*from)\\D{0,6}' + N_).exec(l); if (k) out.kcal = nv(k[1]); }
    if (out.kj === undefined) { const k = new RegExp(N_ + '\\s*kj').exec(l); if (k) out.kj = nv(k[1]); }
    if (out.pro === undefined && /prot[eé]in|eiwit|eiweiss|prote/.test(l)) { const g = grams(l, /prot\S*/); if (g) out.pro = g.v; }
    if (out.carb === undefined && /carbohydrate|carbs|kohlenhydrat|glucid|sacharid/.test(l)) { const g = grams(l, /(carbohydrate|carbs|kohlenhydrat\S*|glucid\S*|sacharid\S*)/); if (g) out.carb = g.v; }
    if (out.fat === undefined && /^(total\s+)?(fat|lipid|fett|tuk|grasas?)\b/.test(l) && !/saturated|sat\./.test(l)) { const g = grams(l, /(fat|lipid\S*|fett|tuk|grasas?)/); if (g) out.fat = g.v; }
    if (out.satfat === undefined && /saturat|of which saturates|sat\. fat/.test(l)) { const g = grams(l, /(saturat\S*|sat\.? fat)/); if (g) out.satfat = g.v; }
    if (out.sugar === undefined && /sugar|zucker|cukr/.test(l) && !/added/.test(l)) { const g = grams(l, /(sugars?|zucker|cukr\S*)/); if (g) out.sugar = g.v; }
    if (out.fiber === undefined && /fib(er|re)|ballast|vláknin/.test(l)) { const g = grams(l, /(fib(er|re)|ballast\S*|vláknin\S*)/); if (g) out.fiber = g.v; }
    if (out.sodium === undefined && /sodium|natrium/.test(l)) { const g = grams(l, /(sodium|natrium)/); if (g) out.sodium = g.u === 'g' ? g.v * 1000 : g.v; }
    if (out.salt === undefined && /\bsalt\b|\bsalz\b|\bsůl\b/.test(l)) { const g = grams(l, /(salt|salz|sůl)/); if (g) out.salt = g.v; }
  }
  if (out.kcal === undefined && out.kj !== undefined) out.kcal = Math.round(out.kj / 4.184);
  if (out.sodium === undefined && out.salt !== undefined) out.sodium = Math.round(out.salt * 400);
  // What the numbers are for: the 100 g column of a European table, or the serving of an American one.
  const all = low.join(' ');
  if (/per\s*100\s*(g|ml)|100\s*(g|ml)\b/.test(all)) out.basis = 100;
  else { const s = new RegExp('serving size[^()]*\\(\\s*' + N_ + '\\s*(g|ml)').exec(all) || new RegExp('serving size\\D*' + N_ + '\\s*(g|ml)\\b').exec(all) || new RegExp('(?:per|1)\\s*serving\\D{0,12}' + N_ + '\\s*(g|ml)\\b').exec(all); if (s) { out.basis = nv(s[1]); out.serving = true; } }
  out.found = ['kcal', 'pro', 'carb', 'fat'].filter(k => out[k] !== undefined).length;
  return out;
}

/* ---------- reading a photo on the device ---------- */
// Makes the photo easier to read: larger, grey, with the contrast stretched.
function shPrep(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(2.5, Math.max(0.5, 2200 / Math.max(img.width, img.height))), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const d = g.getImageData(0, 0, c.width, c.height), px = d.data; let lo = 255, hi = 0;
      for (let i = 0; i < px.length; i += 4) { const y = (px[i] * 3 + px[i + 1] * 6 + px[i + 2]) / 10; px[i] = y; if (y < lo) lo = y; if (y > hi) hi = y; }
      const span = Math.max(40, hi - lo);
      for (let i = 0; i < px.length; i += 4) { const v = Math.max(0, Math.min(255, (px[i] - lo) * 255 / span)); px[i] = px[i + 1] = px[i + 2] = v; }
      g.putImageData(d, 0, 0); c.toBlob(b => b ? resolve(b) : reject(new Error('Could not read that image.')), 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image.')); };
    img.src = url;
  });
}
function shLoadScript(src) {
  return new Promise((res, rej) => { if (window.Tesseract) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load the text reader. Check your connection once, then it works offline.')); document.head.appendChild(s); });
}
async function shOcr(file) {
  await shLoadScript('/vendor/tesseract/tesseract.min.js');
  const base = new URL('/vendor/tesseract/', location.href).href.replace(/\/$/, '');
  if (!SH.worker) SH.worker = await Tesseract.createWorker('eng', 1, { workerPath: base + '/worker.min.js', corePath: base, langPath: base, gzip: false, workerBlobURL: false, cacheMethod: 'none' });
  await SH.worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
  const img = await shPrep(file), r = await SH.worker.recognize(img);
  return r.data.text || '';
}

/* ---------- editable table ---------- */
// Editable columns hold the product as typed (macros per 100 g). Computed columns show what you get per currency unit.
const SH_EDIT = [['name', 'Name', 'text'], ['price', 'Price', 'num'], ['pack', 'Pack (g)', 'num'], ['pro', 'Protein /100 g', 'num'], ['carb', 'Carbs /100 g', 'num'], ['fat', 'Fat /100 g', 'num'], ['fiber', 'Fiber /100 g', 'num'], ['kcal', 'Kcal /100 g', 'num']];
const SH_CALC = [['per100', 'Price / kg'], ['ppc', 'Protein'], ['cpc', 'Carbs'], ['fpc', 'Fat'], ['bpc', 'Fiber'], ['kpc', 'Kcal'], ['p100k', 'Protein / 100 kcal'], ['pshare', 'Protein % of kcal'], ['lean', 'Lean protein'], ['rate', 'Protein source']]; // computed columns
const shCalcText = (m, k) => k === 'rate' ? shRate(m.pshare) : k === 'pshare' ? (m.pshare > 0 ? Math.round(m.pshare) + '%' : '') : k === 'p100k' ? (m.p100k > 0 ? shFmt(m.p100k) : '') : !m.ok ? '' : k === 'per100' ? money(m.per100 * 10) : shFmt(m[k]);
const shMark = (m, k, bestOf) => (k === 'rate' ? (m.pshare > 0 ? ' r-' + shRate(m.pshare).toLowerCase() : '') : (SH_FREE.includes(k) || m.ok) && bestOf[k] != null && m[k] === bestOf[k] ? ' best' : '');
// The best value of each computed column. Rows below the minimum protein share do not count.
function shBestOf() {
  const out = {}, all = shShown().filter(i => !shLow(i)).map(shMetrics), paid = all.filter(m => m.ok);
  for (const [k] of SH_CALC) {
    if (k === 'rate') continue;
    const vs = (SH_FREE.includes(k) ? all : paid).map(m => m[k]).filter(v => v > 0);
    out[k] = vs.length > 1 ? (k === 'per100' ? Math.min(...vs) : Math.max(...vs)) : null;
  }
  return out;
}
// Column order: what you type sits next to what it gives you per currency unit, so the answer is always on screen.
const SH_ORDER = ['name', 'price', 'pack', 'pro', 'per100', 'ppc', 'carb', 'cpc', 'fat', 'fpc', 'fiber', 'bpc', 'kcal', 'kpc', 'lean', 'pshare', 'p100k', 'rate'];
const shKey = k => k === 'rate' ? 'pshare' : k; // the rating column sorts by protein share
const shUnit = (k, sym) => ({ per100: '', kpc: ` per ${sym}`, p100k: ' g', pshare: '', rate: '' }[k] ?? ` g/${sym}`);
const SH_HINT = { p100k: 'Grams of protein per 100 kcal', pshare: 'Share of the calories that come from protein (4 kcal per gram)', lean: 'Protein per currency unit, scaled by the share of calories from protein. Cheap protein that comes with a lot of other calories scores low.', rate: 'Excellent: 50% of calories or more from protein. Good: 30 to 49%. Fair: 15 to 29%. Weak: under 15%.' };
const shMinBar = () => `<div class="sh-minbar"><span id="sh-minl">Protein source filter: foods with less than this share of calories from protein go last</span><div class="af-tabs" role="group" aria-labelledby="sh-minl">${[[0, 'Any'], [15, '15%+'], [30, '30%+'], [50, '50%+']].map(([v, l]) => `<button type="button" class="chip" data-act="sh-min" data-v="${v}" aria-pressed="${SH.min === v}">${l}</button>`).join('')}</div></div>`;
function shRowsHtml() {
  const rows = shShown(), bestOf = shBestOf(), ed = Object.fromEntries(SH_EDIT.map(c => [c[0], c])), sel = new Set(shCur().sel);
  const cell = (it, [k, l, t]) => {
    const v = k === 'name' ? it.name : it[k] ? String(it[k]) : (k === 'price' || k === 'pack' ? '' : String(it[k] || 0));
    return `<td${k === 'name' ? ' class="sh-t-name"' : ''}><input class="sh-c${t === 'num' ? ' num' : ''}" data-sc="${k}" data-id="${esc(it.id)}" ${t === 'num' ? 'inputmode="decimal"' : 'maxlength="60" autocomplete="off"'} value="${esc(v)}" aria-label="${esc(l)}, ${esc(it.name || 'new row')}"></td>`;
  };
  return rows.map(it => { const m = shMetrics(it);
    return `<tr${shLow(it) ? ' class="sh-low"' : ''} data-row="${esc(it.id)}"><td class="sh-t-sel"><input type="checkbox" data-selid="${esc(it.id)}" ${sel.has(it.id) ? 'checked' : ''} aria-label="Select ${esc(it.name || 'new row')}"></td>${SH_ORDER.map(k => ed[k] ? cell(it, ed[k]) : `<td class="sh-t-calc${shMark(m, k, bestOf)}" data-m="${k}">${esc(shCalcText(m, k))}</td>`).join('')}<td><button type="button" class="sh-x" data-act="sh-del" data-id="${esc(it.id)}" aria-label="Remove ${esc(it.name || 'row')}">×</button></td></tr>`; }).join('');
}
const shEmptyText = () => shShown().length ? '' : SH.items.length ? (SH.tq.trim() ? 'No product matches your search.' : 'No rows ticked yet. Tick the boxes on the left, or show all rows.') : 'No products yet. Add a row, import a file or search a food.';
const shCountText = () => { const c = shCur(), n = shShown().length, sel = c.sel.length; return `${n === SH.items.length ? n + (n === 1 ? ' product' : ' products') : `${n} of ${SH.items.length} shown`}${sel ? `, ${sel} ticked` : ''}`; };
const shAllTicked = () => { const rows = shShown(), sel = new Set(shCur().sel); return rows.length > 0 && rows.every(i => sel.has(i.id)); };
// The search box and the rows' ticks change the rows, so only the table body is drawn again: the cursor stays in the search box.
function shTblBody() {
  const tb = $('#shtbl tbody'); if (!tb) return; tb.innerHTML = shRowsHtml();
  const c = $('#sh-count'); if (c) c.textContent = shCountText();
  const em = $('#sh-empty'); if (em) em.textContent = shEmptyText();
  const a = $('#sh-selall'); if (a) a.checked = shAllTicked();
  document.querySelectorAll('[data-act=sh-only]').forEach(b => { const on = (b.dataset.v === '1') === shCur().only; b.setAttribute('aria-pressed', on); if (b.dataset.v === '1') b.firstChild.textContent = 'Ticked only'; });
  const n = $('#sh-nsel'); if (n) n.textContent = shCur().sel.length ? ` (${shCur().sel.length})` : '';
}
const shListBar = () => { const c = shCur(); return `<div class="sh-lists"><div class="af-tabs" role="group" aria-label="Your lists">${SH.lists.map(l => `<button type="button" class="chip" data-act="sh-list" data-id="${esc(l.id)}" aria-pressed="${l.id === c.id}"><span class="n">${esc(l.name || 'Untitled')}</span> <small>${l.items.length}</small></button>`).join('')}<button type="button" class="chip" data-act="sh-newlist">+ New list</button></div>
  <div class="sh-lname"><label for="sh-ln">List name</label><input class="field" id="sh-ln" maxlength="40" autocomplete="off" value="${esc(c.name)}">${SH.lists.length > 1 ? '<button type="button" class="btn link" data-act="sh-dellist">Delete list</button>' : ''}</div></div>`; };
function shTableHtml(sym) {
  const c = shCur(), ed = Object.fromEntries(SH_EDIT.map(c => [c[0], c])), calc = Object.fromEntries(SH_CALC);
  const head = '<th scope="col" class="sh-t-sel"><input type="checkbox" id="sh-selall" aria-label="Tick all shown rows"' + (shAllTicked() ? ' checked' : '') + '></th>' + SH_ORDER.map(k => ed[k]
    ? `<th scope="col"${k === 'name' ? ' class="sh-t-name"' : ''}>${k === 'price' ? `${ed[k][1]} (${esc(sym)})` : ed[k][1]}</th>`
    : `<th scope="col" class="sh-t-calc" aria-sort="${SH.sort === shKey(k) ? (k === 'per100' ? 'ascending' : 'descending') : 'none'}"><button type="button" class="sh-th" data-act="sh-sort" data-v="${shKey(k)}" aria-pressed="${SH.sort === shKey(k)}"${SH_HINT[k] ? ` title="${esc(SH_HINT[k])}"` : ''}>${calc[k]}${shUnit(k, sym)}</button></th>`).join('') + '<th scope="col"><span class="sr-only">Remove</span></th>';
  const tools = `<div class="sh-tools"><div class="search sh-search">${IC.search}<input type="search" id="sh-tq" autocomplete="off" aria-label="Search this table" placeholder="Search this table" value="${esc(SH.tq)}"></div>
    <div class="af-tabs" role="group" aria-label="Rows to show"><button type="button" class="chip" data-act="sh-only" data-v="0" aria-pressed="${!c.only}">All rows</button><button type="button" class="chip" data-act="sh-only" data-v="1" aria-pressed="${c.only}"><span>Ticked only</span><span id="sh-nsel">${c.sel.length ? ` (${c.sel.length})` : ''}</span></button></div>
    <span class="muted" id="sh-count" role="status">${esc(shCountText())}</span></div>`;
  return `${shListBar()}${shMinBar()}${tools}<div class="card sh-tblwrap"><table class="sh-tbl" id="shtbl"><thead><tr>${head}</tr></thead><tbody>${shRowsHtml()}</tbody></table></div>
  <p class="muted sh-empty" id="sh-empty" role="status">${esc(shEmptyText())}</p>
  <div class="sh-tblbar"><button type="button" class="btn" data-act="sh-addrow">+ Add row</button>${SH.items.length ? '<button type="button" class="btn link" data-act="sh-clear">Clear the list</button>' : ''}</div>
  <p class="muted" style="font-size:13px;margin-top:6px">Edit any cell. Nutrition is per 100 g (protein 18 means 18%). The green columns show what you get per ${esc(sym)}: click one to sort. The best value in each is marked. Protein % of kcal is protein grams times 4, divided by calories. Lean protein is protein per ${esc(sym)} scaled by that share, so cheap protein with many other calories (flour) drops down. Lists are saved in your account when you are signed in. Tick rows to compare just those.</p>`;
}
// Refresh the computed cells after an edit, without re-ordering the rows under the cursor.
function shTblRefresh() {
  const bestOf = shBestOf();
  document.querySelectorAll('#shtbl tbody tr').forEach(tr => {
    const it = SH.items.find(i => i.id === tr.dataset.row); if (!it) return; const m = shMetrics(it);
    tr.querySelectorAll('[data-m]').forEach(td => { const k = td.dataset.m; td.textContent = shCalcText(m, k); td.className = 'sh-t-calc' + shMark(m, k, bestOf); });
    tr.classList.toggle('sh-low', shLow(it));
  });
}
// Put the rows in rank order once you leave the table, if the order changed.
function shTblResort() {
  const tb = $('#shtbl tbody'); if (!tb || tb.contains(document.activeElement)) return;
  const want = shShown().map(i => i.id).join(), have = [...tb.children].map(tr => tr.dataset.row).join();
  if (want !== have) render();
}

/* ---------- view ---------- */
function shopView() {
  if (!SH.items) { shLoad(); SH.sort = store.get('shopSort', 'ppc'); SH.view = store.get('shopView', 'table'); SH.min = store.get('shopMin', 0); }
  const d = SH.draft, sym = currencySymbol(), busy = SH.busy;
  const label = (k, l, ph, extra = '') => `<div><label for="sf-${k}">${l}</label><input class="field" id="sf-${k}" data-sf="${k}" inputmode="decimal" placeholder="${ph}" value="${esc(d[k])}"${extra}></div>`;
  const form = d ? `<div class="card pad sh-form" id="shform">
    <h2 style="font-size:18px">${d.id ? 'Edit product' : 'New product'}</h2>
    ${d.note ? `<p class="sub" role="status" style="margin-top:6px">${esc(d.note)}</p>` : ''}
    <div style="margin-top:12px"><label for="sf-name">Name</label><input class="field" style="width:100%" id="sf-name" data-sf="name" maxlength="60" autocomplete="off" placeholder="For example, Skyr 450 g" value="${esc(d.name)}"></div>
    <div class="fgrid" style="margin-top:12px">${label('pack', 'Pack size (g or ml)', 'e.g. 450')}${label('price', `Price (${esc(sym)})`, '0.00')}</div>
    <h3 class="dz-gh">Nutrition</h3>
    <div class="fgrid"><div><label for="sf-basis">Values are for (g or ml)</label><input class="field" id="sf-basis" data-sf="basis" inputmode="decimal" value="${esc(d.basis)}"></div>${label('kcal', 'Calories', 'kcal')}</div>
    <div class="fgrid three" style="margin-top:12px">${label('pro', 'Protein g', '0')}${label('carb', 'Carbs g', '0')}${label('fat', 'Fat g', '0')}</div>
    <div class="fgrid" style="margin-top:12px">${label('fiber', 'Fiber g', '0')}<div></div></div>
    <p class="muted" style="font-size:13px;margin-top:8px">Use 100 for a table that says per 100 g. For a per-serving table, enter the serving size in grams.</p>
    <div id="sf-err" class="sub" style="color:var(--offer-ink)" role="alert"></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn primary" style="flex:1" data-act="sh-save">${d.id ? 'Save' : 'Add to comparison'}</button><button type="button" class="btn" data-act="sh-cancel">Cancel</button>${d.id ? `<button type="button" class="btn link" data-act="sh-del" data-id="${esc(d.id)}">Remove</button>` : ''}</div>
  </div>` : '';
  const ranked = shRanked(), best = ranked.length && shMetrics(ranked[0]).ok && !shLow(ranked[0]) ? ranked[0].id : '';
  const top = ranked.length ? shVal(ranked[0], SH.sort) : 0;
  const main = it => { const m = shMetrics(it); if (SH.sort === 'p100k') return [shFmt(m.p100k), 'g protein per 100 kcal']; if (SH.sort === 'pshare') return [Math.round(m.pshare) + '%', 'of calories from protein']; if (!m.ok) return ['', 'Add pack size and price']; return SH.sort === 'lean' ? [shFmt(m.lean), `lean protein g per ${sym}`] : SH_MACRO[SH.sort] ? [shFmt(m[SH.sort]), `g ${SH_MACRO[SH.sort]} per ${sym}`] : SH.sort === 'kpc' ? [shFmt(m.kpc), `kcal per ${sym}`] : [money(m.per100), 'per 100 g']; };
  const rows = ranked.map((it, i) => {
    const m = shMetrics(it), [big, sm] = main(it), v = shVal(it, SH.sort), w = SH.sort === 'per100' ? (m.ok && v > 0 ? top / v * 100 : 0) : top > 0 && v > 0 ? v / top * 100 : 0;
    return `<div class="sh-row${it.id === best ? ' best' : ''}${shLow(it) ? ' sh-low' : ''}"><button type="button" class="sh-main" data-act="sh-edit" data-id="${esc(it.id)}" aria-label="Edit ${esc(it.name)}">
      <span class="sh-rank">${i + 1}</span>
      <span class="sh-info"><b>${esc(it.name || 'Unnamed')}${it.id === best ? ' <em class="sh-tag">Best</em>' : ''}</b>
      <small>${m.ok ? `${esc(money(it.price))} for ${shFmt(it.pack)} g` : 'No price yet'} · ${shFmt(it.pro)} g protein, ${shFmt(it.kcal)} kcal per 100 g</small>
      <small>${m.ok ? `Per ${esc(sym)}: ${shFmt(m.ppc)} g protein · ${shFmt(m.cpc)} g carbs · ${shFmt(m.fpc)} g fat · ${shFmt(m.bpc)} g fiber` : ''}</small>
      <small>${m.pshare > 0 ? `${Math.round(m.pshare)}% of calories from protein · ${shFmt(m.p100k)} g per 100 kcal · ${esc(shRate(m.pshare))} protein source` : ''}</small>
      <small>${m.ok && m.costPro ? `${esc(money(m.costPro))} per 100 g protein` : ''}</small>
      <span class="sh-bar" aria-hidden="true"><i style="width:${Math.max(3, Math.min(100, w))}%"></i></span></span>
      <span class="sh-big"><b>${esc(big)}</b><small>${esc(sm)}</small></span></button></div>`;
  }).join('');
  const canCam = typeof canScan === 'function' && canScan(), table = SH.view !== 'list';
  const viewTabs = `<div class="af-tabs" role="tablist" aria-label="View">${[['table', 'Table'], ['list', 'List']].map(([k, l]) => `<button type="button" class="chip" data-act="sh-view" data-v="${k}" aria-pressed="${(k === 'table') === table}">${l}</button>`).join('')}</div>`;
  const addCard = `<div class="card pad sh-add">
    <label for="sh-q">Search a food to fill in the nutrition</label>
    <div class="search sh-search">${IC.search}<input type="search" id="sh-q" autocomplete="off" placeholder="Search your foods, USDA and Open Food Facts" value="${esc(SH.q)}"></div>
    <div id="sh-sug" class="sh-sug" aria-live="polite">${shSugHtml()}</div>
    <div class="sh-btns" style="margin-top:12px">${canCam ? '<button type="button" class="btn primary" data-act="sh-scan">Scan barcode</button>' : ''}<button type="button" class="btn${canCam ? '' : ' primary'}" data-act="sh-photo">Photo of nutrition table</button><button type="button" class="btn" data-act="sh-manual">Type it in</button></div>
    <div class="bcrow" style="margin-top:12px"><input class="field" id="sh-bc" inputmode="numeric" autocomplete="off" aria-label="Barcode number" placeholder="Or type the barcode number"><button type="button" class="btn" data-act="sh-lookup">Look up</button></div>
    <video id="fvid" playsinline muted hidden></video>
    <div class="sub" id="sh-st" role="status">${esc(busy || SH.msg)}</div>
    <input type="file" id="sh-file" accept="image/*" capture="environment" hidden>
  </div>`;
  const io = `<div class="sh-toolbar">${viewTabs}<div class="sh-io"><button type="button" class="btn sm" data-act="sh-import">Import</button><button type="button" class="btn sm" data-act="sh-csv">Export CSV</button><button type="button" class="btn sm" data-act="sh-xlsx">Export Excel</button></div><input type="file" id="sh-imp" accept=".csv,.tsv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></div><p class="sub" id="sh-io" role="status">${esc(SH.io)}</p>`;
  const nLogs = typeof shioLogFoods === 'function' ? shioLogFoods().length : 0;
  const logsBlock = nLogs ? `<details class="sh-det" id="sh-logsdet"${!SH.items.length || SH.logQ || SH.logSel.size ? ' open' : ''}><summary>Add from my logs (${nLogs} foods)</summary><div class="card pad"><div class="search sh-search">${IC.search}<input type="search" id="sh-lq" autocomplete="off" aria-label="Filter your logged foods" placeholder="Filter your logged foods" value="${esc(SH.logQ)}"></div><div id="sh-loglist">${shioLogHtml()}</div></div></details>` : '';
  const addBlock = table ? `<details class="sh-det"${SH.q || d || busy || SH.msg || SH.sug.length ? ' open' : ''}><summary>Search, scan or photograph a product to add</summary>${addCard}</details>` : addCard;
  return `<div class="sh"><div class="titlerow"><h1 class="h1" id="h1" tabindex="-1">Compare products</h1></div>
  <p class="muted" style="margin-top:6px">Compare foods by what you get per ${esc(sym)}. Search a food (or scan, photograph the label, or type the macros), add the pack size and price, then rank by grams of protein, carbs, fat or fiber per ${esc(sym)}. Nothing here is added to your diary.</p>
  ${io}
  ${table ? '' : shListBar() + addBlock + logsBlock}
  ${form}
  ${table ? shTableHtml(sym) + logsBlock + addBlock : ranked.length ? `<div class="af-tabs" role="tablist" aria-label="Rank by">${SH_SORTS.map(([k, l]) => `<button type="button" class="chip" data-act="sh-sort" data-v="${k}" aria-pressed="${SH.sort === k}">${l}${['ppc', 'cpc', 'fpc', 'bpc', 'kpc', 'lean'].includes(k) ? ' ' + esc(sym) : ''}</button>`).join('')}</div>
  ${shMinBar()}
  <div class="card sh-list">${rows}</div>
  <div style="margin-top:14px"><button type="button" class="btn link" data-act="sh-clear">Clear the list</button></div>` : '<p class="muted" style="margin-top:20px">Nothing to compare yet. Add two or more products.</p>'}
  </div>`;
}
const shStatus = t => { SH.msg = t; SH.busy = ''; const s = $('#sh-st'); if (s) s.textContent = t; };
const shBusy = t => { SH.busy = t; const s = $('#sh-st'); if (s) s.textContent = t; };

/* ---------- search and autofill ---------- */
const shBadge = i => i.kind === 'mine' ? (i.custom ? 'Yours' : 'Logged') : i.kind === 'usda' ? (i.generic ? 'USDA' : 'USDA brand') : 'Open Food Facts';
// Foods already in the library, per 100 g.
function shLocal(q) {
  const t = q.toLowerCase().split(/\s+/).filter(Boolean); if (!t.length) return [];
  const out = [];
  for (const name of IDX.meta.keys()) {
    const n = name.toLowerCase(); if (!t.every(w => n.includes(w))) continue;
    const o = perUnit(name, 'g'); if (!o) continue;
    out.push({ kind: 'mine', custom: !!S.foods[name], name, brand: '', kcal: o.k * 100, pro: o.p * 100, carb: o.c * 100, fat: o.f * 100, fiber: (o.b || 0) * 100, rank: n.startsWith(t[0]) ? 0 : 1 });
  }
  return out.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name)).slice(0, 6);
}
function shSugHtml() {
  const row = (i, k) => `<button type="button" class="sh-sugrow" data-act="sh-fill" data-i="${k}"><span class="sh-sugn">${esc(i.name)}</span><span class="sh-sugs muted">${i.brand ? esc(i.brand) + ' · ' : ''}${n0(i.kcal)} kcal · P ${n0(i.pro)} · C ${n0(i.carb)} · F ${n0(i.fat)} per 100 g</span><em class="sh-sugb">${esc(shBadge(i))}</em></button>`;
  const rows = SH.sug.map(row).join(''), st = SH.sugBusy ? '<p class="muted sh-sugm" role="status">Searching the food databases</p>' : SH.sugMsg ? `<p class="muted sh-sugm">${esc(SH.sugMsg)}</p>` : '';
  return rows + st;
}
function shSugRender() { const el = $('#sh-sug'); if (el) el.innerHTML = shSugHtml(); }
function shSearch(q) {
  SH.q = q; q = q.trim(); clearTimeout(SH.timer); SH.seq++;
  if (q.length < 2) { SH.sug = []; SH.sugBusy = false; SH.sugMsg = ''; shSugRender(); return; }
  SH.sug = shLocal(q); SH.sugBusy = true; SH.sugMsg = ''; shSugRender();
  const my = SH.seq;
  SH.timer = setTimeout(async () => {
    let u, o;
    try { [u, o] = await afRemote(q); } catch (e) { u = { list: [], err: 'net' }; o = []; }
    if (my !== SH.seq) return;
    const have = new Set(SH.sug.map(i => i.name.toLowerCase()));
    const remote = [...u.list.slice(0, 6), ...o.slice(0, 6)].filter(i => i.kcal > 0 || i.pro > 0 || i.carb > 0 || i.fat > 0).map(i => ({ ...i, fiber: i.fiber || 0 }));
    SH.sug = [...SH.sug, ...remote.filter(i => !have.has(i.name.toLowerCase()))];
    SH.sugBusy = false;
    SH.sugMsg = !SH.sug.length ? (u.err === 'busy' ? 'The food database is busy. Try again in a minute.' : u.err === 'net' ? 'Could not reach the food databases. Check your connection, or type the values.' : 'No match. Try a simpler word, or type the values.') : '';
    shSugRender();
  }, 350);
}
// Put a chosen food's nutrition (per 100 g) into the form. A pack size and price already typed are kept.
function shFill(i) {
  const d = SH.draft || shNew(), full = [i.brand && !i.name.toLowerCase().includes(i.brand.toLowerCase()) ? i.brand : '', i.name].filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 60).trim();
  Object.assign(d, { name: full, basis: '100', kcal: String(r1(i.kcal)), pro: String(r1(i.pro)), carb: String(r1(i.carb)), fat: String(r1(i.fat)), fiber: i.fiber ? String(r1(i.fiber)) : '', src: shBadge(i), note: `Filled in from ${shBadge(i)}, per 100 g. Add the pack size and the price.` });
  SH.draft = d; SH.q = ''; SH.sug = []; SH.sugMsg = ''; SH.sugBusy = false; SH.seq++; clearTimeout(SH.timer); render();
  const f = $(d.pack ? '#sf-price' : '#sf-pack'); if (f) f.focus();
}

/* ---------- actions ---------- */
async function shLookup(code) {
  shBusy('Looking it up...');
  try {
    const r = await lookupBarcode(code);
    if (!r) { SH.draft = SH.draft || shNew(); shStatus('Not found. Photograph the nutrition table, or type the values.'); return; }
    Object.assign(SH.draft = shNew(), { name: r.name, kcal: String(r.kcal), pro: String(r.pro), carb: String(r.carb), fat: String(r.fat), fiber: String(r.fiber || ''), pack: r.pack ? String(r.pack) : '', src: r.source, note: `Found in ${r.source}, per 100 g. Check it, then add the pack size and price.` });
    SH.msg = ''; SH.busy = ''; render();
    const f = $(r.pack ? '#sf-price' : '#sf-pack'); if (f) f.focus();
  } catch (e) { shStatus(e.message); }
}
async function shRead(file) {
  if (!file) return;
  shBusy('Reading the table on your device. The first time takes a few seconds...');
  try {
    const text = await shOcr(file), p = shParseLabel(text);
    if (p.found < 2) { SH.draft = SH.draft || shNew(); shStatus('Could not find the numbers. Try again closer, flat and in good light, or type them in.'); render(); return; }
    const d = SH.draft || shNew(), set = (k, v) => { if (v !== undefined && v !== null && !Number.isNaN(v)) d[k] = String(v); };
    set('kcal', p.kcal); set('pro', p.pro); set('carb', p.carb); set('fat', p.fat); set('fiber', p.fiber); d.basis = String(p.basis || 100); d.src = 'Label photo';
    d.note = p.basis ? `Read from the photo, values for ${p.basis} g${p.serving ? ' (one serving)' : ''}. Check every number against the pack, then add the name, pack size and price.` : 'Read from the photo. I could not tell if the table is per 100 g or per serving, so check that and the numbers.';
    SH.draft = d; SH.msg = ''; SH.busy = ''; render();
    const f = $('#sf-name'); if (f && !d.name) f.focus();
  } catch (e) { shStatus(String(e && e.message || 'Could not read that photo.').slice(0, 160)); }
}
function shAct(a, d) {
  switch (a) {
    case 'go-shop': go('shop'); return true;
    case 'sh-manual': SH.draft = SH.draft || shNew(); render(); { const f = $('#sf-name'); if (f) f.focus(); } return true;
    case 'sh-lookup': { const c = $('#sh-bc'); if (c) shLookup(c.value).catch(() => {}); return true; }
    case 'sh-scan': {
      shStatus('');
      scanBarcode().then(c => { if (c) { const b = $('#sh-bc'); if (b) b.value = c; shLookup(c); } })
        .catch(e => { stopScan(); if (!/cancel/i.test(String(e && e.message))) shStatus(String(e && e.message || 'Could not open the camera.').slice(0, 140)); });
      return true;
    }
    case 'sh-view': SH.view = d.v; shSave(); render(); return true;
    case 'sh-addrow': {
      const it = { id: String(Date.now()), name: '', kcal: 0, pro: 0, carb: 0, fat: 0, fiber: 0, pack: 0, price: 0, src: '' };
      SH.items.push(it); shSave(); render(); const f = document.querySelector(`#shtbl input[data-sc=name][data-id="${it.id}"]`); if (f) f.focus(); return true;
    }
    case 'sh-fill': { const i = SH.sug[Number(d.i)]; if (i) shFill(i); return true; }
    case 'sh-photo': { const f = $('#sh-file'); if (f) f.click(); return true; }
    case 'sh-cancel': SH.draft = null; render(); return true;
    case 'sh-sort': SH.sort = d.v; shSave(); render(); return true;
    case 'sh-list': if (d.id !== SH.active && SH.lists.some(l => l.id === d.id)) { shSwitch(d.id); render(); } return true;
    case 'sh-newlist': {
      shSave(); const n = SH.lists.length + 1; let name = 'List ' + n; while (SH.lists.some(l => l.name === name)) name = 'List ' + (++n);
      SH.lists.push({ id: 'l' + Date.now(), name, items: [], sel: [], only: false }); shSwitch(SH.lists[SH.lists.length - 1].id); render(); const f = $('#sh-ln'); if (f) { f.focus(); f.select(); } return true;
    }
    case 'sh-dellist': {
      const c = shCur(); if (SH.lists.length < 2 || !confirm(`Delete the list "${c.name || 'Untitled'}" and its ${c.items.length} products?`)) return true;
      SH.lists = SH.lists.filter(l => l !== c); SH.active = SH.lists[0].id; SH.items = SH.lists[0].items; SH.known = new Set(SH.items.map(i => i.id)); SH.tq = ''; SH.draft = null; shSave(); render(); return true;
    }
    case 'sh-only': shCur().only = d.v === '1'; shSave(); render(); return true;
    case 'sh-min': SH.min = num(d.v); shSave(); render(); return true;
    case 'sh-edit': { const it = SH.items.find(i => i.id === d.id); if (!it) return true; SH.draft = { ...shNew(), ...it, basis: '100', kcal: String(it.kcal), pro: String(it.pro), carb: String(it.carb), fat: String(it.fat), fiber: it.fiber ? String(it.fiber) : '', pack: it.pack ? String(it.pack) : '', price: it.price ? String(it.price) : '' }; render(); window.scrollTo(0, 0); return true; }
    case 'sh-del': SH.items = SH.items.filter(i => i.id !== d.id); SH.draft = null; shSave(); render(); return true;
    case 'sh-clear': SH.items = []; SH.draft = null; shSave(); render(); return true;
    case 'sh-save': {
      const x = SH.draft, err = t => { const e = $('#sf-err'); if (e) e.textContent = t; };
      if (!x) return true;
      if (!x.name.trim()) { err('Enter a name.'); const f = $('#sf-name'); if (f) f.focus(); return true; }
      if (!(num(x.pro) >= 0) || !(num(x.kcal) > 0 || num(x.pro) > 0)) { err('Enter the calories or the protein.'); return true; }
      const it = shNorm(x), i = SH.items.findIndex(p => p.id === it.id);
      if (i >= 0) SH.items[i] = it; else SH.items.push(it);
      SH.draft = null; SH.msg = it.pack > 0 && it.price > 0 ? '' : 'Add the pack size and price to rank it.'; shSave(); render(); return true;
    }
  }
  return typeof shioAct === 'function' && shioAct(a);
}
// Keep what is typed, and the photo picked.
document.addEventListener('input', e => {
  const c = e.target && e.target.dataset && e.target.dataset.sc;
  if (c && SH.items) { const it = SH.items.find(i => i.id === e.target.dataset.id); if (it) { it[c] = c === 'name' ? e.target.value.slice(0, 60) : Math.max(0, num(e.target.value)); shSave(); shTblRefresh(); } return; }
});
document.addEventListener('focusout', e => { if (e.target && e.target.dataset && e.target.dataset.sc) setTimeout(shTblResort, 200); });
document.addEventListener('keydown', e => {
  // Enter moves down a row, like a spreadsheet.
  if (e.key !== 'Enter' || !e.target || !e.target.dataset || !e.target.dataset.sc) return;
  const tr = e.target.closest('tr'), next = tr && tr.nextElementSibling, col = e.target.dataset.sc;
  e.preventDefault(); const t = next && next.querySelector(`input[data-sc=${col}]`); if (t) { t.focus(); t.select(); } else e.target.blur();
});
document.addEventListener('input', e => {
  if (e.target && e.target.id === 'sh-tq' && SH.items) { SH.tq = e.target.value; shTblBody(); }
  if (e.target && e.target.id === 'sh-ln' && SH.lists) { const c = shCur(); c.name = e.target.value.slice(0, 40); shSave(); const n = $('.sh-lists .chip[aria-pressed=true] .n'); if (n) n.textContent = c.name || 'Untitled'; }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t || !SH.lists) return; const c = shCur();
  if (t.dataset && t.dataset.selid) { c.sel = t.checked ? [...new Set(c.sel.concat(t.dataset.selid))] : c.sel.filter(id => id !== t.dataset.selid); shSave(); if (c.only && !t.checked) shTblBody(); else { const n = $('#sh-nsel'), k = $('#sh-count'), a = $('#sh-selall'); if (n) n.textContent = c.sel.length ? ` (${c.sel.length})` : ''; if (k) k.textContent = shCountText(); if (a) a.checked = shAllTicked(); } }
  if (t.id === 'sh-selall') { const ids = shShown().map(i => i.id); c.sel = t.checked ? [...new Set(c.sel.concat(ids))] : c.sel.filter(id => !ids.includes(id)); shSave(); shTblBody(); }
});
document.addEventListener('input', e => { if (e.target && e.target.id === 'sh-q') shSearch(e.target.value); const k = e.target && e.target.dataset && e.target.dataset.sf; if (k && SH.draft) SH.draft[k] = e.target.value; });
document.addEventListener('change', e => { if (e.target && e.target.id === 'sh-file') { const f = e.target.files[0]; e.target.value = ''; shRead(f); } });
