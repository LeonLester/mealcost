/* Grocery list built from the month plan: amounts, pantry, cost, aisles, stores and offers. Loaded after planner.js; uses app globals when called. */
'use strict';

const GR_SHOPS = ['Albert', 'Billa', 'Globus', 'Kaufland', 'Lidl', 'Penny', 'Tesco', 'Rohlik.cz', 'Market', 'Other'];
const GR = { range: 'month', by: 'aisle', pantry: true };

/* ---------- aisles ---------- */
const GR_AISLES = [
  ['Supplements', /whey|casein|creatine|bcaa|supplement|syrovátk|kreatin/],
  ['Frozen', /frozen|mraž/],
  ['Pantry and oils', /peanut butter|nut butter|arašídové máslo|oil\b|olej|olive|vinegar|ocet|\bsalt\b|sůl|sugar|cukr|spice|herb|koření|sauce|omáčk|\bnuts?\b|ořech|almond|mandle|peanut|arašíd|seed|semínk|bean|fazol|lentil|čočk|chickpea|cizrn|canned|konzerv|legume|stock|bouillon|mustard|hořčic|ketchup|fats and oils/],
  ['Dairy and eggs', /dairy|milk|mléko|mleko|yogh?urt|jogurt|skyr|cheese|sýr|\bsyr\b|eidam|mozzarella|cottage|tvaroh|quark|butter|máslo|maslo|\beggs?\b|vejce|vajíč|cream|smetan|kefir/],
  ['Meat and fish', /poultry|chicken|kuř|beef|hověz|pork|vepř|turkey|krůt|\bham\b|šunk|sausage|klobás|salami|bacon|slanin|\bfish\b|finfish|ryb|salmon|losos|tuna|tuňák|shrimp|kreveta|\bmeat\b|maso|mince|mleté|lamb|jehněč/],
  ['Fruit and vegetables', /fruit|vegetable|ovoc|zelen|apple|jablk|banana|banán|kiwi|orange|pomeran|berry|berries|borůvk|jahod|tomato|rajč|cucumber|okurk|pepper|paprik|onion|cibul|garlic|česnek|carrot|mrkev|potato|brambor|broccoli|brokolic|spinach|špen|lettuce|salát|avocado|mushroom|houb|lemon|citron|zucchini|cuketa|cabbage|zelí|grape|hrozn|pear|hrušk|plum|švestk|mango|melon/],
  ['Bread and grains', /bread|chléb|chleb|rohlík|pečiv|baked|oat|ovs|rice|rýže|ryz|pasta|těstovin|noodle|flour|mouk|cereal|müsli|muesli|granola|tortilla|wrap|quinoa|couscous|bulgur|grain/],
  ['Drinks', /beverage|juice|džus|water|\bvod|coffee|káv|\btea\b|čaj|drink|beer|pivo|wine|víno|cola/],
  ['Snacks and sweets', /sweet|chocolate|čokol|candy|bonbon|cookie|sušenk|chips|snack|\bbar\b|cake|dort|ice cream|zmrzlin|\bjam\b|džem|honey|\bmed\b/]
];
const GR_ORDER = ['Fruit and vegetables', 'Meat and fish', 'Dairy and eggs', 'Bread and grains', 'Pantry and oils', 'Frozen', 'Snacks and sweets', 'Drinks', 'Supplements', 'Other'];
function grAisle(name) {
  const s = `${catOf(name)} ${name}`.toLowerCase();
  for (const [a, re] of GR_AISLES) if (re.test(s)) return a;
  return 'Other';
}

