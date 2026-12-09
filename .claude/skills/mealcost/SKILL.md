---
name: mealcost
description: Navigate the Meal cost codebase (vanilla JS food diary with prices, Cloudflare Worker + D1 backend, Capacitor Android app). Use when working in this repo on any feature, bug, test, deploy or Android task, or when asked where something lives, how data flows, or how to run, test or release. Check the graphify graph first for structure questions.
---

# Meal cost: project map

Free, privacy-first food diary that tracks what meals cost. Live at https://mealcost.coachleonidas.com.
No build step for the web app: `public/` is served as is. Everything runs in the browser unless the user signs in.

## Find things fast

1. Structure or "how does X connect to Y": use the graph. `graphify-out/GRAPH_REPORT.md` first, then
   `graphify query "<question>"`, `graphify path "A" "B"`, `graphify explain "Node"`.
   Rebuild after big changes: `/graphify . --update` (code-only changes need no LLM).
2. Exact text: `grep -n` in the file named below. Do not read `public/app.js` whole (2,400 lines).

## Layout

| Path | What it is |
|---|---|
| `public/index.html` | Empty shell: `#app`, `#toast`, `#dlg`, then script tags. **Script order matters.** |
| `public/app.js` | Core: state `S`, indexes `IDX`, Cronometer parsing, costing, all main views, router, events, exports |
| `public/diary.js` | Diary and Goals screens |
| `public/nutrition.js` | Nutrient model (`NUT_X`), goals, energy needs (Mifflin-St Jeor) |
| `public/addfood.js` | Add food page: your foods, USDA FoodData Central, Open Food Facts, favourites, custom |
| `public/shop.js`, `shopio.js` | Compare products at the shop: barcode, OCR of nutrition table (Tesseract in `public/vendor/`), CSV and hand-built .xlsx import and export |
| `public/planner.js`, `grocery.js`, `pantry.js` | Month plan and meal combos, grocery list, pantry |
| `public/importer.js` | One drop target for every file type, detects what the file is |
| `public/receipts.js` | Receipt scan UI and the admin access page |
| `public/more.js` | Bottom bar, + sheet, More screen, tab-to-nav mapping (`MORE_TABS`, `navOf2`) |
| `public/sync.js` | Optional Google sign-in and snapshot sync (`window.MealSync`), localStorage keys `mcc.*` |
| `public/native.js` | Capacitor glue; on the web only sets `isNative = false` |
| `public/theme.js`, `autocomplete.js` | Theme (loaded in `<head>`), themed replacement for `<datalist>` |
| `public/sw.js` | Service worker, network first, `SHELL` list of cached files |
| `public/ledger-link.*` | Page that links a weight ledger to the account |
| `src/worker.js` | Cloudflare Worker: only `/auth/*` and `/api/*` reach it. Sessions, sync, food search, ref prices, receipt parsing, rate limits, admin |
| `migrations/000N_*.sql` | D1 schema, applied in order |
| `android/` | Capacitor project. Own code: `app/src/main/java/com/coachleonidas/mealcost/` (`MainActivity`, `AppUpdatePlugin`) |
| `scripts/build-web.mjs` | Copies `public/` to `www/` for Android (leaves out `_headers`) |
| `scripts/fdroid.sh`, `fdroid/` | F-Droid repo build and metadata |
| `tools/cronometer-sync/` | Standalone Node tool that downloads Cronometer exports through a real browser profile |
| `tests/` | Playwright end-to-end tests (Python) and mock servers |
| `.github/workflows/` | `deploy.yml`, `android.yml`, `ios.yml`, `keepalive.yml` |
| `HANDOFF.md`, `README.md`, `docs/model-server.md` | Owner notes, user docs, receipt model server setup |

## How the web app works

