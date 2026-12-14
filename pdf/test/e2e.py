# Mila PDF browser e2e (private headless Chromium, local server only).
# Merge two real PDFs, split one by ranges (ZIP), rotate one; verify downloads,
# the in-page self-check text, no-upload (no POST / no file-size request bodies),
# and 390px mobile overflow on the main pages.
import os, sys, zipfile
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8799"
HERE = os.path.dirname(os.path.abspath(__file__))
FIX = os.path.join(HERE, "fixtures")
OUT = os.path.join(HERE, "out_e2e")
os.makedirs(OUT, exist_ok=True)
A = os.path.join(FIX, "a.pdf"); B = os.path.join(FIX, "b.pdf")
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (" " + str(extra) if extra else ""))
    if not ok: fails.append(name)

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
    ctx = br.new_context(accept_downloads=True, viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    posts = []
    pg.on("request", lambda r: posts.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)

    # ---- merge ----
    pg.goto(BASE + "/", wait_until="networkidle")
    pg.set_input_files("#file", [A, B])
    pg.wait_for_selector("#go", timeout=20000)
    pg.wait_for_function("document.querySelectorAll('.fc').length===2 && document.body.innerText.includes('3 pages') && document.body.innerText.includes('2 pages')", timeout=20000)
    with pg.expect_download(timeout=30000) as dl:
        pg.click("#go")
    d = dl.value; d.save_as(os.path.join(OUT, "merged.pdf"))
    check("merge download name", d.suggested_filename == "merged.pdf", d.suggested_filename)
    pg.wait_for_selector(".result", timeout=20000)
    check("merge self-check text", "Checked: every result was re-opened" in pg.inner_text("#out"))

    # ---- split ----
    pg.goto(BASE + "/split-pdf", wait_until="networkidle")
    pg.set_input_files("#file", A)
    pg.wait_for_selector("#sspec", timeout=20000)
    pg.fill("#sspec", "1-2, 3")
    pg.wait_for_function("document.querySelector('#splan') && document.querySelector('#splan').textContent.includes('2 PDFs')", timeout=20000)
    with pg.expect_download(timeout=30000) as dl:
        pg.click("#go")
    d = dl.value; zp = os.path.join(OUT, "a-split.zip"); d.save_as(zp)
    names = zipfile.ZipFile(zp).namelist()
    check("split zip has 2 pdfs", len(names) == 2 and all(n.endswith(".pdf") for n in names), names)

    # ---- rotate ----
    pg.goto(BASE + "/rotate-pdf", wait_until="networkidle")
    pg.set_input_files("#file", A)
    pg.wait_for_selector("[data-rot='90']", timeout=20000)
    pg.click("[data-rot='90']")
    with pg.expect_download(timeout=30000) as dl:
        pg.click("#go")
    d = dl.value; d.save_as(os.path.join(OUT, "a-rotated.pdf"))
    check("rotate download", d.suggested_filename.endswith("-rotated.pdf"), d.suggested_filename)

    # ---- no upload: zero non-GET requests the whole run ----
    check("no non-GET requests (no upload)", len(posts) == 0, posts[:3])

    # ---- mobile overflow ----
    pg2 = br.new_page(viewport={"width": 390, "height": 844})
    for path_ in ["/", "/split-pdf", "/rotate-pdf", "/pro", "/guides/how-to-merge-pdf"]:
        pg2.goto(BASE + path_, wait_until="networkidle")
        w = pg2.evaluate("document.documentElement.scrollWidth")
        check("mobile 390 no overflow " + path_, w <= 391, w)
    br.close()

print("E2E FAILS:", fails if fails else "none")
sys.exit(1 if fails else 0)