/* ---------- what the plan needs ---------- */
function grRanges() {
  const ym = plMonth(), first = `${ym}-01`, last = plIso(ym, plDays(ym)), today = mealToday();
  const out = [['month', 'Whole month', first, last]];
  if (today >= first && today < last) out.push(['today', 'From today to month end', today, last]);
  out.push(['next7', 'Next 7 days', today, isoAdd(today, 6)]);
  let d = first; const dow = (dObj(d).getDay() + 6) % 7; d = isoAdd(d, -dow);
  for (; d <= last; d = isoAdd(d, 7)) out.push([`wk:${d}`, `Week of ${dFmt(d, { weekday: 'short', day: 'numeric', month: 'short' })}`, d, isoAdd(d, 6)]);
  return out;
}
function grAdd(map, name, qty, unit, meal, depth) {
  const n = canon(name), r = S.recipes[n];
  if (r && r.items.length && depth < 3) {
    const frac = recipeFrac(r, ingEntry({ name: n, qty, unit }, mealToday()));
    if (frac != null) { for (const it of r.items) grAdd(map, it.name, Number(it.qty) * frac, it.unit, meal, depth + 1); return; }
  }
  const fam = unit === 'item' ? 'item' : unit === 'ml' ? 'ml' : 'g', key = `${n}|${fam}`;
  const o = map.get(key) || { name: n, unit: fam, qty: 0, meals: new Map() };
  o.qty += qty; o.meals.set(meal, (o.meals.get(meal) || 0) + 1);
  map.set(key, o);
}
function grBuild(from, to) {
  const map = new Map(), today = mealToday(); let meals = 0, days = 0;
  for (let d = from; d <= to; d = isoAdd(d, 1)) {
    const row = S.plan.days[d]; let any = false;
    (row || []).slice(0, S.plan.slots).forEach(x => {
      const m = x && S.meals[x.meal]; if (!m) return;
      any = true; meals++;
      const k = x.sv / (Number(m.servings) > 0 ? Number(m.servings) : 1);
      for (const it of m.items) grAdd(map, it.name, Number(it.qty) * k, it.unit, x.meal, 0);
    });
    if (any) days++;
  }
  // The same food counted in items and in grams becomes one line in grams when you told the app its grams per item.
  for (const [key, o] of [...map]) {
    if (o.unit !== 'item') continue;
    const gpu = Number((S.prices[o.name] || {}).gpu) || 0, g = map.get(`${o.name}|g`);
    if (gpu > 0 && g) { g.qty += o.qty * gpu; for (const [m, c] of o.meals) g.meals.set(m, (g.meals.get(m) || 0) + c); map.delete(key); }
  }
  const items = [...map.values()].map(o => {
    const have = GR.pantry ? (pantryHave(o.name, o.unit) || 0) : 0, buy = Math.max(0, o.qty - have);
    const cost = q => { if (!(q > 0)) return { v: 0, ok: true }; const c = costOf(ingEntry({ name: o.name, qty: q, unit: o.unit }, today)); return c.cost == null ? { v: 0, ok: false } : { v: c.cost, ok: true }; };
    const full = cost(o.qty), part = cost(buy);
    const offers = S.ranges.filter(r => r.name === o.name && r.from <= to && (!r.to || r.to >= from) && (!r.to || r.to >= today));
    const offer = offers.sort((a, b) => a.from.localeCompare(b.from))[0] || null, base = Number((S.prices[o.name] || {}).price);
    return { ...o, have, buy, full: full.v, cost: part.v, priced: part.ok && full.ok, offer, off: offer && base > 0 ? Math.round((1 - Number(offer.price) / base) * 100) : 0, aisle: grAisle(o.name), store: (S.plan.shops || {})[o.name] || '' };
  });
  return { items, meals, days };
}

