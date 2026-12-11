'use strict';
/* ---------- Raw to cooked weight calculator ---------- */
const COOK = { raw: '', cooked: '', portion: '100' };
const cookG = v => new Intl.NumberFormat(undefined, { maximumFractionDigits: v < 10 ? 1 : 0 }).format(v);

function cookOutHtml() {
  const raw = num(COOK.raw), cooked = num(COOK.cooked), portion = num(COOK.portion);
  if (raw <= 0 || cooked <= 0) return '<p class="muted">Enter both weights to see how much cooked food to put on your plate.</p>';
  const f = cooked / raw, pct = Math.round((f - 1) * 100);
  const change = pct === 0 ? 'no change in weight' : pct > 0 ? `it gained ${Math.abs(pct)}% (it soaked up water)` : `it lost ${Math.abs(pct)}% (water cooked off)`;
  let plate = '';
  if (portion > 0) {
    const target = portion * f;
    plate = `<div class="card pad" style="margin-top:16px" role="status"><p class="sub" style="margin:0">To eat ${cookG(portion)} g raw</p>
      <p style="font-size:32px;font-weight:700;margin:4px 0 12px">${cookG(target)} g cooked</p>
      <ol style="margin:0;padding-left:20px;line-height:1.6">
        <li>Put your empty plate on the scale and press tare, so it reads 0 g.</li>
        <li>Spoon on cooked food until the scale reads <b>${cookG(target)} g</b>.</li>
        <li>Log <b>${cookG(portion)} g</b> of the raw food in your diary.</li>
      </ol></div>`;
  }
  return `<p style="margin-top:16px">Cooking changed the weight by a factor of <b>${f.toFixed(2)}</b>: ${change}. Every 100 g raw becomes <b>${cookG(100 * f)} g</b> cooked.</p>
  ${plate}
  <section class="card pad" style="margin-top:16px" aria-label="Plate to raw weight"><label class="sub" for="ck-plate" style="display:block;margin-bottom:6px">Already plated it? Cooked weight on your plate</label>
    <div class="gl-in"><input class="field" id="ck-plate" inputmode="decimal" autocomplete="off" placeholder="e.g. 250" style="max-width:160px"><span>g cooked</span></div>
    <p id="ck-plate-out" style="margin:10px 0 0" aria-live="polite"></p></section>`;
}
function cookView() {
  const fld = (id, label, val, hint) => `<div class="gl-f"><label for="${id}">${label}</label><div class="gl-in"><input class="field" id="${id}" inputmode="decimal" value="${esc(val)}" autocomplete="off"><span>g</span></div>${hint ? `<small class="muted">${hint}</small>` : ''}</div>`;
  return `<div class="titlerow"><h1 class="h1" id="h1" tabindex="-1">Raw to cooked</h1><a class="btn sm" href="#more">More</a></div>
  <p class="lede">Rice, pasta, meat and vegetables change weight when you cook them. Weigh the whole batch before and after cooking, and this shows how much cooked food equals the raw amount you log.</p>
  <section class="card pad" aria-label="Weights" style="margin-top:16px"><div class="gl-grid" id="ck-in">
    ${fld('ck-raw', 'Raw weight of the batch', COOK.raw, 'Before cooking, food only')}
    ${fld('ck-cooked', 'Cooked weight of the batch', COOK.cooked, 'After cooking, food only')}
    ${fld('ck-portion', 'Portion you want (raw)', COOK.portion, 'What you log in the diary')}
  </div>
  <details style="margin-top:14px"><summary class="sub" style="cursor:pointer">How to weigh the batch</summary>
    <ol style="margin:8px 0 0;padding-left:20px;line-height:1.6">
      <li>Put the empty pot on the scale and press tare. Add the raw food and note the weight.</li>
      <li>Cook it. Do not add oil or sauce you do not want to count.</li>
      <li>Put the pot back on the scale. Take the weight of the empty pot away. That is the cooked weight.</li>
    </ol></details></section>
  <div id="ck-out">${cookOutHtml()}</div>`;
}
function cookPlate() {
  const el = $('#ck-plate-out'), p = $('#ck-plate'); if (!el || !p) return;
  const raw = num(COOK.raw), cooked = num(COOK.cooked), g = num(p.value);
  el.innerHTML = g > 0 && raw > 0 && cooked > 0 ? `That is <b>${cookG(g * raw / cooked)} g</b> raw. Log that amount.` : '';
}
document.addEventListener('input', e => {
  const t = e.target; if (!t || !t.id) return;
  if (t.id === 'ck-plate') { cookPlate(); return; }
  if (!/^ck-(raw|cooked|portion)$/.test(t.id)) return;
  COOK[t.id.slice(3)] = t.value;
  const keep = $('#ck-plate') ? $('#ck-plate').value : '';
  $('#ck-out').innerHTML = cookOutHtml();
  if ($('#ck-plate')) { $('#ck-plate').value = keep; cookPlate(); }
});
