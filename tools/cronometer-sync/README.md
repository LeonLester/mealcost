# Cronometer sync

Downloads your Cronometer exports on a schedule so you can drop them into the Meal cost app. Personal use only. Cronometer has no public API, so this drives the website with your own signed-in browser profile. Your password is never stored: you sign in once in a real window and the session stays in a local folder (`~/.mealcost-cronometer`).

## Set up

    cd tools/cronometer-sync
    npm install
    npx playwright install chromium     # or skip this and add --channel chrome to every command

## Use

    node sync.mjs login                 # sign in once, then close the window
    node sync.mjs run                   # one CSV per custom recipe -> ~/Downloads/cronometer/recipe-ID-name.csv
    node sync.mjs run --recipe tzatziki --limit 3   # only some recipes, handy for a first test
    node sync.mjs run --servings        # also try the food entries export (best effort)
    node sync.mjs explore --page '#custom-recipes'   # list buttons if Cronometer changes its layout
    node sync.mjs build                 # re-make mealcost-recipes.json from the CSVs already downloaded
    node sync.mjs install               # weekly macOS job (Monday 07:00). Follow the printed launchctl line.

Options: `--out DIR`, `--headed` (watch it work), `--channel chrome`, `--profile DIR`.

Exit codes: 0 done, 1 an export failed (a screenshot is saved next to the files), 2 not signed in. When the session expires, run `login` again.

## Notes

- Cronometer only exports one recipe at a time (open it, then the three-dot menu, then Export to CSV File), so the tool does that for every recipe in the list. It is tested against a stand-in page only. The first real run may need a small selector fix. Run with `--headed`, and if it fails, send the `error-recipes.png` screenshot and the output of `explore`.
- Keep the downloaded CSVs out of git. The repo ignores `*.csv`.

- `run` finishes by writing `mealcost-recipes.json` next to the CSVs (ingredients in g, ml or item; cups, spoons and ounces are converted, and anything approximate is printed). In Meal cost, drop that file on the page: it adds each recipe under the same name, so logged recipes are costed from their ingredients. Existing recipes with the same name are replaced.
- The recipe CSV layout was not verified against a real export. The reader looks for an ingredient/name column and an amount column (with an optional unit column) and prints what it could not read.