/* ---------- display ---------- */
const grQty = (v, u) => u === 'item' ? `${pQty(v)} ${Math.round(v * 10) / 10 === 1 ? 'item' : 'items'}` : u === 'ml' && v >= 1000 ? `${pQty(v / 1000)} l` : u === 'g' && v >= 1000 ? `${pQty(v / 1000)} kg` : `${pQty(v)} ${u}`;
const grKey = (rk, o) => `${rk}|${o.name}|${o.unit}`;
const grKupi = n => `https://www.kupi.cz/hledej?f=${encodeURIComponent(n)}&vse=0`;
function grRowHtml(o, rk, kupi) {
  const done = !!(S.plan.checked || {})[grKey(rk, o)], suffix = { unit: 'each', kg: '/kg', 100: '/100 g' }[(S.prices[o.name] || {}).basis] || '';
  const meals = [...o.meals].sort((a, b) => b[1] - a[1]);
  return `<div class="gr-row${done ? ' done' : ''}">
    <label class="gr-ck"><input type="checkbox" data-gk="${esc(grKey(rk, o))}"${done ? ' checked' : ''} aria-label="Got ${esc(o.name)}"></label>
    <div class="gr-main"><div class="gr-top"><b>${esc(o.name)}</b><span class="gr-buy">${grQty(o.buy, o.unit)}</span></div>
      <div class="sub">Need ${grQty(o.qty, o.unit)}${o.have > 0 ? `, have ${grQty(Math.min(o.have, o.qty), o.unit)}` : ''} for ${o.meals.size} ${o.meals.size === 1 ? 'meal' : 'meals'}</div>
      ${o.offer ? `<div class="gr-offer">Offer ${money(Number(o.offer.price))}${suffix}${o.off > 0 ? `, ${o.off}% off` : ''}, ${esc(dMed(o.offer.from))}${o.offer.to ? ' to ' + esc(dMed(o.offer.to)) : ''}</div>` : ''}
      <details class="gr-used"><summary>Used in</summary><ul>${meals.map(([m, c]) => `<li>${esc(m)} <span class="muted">x${c}</span></li>`).join('')}</ul></details></div>
    <div class="gr-side"><b class="gr-cost">${o.priced ? money(o.cost) : '<span class="muted">no price</span>'}</b>
      <select class="field gr-store" data-gs="${esc(o.name)}" aria-label="Where to buy ${esc(o.name)}"><option value="">Store</option>${GR_SHOPS.map(s => `<option${o.store === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      ${kupi ? `<a class="gr-kupi" href="${grKupi(o.name)}" target="_blank" rel="noopener noreferrer">Offers on Kupi</a>` : ''}</div></div>`;
}
function grGroups(items, by) {
  const g = new Map();
  for (const o of items) { const k = by === 'store' ? (o.store || 'No store chosen') : o.aisle; if (!g.has(k)) g.set(k, []); g.get(k).push(o); }
  const order = by === 'store' ? [...GR_SHOPS, 'No store chosen'] : GR_ORDER;
  return [...g].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([k, l]) => [k, l.sort((a, b) => a.name.localeCompare(b.name))]);
}
function groceriesView() {
  const opts = grRanges(); if (!opts.some(o => o[0] === GR.range)) GR.range = 'month';
  const [, , from, to] = opts.find(o => o[0] === GR.range), rkey = `${from}..${to}`, { items, meals, days } = grBuild(from, to);
  const need = items.filter(o => o.buy > 0.0001), covered = items.filter(o => !(o.buy > 0.0001)), kupi = S.currency === 'CZK';
  const total = need.reduce((a, o) => a + o.cost, 0), saved = items.reduce((a, o) => a + (o.full - o.cost), 0), unpriced = need.filter(o => !o.priced).length;
  const done = need.filter(o => (S.plan.checked || {})[grKey(rkey, o)]).length;
  const groups = grGroups(need, GR.by);
  const stat = (l, v, s) => `<div class="pl-stat"><span class="sub">${l}</span><b>${v}</b>${s ? `<span class="sub">${s}</span>` : ''}</div>`;
  const byStore = GR.by === 'store' ? `<div class="gr-stores">${groups.map(([k, l]) => `<span class="slottag">${esc(k)} ${money(l.reduce((a, o) => a + o.cost, 0))}</span>`).join('')}</div>` : '';
  return `<div class="titlerow"><h1 class="h1" id="h1" tabindex="-1">Grocery list</h1><a class="btn sm gr-np" href="#plan">Month plan</a></div>
  <p class="lede gr-np">Everything your plan needs, with what the pantry already covers, what it costs and where to get it.</p>
  <div class="pl-bar gr-np"><label for="gr-range" class="sub">For</label><select class="field" id="gr-range">${opts.map(o => `<option value="${esc(o[0])}"${o[0] === GR.range ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>
    <label for="gr-by" class="sub">Group by</label><select class="field" id="gr-by"><option value="aisle"${GR.by === 'aisle' ? ' selected' : ''}>Aisle</option><option value="store"${GR.by === 'store' ? ' selected' : ''}>Store</option></select>
    <label class="cmp" style="margin:0"><input type="checkbox" id="gr-pantry"${GR.pantry ? ' checked' : ''}><span>Take off what is in the pantry</span></label></div>
  ${meals ? `<section class="card pad pl-sum" aria-label="List totals"><div class="pl-stats">
    ${stat('Estimated cost', money(total), unpriced ? `${unpriced} ${unpriced === 1 ? 'item has' : 'items have'} no price` : 'At today\'s prices')}
    ${stat('To buy', `${need.length} ${need.length === 1 ? 'item' : 'items'}`, `${done} ticked off`)}
    ${stat('Covered by pantry', money(Math.max(0, saved)), `${covered.length} ${covered.length === 1 ? 'item' : 'items'} already at home`)}
    ${stat('Plan', `${meals} ${meals === 1 ? 'meal' : 'meals'}`, `${days} ${days === 1 ? 'day' : 'days'}, ${esc(dMed(from))} to ${esc(dMed(to))}`)}</div>${byStore}</section>
  <div class="pl-bar gr-np"><button type="button" class="btn sm primary" data-act="gr-copy">Copy list</button><button type="button" class="btn sm" data-act="gr-print">Print</button>
    <button type="button" class="btn sm" data-act="gr-pantry"${done ? '' : ' disabled'}>Add ticked items to pantry</button><button type="button" class="btn sm" data-act="gr-uncheck"${done ? '' : ' disabled'}>Untick all</button></div>
  ${kupi ? `<p class="sub gr-np" style="margin-bottom:12px">Offers: Kupi.cz has no public data feed, so each item links to its offers there (opens Kupi in a new tab, nothing else is sent). When you find a price, add it as a price period on Foods and it shows here as an offer.</p>` : ''}
  ${groups.map(([k, l]) => `<section class="card pad gr-sec"><h2 class="gr-h">${esc(k)} <span class="muted">${l.length}</span></h2>${l.map(o => grRowHtml(o, rkey, kupi)).join('')}</section>`).join('')}
  ${covered.length ? `<details class="card pad gr-sec gr-np"><summary><b>Covered by your pantry</b> <span class="muted">${covered.length}</span></summary>${covered.map(o => `<div class="gr-cov"><span>${esc(o.name)}</span><span class="muted">${grQty(o.qty, o.unit)} needed, ${grQty(o.have, o.unit)} at home</span></div>`).join('')}</details>` : ''}`
  : `<div class="notice" role="note">${IC.info}<div>Nothing is planned for this period. Fill some slots on the <a href="#plan">month plan</a> first.</div></div>`}`;
}
function grText() {
  const o = grRanges().find(x => x[0] === GR.range) || grRanges()[0], { items } = grBuild(o[2], o[3]), need = items.filter(i => i.buy > 0.0001);
  const lines = [`Grocery list, ${dMed(o[2])} to ${dMed(o[3])}`, ''];
  for (const [k, l] of grGroups(need, GR.by)) { lines.push(k); for (const i of l) lines.push(`- ${i.name}: ${grQty(i.buy, i.unit)}${i.priced ? ` (${money(i.cost)})` : ''}${GR.by === 'aisle' && i.store ? `, ${i.store}` : ''}`); lines.push(''); }
  lines.push(`Estimated total ${money(need.reduce((a, i) => a + i.cost, 0))}`);
  return lines.join('\n');
}

/* ---------- actions ---------- */
function grCurrent() { const o = grRanges().find(x => x[0] === GR.range) || grRanges()[0]; return { rkey: `${o[2]}..${o[3]}`, from: o[2], to: o[3] }; }
function grAct(a) {
  switch (a) {
    case 'gr-copy': {
      const t = grText();
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('List copied'), () => {
        const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('List copied'); } catch (e) { toast('Could not copy'); } ta.remove();
      });
      return true;
    }
    case 'gr-print': window.print(); return true;
    case 'gr-uncheck': { const { rkey } = grCurrent(), c = S.plan.checked || {}; for (const k of Object.keys(c)) if (k.startsWith(rkey + '|')) delete c[k]; plSave(); render(); return true; }
    case 'gr-pantry': {
      const { rkey, from, to } = grCurrent(), c = S.plan.checked || {}; let n = 0;
      for (const o of grBuild(from, to).items) { const k = grKey(rkey, o); if (c[k] && o.buy > 0.0001) { pantryAdd(o.name, o.buy, o.unit); delete c[k]; n++; } }
      store.set('pantry', S.pantry); plSave(); render(); toast(n ? `${n} ${n === 1 ? 'item' : 'items'} added to the pantry` : 'Nothing ticked');
      return true;
    }
  }
  return false;
}
document.addEventListener('change', e => {
  const t = e.target; if (!t) return;
  if (t.id === 'gr-range') { GR.range = t.value; render(); }
  else if (t.id === 'gr-by') { GR.by = t.value === 'store' ? 'store' : 'aisle'; render(); }
  else if (t.id === 'gr-pantry') { GR.pantry = t.checked; render(); }
  else if (t.dataset && t.dataset.gk !== undefined) {
    const c = S.plan.checked || (S.plan.checked = {});
    if (t.checked) c[t.dataset.gk] = 1; else delete c[t.dataset.gk];
    plSave(); render();
  } else if (t.dataset && t.dataset.gs !== undefined) {
    const sh = S.plan.shops || (S.plan.shops = {});
    if (t.value && GR_SHOPS.includes(t.value)) sh[t.dataset.gs] = t.value; else delete sh[t.dataset.gs];
    plSave(); render();
  }
});
