# Mila Seating browser e2e (private headless Chrome, local server only).
import os, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8825"
HERE = os.path.dirname(os.path.abspath(__file__))
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (" " + str(extra) if extra else ""))
    if not ok: fails.append(name)

csv_path = os.path.join(HERE, "_guests.csv")
open(csv_path, "w", encoding="utf-8").write("Name,Side\nZoe Ray,Bride\nYan Lee,Groom\n")

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
    pg = br.new_page(viewport={"width": 1280, "height": 950})
    bad = []
    pg.on("request", lambda r: bad.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)
    pg.goto(BASE + "/", wait_until="networkidle")
    check("core loaded", pg.evaluate("typeof window.MilaCore !== 'undefined'"))
    check("preset renders 2 tables, 16 seats", "16 seats" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    check("board has 16 seat elements", pg.evaluate("document.querySelectorAll('#board .seat').length") == 16)
    # --- add names ---
    pg.fill("#names", "Ann Smith\nBob Lee")
    pg.click("#addnames")
    check("pool has 2 chips", pg.evaluate("document.querySelectorAll('#pool .chip').length") == 2)
    # --- click-to-place Ann on seat 1 ---
    pg.click("#pool .chip >> nth=0")
    pg.click("#board .table .seat >> nth=0")
    check("Ann seated via click-to-place", pg.evaluate("document.querySelectorAll('#board .seat.occ').length") == 1 and "Ann Smith" in pg.inner_text("#board .seat.occ >> nth=0"))
    check("counts show 1 seated", "1 seated" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    # --- HTML5 drag Bob onto seat 3 ---
    pg.evaluate("""() => {
      const chip = document.querySelectorAll('#pool .chip')[0];
      const seat = document.querySelectorAll('#board .seat')[2];
      const dt = new DataTransfer();
      chip.dispatchEvent(new DragEvent('dragstart', {dataTransfer: dt, bubbles: true}));
      seat.dispatchEvent(new DragEvent('dragover', {dataTransfer: dt, bubbles: true, cancelable: true}));
      seat.dispatchEvent(new DragEvent('drop', {dataTransfer: dt, bubbles: true, cancelable: true}));
    }""")
    check("Bob seated via drag", pg.evaluate("document.querySelectorAll('#board .seat.occ').length") == 2)
    # --- free seat limit: 16 + 20 = 36 > 30 blocked, +14 = 30 ok ---
    pg.fill("#tseats", "20")
    pg.click("#addtable")
    check("over-limit table blocked with Pro message", "Pro feature" in pg.inner_text("#err"), pg.inner_text("#err")[:70])
    pg.fill("#tseats", "14")
    pg.click("#addtable")
    check("30-seat chart allowed", "30 seats" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    # --- CSV import gated for free ---
    pg.click("#csvbtn")
    check("csv gated for free", "Pro feature" in pg.inner_text("#err"))
    # --- PNG export (free) ---
    with pg.expect_download() as di:
        pg.click("#pngbtn")
    png_path = os.path.join(HERE, "_chart.png"); di.value.save_as(png_path)
    data = open(png_path, "rb").read()
    check("png downloads with PNG magic", data[:4] == b"\x89PNG" and len(data) > 5000, str(len(data)))
    # --- Pro unlock with a (fake, local-only) key in storage ---
    pg.evaluate("localStorage.setItem('mse_pro_key', JSON.stringify('MILA-TEST-TEST-TEST-TEST'))")
    pg.reload(wait_until="networkidle")
    check("counts show Pro after key", "Pro" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    pg.set_input_files("#csvfile", csv_path)
    pg.wait_for_function("document.getElementById('msg').textContent.includes('Imported 2')", timeout=10000)
    check("csv import works with Pro", "Imported 2" in pg.inner_text("#msg"), pg.inner_text("#msg")[:60])
    # --- PDF export (Pro) ---
    with pg.expect_download() as di2:
        pg.click("#pdfbtn")
    pdf_path = os.path.join(HERE, "_chart.pdf"); di2.value.save_as(pdf_path)
    pdata = open(pdf_path, "rb").read()
    check("pdf downloads with PDF magic", pdata[:5] == b"%PDF-" and b"Seat 1" in pdata, str(len(pdata)))
    # --- save + load library (Pro) ---
    pg.fill("#libname", "E2E chart")
    pg.click("#savechart")
    check("chart saved to library", pg.evaluate("Array.from(document.querySelectorAll('#libsel option')).some(o => o.value === 'E2E chart')"))
    pg.click("#newchart")
    check("new chart resets seats", "0 seats" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    pg.select_option("#libsel", "E2E chart")
    pg.click("#loadchart")
    check("saved chart loads back", "30 seats" in pg.inner_text("#counts"), pg.inner_text("#counts"))
    check("zero non-GET requests", len(bad) == 0, bad[:3])
    # --- mobile width ---
    pg2 = br.new_page(viewport={"width": 390, "height": 844})
    for p in ["/", "/classroom-seating-chart-maker", "/wedding-seating-chart-maker", "/event-seating-chart-maker", "/pro"]:
        pg2.goto(BASE + p, wait_until="networkidle")
        w = pg2.evaluate("document.documentElement.scrollWidth")
        check("no overflow 390px " + p, w <= 400, w)
    br.close()
print("E2E " + ("FAIL: " + ",".join(fails) if fails else "PASS"))
sys.exit(1 if fails else 0)
