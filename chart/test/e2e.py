# Mila Chart browser e2e (private headless Chrome, local server only).
import os, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8827"
HERE = os.path.dirname(os.path.abspath(__file__))
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (" " + str(extra) if extra else ""))
    if not ok: fails.append(name)

csv_path = os.path.join(HERE, "_data.csv")
open(csv_path, "w", encoding="utf-8").write("City,Pop\nA,10\nB,20\n")

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
    pg = br.new_page(viewport={"width": 1280, "height": 950})
    bad = []
    pg.on("request", lambda r: bad.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)
    pg.goto(BASE + "/", wait_until="networkidle")
    check("core loaded", pg.evaluate("typeof window.MilaCore !== 'undefined'"))
    check("counts show sample data", "6 categories" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    nonwhite = pg.evaluate("""() => {
      const cv = document.getElementById('cv');
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 401) { if (d[i] < 245 || d[i+1] < 245 || d[i+2] < 245) n++; }
      return n;
    }""")
    check("canvas has chart pixels", nonwhite > 40, str(nonwhite))
    # --- switch to pie (free) ---
    pg.click('#types button[data-t="pie"]')
    pg.wait_for_timeout(250)
    check("pie renders + counts update", "pie chart" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    # --- doughnut gated for free ---
    pg.click('#types button[data-t="doughnut"]')
    check("doughnut gated for free", "Pro feature" in pg.inner_text("#err"), pg.inner_text("#err")[:70])
    # --- add dataset gated for free ---
    pg.click('#types button[data-t="bar"]')
    pg.click("#addds")
    check("add dataset gated for free", "Pro feature" in pg.inner_text("#err"))
    # --- theme gated for free ---
    pg.select_option("#theme", "sunset")
    check("theme gated for free", "Pro feature" in pg.inner_text("#err"))
    check("theme stays lagoon", pg.input_value("#theme") == "lagoon")
    # --- CSV import gated for free ---
    pg.click("#csvbtn")
    check("csv gated for free", "Pro feature" in pg.inner_text("#err"))
    # --- hi-res gated for free ---
    pg.select_option("#scale", "2")
    pg.click("#pngbtn")
    check("2x gated for free", "Pro feature" in pg.inner_text("#err"))
    check("scale reset to 1", pg.input_value("#scale") == "1")
    # --- edit data: type new values, chart + counts update ---
    pg.fill("#data", "A,10\nB,30\nC,20")
    pg.wait_for_function("document.getElementById('counts').textContent.includes('3 categories')", timeout=5000)
    check("data edit updates chart", "3 categories" in pg.inner_text("#counts"))
    # --- PNG export (free, 1x) ---
    with pg.expect_download() as di:
        pg.click("#pngbtn")
    png_path = os.path.join(HERE, "_chart.png"); di.value.save_as(png_path)
    data = open(png_path, "rb").read()
    check("png downloads with PNG magic", data[:4] == b"\x89PNG" and len(data) > 8000, str(len(data)))
    import struct
    w, h = struct.unpack(">II", data[16:24])
    check("png is 920x620 at 1x", (w, h) == (920, 620), str((w, h)))
    # --- SVG gated for free ---
    pg.click("#svgbtn")
    check("svg gated for free", "Pro feature" in pg.inner_text("#err"))
    # --- Pro unlock with a (fake, local-only) key in storage ---
    pg.evaluate("localStorage.setItem('mch_pro_key', JSON.stringify('MILA-TEST-TEST-TEST-TEST'))")
    pg.reload(wait_until="networkidle")
    check("counts show Pro after key", "Pro" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    pg.click('#types button[data-t="doughnut"]')
    pg.wait_for_timeout(250)
    check("doughnut renders with Pro", "doughnut chart" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    # --- CSV import with Pro ---
    pg.set_input_files("#csvfile", csv_path)
    pg.wait_for_function("document.getElementById('counts').textContent.includes('2 categories')", timeout=10000)
    check("csv import works with Pro", "2 categories" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    # --- 2x PNG with Pro ---
    pg.select_option("#scale", "2")
    with pg.expect_download() as di2:
        pg.click("#pngbtn")
    png2_path = os.path.join(HERE, "_chart2x.png"); di2.value.save_as(png2_path)
    data2 = open(png2_path, "rb").read()
    w2, h2 = struct.unpack(">II", data2[16:24])
    check("png is 1840x1240 at 2x", (w2, h2) == (1840, 1240), str((w2, h2)))
    # --- SVG export with Pro ---
    with pg.expect_download() as di3:
        pg.click("#svgbtn")
    svg_path = os.path.join(HERE, "_chart.svg"); di3.value.save_as(svg_path)
    svg = open(svg_path, encoding="utf-8").read()
    check("svg downloads with svg root", svg.startswith("<svg") and "<path" in svg, str(len(svg)))
    # --- theme change with Pro ---
    pg.select_option("#theme", "sunset")
    pg.wait_for_timeout(250)
    check("theme changes with Pro", pg.evaluate("localStorage.getItem('mch_ui').includes('sunset')"))
    check("zero non-GET requests", len(bad) == 0, bad[:3])
    # --- mobile width ---
    pg2 = br.new_page(viewport={"width": 390, "height": 844})
    for p in ["/", "/bar-chart-maker", "/line-chart-maker", "/pie-chart-maker", "/pro"]:
        pg2.goto(BASE + p, wait_until="networkidle")
        wpx = pg2.evaluate("document.documentElement.scrollWidth")
        check("no overflow 390px " + p, wpx <= 400, wpx)
    br.close()
print("E2E " + ("FAIL: " + ",".join(fails) if fails else "PASS"))
sys.exit(1 if fails else 0)
