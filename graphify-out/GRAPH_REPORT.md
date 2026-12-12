# Graph Report - mealcost  (2026-12-12)

## Corpus Check
- 46 files · ~85,850 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 942 nodes · 2159 edges · 55 communities (51 shown, 4 thin omitted)
- Extraction: 82% EXTRACTED · 18% INFERRED · 0% AMBIGUOUS · INFERRED: 387 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `27b14c98`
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
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 54|Community 54]]

## God Nodes (most connected - your core abstractions)
1. `$()` - 75 edges
2. `esc()` - 32 edges
3. `money()` - 31 edges
4. `fetch()` - 31 edges
5. `appView()` - 28 edges
6. `dMed()` - 27 edges
7. `n0()` - 26 edges
8. `toast()` - 26 edges
9. `diaryAct()` - 24 edges
10. `plAct()` - 24 edges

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

## Communities (55 total, 4 thin omitted)

### Community 0 - "Shop and Barcode Lookup"
Cohesion: 0.04
Nodes (65): a, canScan(), cap(), card, copyText(), covered(), cur, CURRENCIES (+57 more)

### Community 1 - "Dates and Diary Navigation"
Cohesion: 0.08
Nodes (53): dMed(), openGoto(), a, b, cbRefresh(), comboOutHtml(), combosView(), i (+45 more)

### Community 2 - "Meal Forms and Diary Actions"
Cohesion: 0.1
Nodes (47): box, el(), fmt(), H, make(), remove(), state(), api() (+39 more)

### Community 3 - "Shop Table and Scanning"
Cohesion: 0.07
Nodes (47): n0(), recipeFrac(), costCard(), dzBar(), dzItem(), GL_CAL, GL_IDS, GL_MODES (+39 more)

### Community 4 - "Add Food Remote Lookup"
Cohesion: 0.08
Nodes (37): args, BASE, buildRecipes(), clickByText(), commands, explore(), exportFrom(), exportOneRecipe() (+29 more)

### Community 5 - "Cronometer Sync Tool"
Cohesion: 0.09
Nodes (35): n, cleanGoals(), n, api(), AREAS, b, base(), brief() (+27 more)

### Community 6 - "Costing and Day View"
Cohesion: 0.13
Nodes (34): macroBarHtml(), mealCompareHtml(), mealDate(), mealFormHtml(), mealFromDraft(), mealListHtml(), mealRefresh(), mealStats() (+26 more)

### Community 7 - "Import and Merge Foods"
Cohesion: 0.13
Nodes (32): addAct(), afInit(), afOpen(), afPreview(), $(), bindFoodForm(), drawRecipe(), finishImport() (+24 more)

### Community 8 - "Worker API and Sessions"
Cohesion: 0.09
Nodes (27): a, c, ids, k, nv(), SH, SH_CALC, SH_EDIT (+19 more)

### Community 9 - "Theme, Dialogs, More Screen"
Cohesion: 0.11
Nodes (26): backup(), download(), shRanked(), b, el, SHIO_COLS, SHIO_CRC, SHIO_SRC (+18 more)

### Community 10 - "Add Food Page"
Cohesion: 0.12
Nodes (30): basisText(), calc(), calcRaw(), costOf(), dayText(), dayView(), dLong(), emptyDiary() (+22 more)

### Community 11 - "Docs: App Modules and UX"
Cohesion: 0.07
Nodes (28): 1. Prepare the laptop, 2. Install llama.cpp and get the model, 3. Create the API key, 4. Run the model as a background service, 5. Move the tunnel to the laptop, 6. Check it before switching off the old machine, 7. Worker secrets, code:block1 (phone or browser -> Worker (checks the user) -> Cloudflare A) (+20 more)

### Community 12 - "Test Harness Helpers"
Cohesion: 0.15
Nodes (25): dFmt(), dObj(), dShort(), isoAdd(), periodNav(), wkStart(), dayStrip(), isoDiff() (+17 more)

### Community 13 - "Pantry"
Cohesion: 0.15
Nodes (22): b, entFam(), ideaHtml(), ideasCard(), name, PANTRY_UNITS, pantryAdd(), pantryAll() (+14 more)

### Community 14 - "Android Update Plugin"
Cohesion: 0.17
Nodes (20): addView(), AF, AF_TABS, afAllLocal(), afDetailHtml(), afFavs(), afIsFav(), afLocal() (+12 more)

