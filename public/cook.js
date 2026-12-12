'use strict';
/* ---------- Raw to cooked: a table of ingredients, macros from your foods, and meal prep spread over the next days ---------- */
const COOK = {
  rows: [{ name: '', raw: '', cooked: '' }], total: '', portions: '1', plate: '',
  mname: '', saved: '', start: '', group: 'Lunch', perDay: '1', toPlan: true, toDiary: false
};
const cookG = v => new Intl.NumberFormat(undefined, { maximumFractionDigits: v < 10 ? 1 : 0 }).format(v);
const cookDay = (iso, n) => { const d = dObj(iso); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const cookStart = () => /^\d{4}-\d{2}-\d{2}$/.test(COOK.start) ? COOK.start : cookDay(mealToday(), 1);
const cookLink = name => { const n = canon(String(name || '').trim()); return n && IDX.meta.has(n) ? n : ''; };

function cookCalc() {
  const rows = COOK.rows.map(r => ({ name: r.name, n: cookLink(r.name), raw: num(r.raw), cooked: num(r.cooked) }));
  const used = rows.filter(r => r.raw > 0);
  const raw = used.reduce((s, r) => s + r.raw, 0);
  let cooked = num(COOK.total);
  if (!(cooked > 0) && used.length && used.every(r => r.cooked > 0)) cooked = used.reduce((s, r) => s + r.cooked, 0);
  const N = Math.max(1, Math.round(num(COOK.portions)) || 1);
  const linked = used.filter(r => r.n);
  const meal = { servings: N, slot: MEAL_SLOTS.includes(COOK.group) ? COOK.group : '', items: linked.map(r => ({ name: r.n, qty: r2(r.raw), unit: 'g' })) };
  const st = linked.length ? mealStats(meal, mealToday()) : null;
  return { rows, used, raw, cooked, N, linked, meal, st, f: raw > 0 && cooked > 0 ? cooked / raw : 0 };
}

function cookRowInfo(r) {
  if (!r.name.trim() && !(r.raw > 0)) return '';
  if (!r.n) return r.name.trim() ? 'Not in your foods yet, so no macros. <a href="#add">Add the food</a> or pick one from the list.' : 'Choose a food from the list to get its macros.';
  const o = r.raw > 0 ? perUnit(r.n, 'g') : null;
  const bits = [];
  if (!(r.raw > 0)) return 'Enter the raw weight.';
  if (o) bits.push(`${n0(o.k * r.raw)} kcal`, `${nf1.format(o.p * r.raw)} g protein`, `${nf1.format(o.c * r.raw)} g carbs`, `${nf1.format(o.f * r.raw)} g fat`);
  else bits.push('No nutrition per gram for this food');
  if (r.cooked > 0) bits.push(`cooks to ${cookG(r.cooked)} g (x${(r.cooked / r.raw).toFixed(2)})`);
  return bits.join(', ');
}

function cookOutHtml(c) {
  if (!(c.raw > 0)) return '<p class="muted">Add an ingredient with its raw weight. Each food you pick from your list brings its macros.</p>';
  const N = c.N, st = c.st, per = c.cooked > 0 ? c.cooked / N : 0, rawPer = c.raw / N;
  const cell = (l, v, s) => `<div class="ck-stat"><span class="sub">${l}</span><b>${v}</b>${s ? `<span class="sub">${s}</span>` : ''}</div>`;
  const stats = `<div class="ck-stats">${cell('Raw total', `${cookG(c.raw)} g`)}${cell('Cooked total', c.cooked > 0 ? `${cookG(c.cooked)} g` : 'Not set')}${cell('Weight change', c.f > 0 ? `x${c.f.toFixed(2)}` : 'Not set', c.f > 0 ? (c.f >= 1 ? `+${Math.round((c.f - 1) * 100)}%` : `${Math.round((c.f - 1) * 100)}%`) : '')}${cell('Portions', String(N))}</div>`;
  let plate = '';
  if (per > 0) {
    plate = `<section class="card pad ck-plate" role="status" aria-label="One portion"><p class="sub" style="margin:0">One portion is ${cookG(rawPer)} g raw</p>
      <p class="ck-big">${cookG(per)} g cooked</p>
      <ol class="ck-steps"><li>Put your empty plate on the scale and press tare, so it reads 0 g.</li><li>Spoon on cooked food until the scale reads <b>${cookG(per)} g</b>.</li><li>Log <b>${cookG(rawPer)} g</b> raw, or the saved meal as 1 portion.</li></ol></section>`;
  } else plate = '<p class="muted" style="margin-top:12px">Enter the cooked weight of the whole batch to see how much goes on the plate.</p>';
  let macros = '';
  if (st) {
    const bits = [['Calories', `${n0(st.k / N)} kcal`], ['Protein', `${nf1.format(st.p / N)} g`], ['Carbs', `${nf1.format(st.c / N)} g`], ['Fat', `${nf1.format(st.f / N)} g`], ['Cost', st.noPrice ? 'No price' : money(st.cost / N)]];
    macros = `<section class="card pad" style="margin-top:16px" aria-label="Per portion"><h2 class="ck-h">Per portion</h2><div class="ck-stats">${bits.map(([l, v]) => cell(l, v)).join('')}</div><div class="mb">${macroBarHtml({ p: st.p, c: st.c, f: st.f })}</div>
      ${c.linked.length < c.used.length ? `<p class="sub" style="margin-top:8px">Macros cover ${c.linked.length} of ${c.used.length} ingredients. The rest are not in your foods.</p>` : ''}
      ${st.noNut ? '<p class="sub" style="margin-top:8px">Some foods have no nutrition per gram yet.</p>' : ''}</section>`;
  }
  return stats + plate + macros;
}

function cookPlateOut(c) {
  if (!(num(COOK.plate) > 0)) return '';
  if (!(c.f > 0)) return 'Enter the batch weights above first.';
  const g = num(COOK.plate), raw = g / c.f, bits = [`That is <b>${cookG(raw)} g</b> raw. Log that amount.`];
  if (c.st) { const k = g / c.cooked; bits.push(`About ${n0(c.st.k * k)} kcal, ${nf1.format(c.st.p * k)} g protein, ${nf1.format(c.st.c * k)} g carbs, ${nf1.format(c.st.f * k)} g fat.`); }
  bits.push(`${Math.round(g / (c.cooked / c.N) * 100)}% of one portion.`);
  return bits.join(' ');
}

// The days the portions fall on: [{ date, n }]
function cookSpread(c) {
  const per = Math.max(1, Math.round(num(COOK.perDay)) || 1), out = []; let left = c.N, i = 0;
  while (left > 0 && i < 400) { const n = Math.min(per, left); out.push({ date: cookDay(cookStart(), i), n }); left -= n; i++; }
  return out;
}
const cookSlot = () => Math.max(0, Math.min(MEAL_SLOTS.indexOf(COOK.group), S.plan.slots - 1));
function cookPrevHtml(c) {
  const days = cookSpread(c), a = days[0], z = days[days.length - 1];
  const taken = COOK.toPlan ? days.filter(d => ((S.plan.days[d.date] || [])[cookSlot()] || null) && (S.plan.days[d.date][cookSlot()].meal !== COOK.saved)).length : 0;
  const per = Math.max(1, Math.round(num(COOK.perDay)) || 1);
  return `${c.N} ${c.N === 1 ? 'portion' : 'portions'}, ${per === 1 ? 'one a day' : `${per} a day`}${days.length > 1 ? ` from ${dMed(a.date)} to ${dMed(z.date)}` : ` on ${dMed(a.date)}`}.${COOK.toPlan ? ` In the plan they go into ${plSlotName(cookSlot())}${taken ? `, replacing ${taken} ${taken === 1 ? 'meal' : 'meals'} already there` : ''}.` : ''}`;
}

function cookRowHtml(r, i, n) {
  return `<div class="ck-row" data-i="${i}">
    <input class="field" data-ck="name" list="ck-list" aria-label="Ingredient ${i + 1}" placeholder="Food" autocomplete="off" value="${esc(r.name)}">
    <input class="field" data-ck="raw" inputmode="decimal" aria-label="Raw grams, ingredient ${i + 1}" placeholder="Raw g" autocomplete="off" value="${esc(r.raw)}">
    <input class="field" data-ck="cooked" inputmode="decimal" aria-label="Cooked grams, ingredient ${i + 1}" placeholder="Cooked g" autocomplete="off" value="${esc(r.cooked)}">
    <button type="button" class="btn sm ck-x" data-ck-act="del" data-i="${i}" aria-label="Remove ingredient ${i + 1}"${n < 2 ? ' disabled' : ''}>Remove</button>
    <div class="ck-info sub" id="ck-info-${i}"></div></div>`;
}
function cookView() {
  const c = cookCalc(), foods = [...IDX.meta.keys()].sort((a, b) => a.localeCompare(b));
  const fld = (id, label, val, extra) => `<div class="ck-f"><label for="${id}">${label}</label><input class="field" id="${id}" inputmode="decimal" autocomplete="off" value="${esc(val)}" ${extra || ''}></div>`;
  return `<div class="titlerow"><h1 class="h1" id="h1" tabindex="-1">Raw to cooked</h1><a class="btn sm" href="#more">More</a></div>
  <p class="lede">Rice, pasta and meat change weight when cooked. List what went into the pot, weigh the batch before and after, and see how much cooked food equals one portion, with its macros.</p>
  <div id="ck-root">
  <datalist id="ck-list">${foods.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>
  <section class="card pad" aria-label="Ingredients" style="margin-top:16px">
    <h2 class="ck-h">Ingredients</h2>
    <div class="ck-row ck-head" aria-hidden="true"><span>Food</span><span>Raw (g)</span><span>Cooked (g)</span><span></span></div>
    <div id="ck-rows">${COOK.rows.map((r, i) => cookRowHtml(r, i, COOK.rows.length)).join('')}</div>
    <button type="button" class="btn sm" data-ck-act="add" style="margin-top:8px">Add ingredient</button>
    <div class="ck-set">
      ${fld('ck-total', 'Cooked weight of the batch (g)', COOK.total, 'placeholder="Whole pot, food only"')}
      ${fld('ck-portions', 'Portions', COOK.portions, '')}
    </div>
    <details style="margin-top:14px"><summary class="sub" style="cursor:pointer">How to weigh the batch</summary>
      <ol class="ck-steps"><li>Put the empty pot on the scale and press tare. Add each ingredient and note its weight.</li><li>Cook it. Count oil and sauce as ingredients too.</li><li>Weigh the pot again and subtract the empty pot. That is the cooked weight. Type it into the batch field, or into each row if you cooked them apart.</li></ol></details>
    ${foods.length ? '' : '<p class="sub" style="margin-top:10px">Your foods list is empty. <a href="#add">Add a food</a> to get macros for each ingredient.</p>'}
  </section>
  <div id="ck-out">${cookOutHtml(c)}</div>
  <section class="card pad" style="margin-top:16px" aria-label="Plate to raw weight"><h2 class="ck-h">Already plated it?</h2>
    <div class="ck-set">${fld('ck-plate', 'Cooked weight on the plate (g)', COOK.plate, '')}</div>
    <p id="ck-plate-out" class="ck-out" aria-live="polite">${cookPlateOut(c)}</p></section>
  <section class="card pad" style="margin-top:16px" aria-label="Meal prep"><h2 class="ck-h">Meal prep</h2>
    <p class="sub" style="margin:0 0 12px">Save the batch as a meal, then spread its portions over the next days in the month plan, the diary, or both.</p>
    <div class="ck-set">
      <div class="ck-f ck-wide"><label for="ck-mname">Meal name</label><input class="field" id="ck-mname" autocomplete="off" placeholder="Chicken and rice" value="${esc(COOK.mname)}"></div>
      <div class="ck-f"><label for="ck-start">First day</label><input class="field" type="date" id="ck-start" value="${esc(cookStart())}"></div>
      <div class="ck-f"><label for="ck-group">Meal</label><select class="field" id="ck-group">${MEAL_SLOTS.map(g => `<option${g === COOK.group ? ' selected' : ''}>${g}</option>`).join('')}</select></div>
      <div class="ck-f"><label for="ck-perday">Portions a day</label><select class="field" id="ck-perday">${[1, 2, 3, 4].map(v => `<option value="${v}"${num(COOK.perDay) === v ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
    </div>
    <div class="ck-checks"><label><input type="checkbox" id="ck-toplan"${COOK.toPlan ? ' checked' : ''}> Put them in the month plan</label><label><input type="checkbox" id="ck-todiary"${COOK.toDiary ? ' checked' : ''}> Add them to the diary</label></div>
    <p id="ck-prev" class="ck-out">${cookPrevHtml(c)}</p>
    <div class="ck-btns"><button type="button" class="btn primary" data-ck-act="spread">Spread portions</button><button type="button" class="btn" data-ck-act="save">Save as meal</button><button type="button" class="btn" data-ck-act="eat">Add a portion to the diary</button></div>
    <div id="ck-msg" class="ck-out" role="status" aria-live="polite"></div>
    <p class="sub" style="margin-top:10px">A later Cronometer export that covers a diary day replaces the lines added here.</p>
  </section>
  </div>`;
}

function cookSync() {
  const root = $('#ck-root'); if (!root) return;
  COOK.rows = [...root.querySelectorAll('.ck-row[data-i]')].map(r => ({ name: $('[data-ck=name]', r).value, raw: $('[data-ck=raw]', r).value, cooked: $('[data-ck=cooked]', r).value }));
  const v = (id, k) => { const el = $('#' + id); if (el) COOK[k] = el.value; };
  v('ck-total', 'total'); v('ck-portions', 'portions'); v('ck-plate', 'plate'); v('ck-mname', 'mname'); v('ck-start', 'start'); v('ck-group', 'group'); v('ck-perday', 'perDay');
  if ($('#ck-toplan')) COOK.toPlan = $('#ck-toplan').checked;
  if ($('#ck-todiary')) COOK.toDiary = $('#ck-todiary').checked;
}
function cookRefresh() {
  const c = cookCalc();
  c.rows.forEach((r, i) => { const el = $('#ck-info-' + i); if (el) el.innerHTML = cookRowInfo(r); });
  if ($('#ck-out')) $('#ck-out').innerHTML = cookOutHtml(c);
  if ($('#ck-plate-out')) $('#ck-plate-out').innerHTML = cookPlateOut(c);
  if ($('#ck-prev')) $('#ck-prev').innerHTML = cookPrevHtml(c);
}
// Called by render() after the view is drawn.
function cookInit() { cookRefresh(); }

function cookMsg(html, bad) { const m = $('#ck-msg'); if (m) { m.innerHTML = html; m.style.color = bad ? 'var(--offer-ink)' : ''; } }
function cookSave() {
  cookSync();
  const c = cookCalc(), name = COOK.mname.trim().replace(/\s+/g, ' ');
  if (!name) { cookMsg('Give the meal a name.', true); return ''; }
  if (!c.used.length) { cookMsg('Add at least one ingredient with a raw weight.', true); return ''; }
  const bad = c.used.find(r => !r.n);
  if (bad) { cookMsg(`${bad.name.trim() ? `"${esc(bad.name.trim())}" is not in your foods` : 'An ingredient has no food'}. Choose one from the list, or <a href="#add">add the food</a>.`, true); return ''; }
  if (S.meals[name] && name !== COOK.saved) { cookMsg('A meal with this name already exists. Choose another name.', true); return ''; }
  S.meals[name] = c.meal; COOK.saved = name; saveAll();
  return name;
}
function cookDo(act) {
  if (act === 'add') { cookSync(); COOK.rows.push({ name: '', raw: '', cooked: '' }); render(); const r = [...document.querySelectorAll('.ck-row[data-i] [data-ck=name]')].pop(); if (r) r.focus(); return; }
  if (act === 'del') return;
  const name = cookSave(); if (!name) return;
  if (act === 'save') { cookMsg(`Saved as "${esc(name)}", ${cookCalc().N} ${cookCalc().N === 1 ? 'portion' : 'portions'}. Find it under <a href="#meals">Meals</a>.`); toast('Meal saved'); return; }
  if (act === 'eat') { openDiary(name); return; }
  if (act === 'spread') {
    if (!COOK.toPlan && !COOK.toDiary) { cookMsg('Choose the month plan, the diary, or both.', true); return; }
    const c = cookCalc(), days = cookSpread(c), slot = cookSlot();
    if (COOK.toPlan) {
      for (const d of days) { const row = S.plan.days[d.date] || (S.plan.days[d.date] = []); while (row.length <= slot) row.push(null); row[slot] = { meal: name, sv: Math.min(100, d.n) }; }
      plSave(); PL.month = days[0].date.slice(0, 7);
    }
    if (COOK.toDiary) { for (const d of days) addToDiary(name, d.date, COOK.group, d.n, true, true); S.day = days[0].date; }
    saveAll();
    const links = [COOK.toPlan ? '<a href="#plan">Open the month plan</a>' : '', COOK.toDiary ? '<a href="#day">Open the diary</a>' : ''].filter(Boolean).join(' ');
    cookMsg(`${esc(name)}: ${esc(cookPrevHtml(c))} ${links}`);
    toast(`${c.N} ${c.N === 1 ? 'portion' : 'portions'} spread over ${days.length} ${days.length === 1 ? 'day' : 'days'}`);
  }
}

document.addEventListener('input', e => {
  const t = e.target; if (!t || !t.closest || !t.closest('#ck-root') || t.type === 'checkbox') return;
  cookSync();
  if (t.dataset && t.dataset.ck === 'cooked') {
    const used = COOK.rows.filter(r => num(r.raw) > 0);
    if (used.length > 1 && used.every(r => num(r.cooked) > 0)) { COOK.total = String(r2(used.reduce((s, r) => s + num(r.cooked), 0))); $('#ck-total').value = COOK.total; }
  }
  cookRefresh();
});
document.addEventListener('change', e => {
  const t = e.target; if (!t || !t.closest || !t.closest('#ck-root')) return;
  if (t.type === 'checkbox' || t.tagName === 'SELECT' || t.type === 'date') { cookSync(); cookRefresh(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ck-act]'); if (!b || !b.closest('#ck-root')) return;
  if (b.dataset.ckAct === 'del') { cookSync(); COOK.rows.splice(Number(b.dataset.i), 1); if (!COOK.rows.length) COOK.rows.push({ name: '', raw: '', cooked: '' }); render(); return; }
  cookDo(b.dataset.ckAct);
});
