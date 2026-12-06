#!/usr/bin/env node
// Downloads Cronometer exports with your own signed-in browser profile.
// Your password is never stored or passed on a command line: you sign in once in a real
// browser window and the session is kept in a local profile folder.
// Personal use only. Cronometer has no public API, and this drives the website like you would.

import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const HOME = os.homedir();
const args = process.argv.slice(2);
const cmd = args[0] && !args[0].startsWith('-') ? args[0] : 'help';
const flag = (name, def) => { const i = args.indexOf(`--${name}`); return i < 0 ? def : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };

const PROFILE = path.resolve(String(flag('profile', path.join(HOME, '.mealcost-cronometer'))));
const OUT = path.resolve(String(flag('out', path.join(HOME, 'Downloads', 'cronometer'))));
const BASE = String(flag('url', 'https://cronometer.com'));
const today = new Date().toISOString().slice(0, 10);

const log = (...m) => console.log(new Date().toTimeString().slice(0, 8), ...m);

async function open(headless) {
  fs.mkdirSync(PROFILE, { recursive: true });
  const opts = { headless, acceptDownloads: true, viewport: { width: 1400, height: 900 }, ignoreDefaultArgs: ['--enable-automation'], args: ['--disable-blink-features=AutomationControlled'] };
  const channel = flag('channel', process.env.CRONO_CHANNEL); // e.g. --channel chrome uses your installed Chrome
  if (channel && channel !== true) opts.channel = channel;
  if (process.env.CRONO_CHROME_PATH) opts.executablePath = process.env.CRONO_CHROME_PATH;
  return chromium.launchPersistentContext(PROFILE, opts);
}

async function snapshot(page, name) {
  fs.mkdirSync(OUT, { recursive: true });
  const png = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: png, fullPage: true }).catch(() => {});
  return png;
}

// Signed-out visitors see a login form, so the presence of a password field is the signal.
async function signedOut(page) {
  return (await page.locator('input[type="password"]').count()) > 0;
}

async function login() {
  const ctx = await open(false);
  const page = ctx.pages()[0] || await ctx.newPage();
  let closed = false;
  ctx.on('close', () => { closed = true; });
  await page.goto(`${BASE}/login/`).catch(() => {});
  log('Sign in in the browser window. This closes by itself once you are signed in.');
  const deadline = Date.now() + 10 * 60 * 1000;
  let seenForm = false, okTicks = 0;
  while (!closed && Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 1000));
    let hasForm = true;
    try {
      const pages = ctx.pages();
      const p = pages[pages.length - 1] || page;
      hasForm = (await p.locator('input[type="password"]').count()) > 0 || /\/login/.test(p.url());
    } catch { continue; }
    if (hasForm) { seenForm = true; okTicks = 0; } else if (++okTicks >= 4) break; // four quiet seconds without a login form
  }
  if (closed) { log('Window closed before sign-in finished. If you were signed in, run: node sync.mjs run --headed'); return; }
  if (okTicks < 4) { log('Timed out waiting for sign-in.'); await ctx.close(); process.exit(1); }
  await new Promise(r => setTimeout(r, 2500)); // let cookies settle
  await ctx.close();
  log('Signed in. Session saved in', PROFILE, '\nNext: node sync.mjs run --headed');
}

// Clicks an export control and returns the downloaded file path.
async function exportFrom(page, label, outName, steps) {
  fs.mkdirSync(OUT, { recursive: true });
  const target = path.join(OUT, outName);
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 45000 }),
    (async () => { for (const s of steps) await s(); })()
  ]);
  await download.saveAs(target);
  log(`${label}: saved ${target}`);
  return target;
}

const clickByText = (page, re, role = 'button') => async () => {
  const el = page.getByRole(role, { name: re }).first();
  if (!(await el.count())) { // fall back to any visible element with that text
    await page.getByText(re).first().click({ timeout: 15000 });
  } else await el.click({ timeout: 15000 });
};

const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'recipe';
const LIST_URL = () => `${BASE}/#custom-recipes`;

