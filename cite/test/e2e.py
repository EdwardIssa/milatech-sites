# Mila Cite browser e2e (private headless Chrome, local server).
import os, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8797"
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (" " + str(extra) if extra else ""))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
    pg = br.new_page(viewport={"width": 1280, "height": 900})
    pg.goto(BASE + "/", wait_until="networkidle")
    check("engine loaded", pg.evaluate("typeof window.CSL !== 'undefined' && typeof window.MilaEngine !== 'undefined'"))
    pg.fill("#authors", "Grady, J. S.\nHer, M.\nMoreno, G.\nPerez, C.\nYelinek, J.")
    pg.fill("#title", "Emotions in storybooks: A comparison of storybooks that represent ethnic and racial groups in the United States")
    pg.fill("#container", "Psychology of Popular Media Culture")
    pg.fill("#year", "2019"); pg.fill("#volume", "8"); pg.fill("#issue", "3"); pg.fill("#pages", "207-217"); pg.fill("#doi", "10.1037/ppm0000185")
    pg.click("#add")
    pg.wait_for_function("document.querySelector('#bib').innerText.includes('Grady')", timeout=15000)
    bib = pg.inner_text("#bib")
    check("APA bibliography renders", "Grady, J. S." in bib and "(2019)" in bib and "10.1037/ppm0000185" in bib, bib[:120])
    pg.select_option("#style", "mla")
    pg.wait_for_function("document.querySelector('#bib').innerText.includes('et al.')", timeout=15000)
    check("MLA reformat", True)
    pg.select_option("#style", "apa")
    # DOI lookup via Crossref (live)
    pg.fill("#doi", "10.1037/ppm0000185"); pg.click("#lookup")
    try:
        pg.wait_for_function("document.querySelector('#msg').innerText.includes('Found it on Crossref')", timeout=25000)
        check("DOI lookup fills form", pg.input_value("#container") == "Psychology of Popular Media Culture", pg.input_value("#container"))
    except Exception as e:
        check("DOI lookup fills form", False, str(e)[:100] + " msg=" + pg.inner_text("#msg"))
    pg2 = br.new_page(viewport={"width": 390, "height": 844})
    for p in ["/", "/apa-citation-generator", "/chicago-citation-generator", "/pro"]:
        pg2.goto(BASE + p, wait_until="networkidle")
        w = pg2.evaluate("document.documentElement.scrollWidth")
        check("no overflow 390px " + p, w <= 400, w)
    br.close()
print("E2E " + ("FAIL: " + ",".join(fails) if fails else "PASS"))
sys.exit(1 if fails else 0)
