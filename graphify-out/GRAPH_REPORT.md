# Graph Report - mealcost  (2026-12-11)

## Corpus Check
- 46 files · ~84,130 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 925 nodes · 2089 edges · 51 communities (47 shown, 4 thin omitted)
- Extraction: 83% EXTRACTED · 17% INFERRED · 0% AMBIGUOUS · INFERRED: 360 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fb14b04c`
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
- [[_COMMUNITY_Android MainActivity|Android MainActivity]]
- [[_COMMUNITY_Build Config 33|Build Config 33]]
- [[_COMMUNITY_Build Config 34|Build Config 34]]
- [[_COMMUNITY_Build Config 35|Build Config 35]]
- [[_COMMUNITY_Build Config 36|Build Config 36]]
- [[_COMMUNITY_Build Config 37|Build Config 37]]
- [[_COMMUNITY_Build Config 38|Build Config 38]]
- [[_COMMUNITY_Web Build Script|Web Build Script]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 50|Community 50]]

## God Nodes (most connected - your core abstractions)
1. `$()` - 72 edges
2. `esc()` - 32 edges
3. `fetch()` - 31 edges
4. `money()` - 30 edges
5. `appView()` - 28 edges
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
- `Optional Google sign-in sync` --references--> `src/worker.js (Cloudflare Worker)`  [EXTRACTED]
  README.md → src/worker.js
- `Handoff notes: project overview` --references--> `src/worker.js (Cloudflare Worker)`  [EXTRACTED]
  HANDOFF.md → src/worker.js

## Hyperedges (group relationships)
- **Receipt scan request chain (Worker, Access, Tunnel, llama-server)** — handoff_receipt_parsing, model_server_cloudflare_access, model_server_cloudflare_tunnel, model_server_llama_cpp [EXTRACTED 1.00]
- **Android and F-Droid distribution pipeline** — android_workflow, fdroid_script, handoff_signing_keys_cache, readme_fdroid_repo, index_fdroid_landing, android_apk_release [INFERRED 0.85]
- **Optional Google sign-in sync flow** — sync, worker, readme_d1_database, readme_google_sync, handoff_android_signin [INFERRED 0.85]

## Communities (51 total, 4 thin omitted)

### Community 0 - "Shop and Barcode Lookup"
Cohesion: 0.06
Nodes (79): dFmt(), dMed(), dObj(), isoAdd(), mealToday(), periodNav(), dayStrip(), isoDiff() (+71 more)

### Community 1 - "Dates and Diary Navigation"
Cohesion: 0.07
Nodes (58): addAct(), addView(), AF, AF_TABS, afAdd(), afAllLocal(), afDetailHtml(), afFavs() (+50 more)

### Community 2 - "Meal Forms and Diary Actions"
Cohesion: 0.07
Nodes (62): basisText(), calc(), calcRaw(), costOf(), dayText(), dayView(), dLong(), emptyDiary() (+54 more)

### Community 3 - "Shop Table and Scanning"
Cohesion: 0.07
Nodes (51): $(), num(), openTheme(), stopScan(), COOK, cookG(), cookOutHtml(), cookPlate() (+43 more)

### Community 4 - "Add Food Remote Lookup"
Cohesion: 0.04
Nodes (48): a, card, covered(), cur, CURRENCIES, DEFAULT_CATS, dShort(), f (+40 more)

### Community 5 - "Cronometer Sync Tool"
Cohesion: 0.1
Nodes (47): box, el(), fmt(), H, make(), remove(), state(), api() (+39 more)

### Community 6 - "Costing and Day View"
Cohesion: 0.08
Nodes (37): args, BASE, buildRecipes(), clickByText(), commands, explore(), exportFrom(), exportOneRecipe() (+29 more)

### Community 7 - "Import and Merge Foods"
Cohesion: 0.09
Nodes (35): n, cleanGoals(), n, api(), AREAS, b, base(), brief() (+27 more)

### Community 8 - "Worker API and Sessions"
Cohesion: 0.09
Nodes (27): a, c, ids, k, nv(), SH, SH_CALC, SH_EDIT (+19 more)

### Community 9 - "Theme, Dialogs, More Screen"
Cohesion: 0.11
Nodes (26): backup(), download(), shRanked(), b, el, SHIO_COLS, SHIO_CRC, SHIO_SRC (+18 more)

### Community 10 - "Add Food Page"
Cohesion: 0.08
Nodes (26): curSelect(), themeLabel(), toks(), any, b, dl, dlg, MORE_TABS (+18 more)

### Community 11 - "Docs: App Modules and UX"
Cohesion: 0.07
Nodes (28): 1. Prepare the laptop, 2. Install llama.cpp and get the model, 3. Create the API key, 4. Run the model as a background service, 5. Move the tunnel to the laptop, 6. Check it before switching off the old machine, 7. Worker secrets, code:block1 (phone or browser -> Worker (checks the user) -> Cloudflare A) (+20 more)

### Community 12 - "Test Harness Helpers"
Cohesion: 0.16
Nodes (11): forward(), Page, Drives the Meal cost app inside an Android emulator through the WebView's DevToo, sh(), shot(), apply(), cycle(), get() (+3 more)

### Community 13 - "Pantry"
Cohesion: 0.18
Nodes (19): b, entFam(), ideasCard(), name, PANTRY_UNITS, pantryAdd(), pantryAll(), pantryHave() (+11 more)

### Community 14 - "Android Update Plugin"
Cohesion: 0.13
Nodes (19): Go-to meals (slots), Planning ahead (future days, copy day), public/ledger-link.js, Connect Ledger page (read-only weight sharing), Cronometer export import, mealcost-recipes.json output, sync.mjs commands (login, run, explore, build, install), Cronometer sync tool (+11 more)

### Community 15 - "Nutrition Cards and Periods"
Cohesion: 0.18
Nodes (15): AppUpdatePlugin, Plugin, checkUpdate(), dlg, el, get(), h, installUpdate() (+7 more)

### Community 16 - "Entry, Offer and Budget Dialogs"
Cohesion: 0.15
Nodes (18): currencySymbol(), drawRecipe(), esc(), mealRowHtml(), openBudget(), openDiary(), openEntry(), openMerge() (+10 more)

### Community 17 - "Receipt Parsing and Access"
Cohesion: 0.2
Nodes (17): Access control (users.receipts, ADMIN_EMAILS, admin screen), launchd agents for llama-server and tunnel, Rate limits (D1 table rl), Receipt parsing (POST /api/receipt), Receipt safety (strict schema, validation, review before apply), Worker secrets (LLAMA_URL, LLAMA_KEY, CF_ACCESS_*), Cloudflare Access service token, Cloudflare Tunnel (cloudflared, llama-config.yml) (+9 more)

### Community 18 - "Docs: Features and Privacy"
Cohesion: 0.14
Nodes (17): public/addfood.js, public/app.js (all views), public/autocomplete.js, public/diary.js, public/grocery.js, Android sign-in deep link and app-token, Navigation layout (bottom bar, More, sidebar), Web app file layout (public/) (+9 more)

### Community 19 - "Mock Google Server"
Cohesion: 0.28
Nodes (15): shAct(), shAllTicked(), shBestOf(), shCountText(), shCur(), shEmptyText(), shMinBar(), shRowsHtml() (+7 more)

### Community 20 - "Docs: Planner and Cronometer Tool"
Cohesion: 0.17
Nodes (6): BaseHTTPRequestHandler, b64(), H, Tiny stand-in for Google's OAuth endpoints, used by the Worker tests., H, Stand-in for llama.cpp: python3 tests/mock_llama.py 9200. Answers /v1/chat/compl

### Community 21 - "Autocomplete"
Cohesion: 0.17
Nodes (13): cap(), finishImport(), hasData(), importText(), loadMeal(), openImportChoice(), phAdd(), refLookup() (+5 more)

### Community 22 - "Account and Shell Views"
Cohesion: 0.19
Nodes (13): addTo(), catOf(), dayStat(), nutritionCard(), nutritionRows(), periodHtml(), setPeriod(), trendsCost() (+5 more)

### Community 23 - "Android and iOS CI"
Cohesion: 0.24
Nodes (9): choose(), hide(), idOf(), items, li, place(), render(), show() (+1 more)

### Community 24 - "Meal Builder"
Cohesion: 0.23
Nodes (12): lookupBarcode(), offNutrients(), packOf(), r1(), shBadge(), shBusy(), shFill(), shLookup() (+4 more)

### Community 25 - "CSV Parsing and Normalizing"
Cohesion: 0.17
Nodes (11): Continuous deployment, Deploy, Fonts, How it works, Install on Android with F-Droid, Install on iPhone (sideloading), License, Meal cost (+3 more)

### Community 26 - "Sync Tests"
Cohesion: 0.26
Nodes (12): android-latest release APK, ios-latest release unsigned IPA, Get the app page (install options), .github/workflows/android.yml, scripts/fdroid.sh, Android CI workflow (android.yml), In-app Android updates (AppUpdatePlugin), Signing keys in GitHub Actions cache (keepalive.yml) (+4 more)

### Community 27 - "Prices View"
Cohesion: 0.18
Nodes (11): isoOf(), loadSample(), mapCols(), normDate(), NP(), NPD(), pad(), parseAmount() (+3 more)

### Community 28 - "Charts and Trends"
Cohesion: 0.24
Nodes (10): accountView(), appBanner(), appView(), importView(), sbCollapsed(), siteFooter(), updateBanner(), progNav() (+2 more)

### Community 29 - "Deploy and D1 Docs"
Cohesion: 0.22
Nodes (9): .github/workflows/deploy.yml, Handoff notes: project overview, Pantry (qty/unit, meal ideas), public/pantry.js, Continuous deployment (GitHub Actions deploy.yml), Cloudflare D1 database (mealcost), Deploy with wrangler (one-time setup), Optional Google sign-in sync (+1 more)

### Community 31 - "Service Worker"
Cohesion: 0.5
Nodes (9): barChart(), chartFrame(), CHH(), CHW(), dDM(), lineChart(), niceMax(), priceHistoryCard() (+1 more)

### Community 32 - "Android MainActivity"
Cohesion: 0.36
Nodes (9): mealCompareHtml(), mealDate(), mealFormHtml(), mealFromDraft(), mealListHtml(), mealRefresh(), mealsView(), mealTot() (+1 more)

### Community 33 - "Build Config 33"
Cohesion: 0.28
Nodes (9): counts(), filteredFoods(), offerCounts(), priceBodyHtml(), pricesView(), refCard(), refreshMeta(), refreshPriceBody() (+1 more)

### Community 34 - "Build Config 34"
Cohesion: 0.22
Nodes (8): Facts that matter, Handoff notes, Hosting the model, limits, safety, Layout, pantry, Look and icon, Open items, Receipt parsing and access control, Where things live

### Community 35 - "Build Config 35"
Cohesion: 0.29
Nodes (8): Barcode lookup (Open Food Facts, USDA, ML Kit), Open items and parked work, Account and cloud data deletion, Privacy policy page, Third-party lookups (Open Food Facts, USDA, Open Prices, BLS), Backup, CSV export and share image, Local-first privacy (localStorage, CSP connect-src self), Terms of service page

### Community 36 - "Build Config 36"
Cohesion: 0.43
Nodes (7): shListBar(), shLoad(), shLow(), shMetrics(), shopView(), shVal(), esc()

### Community 37 - "Build Config 37"
Cohesion: 0.29
Nodes (7): bindFoodForm(), canScan(), foodFormHtml(), nativeScanner(), openFood(), scanBarcode(), v

### Community 38 - "Build Config 38"
Cohesion: 0.4
Nodes (4): Cronometer sync, Notes, Set up, Use

### Community 39 - "Web Build Script"
Cohesion: 0.67
Nodes (3): check(), Hostile input: names and files built to inject markup or break lookups. Needs te, sweep()

### Community 40 - "Community 40"
Cohesion: 0.5
Nodes (3): copy, SHELL, u

## Knowledge Gaps
- **210 isolated node(s):** `HOME`, `args`, `PROFILE`, `OUT`, `BASE` (+205 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `$()` connect `Shop Table and Scanning` to `Android MainActivity`, `Dates and Diary Navigation`, `Build Config 33`, `Meal Forms and Diary Actions`, `Add Food Remote Lookup`, `Build Config 37`, `Shop and Barcode Lookup`, `Worker API and Sessions`, `Theme, Dialogs, More Screen`, `Add Food Page`, `Pantry`, `Entry, Offer and Budget Dialogs`, `Mock Google Server`, `Autocomplete`, `Meal Builder`?**
  _High betweenness centrality (0.139) - this node is a cross-community bridge._
- **Why does `fetch()` connect `Cronometer Sync Tool` to `Dates and Diary Navigation`, `Import and Merge Foods`, `Nutrition Cards and Periods`, `Autocomplete`, `Meal Builder`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Why does `set()` connect `Test Harness Helpers` to `Meal Builder`, `Build Config 33`, `Shop Table and Scanning`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Are the 43 inferred relationships involving `$()` (e.g. with `afResults()` and `afPreview()`) actually correct?**
  _`$()` has 43 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `fetch()` (e.g. with `state()` and `make()`) actually correct?**
  _`fetch()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `money()` (e.g. with `costCard()` and `dzItem()`) actually correct?**
  _`money()` has 15 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `appView()` (e.g. with `progNav()` and `progressView()`) actually correct?**
  _`appView()` has 15 INFERRED edges - model-reasoned connections that need verification._