### Community 15 - "Nutrition Cards and Periods"
Cohesion: 0.16
Nodes (11): forward(), Page, Drives the Meal cost app inside an Android emulator through the WebView's DevToo, sh(), shot(), apply(), cycle(), get() (+3 more)

### Community 16 - "Entry, Offer and Budget Dialogs"
Cohesion: 0.2
Nodes (21): afAdd(), addToDiary(), cleanFood(), close(), doMerge(), ensurePrices(), indexRanges(), mealSync() (+13 more)

### Community 17 - "Receipt Parsing and Access"
Cohesion: 0.13
Nodes (19): Go-to meals (slots), Planning ahead (future days, copy day), public/ledger-link.js, Connect Ledger page (read-only weight sharing), Cronometer export import, mealcost-recipes.json output, sync.mjs commands (login, run, explore, build, install), Cronometer sync tool (+11 more)

### Community 18 - "Docs: Features and Privacy"
Cohesion: 0.18
Nodes (15): AppUpdatePlugin, Plugin, checkUpdate(), dlg, el, get(), h, installUpdate() (+7 more)

### Community 19 - "Mock Google Server"
Cohesion: 0.17
Nodes (17): currencySymbol(), esc(), foodFormHtml(), mealRowHtml(), openBudget(), openEntry(), openMerge(), openOffer() (+9 more)

### Community 20 - "Docs: Planner and Cronometer Tool"
Cohesion: 0.14
Nodes (17): public/addfood.js, public/app.js (all views), public/autocomplete.js, public/diary.js, public/grocery.js, Android sign-in deep link and app-token, Navigation layout (bottom bar, More, sidebar), Web app file layout (public/) (+9 more)

### Community 21 - "Autocomplete"
Cohesion: 0.19
Nodes (15): .github/workflows/deploy.yml, Access control (users.receipts, ADMIN_EMAILS, admin screen), Handoff notes: project overview, Pantry (qty/unit, meal ideas), Rate limits (D1 table rl), Receipt parsing (POST /api/receipt), Receipt model troubleshooting table, public/pantry.js (+7 more)

### Community 22 - "Account and Shell Views"
Cohesion: 0.18
Nodes (12): toks(), adminView(), RC, RC_ERR, rcBest(), rcDialog(), rcLoadUsers(), rcPick() (+4 more)

### Community 23 - "Android and iOS CI"
Cohesion: 0.15
Nodes (12): curSelect(), themeLabel(), any, b, dl, dlg, MORE_TABS, moreRow() (+4 more)

### Community 24 - "Meal Builder"
Cohesion: 0.17
Nodes (6): BaseHTTPRequestHandler, b64(), H, Tiny stand-in for Google's OAuth endpoints, used by the Worker tests., H, Stand-in for llama.cpp: python3 tests/mock_llama.py 9200. Answers /v1/chat/compl

### Community 25 - "CSV Parsing and Normalizing"
Cohesion: 0.29
Nodes (13): shAct(), shAllTicked(), shBestOf(), shCountText(), shCur(), shEmptyText(), shRowsHtml(), shSave() (+5 more)

### Community 26 - "Sync Tests"
Cohesion: 0.18
Nodes (13): accountView(), appBanner(), appView(), hasData(), importView(), sbCollapsed(), siteFooter(), tourCard() (+5 more)

### Community 27 - "Prices View"
Cohesion: 0.23
Nodes (12): lookupBarcode(), offNutrients(), packOf(), r1(), shBadge(), shBusy(), shFill(), shLookup() (+4 more)

### Community 28 - "Charts and Trends"
Cohesion: 0.24
Nodes (9): choose(), hide(), idOf(), items, li, place(), render(), show() (+1 more)

### Community 29 - "Deploy and D1 Docs"
Cohesion: 0.2
Nodes (12): addTo(), catOf(), dayStat(), nutritionCard(), nutritionRows(), periodHtml(), setPeriod(), trendsCost() (+4 more)

### Community 30 - "Security Tests"
Cohesion: 0.17
Nodes (11): Continuous deployment, Deploy, Fonts, How it works, Install on Android with F-Droid, Install on iPhone (sideloading), License, Meal cost (+3 more)

### Community 31 - "Service Worker"
Cohesion: 0.26
Nodes (12): android-latest release APK, ios-latest release unsigned IPA, Get the app page (install options), .github/workflows/android.yml, scripts/fdroid.sh, Android CI workflow (android.yml), In-app Android updates (AppUpdatePlugin), Signing keys in GitHub Actions cache (keepalive.yml) (+4 more)