// The recipes page is a list of names. Each one opens a recipe, whose "..." menu has "Export to CSV File...".
async function recipeNames(page) {
  await page.goto(LIST_URL(), { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  if (await signedOut(page)) throw new Error('NOT_SIGNED_IN');
  await page.getByText(/create recipe/i).first().waitFor({ timeout: 20000 });
  // Names are the plain text rows under the search box and sort control.
  return page.evaluate(() => {
    const sort = [...document.querySelectorAll('select, [role=combobox], div, span')].find(e => /^sorted by/i.test((e.innerText || '').trim()) && e.children.length < 3);
    const top = sort ? sort.getBoundingClientRect().bottom : 0;
    const skip = /^(create recipe|import recipe|search your recipes\.{0,3}|sorted by.*)$/i;
    const seen = new Set(), out = [];
    for (const e of document.querySelectorAll('body *')) {
      if (e.children.length) continue;
      const t = (e.innerText || '').trim();
      const r = e.getBoundingClientRect();
      if (!t || t.length > 120 || skip.test(t) || r.width === 0 || r.top < top - 1 || seen.has(t)) continue;
      seen.add(t); out.push(t);
    }
    return out;
  });
}

async function toList(page) {
  await page.goto('about:blank');
  await page.goto(LIST_URL(), { waitUntil: 'domcontentloaded' });
  await page.getByText(/create recipe/i).first().waitFor({ timeout: 20000 });
}

async function exportOneRecipe(page, name) {
  await toList(page);
  await page.getByText(name, { exact: true }).first().click({ timeout: 15000 });
  const idText = await page.getByText(/Recipe #\d+/).first().innerText({ timeout: 15000 });
  const id = (idText.match(/#(\d+)/) || [])[1] || slug(name);
  // The three dots sit next to ADD TO DIARY.
  const dots = page.getByRole('button', { name: /more|options|menu|actions|\.\.\.|\u2022/i }).first();
  if (await dots.count()) await dots.click({ timeout: 10000 });
  else await page.locator('xpath=//*[normalize-space(.)="ADD TO DIARY"]/following::button[1]').first().click({ timeout: 10000 });
  const file = await exportFrom(page, name, `recipe-${id}-${slug(name)}.csv`, [
    async () => { await page.getByText(/export to csv file/i).first().click({ timeout: 10000 }); }
  ]);
  const mf = path.join(OUT, 'recipes-index.json');
  let idx = {}; try { idx = JSON.parse(fs.readFileSync(mf, 'utf8')); } catch {}
  idx[path.basename(file)] = name;
  fs.writeFileSync(mf, JSON.stringify(idx, null, 1));
  return file;
}

async function exportRecipes(page) {
  const only = flag('recipe', null);
  let names = await recipeNames(page);
  if (!names.length) throw new Error('No recipes found on the page');
  if (typeof only === 'string') names = names.filter(n => n.toLowerCase().includes(only.toLowerCase()));
  const limit = Number(flag('limit', 0)); if (limit > 0) names = names.slice(0, limit);
  log(`Found ${names.length} recipes`);
  let failed = 0;
  for (const n of names) {
    try { await exportOneRecipe(page, n); }
    catch (e) { failed++; log(`  ${n}: failed (${e.message.split('\n')[0]})`); await snapshot(page, `error-${slug(n)}`); }
  }
  if (failed === names.length) throw new Error('Every recipe export failed');
  if (failed) log(`${failed} of ${names.length} recipes failed`);
}

async function exportServings(page, days) {
  // Best effort: Account > Export Data. Menu labels may differ, so run `explore` if this fails.
  await page.goto(`${BASE}/#account`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  if (await signedOut(page)) throw new Error('NOT_SIGNED_IN');
  await clickByText(page, /export data/i, 'link')().catch(() => clickByText(page, /export data/i)());
  return exportFrom(page, 'Food & recipe entries', `servings-${today}.csv`, [clickByText(page, /export/i)]);
}

async function run() {
  const headed = flag('headed', false) === true;
  const ctx = await open(!headed);
  const page = ctx.pages()[0] || await ctx.newPage();
  const failures = [];
  const steps = [['recipes', exportRecipes]];
  if (flag('servings', false) === true) steps.push(['servings', p => exportServings(p, Number(flag('days', 30)))]);
  for (const [name, fn] of steps) {
    try { await fn(page); }
    catch (e) {
      if (e.message === 'NOT_SIGNED_IN') { log('Not signed in. Run: node sync.mjs login'); await ctx.close(); process.exit(2); }
      const png = await snapshot(page, `error-${name}`);
      log(`${name} failed: ${e.message.split('\n')[0]}. Screenshot: ${png}`);
      failures.push(name);
    }
  }
  await ctx.close();
  if (!failures.includes('recipes')) { try { buildRecipes(); } catch (e) { log('Could not build the recipes file:', e.message); failures.push('build'); } }
  process.exit(failures.length ? 1 : 0);
}

// Lists the buttons and links on a page, to fix the export steps if Cronometer changes its layout.
async function explore() {
  const target = String(flag('page', '#custom-recipes'));
  const ctx = await open(flag('headed', false) !== true ? true : false);
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(`${BASE}/${target.startsWith('#') ? target : '#' + target}`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  if (await signedOut(page)) { log('Not signed in. Run: node sync.mjs login'); await ctx.close(); process.exit(2); }
  const items = await page.evaluate(() => [...document.querySelectorAll('button, a, [role=button], [role=menuitem], select')]
    .map(e => ({ tag: e.tagName.toLowerCase(), text: (e.innerText || e.value || e.getAttribute('aria-label') || '').trim().slice(0, 60) }))
    .filter(x => x.text));
  console.log(JSON.stringify(items, null, 1));
  const png = await snapshot(page, 'explore');
  log('Screenshot:', png);
  await ctx.close();
}

/* ---- recipe CSVs -> mealcost-recipes.json (drop that file into the Meal cost app) ---- */
function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; if (row.some(x => x.trim())) rows.push(row); row = []; }
    else f += c;
  }
  row.push(f); if (row.some(x => x.trim())) rows.push(row);
  return rows;
}
const UNITS = { g: 1, gram: 1, grams: 1, kg: 1000, oz: 28.3495, ounce: 28.3495, ounces: 28.3495, lb: 453.592, lbs: 453.592, pound: 453.592, pounds: 453.592 };
const VOL = { ml: 1, l: 1000, litre: 1000, liter: 1000, tsp: 4.92892, tbsp: 14.7868, 'fl oz': 29.5735, cup: 236.588, cups: 236.588 };
// Turns "150 g", "2 tbsp" or separate Amount and Unit cells into { qty, unit } in g, ml or item.
function toAmount(amount, unit) {
  let a = String(amount || '').trim(), u = String(unit || '').trim().toLowerCase();
  if (!u) { const m = a.match(/^([\d.,/]+)\s*(.*)$/); if (m) { a = m[1]; u = m[2].trim().toLowerCase(); } }
  let n = a.includes('/') ? a.split(/\s+/).reduce((t, x) => t + (x.includes('/') ? x.split('/')[0] / x.split('/')[1] : Number(x) || 0), 0) : parseFloat(a.replace(',', '.'));
  if (!(n > 0)) return null;
  u = u.replace(/\(.*?\)/g, '').replace(/\.$/, '').trim();
  if (UNITS[u]) return { qty: Math.round(n * UNITS[u] * 100) / 100, unit: 'g' };
  if (VOL[u]) return { qty: Math.round(n * VOL[u] * 100) / 100, unit: 'ml', approx: u !== 'ml' && u !== 'l' };
  return { qty: n, unit: 'item', approx: true, raw: u };
}
function readRecipeCsv(file, warn) {
  const rows = parseCSV(fs.readFileSync(file, 'utf8'));
  if (rows.length < 2) return null;
  const hi = rows.findIndex(r => r.some(c => /ingredient|food name|^name$|^food$/i.test(c.trim())) && r.some(c => /amount|quantity|qty/i.test(c)));
  if (hi < 0) { warn(`unrecognised columns: ${rows[0].join(' | ')}`); return null; }
  const h = rows[hi].map(c => c.trim().toLowerCase()), at = re => h.findIndex(c => re.test(c));
  const iN = at(/ingredient|food name|^name$|^food$/), iA = at(/amount|quantity|qty/), iU = at(/^(unit|units|measure|serving)$/);
  const items = []; let servings = 1, yieldG = '';
  for (const r of rows.slice(hi + 1)) {
    const name = (r[iN] || '').trim(); if (!name) continue;
    if (/^(servings?|serves)$/i.test(name)) { servings = parseFloat(r[iA]) || 1; continue; }
    const a = toAmount(r[iA], iU >= 0 ? r[iU] : '');
    if (!a) { warn(`skipped "${name}" (amount "${r[iA]}")`); continue; }
    if (a.approx) warn(`"${name}": ${r[iA]} ${iU >= 0 ? r[iU] : ''} treated as ${a.qty} ${a.unit}; check it in the app`);
    items.push({ name, qty: a.qty, unit: a.unit });
  }
  const g = items.filter(i => i.unit === 'g').reduce((t, i) => t + i.qty, 0);
  if (g > 0 && items.every(i => i.unit === 'g')) yieldG = Math.round(g);
  return items.length ? { servings, yieldG, items } : null;
}
function buildRecipes() {
  let idx = {}; try { idx = JSON.parse(fs.readFileSync(path.join(OUT, 'recipes-index.json'), 'utf8')); } catch {}
  const files = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter(f => /^recipe-.*\.csv$/.test(f)) : [];
  if (!files.length) throw new Error(`no recipe CSVs in ${OUT}. Run: node sync.mjs run`);
  const recipes = {}; let warnings = 0;
  for (const f of files) {
    const name = idx[f] || f.replace(/^recipe-[^-]*-/, '').replace(/\.csv$/, '').replace(/-/g, ' ');
    const warn = m => { warnings++; log(`  ${name}: ${m}`); };
    const r = readRecipeCsv(path.join(OUT, f), warn);
    if (r) { recipes[name] = r; log(`${name}: ${r.items.length} ingredients`); } else warn('no ingredients found');
  }
  const out = path.join(OUT, 'mealcost-recipes.json');
  fs.writeFileSync(out, JSON.stringify({ mealcost: 'recipes', recipes }, null, 1));
  log(`Wrote ${out} (${Object.keys(recipes).length} recipes${warnings ? `, ${warnings} notes` : ''}). Drop it onto Meal cost.`);
  return out;
}

const PLIST = 'com.mealcost.cronometer-sync';
function install() {
  const dir = path.dirname(new URL(import.meta.url).pathname);
  const weekday = Number(flag('weekday', 1)), hour = Number(flag('hour', 7));
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${PLIST}</string>
<key>ProgramArguments</key><array><string>${process.execPath}</string><string>${path.join(dir, 'sync.mjs')}</string><string>run</string><string>--out</string><string>${OUT}</string></array>
<key>WorkingDirectory</key><string>${dir}</string>
<key>StartCalendarInterval</key><dict><key>Weekday</key><integer>${weekday}</integer><key>Hour</key><integer>${hour}</integer><key>Minute</key><integer>0</integer></dict>
<key>StandardOutPath</key><string>${path.join(HOME, 'Library/Logs/cronometer-sync.log')}</string>
<key>StandardErrorPath</key><string>${path.join(HOME, 'Library/Logs/cronometer-sync.log')}</string>
</dict></plist>`;
  const file = path.join(HOME, 'Library/LaunchAgents', `${PLIST}.plist`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, plist);
  console.log(`Wrote ${file}\nActivate with:\n  launchctl unload ${file} 2>/dev/null; launchctl load ${file}\nRuns weekly (weekday ${weekday}, ${hour}:00). Log: ~/Library/Logs/cronometer-sync.log`);
}

const help = `Cronometer sync (personal use)

  node sync.mjs login                Sign in once in a real window. The session is kept locally.
  node sync.mjs run [--servings]     Download one CSV per custom recipe (and the food entries CSV with --servings).
                                     Filters: --recipe \"text\"  --limit N
  node sync.mjs build                Turn the downloaded recipe CSVs into mealcost-recipes.json (run does this too).
  node sync.mjs explore [--page #x]  List buttons on a page, to fix the steps if the layout changes.
  node sync.mjs install              Write a weekly macOS launchd job (--weekday 1 --hour 7).

Options: --channel chrome (use your installed Chrome)  --out DIR (default ~/Downloads/cronometer)  --headed  --profile DIR  --url BASE`;

const commands = { login, run, explore, build: async () => { buildRecipes(); }, install: async () => install(), help: async () => console.log(help) };
await (commands[cmd] || commands.help)();
