# Graph Report - mealcost  (2026-12-10)

## Corpus Check
- 45 files · ~84,604 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 862 nodes · 2025 edges · 40 communities (37 shown, 3 thin omitted)
- Extraction: 82% EXTRACTED · 18% INFERRED · 0% AMBIGUOUS · INFERRED: 356 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e22582af`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Shop and Barcode Lookup|Shop and Barcode Lookup]]
- [[_COMMUNITY_Dates and Diary Navigation|Dates and Diary Navigation]]
- [[_COMMUNITY_Meal Forms and Diary Actions|Meal Forms and Diary Actions]]
- [[_COMMUNITY_Shop Table and Scanning|Shop Table and Scanning]]
- [[_COMMUNITY_Add Food Remote Lookup|Add Food Remote Lookup]]
- [[_COMMUNITY_Cronometer Sync Tool|Cronometer Sync Tool]]
- [[_COMMUNITY_Costing and Day View|Costing and Day View]]
- [[_COMMUNITY_Import and Merge Foods|Import and Merge Foods]]
- [[_COMMUNITY_Worker API and Sessions|Worker API and Sessions]]
- [[_COMMUNITY_Theme, Dialogs, More Screen|Theme, Dialogs, More Screen]]
- [[_COMMUNITY_Add Food Page|Add Food Page]]
- [[_COMMUNITY_Docs App Modules and UX|Docs: App Modules and UX]]
- [[_COMMUNITY_Test Harness Helpers|Test Harness Helpers]]
- [[_COMMUNITY_Pantry|Pantry]]
- [[_COMMUNITY_Android Update Plugin|Android Update Plugin]]
- [[_COMMUNITY_Nutrition Cards and Periods|Nutrition Cards and Periods]]
- [[_COMMUNITY_Entry, Offer and Budget Dialogs|Entry, Offer and Budget Dialogs]]
- [[_COMMUNITY_Receipt Parsing and Access|Receipt Parsing and Access]]
- [[_COMMUNITY_Docs Features and Privacy|Docs: Features and Privacy]]
- [[_COMMUNITY_Mock Google Server|Mock Google Server]]
- [[_COMMUNITY_Docs Planner and Cronometer Tool|Docs: Planner and Cronometer Tool]]
- [[_COMMUNITY_Autocomplete|Autocomplete]]
- [[_COMMUNITY_Account and Shell Views|Account and Shell Views]]
- [[_COMMUNITY_Android and iOS CI|Android and iOS CI]]
- [[_COMMUNITY_Meal Builder|Meal Builder]]
- [[_COMMUNITY_CSV Parsing and Normalizing|CSV Parsing and Normalizing]]
- [[_COMMUNITY_Sync Tests|Sync Tests]]
- [[_COMMUNITY_Prices View|Prices View]]
- [[_COMMUNITY_Charts and Trends|Charts and Trends]]
- [[_COMMUNITY_Deploy and D1 Docs|Deploy and D1 Docs]]
- [[_COMMUNITY_Security Tests|Security Tests]]
- [[_COMMUNITY_Service Worker|Service Worker]]
- [[_COMMUNITY_Web Build Script|Web Build Script]]

## God Nodes (most connected - your core abstractions)
1. `$()` - 71 edges
2. `esc()` - 32 edges
3. `fetch()` - 31 edges
4. `money()` - 30 edges
5. `appView()` - 27 edges
6. `dMed()` - 26 edges
7. `toast()` - 25 edges
8. `diaryAct()` - 24 edges
9. `plAct()` - 24 edges
10. `n0()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Android sign-in deep link and app-token` --references--> `src/worker.js (Cloudflare Worker)`  [EXTRACTED]
  HANDOFF.md → src/worker.js
- `Barcode lookup (Open Food Facts, USDA, ML Kit)` --conceptually_related_to--> `public/native.js (Android glue)`  [INFERRED]
  HANDOFF.md → public/native.js
- `afRemote()` --calls--> `fetch()`  [INFERRED]
  public/addfood.js → src/worker.js
- `Web app file layout (public/)` --references--> `public/app.js (all views)`  [EXTRACTED]
  HANDOFF.md → public/app.js
- `Web app file layout (public/)` --references--> `public/autocomplete.js`  [EXTRACTED]
  HANDOFF.md → public/autocomplete.js

## Hyperedges (group relationships)
- **Receipt scan request chain (Worker, Access, Tunnel, llama-server)** — handoff_receipt_parsing, model_server_cloudflare_access, model_server_cloudflare_tunnel, model_server_llama_cpp [EXTRACTED 1.00]
- **Android and F-Droid distribution pipeline** — android_workflow, fdroid_script, handoff_signing_keys_cache, readme_fdroid_repo, index_fdroid_landing, android_apk_release [INFERRED 0.85]
- **Optional Google sign-in sync flow** — sync, worker, readme_d1_database, readme_google_sync, handoff_android_signin [INFERRED 0.85]

## Communities (40 total, 3 thin omitted)

### Community 0 - "Shop and Barcode Lookup"
Cohesion: 0.06
Nodes (86): $(), basisText(), dayText(), dayView(), dFmt(), dLong(), dObj(), dShort() (+78 more)

### Community 1 - "Dates and Diary Navigation"
Cohesion: 0.03
Nodes (70): a, bindFoodForm(), canScan(), cap(), card, covered(), cur, CURRENCIES (+62 more)

### Community 2 - "Meal Forms and Diary Actions"
Cohesion: 0.06
Nodes (68): loadMeal(), mealToday(), openDiary(), GR, GR_AISLES, GR_ORDER, GR_SHOPS, grAct() (+60 more)

### Community 3 - "Shop Table and Scanning"
Cohesion: 0.07
Nodes (61): lookupBarcode(), offNutrients(), packOf(), r1(), a, c, ids, k (+53 more)

### Community 4 - "Add Food Remote Lookup"
Cohesion: 0.05
Nodes (52): accountView(), appBanner(), appView(), catOf(), counts(), curSelect(), esc(), estInfo() (+44 more)

### Community 5 - "Cronometer Sync Tool"
Cohesion: 0.1
Nodes (48): refLookup(), box, el(), fmt(), H, make(), remove(), state() (+40 more)

### Community 6 - "Costing and Day View"
Cohesion: 0.08
Nodes (37): args, BASE, buildRecipes(), clickByText(), commands, explore(), exportFrom(), exportOneRecipe() (+29 more)

### Community 7 - "Import and Merge Foods"
Cohesion: 0.09
Nodes (35): n, cleanGoals(), n, api(), AREAS, b, base(), brief() (+27 more)

### Community 8 - "Worker API and Sessions"
Cohesion: 0.13
Nodes (34): afAdd(), addToDiary(), cleanFood(), close(), copyText(), dMed(), doMerge(), ensurePrices() (+26 more)

### Community 9 - "Theme, Dialogs, More Screen"
Cohesion: 0.1
Nodes (29): backup(), currencySymbol(), download(), openBudget(), openOffer(), shRanked(), b, el (+21 more)

### Community 10 - "Add Food Page"
Cohesion: 0.15
Nodes (25): addAct(), addView(), AF, AF_TABS, afAllLocal(), afDetailHtml(), afFavs(), afInit() (+17 more)

### Community 11 - "Docs: App Modules and UX"
Cohesion: 0.14
Nodes (27): calc(), calcRaw(), canon(), costOf(), emptyDiary(), exportCsv(), ingEntry(), mealStats() (+19 more)

### Community 12 - "Test Harness Helpers"
Cohesion: 0.14
Nodes (13): forward(), Page, Drives the Meal cost app inside an Android emulator through the WebView's DevToo, sh(), shot(), refreshMeta(), unpText(), apply() (+5 more)

### Community 13 - "Pantry"
Cohesion: 0.18
Nodes (19): b, entFam(), ideasCard(), name, PANTRY_UNITS, pantryAdd(), pantryAll(), pantryHave() (+11 more)

### Community 14 - "Android Update Plugin"
Cohesion: 0.18
Nodes (15): AppUpdatePlugin, Plugin, checkUpdate(), dlg, el, get(), h, installUpdate() (+7 more)

### Community 15 - "Nutrition Cards and Periods"
Cohesion: 0.16
Nodes (18): addTo(), dayStat(), isoAdd(), isoOf(), loadSample(), NP(), NPD(), nutritionCard() (+10 more)

### Community 16 - "Entry, Offer and Budget Dialogs"
Cohesion: 0.14
Nodes (17): public/addfood.js, public/app.js (all views), public/autocomplete.js, public/diary.js, public/grocery.js, Android sign-in deep link and app-token, Navigation layout (bottom bar, More, sidebar), Web app file layout (public/) (+9 more)

### Community 17 - "Receipt Parsing and Access"
Cohesion: 0.18
Nodes (12): toks(), adminView(), RC, RC_ERR, rcBest(), rcDialog(), rcLoadUsers(), rcPick() (+4 more)

### Community 18 - "Docs: Features and Privacy"
Cohesion: 0.23
Nodes (14): Access control (users.receipts, ADMIN_EMAILS, admin screen), launchd agents for llama-server and tunnel, Receipt parsing (POST /api/receipt), Receipt safety (strict schema, validation, review before apply), Worker secrets (LLAMA_URL, LLAMA_KEY, CF_ACCESS_*), Cloudflare Access service token, Cloudflare Tunnel (cloudflared, llama-config.yml), Layered defence for the public model endpoint (+6 more)

### Community 19 - "Mock Google Server"
Cohesion: 0.17
Nodes (6): BaseHTTPRequestHandler, b64(), H, Tiny stand-in for Google's OAuth endpoints, used by the Worker tests., H, Stand-in for llama.cpp: python3 tests/mock_llama.py 9200. Answers /v1/chat/compl

### Community 20 - "Docs: Planner and Cronometer Tool"
Cohesion: 0.24
Nodes (9): choose(), hide(), idOf(), items, li, place(), render(), show() (+1 more)

### Community 21 - "Autocomplete"
Cohesion: 0.26
Nodes (12): android-latest release APK, ios-latest release unsigned IPA, Get the app page (install options), .github/workflows/android.yml, scripts/fdroid.sh, Android CI workflow (android.yml), In-app Android updates (AppUpdatePlugin), Signing keys in GitHub Actions cache (keepalive.yml) (+4 more)

### Community 22 - "Account and Shell Views"
Cohesion: 0.29
Nodes (11): macroBarHtml(), mealCompareHtml(), mealDate(), mealFormHtml(), mealFromDraft(), mealListHtml(), mealRefresh(), mealsView() (+3 more)

### Community 23 - "Android and iOS CI"
Cohesion: 0.2
Nodes (11): public/ledger-link.js, Connect Ledger page (read-only weight sharing), Cronometer export import, sync.mjs commands (login, run, explore, build, install), Cronometer sync tool, Daily goals (Mifflin-St Jeor estimate), Foods tab (sort, merge, categories), Meal cost app (food diary with meal costs) (+3 more)

### Community 24 - "Meal Builder"
Cohesion: 0.24
Nodes (10): .github/workflows/deploy.yml, Handoff notes: project overview, Rate limits (D1 table rl), Receipt model troubleshooting table, Continuous deployment (GitHub Actions deploy.yml), Cloudflare D1 database (mealcost), Deploy with wrangler (one-time setup), Optional Google sign-in sync (+2 more)

### Community 25 - "CSV Parsing and Normalizing"
Cohesion: 0.22
Nodes (10): Go-to meals (slots), Pantry (qty/unit, meal ideas), Planning ahead (future days, copy day), public/pantry.js, mealcost-recipes.json output, Diary tab, Meal builder tab, Offers (one-day price override) (+2 more)

### Community 27 - "Prices View"
Cohesion: 0.5
Nodes (9): barChart(), chartFrame(), CHH(), CHW(), dDM(), lineChart(), niceMax(), priceHistoryCard() (+1 more)

### Community 28 - "Charts and Trends"
Cohesion: 0.29
Nodes (8): Barcode lookup (Open Food Facts, USDA, ML Kit), Open items and parked work, Account and cloud data deletion, Privacy policy page, Third-party lookups (Open Food Facts, USDA, Open Prices, BLS), Backup, CSV export and share image, Local-first privacy (localStorage, CSP connect-src self), Terms of service page

### Community 29 - "Deploy and D1 Docs"
Cohesion: 0.67
Nodes (3): check(), Hostile input: names and files built to inject markup or break lookups. Needs te, sweep()

### Community 30 - "Security Tests"
Cohesion: 0.5
Nodes (3): copy, SHELL, u

## Knowledge Gaps
- **170 isolated node(s):** `SH`, `SH_SORTS`, `SH_MACRO`, `SH_FREE`, `SH_RATES` (+165 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `$()` connect `Shop and Barcode Lookup` to `Dates and Diary Navigation`, `Meal Forms and Diary Actions`, `Shop Table and Scanning`, `Add Food Remote Lookup`, `Cronometer Sync Tool`, `Worker API and Sessions`, `Theme, Dialogs, More Screen`, `Add Food Page`, `Test Harness Helpers`, `Pantry`, `Receipt Parsing and Access`, `Account and Shell Views`?**
  _High betweenness centrality (0.155) - this node is a cross-community bridge._
- **Why does `fetch()` connect `Cronometer Sync Tool` to `Add Food Page`, `Shop Table and Scanning`, `Android Update Plugin`, `Import and Merge Foods`?**
  _High betweenness centrality (0.132) - this node is a cross-community bridge._
- **Why does `set()` connect `Test Harness Helpers` to `Shop and Barcode Lookup`, `Shop Table and Scanning`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Are the 42 inferred relationships involving `$()` (e.g. with `afResults()` and `afPreview()`) actually correct?**
  _`$()` has 42 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `fetch()` (e.g. with `state()` and `make()`) actually correct?**
  _`fetch()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `money()` (e.g. with `costCard()` and `dzItem()`) actually correct?**
  _`money()` has 15 INFERRED edges - model-reasoned connections that need verification._
- **Are the 14 inferred relationships involving `appView()` (e.g. with `addView()` and `diaryView()`) actually correct?**
  _`appView()` has 14 INFERRED edges - model-reasoned connections that need verification._