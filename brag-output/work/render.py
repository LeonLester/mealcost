import sys, os, shutil
from playwright.sync_api import sync_playwright
FPS, DUR = 30, 21
only = [float(x) for x in sys.argv[1:]]
os.makedirs('frames', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':1920,'height':1080})
    pg.goto('file://' + os.path.abspath('video.html')); pg.evaluate('window.ready'); pg.wait_for_timeout(300)
    times = only if only else [i / FPS for i in range(FPS * DUR)]
    for t in times:
        pg.evaluate(f'render({t})'); pg.evaluate('new Promise(r=>requestAnimationFrame(()=>r()))')
        # let a swapped image finish decoding
        pg.evaluate("Promise.all([...document.images].map(i=>i.decode().catch(()=>0)))")
        name = f'frames/f{int(round(t*FPS)):04d}.jpg' if not only else f'still_{t:.2f}.png'
        pg.screenshot(path=name, type='jpeg' if not only else 'png', **({'quality':95} if not only else {}))
    b.close()