### Community 32 - "Android MainActivity"
Cohesion: 0.31
Nodes (11): estInfo(), fmtAmount(), issue(), macroLine(), macros(), money(), priceRow(), psumHtml() (+3 more)

### Community 33 - "Build Config 33"
Cohesion: 0.25
Nodes (11): launchd agents for llama-server and tunnel, Receipt safety (strict schema, validation, review before apply), Worker secrets (LLAMA_URL, LLAMA_KEY, CF_ACCESS_*), Cloudflare Access service token, Cloudflare Tunnel (cloudflared, llama-config.yml), Layered defence for the public model endpoint, API key rotation, llama.cpp llama-server and model (+3 more)

### Community 35 - "Build Config 35"
Cohesion: 0.28
Nodes (9): afRate(), canon(), ingEntry(), mealToday(), openDiary(), perUnit(), valueRows(), savedMealItems() (+1 more)

### Community 36 - "Build Config 36"
Cohesion: 0.39
Nodes (9): shListBar(), shLoad(), shLow(), shMetrics(), shMinBar(), shopView(), shTableHtml(), shVal() (+1 more)

### Community 37 - "Build Config 37"
Cohesion: 0.28
Nodes (9): counts(), filteredFoods(), offerCounts(), priceBodyHtml(), pricesView(), refCard(), refreshMeta(), refreshPriceBody() (+1 more)

### Community 38 - "Build Config 38"
Cohesion: 0.5
Nodes (9): barChart(), chartFrame(), CHH(), CHW(), dDM(), lineChart(), niceMax(), priceHistoryCard() (+1 more)

### Community 39 - "Web Build Script"
Cohesion: 0.22
Nodes (8): Facts that matter, Handoff notes, Hosting the model, limits, safety, Layout, pantry, Look and icon, Open items, Receipt parsing and access control, Where things live

### Community 40 - "Community 40"
Cohesion: 0.32
Nodes (5): importBiometrics(), importFile(), sniffFile(), openPlus(), rcOk()

### Community 41 - "Community 41"
Cohesion: 0.29
Nodes (8): Barcode lookup (Open Food Facts, USDA, ML Kit), Open items and parked work, Account and cloud data deletion, Privacy policy page, Third-party lookups (Open Food Facts, USDA, Open Prices, BLS), Backup, CSV export and share image, Local-first privacy (localStorage, CSP connect-src self), Terms of service page

### Community 42 - "Community 42"
Cohesion: 0.4
Nodes (4): Cronometer sync, Notes, Set up, Use

### Community 43 - "Community 43"
Cohesion: 0.67
Nodes (3): check(), Hostile input: names and files built to inject markup or break lookups. Needs te, sweep()

### Community 44 - "Community 44"
Cohesion: 0.5
Nodes (3): copy, SHELL, u

## Knowledge Gaps
- **211 isolated node(s):** `HOME`, `args`, `PROFILE`, `OUT`, `BASE` (+206 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `$()` connect `Import and Merge Foods` to `Shop and Barcode Lookup`, `Android MainActivity`, `Dates and Diary Navigation`, `Build Config 35`, `Shop Table and Scanning`, `Build Config 37`, `Costing and Day View`, `Worker API and Sessions`, `Theme, Dialogs, More Screen`, `Add Food Page`, `Community 40`, `Pantry`, `Android Update Plugin`, `Entry, Offer and Budget Dialogs`, `Mock Google Server`, `Account and Shell Views`, `CSV Parsing and Normalizing`, `Prices View`?**
  _High betweenness centrality (0.141) - this node is a cross-community bridge._
- **Why does `fetch()` connect `Meal Forms and Diary Actions` to `Cronometer Sync Tool`, `Import and Merge Foods`, `Android Update Plugin`, `Docs: Features and Privacy`, `Prices View`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Why does `set()` connect `Nutrition Cards and Periods` to `Prices View`, `Build Config 37`, `Import and Merge Foods`?**
  _High betweenness centrality (0.103) - this node is a cross-community bridge._
- **Are the 46 inferred relationships involving `$()` (e.g. with `afResults()` and `afPreview()`) actually correct?**
  _`$()` has 46 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `money()` (e.g. with `costCard()` and `dzItem()`) actually correct?**
  _`money()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `fetch()` (e.g. with `state()` and `make()`) actually correct?**
  _`fetch()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `appView()` (e.g. with `progNav()` and `progressView()`) actually correct?**
  _`appView()` has 15 INFERRED edges - model-reasoned connections that need verification._