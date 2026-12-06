/* Month planner (calendar with meal slots and a monthly cost) and meal combo suggestions. Loaded before app.js; uses app globals when called. */
'use strict';

/* ---------- data ---------- */
// S.plan = { slots: 4, days: { 'YYYY-MM-DD': [ { meal: 'Name', sv: 1 } | null, ... ] } }
const PL_MAX_SLOTS = 6;
function cleanPlan(p) {
  const out = { slots: 4, days: {}, by: 'type', colors: {}, shops: {}, checked: {} };
  if (!p || typeof p !== 'object') return out;
  if (p.shops && typeof p.shops === 'object') for (const k of Object.keys(p.shops)) if (typeof p.shops[k] === 'string' && p.shops[k].length < 30) out.shops[k] = p.shops[k];
  if (p.checked && typeof p.checked === 'object') for (const k of Object.keys(p.checked).slice(0, 2000)) if (p.checked[k]) out.checked[k] = 1;
  if (['type', 'cost', 'protein'].includes(p.by)) out.by = p.by;
  if (p.colors && typeof p.colors === 'object') for (const k of Object.keys(p.colors)) if ((k === '' || MEAL_SLOTS.includes(k)) && /^#[0-9a-f]{6}$/i.test(p.colors[k])) out.colors[k] = p.colors[k].toLowerCase();
  const s = Math.round(Number(p.slots));
  if (s >= 1 && s <= PL_MAX_SLOTS) out.slots = s;
  const days = p.days && typeof p.days === 'object' ? p.days : {};
  for (const d of Object.keys(days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Array.isArray(days[d])) continue;
    const row = days[d].slice(0, PL_MAX_SLOTS).map(x => x && typeof x.meal === 'string' && x.meal ? { meal: x.meal, sv: Number(x.sv) > 0 && Number(x.sv) <= 100 ? Number(x.sv) : 1 } : null);
    if (row.some(Boolean)) out.days[d] = row;
  }
  return out;
}
const plSave = () => store.set('plan', S.plan);
/* ---------- colours: by go-to type (editable), by cost against the budget, or by protein ---------- */
const PL_TYPE_DEF = { Breakfast: '#f1d9a0', Lunch: '#cfe0c0', Dinner: '#c9d3e0', Snacks: '#e4dac8', 'Pre-workout': '#f4c9a3', 'Post-workout': '#efc6c9', '': '#efe9df' };
const PL_TYPE_TAG = { Breakfast: 'Breakfast', Lunch: 'Lunch', Dinner: 'Dinner', Snacks: 'Snack', 'Pre-workout': 'Pre', 'Post-workout': 'Post', '': '' };
const PL_COST = [['cheap', '#cfe0c0', 'Cheap'], ['mid', '#f1d9a0', 'Average'], ['high', '#efb5ae', 'Expensive']];
const plTypeColor = t => S.plan.colors[t] || PL_TYPE_DEF[t] || PL_TYPE_DEF[''];
function plLum(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
// Inline style for a filled slot: the colour and how strongly it is mixed in for light and dark themes.
function plPaint(hex, strength = 1) {
  const dark = plLum(hex) < 0.25;
  return `--pc:${hex};--pl:${Math.round((dark ? 35 : 80) * strength)}%;--pd:${Math.round((dark ? 45 : 32) * strength)}%`;
}
function plLook(x, date, s) {
  const m = S.meals[x.meal], t = plSlotStats(x, date), by = S.plan.by;
  if (by === 'cost') {
    if (t.noPrice) return { style: plPaint(PL_TYPE_DEF['']), tag: 'No price' };
    const base = S.budget > 0 ? S.budget / S.plan.slots : (s.meals ? s.cost / s.meals : 0), r = base > 0 ? t.cost / base : 1;
    const c = PL_COST[r <= 0.8 ? 0 : r <= 1.25 ? 1 : 2];
    return { style: plPaint(c[1]), tag: money(t.cost), type: c[0] };
  }
  if (by === 'protein') return { style: plPaint('#8fbf99', 0.3 + 0.7 * Math.min(1, t.p / 45)), tag: `${n0(t.p)} g` };
  const ty = m.slot || '';
  return { style: plPaint(plTypeColor(ty)), tag: PL_TYPE_TAG[ty] || '', type: ty };
}
function plLegendHtml() {
  const by = S.plan.by;
  const sel = `<label for="pl-by" class="sub">Colour by</label><select class="field" id="pl-by">${[['type', 'Meal type'], ['cost', 'Cost'], ['protein', 'Protein']].map(([v, l]) => `<option value="${v}"${by === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
  let body = '';
  if (by === 'type') {
    const used = new Set(Object.values(S.meals).map(m => m.slot || ''));
    body = [...MEAL_SLOTS, ''].map(t => `<label class="pl-key${used.has(t) ? '' : ' unused'}" title="Choose the colour for ${esc(t || 'meals with no go-to')}"><input type="color" class="pl-ci" data-type="${esc(t)}" value="${plTypeColor(t)}" aria-label="Colour for ${esc(t || 'meals with no go-to')}"><span>${esc(t || 'No go-to')}</span></label>`).join('') + '<button type="button" class="btn link" data-act="pl-colors-reset" style="min-height:0">Reset colours</button>';
  } else if (by === 'cost') {
    body = PL_COST.map(c => `<span class="pl-key"><i style="background:${c[1]}"></i><span>${c[2]}</span></span>`).join('') + `<span class="sub">${S.budget > 0 ? `Compared with your daily budget split over ${S.plan.slots} meals.` : 'Compared with the average meal this month. Set a daily budget in the Diary to use it instead.'}</span>`;
  } else body = '<span class="pl-key"><i style="background:linear-gradient(90deg,#e4eee6,#8fbf99)"></i><span>More protein per serving is darker</span></span>';
  return `<div class="pl-legend">${sel}<div class="pl-keys">${body}</div></div>`;
}
const plSlotName = i => i === 0 ? 'Breakfast' : `Meal ${i + 1}`;
const PL = { month: '', combos: [], rule: { pro: '30', cost: '4', kmin: '400', kmax: '800', n: '3', inc: '' } };
const plMonth = () => PL.month || (PL.month = mealToday().slice(0, 7));
const plDays = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const plIso = (ym, d) => `${ym}-${String(d).padStart(2, '0')}`;
const plShift = (ym, n) => { const [y, m] = ym.split('-').map(Number), x = new Date(y, m - 1 + n, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; };
// Prices for days that have not happened yet use today's prices.
const plCostDate = date => { const t = mealToday(); return date > t ? t : date; };

function plSlotStats(x, date) {
  const m = S.meals[x.meal]; if (!m) return null;
  const t = mealStats(m, plCostDate(date)), k = x.sv / t.sv;
  return { cost: t.cost * k, k: t.k * k, p: t.p * k, c: t.c * k, f: t.f * k, noPrice: t.noPrice > 0, noNut: t.noNut > 0 };
}
function plSummary(ym) {
  const s = { cost: 0, k: 0, p: 0, c: 0, f: 0, days: 0, meals: 0, noPrice: 0, gone: 0, byDay: {}, byMeal: new Map() };
  for (let d = 1; d <= plDays(ym); d++) {
    const date = plIso(ym, d), row = S.plan.days[date]; if (!row) continue;
    const day = { cost: 0, n: 0 };
    row.slice(0, S.plan.slots).forEach(x => {
      if (!x) return;
      const t = plSlotStats(x, date);
      if (!t) { s.gone++; return; }
      s.meals++; day.n++; if (t.noPrice) s.noPrice++;
      s.cost += t.cost; s.k += t.k; s.p += t.p; s.c += t.c; s.f += t.f; day.cost += t.cost;
      const b = s.byMeal.get(x.meal) || { n: 0, cost: 0 }; b.n++; b.cost += t.cost; s.byMeal.set(x.meal, b);
    });
    if (day.n) { s.days++; s.byDay[date] = day; }
  }
  return s;
}

/* ---------- the month view ---------- */
function plStat(label, value, sub) { return `<div class="pl-stat"><span class="sub">${label}</span><b>${value}</b>${sub ? `<span class="sub">${sub}</span>` : ''}</div>`; }
function plSummaryHtml(ym, s) {
  const dim = plDays(ym), budget = S.budget > 0 ? S.budget * dim : 0;
  const g = S.goals;
  let bud = '';
  if (budget) { const left = budget - s.cost; bud = left >= 0 ? `${money(left)} under a ${money(budget)} budget` : `${money(-left)} over a ${money(budget)} budget`; }
  else bud = 'Set a daily budget in the Diary to compare';
  const avg = s.days ? s.cost / s.days : 0;
  return `<div class="pl-stats">
    ${plStat('Planned food cost', `<span class="${budget && s.cost > budget ? 'pl-over' : ''}">${money(s.cost)}</span>`, bud)}
    ${plStat('Per planned day', s.days ? money(avg) : '-', `${s.days} of ${dim} days planned`)}
    ${plStat('Energy per planned day', s.days ? `${n0(s.k / s.days)} kcal` : '-', g && g.kcal ? `Target ${n0(g.kcal)} kcal` : 'Month total ' + n0(s.k) + ' kcal')}
    ${plStat('Protein per planned day', s.days ? `${n0(s.p / s.days)} g` : '-', g && g.pro ? `Target ${n0(g.pro)} g` : 'Month total ' + n0(s.p) + ' g')}
  </div>
  <p class="sub pl-macro">Month totals: ${n0(s.k)} kcal, ${n0(s.p)} g protein, ${n0(s.c)} g carbs, ${n0(s.f)} g fat.${s.noPrice ? ` ${s.noPrice} planned ${s.noPrice === 1 ? 'meal has' : 'meals have'} an ingredient with no price, so the cost is low.` : ''}${s.gone ? ` ${s.gone} planned ${s.gone === 1 ? 'meal was' : 'meals were'} deleted and ${s.gone === 1 ? 'is' : 'are'} not counted.` : ''}</p>`;
}
function plGridHtml(ym, s) {
  const [y, m] = ym.split('-').map(Number), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, today = mealToday();
  const wd = i => new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(2024, 0, 1 + i, 12));
  let h = `<div class="pl-grid" role="grid" aria-label="Meal plan">${[0, 1, 2, 3, 4, 5, 6].map(i => `<div class="pl-wh" role="columnheader">${wd(i)}</div>`).join('')}`;
  for (let i = 0; i < lead; i++) h += '<div class="pl-day pad" aria-hidden="true"></div>';
  for (let d = 1; d <= plDays(ym); d++) {
    const date = plIso(ym, d), row = S.plan.days[date] || [], day = s.byDay[date];
    h += `<div class="pl-day${date === today ? ' today' : ''}" role="gridcell" data-date="${date}"><div class="pl-dh"><b>${d}</b><span class="pl-wd">${esc(dFmt(date, { weekday: 'short' }))}</span><span class="pl-dc">${day ? money(day.cost) : ''}</span></div>`;
    for (let i = 0; i < S.plan.slots; i++) {
      const x = row[i], ok = x && S.meals[x.meal], lk = ok ? plLook(x, date, s) : null;
      h += `<button type="button" class="pl-slot${ok ? ' on' : ''}${x && !ok ? ' gone' : ''}"${lk ? ` style="${lk.style}" data-type="${esc(lk.type === undefined ? '' : lk.type)}"` : ''}${x ? ' draggable="true"' : ''} data-act="pl-slot" data-date="${date}" data-i="${i}" aria-label="${esc(plSlotName(i))} on ${esc(dMed(date))}: ${x ? esc(x.meal) : 'empty'}"><i>${esc(plSlotName(i))}${lk && lk.tag && lk.tag !== plSlotName(i) ? `<em class="pl-ty">${esc(lk.tag)}</em>` : ''}</i><span>${x ? esc(x.meal) + (x.sv !== 1 ? ` x${r2(x.sv)}` : '') : '+'}</span></button>`;
    }
    h += '</div>';
  }
  return h + '</div>';
}
function plTopHtml(s) {
  if (!s.byMeal.size) return '';
  const rows = [...s.byMeal].sort((a, b) => b[1].cost - a[1].cost).slice(0, 6);
  return `<section class="card pad" style="margin-top:20px"><h2 style="font-size:18px">Where the money goes</h2>
    <div class="pl-top">${rows.map(([n, b]) => `<div class="pl-tr"><span>${esc(n)}</span><span class="sub">${b.n} ${b.n === 1 ? 'time' : 'times'}</span><b>${money(b.cost)}</b><i style="width:${s.cost > 0 ? Math.max(2, Math.round(b.cost / s.cost * 100)) : 0}%"></i></div>`).join('')}</div></section>`;
}
function planView() {
  PL.pending = null;
  const ym = plMonth(), s = plSummary(ym), none = !Object.keys(S.meals).length;
  const label = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(+ym.slice(0, 4), +ym.slice(5) - 1, 1, 12));
  return `<div class="titlerow"><h1 class="h1" id="h1" tabindex="-1">Month plan</h1>
    <div class="pl-nav"><button type="button" class="btn sm" data-act="pl-month" data-n="-1" aria-label="Previous month">&lsaquo;</button><b class="pl-ml" aria-live="polite">${esc(label)}</b><button type="button" class="btn sm" data-act="pl-month" data-n="1" aria-label="Next month">&rsaquo;</button><button type="button" class="btn sm" data-act="pl-month" data-n="0">This month</button></div></div>
  <p class="lede">Put saved meals into the slots of each day and see what the month costs and gives you.</p>
  ${none ? `<div class="notice" role="note">${IC.info}<div>You have no saved meals yet. <a href="#meals">Build a meal</a> or <a href="#combos">get combo ideas</a>, then plan them here.</div></div>` : ''}
  <div class="pl-bar"><label for="pl-slots" class="sub">Meals per day</label><select class="field" id="pl-slots">${Array.from({ length: PL_MAX_SLOTS }, (_, i) => `<option value="${i + 1}"${S.plan.slots === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select>
    <span class="grow"></span><a class="btn sm" href="#groceries">Grocery list</a><a class="btn sm" href="#combos">Meal combo ideas</a><button type="button" class="btn sm danger" data-act="pl-clear"${s.meals || s.gone ? '' : ' disabled'}>Clear month</button></div>
  ${plLegendHtml()}
  <section class="card pad pl-sum" aria-label="Month totals">${plSummaryHtml(ym, s)}</section>
  <div class="pl-wrap">${plGridHtml(ym, s)}</div>
  ${plTopHtml(s)}`;
}

/* ---------- picking a meal for a slot ---------- */
function plSlotPreview() {
  const el = $('#pl-prev'); if (!el) return;
  const m = $('#pl-meal') && S.meals[$('#pl-meal').value], sv = num($('#pl-sv').value);
  if (!m || !(sv > 0)) { el.textContent = ''; return; }
  const t = plSlotStats({ meal: $('#pl-meal').value, sv }, $('#pl-form').dataset.date);
  el.textContent = `${money(t.cost)}${t.noPrice ? ' (an ingredient has no price)' : ''}, ${n0(t.k)} kcal, ${n0(t.p)} g protein`;
}
function plOpenSlot(date, i) {
  const names = Object.keys(S.meals).sort((a, b) => a.localeCompare(b)), cur = (S.plan.days[date] || [])[i];
  const dlg = $('#dlg'); dlg.classList.remove('wide');
  const wk = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(dObj(date));
  dlg.innerHTML = `<form id="pl-form" data-date="${date}" data-i="${i}" method="dialog">
    <h2 id="dlg-title" style="font-size:20px">${esc(plSlotName(i))}, ${esc(dMed(date))}</h2>
    ${names.length ? `<div><label for="pl-meal">Meal</label><select class="field" style="width:100%" id="pl-meal">${names.map(n => `<option${cur && cur.meal === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>` : '<p class="muted" style="font-size:14px">You have no saved meals yet.</p>'}
    <div class="sub">${names.length ? 'Not in the list? ' : ''}<button type="button" class="btn link" data-act="pl-new" style="min-height:0;padding:0">Create a new meal</button> or <button type="button" class="btn link" data-act="pl-combo" style="min-height:0;padding:0">get combo ideas</button>. It goes into this slot when you save it.</div>
    ${names.length ? '' : '<div hidden>'}<div><label for="pl-sv">Servings</label><input class="field" style="width:100%" id="pl-sv" inputmode="decimal" value="${cur ? r2(cur.sv) : 1}"></div>
    <div id="pl-prev" class="sub" aria-live="polite"></div>
    <div><label for="pl-rep">Repeat</label><select class="field" style="width:100%" id="pl-rep"><option value="once">Only this day</option><option value="weekday">Every ${esc(wk)} this month</option><option value="all">Every day this month</option></select></div>
    <div id="pl-err" class="sub" style="color:var(--offer-ink)" role="alert"></div>
    ${names.length ? '' : '</div>'}<div style="display:flex;gap:10px;flex-wrap:wrap">${names.length ? '<button type="submit" class="btn primary" style="flex:1">Save</button>' : ''}${cur ? '<button type="button" class="btn danger" data-act="pl-remove">Remove</button>' : ''}<button type="button" class="btn" data-act="close-dlg">Cancel</button></div>
  </form>`;
  const f = $('#pl-form');
  f.addEventListener('input', plSlotPreview); f.addEventListener('change', plSlotPreview);
  f.addEventListener('submit', ev => {
    ev.preventDefault();
    if (!$('#pl-meal')) return;
    const meal = $('#pl-meal').value, sv = num($('#pl-sv').value), rep = $('#pl-rep').value;
    if (!S.meals[meal]) { $('#pl-err').textContent = 'Choose a meal.'; return; }
    if (!(sv > 0) || sv > 100) { $('#pl-err').textContent = 'Enter servings above zero.'; return; }
    plFill(date, i, { meal, sv }, rep);
    dlg.close(); render();
  });
  dlg.showModal(); plSlotPreview(); if ($('#pl-meal')) $('#pl-meal').focus();
}
// Sets (or clears, when x is null) one slot, and optionally repeats it over the rest of the month.
function plFill(date, i, x, rep) {
  const ym = date.slice(0, 7), dow = dObj(date).getDay(), dates = [];
  for (let d = 1; d <= plDays(ym); d++) {
    const dt = plIso(ym, d);
    if (rep === 'all' || (rep === 'weekday' && dObj(dt).getDay() === dow) || dt === date) dates.push(dt);
  }
  for (const dt of dates) {
    const row = S.plan.days[dt] || (S.plan.days[dt] = []);
    while (row.length <= i) row.push(null);
    row[i] = x ? { meal: x.meal, sv: x.sv } : null;
    if (!row.some(Boolean)) delete S.plan.days[dt];
  }
  plSave();
}

/* ---------- combo suggestions ---------- */
// A food's usual portion: the median amount you logged, else 100 g or 1 item.
function plPortion(name) {
  const es = (IDX.byName.get(name) || []).filter(e => !e.q && e.qty > 0);
  const type = es.length ? es[0].type : ((S.foods[name] || {}).per === 'item' ? 'count' : 'mass');
  const unit = type === 'count' ? 'item' : type === 'volume' ? 'ml' : 'g';
  const q = es.filter(e => e.type === type).map(e => e.qty).sort((a, b) => a - b);
  let v = q.length ? q[Math.floor(q.length / 2)] : (unit === 'item' ? 1 : 100);
  v = unit === 'item' ? Math.max(1, Math.round(v)) : Math.max(5, Math.round(v / 5) * 5);
  return { unit, qty: v };
}
function plCandidates(date) {
  const out = [];
  for (const name of IDX.meta.keys()) {
    const p = plPortion(name), t = mealStats({ servings: 1, items: [{ name, qty: p.qty, unit: p.unit }] }, date);
    if (t.noPrice || t.noNut || !(t.k > 0) || t.cost < 0) continue;
    out.push({ name, unit: p.unit, qty: p.qty, cost: t.cost, k: t.k, p: t.p, c: t.c, f: t.f });
  }
  return out;
}
const PL_ROLES = {
  pro: { fit: x => x.p >= 8 && x.p * 4 / x.k >= 0.3, key: x => x.cost / x.p },
  carb: { fit: x => x.k >= 60 && x.c * 4 / x.k >= 0.5, key: x => x.cost / x.k },
  veg: { fit: x => x.k <= 120 && x.f * 9 / x.k < 0.5, key: x => x.cost },
  fat: { fit: x => x.k >= 40 && x.f * 9 / x.k >= 0.55, key: x => x.cost / x.k }
};
function plScale(x, m) {
  if (m === 1) return x;
  const q = x.unit === 'item' ? Math.max(1, Math.round(x.qty * m)) : Math.max(5, Math.round(x.qty * m / 5) * 5), r = q / x.qty;
  return { ...x, qty: q, cost: x.cost * r, k: x.k * r, p: x.p * r, c: x.c * r, f: x.f * r };
}
function suggestCombos(rule) {
  const date = plCostDate(mealToday()), all = plCandidates(date), n = Math.min(4, Math.max(2, Math.round(num(rule.n)) || 3));
  const inc = canon((rule.inc || '').trim()), minP = num(rule.pro), maxC = num(rule.cost), kmin = num(rule.kmin), kmax = num(rule.kmax);
  const pick = role => {
    const R = PL_ROLES[role], list = all.filter(R.fit).sort((a, b) => R.key(a) - R.key(b)).slice(0, 10);
    const forced = all.find(x => x.name === inc);
    if (forced && !list.includes(forced) && (R.fit(forced) || (role === 'veg' && !Object.values(PL_ROLES).some(r => r.fit(forced))))) list.push(forced);
    return list;
  };
  const mults = [0.75, 1, 1.5, 2];
  const pro = pick('pro').flatMap(x => mults.map(m => plScale(x, m))), carb = pick('carb').flatMap(x => mults.map(m => plScale(x, m)));
  const veg = n >= 3 ? pick('veg') : [null], fat = n >= 4 ? pick('fat') : [null];
  const res = []; let seen = 0;
  for (const a of pro) for (const b of carb) {
    if (b.name === a.name) continue;
    for (const c of veg) {
      if (c && (c.name === a.name || c.name === b.name)) continue;
      for (const d of fat) {
        if (d && (d.name === a.name || d.name === b.name || (c && d.name === c.name))) continue;
        const items = [a, b, c, d].filter(Boolean);
        if (inc && !items.some(x => x.name === inc)) continue;
        const t = items.reduce((s, x) => ({ cost: s.cost + x.cost, k: s.k + x.k, p: s.p + x.p, c: s.c + x.c, f: s.f + x.f }), { cost: 0, k: 0, p: 0, c: 0, f: 0 });
        seen++;
        if (minP > 0 && t.p < minP) continue;
        if (maxC > 0 && t.cost > maxC) continue;
        if (kmin > 0 && t.k < kmin) continue;
        if (kmax > 0 && t.k > kmax) continue;
        res.push({ items, t, score: t.cost / Math.max(t.p, 1) });
      }
    }
  }
  res.sort((x, y) => x.score - y.score);
  const out = [], used = new Map(), keys = new Set();
  for (const r of res) {
    const key = r.items.map(x => x.name).sort().join('|'), main = r.items[0].name;
    if (keys.has(key) || (used.get(main) || 0) >= 3) continue;
    keys.add(key); used.set(main, (used.get(main) || 0) + 1); out.push(r);
    if (out.length >= 9) break;
  }
  return { list: out, tried: seen, foods: all.length };
}
function plComboName(items) {
  let nm = items.map(x => x.name).join(' + ');
  if (nm.length > 60) nm = nm.slice(0, 57).trimEnd() + '...';
  let out = nm; for (let i = 2; S.meals[out]; i++) out = `${nm} ${i}`;
  return out;
}
function comboHtml(r, i) {
  return `<div class="pa-idea"><div class="pa-ih"><b>${r.items.map(x => esc(x.name)).join(' + ')}</b></div>
    <ul class="pl-items">${r.items.map(x => `<li>${pQty(x.qty)} ${x.unit === 'item' ? (x.qty === 1 ? 'item' : 'items') : x.unit} ${esc(x.name)}</li>`).join('')}</ul>
    <div class="pa-im"><span><i class="lp">P</i> ${pQty(r.t.p)} g</span><span>${n0(r.t.k)} kcal</span><span>${money(r.t.cost)}</span><span class="muted">${money(r.t.cost / Math.max(r.t.p, 1) * 10)} per 10 g protein</span></div>
    <div class="macts"><button type="button" class="btn sm primary" data-act="cb-save" data-i="${i}">Save as meal</button></div></div>`;
}
function comboOutHtml() {
  const { list, tried, foods } = suggestCombos(PL.rule); PL.combos = list;
  if (foods < 3) return `<p class="muted">Combos need foods with a price and nutrition. Log a few foods and add their prices on <a href="#prices">Foods</a>.</p>`;
  if (!list.length) return `<p class="muted">No combination fits these limits${tried ? ` (${tried} tried)` : ''}. Lower the protein, raise the cost, or widen the calories.</p>`;
  return `<p class="sub" style="margin-bottom:8px">${list.length} ${list.length === 1 ? 'combination' : 'combinations'}, cheapest protein first. Amounts are your usual portions.</p><div class="pa-ideas-list">${list.map(comboHtml).join('')}</div>`;
}
function combosView() {
  const r = PL.rule, foods = [...IDX.meta.keys()].sort((a, b) => a.localeCompare(b));
  const fld = (id, label, val, unit) => `<div class="gl-f"><label for="${id}">${label}</label><div class="gl-in"><input class="field" id="${id}" inputmode="decimal" value="${esc(val)}" autocomplete="off"><span>${unit}</span></div></div>`;
  return `<div class="titlerow"><h1 class="h1" id="h1" tabindex="-1">Meal combos</h1><a class="btn sm" href="#plan">Month plan</a></div>
  ${plPendingHtml()}
  <p class="lede">Set limits and get combinations of your own foods that fit, using the prices and portions you already have. Save one as a meal, then put it in the plan.</p>
  <datalist id="cb-list">${foods.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>
  <section class="card pad" aria-label="Combo limits" style="margin-top:16px">
    <div class="gl-grid two" id="cb-rules">${fld('cb-pro', 'At least', r.pro, 'g protein')}${fld('cb-cost', 'At most', r.cost, S.currency || 'EUR')}${fld('cb-kmin', 'At least', r.kmin, 'kcal')}${fld('cb-kmax', 'At most', r.kmax, 'kcal')}</div>
    <div class="pl-bar" style="margin-top:14px"><label for="cb-n" class="sub">Foods per meal</label><select class="field" id="cb-n">${[2, 3, 4].map(v => `<option value="${v}"${num(r.n) === v ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <label for="cb-inc" class="sub">Must include</label><input class="field" id="cb-inc" list="cb-list" autocomplete="off" placeholder="Any food" value="${esc(r.inc)}" style="flex:1 1 160px"></div>
  </section>
  <div id="cb-out" style="margin-top:20px">${comboOutHtml()}</div>`;
}
function cbRefresh() {
  const r = PL.rule; r.pro = $('#cb-pro').value; r.cost = $('#cb-cost').value; r.kmin = $('#cb-kmin').value; r.kmax = $('#cb-kmax').value; r.n = $('#cb-n').value; r.inc = $('#cb-inc').value;
  $('#cb-out').innerHTML = comboOutHtml();
}

/* ---------- actions ---------- */
function plAct(a, d) {
  switch (a) {
    case 'pl-month': PL.month = d.n === '0' ? mealToday().slice(0, 7) : plShift(plMonth(), Number(d.n)); render(); return true;
    case 'pl-slot': plOpenSlot(d.date, Number(d.i)); return true;
    case 'pl-remove': { const f = $('#pl-form'); plFill(f.dataset.date, Number(f.dataset.i), null, $('#pl-rep').value); $('#dlg').close(); render(); toast('Removed'); return true; }
    case 'pl-clear': {
      const ym = plMonth();
      if (confirm('Remove every planned meal in this month?')) { for (const dt of Object.keys(S.plan.days)) if (dt.startsWith(ym)) delete S.plan.days[dt]; plSave(); render(); toast('Month cleared'); }
      return true;
    }
    case 'pl-new': case 'pl-combo': {
      const f = $('#pl-form'); PL.pending = { date: f.dataset.date, i: Number(f.dataset.i) };
      $('#dlg').close(); location.hash = a === 'pl-new' ? 'meals' : 'combos'; return true;
    }
    case 'pl-colors-reset': S.plan.colors = {}; plSave(); render(); return true;
    case 'pl-cancel': PL.pending = null; render(); return true;
    case 'pd-copy': plCloseMenu(); PL.dayClip = plDayRow(d.date); toast('Day copied. Right click a day and choose Paste.'); return true;
    case 'pd-paste': plCloseMenu(); if (PL.dayClip) { plSetDay(d.date, PL.dayClip); render(); toast('Day pasted'); } return true;
    case 'pd-next': { plCloseMenu(); const nx = isoAdd(d.date, 1); plSetDay(nx, plDayRow(d.date)); PL.month = nx.slice(0, 7); render(); toast('Copied to ' + dMed(nx)); return true; }
    case 'pd-weekday': case 'pd-empty': {
      plCloseMenu();
      const row = plDayRow(d.date), ym = d.date.slice(0, 7), dow = dObj(d.date).getDay(); let n = 0;
      for (let k = 1; k <= plDays(ym); k++) {
        const dt = plIso(ym, k); if (dt === d.date) continue;
        if (a === 'pd-weekday' ? dObj(dt).getDay() === dow : !(S.plan.days[dt] && S.plan.days[dt].some(Boolean))) { plSetDay(dt, row); n++; }
      }
      render(); toast(`Copied to ${n} ${n === 1 ? 'day' : 'days'}`); return true;
    }
    case 'pd-diary': {
      plCloseMenu();
      const list = plDayRow(d.date).map((x, i) => x && S.meals[x.meal] ? { x, i } : null).filter(Boolean);
      list.forEach(({ x, i }, k) => addToDiary(x.meal, d.date, S.meals[x.meal].slot || plSlotName(i), x.sv, k < list.length - 1));
      if (list.length) toast(`Added ${list.length} ${list.length === 1 ? 'meal' : 'meals'} to ${dMed(d.date)}`);
      return true;
    }
    case 'pd-clear': plCloseMenu(); plSetDay(d.date, []); render(); toast('Day cleared'); return true;
    case 'pm-edit': plCloseMenu(); plOpenSlot(d.date, Number(d.i)); return true;
    case 'pm-copy': plCloseMenu(); PL.clip = plGet(d.date, Number(d.i)); toast('Copied. Right click a slot and choose Paste.'); return true;
    case 'pm-paste': plCloseMenu(); if (PL.clip) { plFill(d.date, Number(d.i), PL.clip, 'once'); render(); } return true;
    case 'pm-weekday': { plCloseMenu(); const x = plGet(d.date, Number(d.i)); if (x) { plFill(d.date, Number(d.i), x, 'weekday'); render(); toast('Repeated every ' + new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(dObj(d.date))); } return true; }
    case 'pm-next': { plCloseMenu(); const x = plGet(d.date, Number(d.i)); if (x) { plFill(isoAdd(d.date, 1), Number(d.i), x, 'once'); PL.month = isoAdd(d.date, 1).slice(0, 7); render(); toast('Copied to the next day'); } return true; }
    case 'pm-day': { plCloseMenu(); const x = plGet(d.date, Number(d.i)); if (x) { for (let i = 0; i < S.plan.slots; i++) if (!plGet(d.date, i)) plFill(d.date, i, x, 'once'); render(); } return true; }
    case 'pm-diary': { plCloseMenu(); const x = plGet(d.date, Number(d.i)); if (x && S.meals[x.meal]) addToDiary(x.meal, d.date, S.meals[x.meal].slot || plSlotName(Number(d.i)), x.sv); return true; }
    case 'pm-builder': { plCloseMenu(); const x = plGet(d.date, Number(d.i)); if (x && S.meals[x.meal]) { loadMeal(x.meal, false); location.hash = 'meals'; } return true; }
    case 'pm-remove': plCloseMenu(); plFill(d.date, Number(d.i), null, 'once'); render(); toast('Removed'); return true;
    case 'cb-save': {
      const r = PL.combos[Number(d.i)]; if (!r) return true;
      const name = plComboName(r.items);
      S.meals[name] = { servings: 1, items: r.items.map(x => ({ name: x.name, qty: x.qty, unit: x.unit })) };
      saveAll(); toast(`Saved as "${name}"`);
      if (PL.pending) { plPlaceSaved(name); return true; }
      const b = $(`[data-act="cb-save"][data-i="${d.i}"]`); if (b) { b.disabled = true; b.textContent = 'Saved'; }
      return true;
    }
  }
  return false;
}
document.addEventListener('change', e => {
  const t = e.target; if (!t) return;
  if (t.id === 'pl-slots') { S.plan.slots = Math.min(PL_MAX_SLOTS, Math.max(1, Number(t.value) || 4)); plSave(); render(); }
  if (t.id === 'cb-n') cbRefresh();
  if (t.id === 'pl-by') { S.plan.by = ['type', 'cost', 'protein'].includes(t.value) ? t.value : 'type'; plSave(); render(); }
  if (t.classList && t.classList.contains('pl-ci')) { S.plan.colors[t.dataset.type] = t.value.toLowerCase(); plSave(); render(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t && t.classList && t.classList.contains('pl-ci')) { // repaint the boxes while the picker is open
    $$('.pl-slot.on').filter(b => b.dataset.type === t.dataset.type).forEach(b => b.setAttribute('style', plPaint(t.value.toLowerCase())));
    return;
  }
});
document.addEventListener('input', e => { if (e.target && e.target.closest && (e.target.closest('#cb-rules') || e.target.id === 'cb-inc')) cbRefresh(); });

/* ---------- slots: pending meal, right click menu, drag and drop ---------- */
const plGet = (date, i) => (S.plan.days[date] || [])[i] || null;
// After a meal is saved from a slot's "Create a new meal", put it in that slot and come back to the plan.
function plPlaceSaved(name) {
  const p = PL.pending; if (!p) return;
  PL.pending = null; plFill(p.date, p.i, { meal: name, sv: 1 }, 'once'); PL.month = p.date.slice(0, 7);
  go('plan'); toast(`${name} is in ${plSlotName(p.i)} on ${dMed(p.date)}`);
}
function plPendingHtml() {
  const p = PL.pending; if (!p) return '';
  return `<div class="notice" role="status">${IC.info}<div>Save a meal and it goes into ${esc(plSlotName(p.i))} on ${esc(dMed(p.date))}. <button type="button" class="btn link" data-act="pl-cancel" style="min-height:0;padding:0">Cancel</button></div></div>`;
}
function plCloseMenu() { const m = $('#plmenu'); if (m) m.remove(); }
function plOpenMenu(slot, x, y) {
  plCloseMenu();
  const date = slot.dataset.date, i = Number(slot.dataset.i), cur = plGet(date, i), ok = cur && S.meals[cur.meal];
  const wk = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(dObj(date));
  const it = (act, label, dis) => `<button type="button" role="menuitem" data-act="${act}" data-date="${date}" data-i="${i}"${dis ? ' disabled' : ''}>${label}</button>`;
  const items = cur ? [
    it('pm-edit', 'Change meal or servings'), it('pm-copy', 'Copy'), it('pm-paste', 'Paste here', !PL.clip), '<hr>',
    it('pm-next', 'Copy to the next day'), it('pm-weekday', `Repeat every ${esc(wk)} this month`), it('pm-day', 'Fill the empty slots of this day with it'), '<hr>',
    it('pm-diary', 'Add to diary on ' + esc(dMed(date)), !ok), it('pm-builder', 'Open in the meal builder', !ok), '<hr>', it('pm-remove', 'Remove')
  ] : [it('pm-edit', 'Choose a meal'), it('pm-paste', 'Paste here', !PL.clip)];
  plShowMenu(items, x, y, `${plSlotName(i)}, ${dMed(date)}`);
}
function plShowMenu(items, x, y, label) {
  const m = document.createElement('div');
  m.id = 'plmenu'; m.className = 'plmenu'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', label);
  m.innerHTML = items.join('');
  document.body.appendChild(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
  const first = m.querySelector('button:not([disabled])'); if (first) first.focus();
}
// The menu for a whole day: copy, paste, spread it over the month, add it to the diary, clear it.
const plDayRow = date => (S.plan.days[date] || []).slice(0, S.plan.slots).map(x => x ? { ...x } : null);
function plSetDay(date, row) {
  const r = row.map(x => x ? { meal: x.meal, sv: x.sv } : null);
  if (r.some(Boolean)) S.plan.days[date] = r; else delete S.plan.days[date];
  plSave();
}
function plOpenDayMenu(day, x, y) {
  plCloseMenu();
  const date = day.dataset.date, has = plDayRow(date).some(Boolean), clip = PL.dayClip && PL.dayClip.some(Boolean);
  const wk = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(dObj(date));
  const it = (act, label, dis) => `<button type="button" role="menuitem" data-act="${act}" data-date="${date}"${dis ? ' disabled' : ''}>${label}</button>`;
  plShowMenu([
    it('pd-copy', 'Copy this day', !has), it('pd-paste', 'Paste a copied day here', !clip), '<hr>',
    it('pd-next', 'Copy to the next day', !has), it('pd-weekday', `Repeat every ${esc(wk)} this month`, !has), it('pd-empty', 'Copy to every empty day this month', !has), '<hr>',
    it('pd-diary', 'Add the whole day to the diary', !has), '<hr>', it('pd-clear', 'Clear this day', !has)
  ], x, y, dFmt(date, { weekday: 'long', day: 'numeric', month: 'long' }));
}
document.addEventListener('contextmenu', e => {
  const slot = e.target.closest && e.target.closest('.pl-slot'), day = e.target.closest && e.target.closest('.pl-day[data-date]');
  if (!slot && !day) { plCloseMenu(); return; }
  e.preventDefault();
  const el = slot || day, r = el.getBoundingClientRect(), x = e.clientX || r.left, y = e.clientY || r.bottom;
  if (slot) plOpenMenu(slot, x, y); else plOpenDayMenu(day, x, y);
});
document.addEventListener('click', e => { if (!e.target.closest('#plmenu')) plCloseMenu(); }, true);
document.addEventListener('keydown', e => {
  const m = $('#plmenu'); if (!m) return;
  if (e.key === 'Escape') { plCloseMenu(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const b = [...m.querySelectorAll('button:not([disabled])')], i = b.indexOf(document.activeElement);
    b[(i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length].focus();
  }
});
window.addEventListener('scroll', plCloseMenu, true);
// A long press opens the same menu on a touch screen.
let _plLp = 0;
document.addEventListener('touchstart', e => {
  const slot = e.target.closest && e.target.closest('.pl-slot'); if (!slot || e.touches.length !== 1) return;
  const t = e.touches[0]; clearTimeout(_plLp);
  _plLp = setTimeout(() => { plOpenMenu(slot, t.clientX, t.clientY); slot.dataset.lp = '1'; }, 550);
}, { passive: true });
['touchend', 'touchmove', 'touchcancel'].forEach(n => document.addEventListener(n, () => clearTimeout(_plLp), { passive: true }));
document.addEventListener('click', e => {
  const slot = e.target.closest && e.target.closest('.pl-slot'); if (slot && slot.dataset.lp) { delete slot.dataset.lp; e.stopImmediatePropagation(); e.preventDefault(); }
}, true);

// Drag a planned meal onto another slot to move it. Hold Alt or Ctrl to copy. Dropping on a filled slot swaps the two.
let _plDrag = null;
document.addEventListener('dragstart', e => {
  const s = e.target.closest && e.target.closest('.pl-slot'); if (!s || !plGet(s.dataset.date, Number(s.dataset.i))) return;
  _plDrag = { date: s.dataset.date, i: Number(s.dataset.i) }; plCloseMenu();
  e.dataTransfer.effectAllowed = 'copyMove'; e.dataTransfer.setData('text/plain', 'meal plan slot'); s.classList.add('dragging');
});
document.addEventListener('dragend', () => { _plDrag = null; $$('.pl-slot.dragging,.pl-slot.drop').forEach(x => x.classList.remove('dragging', 'drop')); });
document.addEventListener('dragover', e => {
  const s = _plDrag && e.target.closest && e.target.closest('.pl-slot'); if (!s) return;
  e.preventDefault(); e.dataTransfer.dropEffect = e.altKey || e.ctrlKey ? 'copy' : 'move';
  $$('.pl-slot.drop').forEach(x => { if (x !== s) x.classList.remove('drop'); }); s.classList.add('drop');
});
document.addEventListener('drop', e => {
  const s = _plDrag && e.target.closest && e.target.closest('.pl-slot'); if (!s) return;
  e.preventDefault();
  const from = _plDrag, to = { date: s.dataset.date, i: Number(s.dataset.i) }; _plDrag = null;
  if (from.date === to.date && from.i === to.i) { render(); return; }
  const a = plGet(from.date, from.i), b = plGet(to.date, to.i);
  if (!a) return;
  if (e.altKey || e.ctrlKey) plFill(to.date, to.i, a, 'once');
  else { plFill(to.date, to.i, a, 'once'); plFill(from.date, from.i, b, 'once'); }
  render(); toast(e.altKey || e.ctrlKey ? 'Copied' : b ? 'Swapped' : 'Moved');
});
