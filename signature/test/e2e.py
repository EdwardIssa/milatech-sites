# Mila Signature browser e2e (private headless Chrome, local server only).
import os, struct, subprocess, sys, time
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BASE = "http://127.0.0.1:8824"
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (" " + str(extra) if extra else ""))
    if not ok: fails.append(name)

def png_dims(data):
    assert data[:4] == b"\x89PNG", "not png"
    w, h = struct.unpack(">II", data[16:24])
    return w, h

srv = subprocess.Popen(["node", os.path.join(HERE, "serve.mjs"), "8824"], cwd=ROOT,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:
            import urllib.request
            urllib.request.urlopen(BASE + "/", timeout=2); break
        except Exception:
            time.sleep(0.2)
    with sync_playwright() as pw:
        br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
        pg = br.new_page(viewport={"width": 1280, "height": 900})
        bad = []
        pg.on("request", lambda r: bad.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)
        pg.goto(BASE + "/", wait_until="networkidle")
        check("core loaded", pg.evaluate("typeof window.MilaSignature !== 'undefined'"))
        check("font grid has 20 cards", pg.evaluate("document.querySelectorAll('.fontcard').length") == 20)
        check("12 pro badges in grid", pg.evaluate("document.querySelectorAll('.fontcard .probadge').length") == 12)
        pg.fill("#sig-name", "Ada Lovelace")
        pg.wait_for_timeout(1200)
        ink = pg.evaluate("""() => { const c = document.getElementById('sig-canvas'); const x = c.getContext('2d');
          const d = x.getImageData(0, 0, c.width, c.height).data; let a = 0; for (let i = 3; i < d.length; i += 4) a += d[i]; return a; }""")
        check("typed signature ink on preview canvas", ink > 10000, ink)
        prev_w = pg.evaluate("document.getElementById('sig-canvas').width")
        # free PNG download at 2x
        with pg.expect_download() as dl:
            pg.click("#dl-png")
        path = os.path.join(HERE, "_free.png"); dl.value.save_as(path)
        w, h = png_dims(open(path, "rb").read())
        check("free PNG is 2x preview width", w == prev_w * 2, f"{w} vs {prev_w * 2}")
        # pro font gated for free user
        pg.click(".fontcard[data-family='Alex Brush']")
        pg.click("#dl-png")
        pg.wait_for_timeout(300)
        msg = pg.inner_text("#sig-msg")
        check("pro font download gated with upsell", "Pro feature" in msg, msg[:60])
        # svg gated for free user
        pg.click(".fontcard[data-family='Great Vibes']")
        pg.click("#dl-svg")
        pg.wait_for_timeout(300)
        check("svg gated for free user", "Pro feature" in pg.inner_text("#sig-msg"))
        # hi-res gated
        pg.click("#dl-png-hi")
        pg.wait_for_timeout(300)
        check("hi-res gated for free user", "Pro feature" in pg.inner_text("#sig-msg"))
        # draw tab: free user cannot draw
        pg.click("#tab-draw")
        check("draw gate visible for free user", pg.is_visible("#draw-gate"))
        box = pg.locator("#draw-canvas").bounding_box()
        pg.mouse.move(box["x"] + 60, box["y"] + 150); pg.mouse.down()
        pg.mouse.move(box["x"] + 300, box["y"] + 120, steps=12); pg.mouse.up()
        ink2 = pg.evaluate("""() => { const c = document.getElementById('draw-canvas'); const x = c.getContext('2d');
          const d = x.getImageData(0, 0, c.width, c.height).data; let a = 0; for (let i = 3; i < d.length; i += 4) a += d[i]; return a; }""")
        check("free user draw leaves pad blank", ink2 == 0, ink2)
        pg.close()
        # --- pro session: localStorage key pre-seeded (server verify is a live-only check) ---
        ctx = br.new_context(viewport={"width": 1280, "height": 900})
        ctx.add_init_script("localStorage.setItem('msg_pro_key', JSON.stringify('MILA-AAAA-BBBB-CCCC-DDDD'))")
        pg = ctx.new_page()
        pg.on("request", lambda r: bad.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)
        pg.goto(BASE + "/draw-signature-online", wait_until="networkidle")
        check("pro: draw gate hidden", pg.is_hidden("#draw-gate"))
        box = pg.locator("#draw-canvas").bounding_box()
        pg.mouse.move(box["x"] + 60, box["y"] + 160); pg.mouse.down()
        pg.mouse.move(box["x"] + 200, box["y"] + 100, steps=10)
        pg.mouse.move(box["x"] + 340, box["y"] + 170, steps=10); pg.mouse.up()
        ink3 = pg.evaluate("""() => { const c = document.getElementById('draw-canvas'); const x = c.getContext('2d');
          const d = x.getImageData(0, 0, c.width, c.height).data; let a = 0; for (let i = 3; i < d.length; i += 4) a += d[i]; return a; }""")
        check("pro: drawn stroke has ink", ink3 > 5000, ink3)
        with pg.expect_download() as dl:
            pg.click("#dl-draw-png")
        path = os.path.join(HERE, "_drawn.png"); dl.value.save_as(path)
        w, h = png_dims(open(path, "rb").read())
        check("drawn PNG is pad size x2", (w, h) == (1800, 600), f"{w}x{h}")
        # pro typed: svg + hi-res
        pg.goto(BASE + "/", wait_until="networkidle")
        pg.fill("#sig-name", "Ada Lovelace"); pg.wait_for_timeout(900)
        with pg.expect_download() as dl:
            pg.click("#dl-svg")
        path = os.path.join(HERE, "_sig.svg"); dl.value.save_as(path)
        svg = open(path, encoding="utf-8").read()
        check("pro SVG carries name + font", "Ada Lovelace" in svg and "Great Vibes" in svg)
        prev_w = pg.evaluate("document.getElementById('sig-canvas').width")
        with pg.expect_download() as dl:
            pg.click("#dl-png-hi")
        path = os.path.join(HERE, "_hi.png"); dl.value.save_as(path)
        w, h = png_dims(open(path, "rb").read())
        check("hi-res PNG is 4x preview width", w == prev_w * 4, f"{w} vs {prev_w * 4}")
        # mobile width
        ctx2 = br.new_context(viewport={"width": 390, "height": 844})
        pg2 = ctx2.new_page()
        pg2.goto(BASE + "/", wait_until="networkidle")
        overflow = pg2.evaluate("document.documentElement.scrollWidth > 391")
        check("390px no horizontal overflow", not overflow)
        check("zero non-GET requests", len(bad) == 0, bad[:3])
        br.close()
finally:
    srv.terminate()
print("E2E FAILURES:", fails if fails else "none")
sys.exit(1 if fails else 0)