- Global script style: each `public/*.js` file declares top-level `const`/`function`s and **uses app.js globals only when called** (`S`, `IDX`, `esc`, `money`, `$`, `$$`, `go`, `render`). New feature files go in `index.html` before `app.js`, and into `SHELL` in `sw.js`.
- `app.js` section markers (`/* ============ name ============ */`) are the table of contents. Grep them: `grep -n "^/\* ====" public/app.js`. Order: helpers, formatting, icons, Cronometer parsing, indexes, costing, views (import, shell, tutorial, account, day, prices, trends, week), render + routing, persistence, import, offers + budget, meal builder, exports, events, start.
- Routing: hash based. `go(tab)` sets `location.hash`; `render()` in app.js (~line 1479) draws `S.tab`.
- State `S` (defined ~line 21 of app.js) persists to `localStorage` under the `mcc.` prefix. `sync.js` lists the synced keys in `KEYS`. Adding a persisted field means adding it to `KEYS` too, or it will not sync.
- Privacy rule: signed out means no network calls to the server. CSP is `connect-src 'self'` (`public/_headers`), so any new external call needs a Worker proxy route, not a direct fetch.

## Backend (src/worker.js)

- `wrangler.jsonc`: assets from `./public`, `run_worker_first: ["/auth/*", "/api/*"]`, D1 binding `DB`, custom domain route.
- Routes: `/auth/google`, `/auth/google/callback`, `/auth/app-token` (Android bearer token), `/auth/logout`; `/api/me`, `/api/sync` (GET/PUT/DELETE, one gzipped snapshot per user, `MAX_BODY` 1.8 MB because D1 rows cap at 2 MB), `/api/account`, `/api/ledger-link`, `/api/weights`, `/api/receipt`, `/api/food-search`, `/api/ref-prices`, `/api/admin/users`.
- Rate limits via `limited` and `ipLimited` (D1 table from migration 0003).
- Secrets live in Cloudflare, never in the repo: `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`, `LLAMA_URL`, `LLAMA_KEY`, optional `CF_ACCESS_ID`/`CF_ACCESS_SECRET`.
- New D1 change: add `migrations/000N_name.sql`; deploy applies pending ones first.

## Run, test, ship

| Task | Command |
|---|---|
| Run locally (full Worker) | `npm run dev` |
| Run static only | preview server `static` in `.claude/launch.json` (port 8765, serves `public/`) |
| UI tests | `python3 tests/test_app.py` (needs `pip install playwright openpyxl && playwright install chromium`; starts `tests/serve.py` itself) |
| Security tests (hostile input) | `python3 tests/serve.py 8765 &` then `python3 tests/test_security.py` |
| Sync tests | start `tests/mock_google.py 9100` and `wrangler dev` with the vars in README "Test sync locally", then `python3 tests/test_sync.py` |
| Deploy | push to `main`: tests, then D1 migrations, then `wrangler deploy` (GitHub Actions) |
| Android build | `npm run android:sync` then `cd android && ./gradlew assembleRelease` (CI builds a signed APK on every push) |

After a UI change, run `tests/test_app.py` or check in the preview browser. The tests cover most flows (about 300 checks); add a `check(...)` for new behaviour.

## Conventions

- Vanilla JS, no framework, no bundler, no new dependencies unless needed. `'use strict'` at the top of each file.
- Escape all user text with `esc()` before putting it in HTML strings.
- Owner style (from HANDOFF.md): short professional replies, no emojis, no em dashes. Commit messages follow the existing `Area: what changed` style (see `git log --oneline`).
- Never commit: `*.csv` (personal biometrics and servings exports), `client_secret*.json`, `meal-cost-*.png|json`, keystores, `.dev.vars`. All are in `.gitignore`.

## Graph snapshot (860 nodes, 2,020 edges, 40 communities)

- Hubs: `$()`, `esc()`, `fetch()`, `money()`, `appView()`, `dMed()`, `toast()`, `diaryAct()`, `plAct()`. A change to these touches many views; run the full UI tests.
- Main communities: Shop and barcode, Dates and diary, Meal builder, Add food, Pantry, Prices view, Charts and trends, Worker API and sessions, Receipt parsing and access, Android update plugin, Android and iOS CI, test harness.
- `fetch()` bridges the Worker, shop barcode lookup and the Android update plugin: the place where network behaviour crosses modules.
- Open `graphify-out/graph.html` in a browser to explore.

## Graph upkeep

- Graph lives in `graphify-out/` (`graph.json`, `GRAPH_REPORT.md`, `graph.html`). `.graphifyignore` keeps personal data, vendored bundles and binaries out.
- A post-commit hook (`graphify hook install`) refreshes code edges after each commit. Docs changes need `/graphify . --update`.
