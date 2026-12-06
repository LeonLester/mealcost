from playwright.sync_api import sync_playwright
BASE = 'http://localhost:8765/'
SH = 'shots/'
MEALS = {
  'Protein oats': ('Breakfast', [('Rolled oats',70,'g'),('Milk, semi-skimmed 1.5%',250,'ml'),('Blueberries',80,'g'),('Whey protein',30,'g')]),
  'Chicken rice bowl': ('Lunch', [('Chicken breast, raw',180,'g'),('Basmati rice, dry',80,'g'),('Carrots',100,'g'),('Olive oil, extra virgin',10,'g')]),
  'Beef and potatoes': ('Dinner', [('Beef mince',150,'g'),('Potato',300,'g'),('Tomato',100,'g')]),
  'Skyr and berries': ('Snacks', [('Skyr, plain',200,'g'),('Mixed berries, frozen',100,'g'),('Honey',10,'g')]),
  'Egg scramble': ('Breakfast', [('Eggs, large',3,'item'),('Eidam cheese 30%',30,'g'),('Tomato',80,'g')]),
  'Pork and sweet potato': ('Dinner', [('Pork roast, raw',160,'g'),('Sweet potato',250,'g'),('Cabbage',120,'g')]),
}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width':1500,'height':844}, device_scale_factor=2, locale='en-US')
    pg = ctx.new_page()
    pg.goto(BASE); pg.click('text=Try it with sample data'); pg.wait_for_selector('.dz-sum')
    pg.evaluate("MealTheme.set('light'); localStorage.setItem('mcc.tour','1'); document.querySelector('#toast').style.display='none'")
    pg.reload(); pg.wait_for_selector('.dz-sum'); pg.evaluate("document.querySelector('#toast').style.display='none'")
    # 1 diary
    pg.wait_for_timeout(400); pg.screenshot(path=SH+'diary.png')
    # 2 price dialog
    pg.click('.costbtn[data-act=line-price] >> nth=0'); pg.wait_for_selector('#lpform')
    pg.fill('#lp-price', '1.60'); pg.check('input[name=lp-scope][value=from]'); pg.wait_for_timeout(200)
    pg.screenshot(path=SH+'price.png'); pg.keyboard.press('Escape')
    # meals + plan
    pg.evaluate("""(M) => { const S = window.__mealcost.S;
      for (const [n,[slot,items]] of Object.entries(M)) S.meals[n] = { servings: 1, slot, items: items.map(([name,qty,unit]) => ({name,qty,unit})) };
      saveAll(); }""", MEALS)
    pg.set_viewport_size({'width':1500,'height':1100})
    pg.goto(BASE + '#plan'); pg.reload(); pg.evaluate("document.querySelector('#toast').style.display='none'"); pg.wait_for_selector('.pl-grid'); pg.evaluate("MealTheme.set('light'); PL.month='2026-12'; render()")
    plan = [
      ['Protein oats','Chicken rice bowl','Beef and potatoes','Skyr and berries'],
      ['Egg scramble','Chicken rice bowl','Pork and sweet potato','Skyr and berries'],
      ['Protein oats','Beef and potatoes','Chicken rice bowl','Skyr and berries'],
    ]
    cells = [(d, s) for d in range(1, 32) for s in range(4)]
    stops = [0, 6, 16, 36, 64, 96, 124]
    done = 0
    for si, stop in enumerate(stops):
        pg.evaluate("""([cells, plan, a, b]) => { for (let i = a; i < b; i++) { const [d, s] = cells[i]; const dt = '2026-12-' + String(d).padStart(2,'0');
            plFill(dt, s, { meal: plan[d % 3][s], sv: 1 }, 'once'); } render(); }""", [cells, plan, done, stop]); done = stop
        pg.wait_for_timeout(250); pg.screenshot(path=f'{SH}plan{si}.png')
    # grocery
    pg.evaluate("pantryAdd('Rolled oats', 600, 'g'); pantryAdd('Whey protein', 400, 'g'); pantryAdd('Olive oil, extra virgin', 500, 'g'); store.set('pantry', S.pantry); GR.range = 'wk:2026-12-07'; GR.by = 'aisle'")
    pg.goto(BASE + '#groceries'); pg.wait_for_selector('.gr-row')
    pg.evaluate("GR.range = 'wk:2026-12-07'; MealTheme.set('light'); render()"); pg.wait_for_timeout(200)
    pg.screenshot(path=SH+'groc0.png')
    pg.check('.gr-ck input >> nth=0'); pg.check('.gr-ck input >> nth=1'); pg.wait_for_timeout(200)
    pg.screenshot(path=SH+'groc1.png')
    print(pg.evaluate("document.querySelector('.pl-stats, .pl-stat') && [...document.querySelectorAll('.pl-stat')].map(e=>e.innerText.replace(/\\n/g,' '))"))
    b.close()
