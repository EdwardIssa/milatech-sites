# Mila Word Search browser e2e (private headless Chrome, local server only).
import sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8821"
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (" " + str(extra) if extra else ""))
    if not ok: fails.append(name)

DIRS = [(0,1),(1,1),(1,0),(1,-1),(0,-1),(-1,-1),(-1,0),(-1,1)]
def find(grid, word):
    n = len(grid)
    for r in range(n):
        for c in range(n):
            for dr, dc in DIRS:
                i = 0
                while i < len(word):
                    rr, cc = r + i*dr, c + i*dc
                    if rr < 0 or cc < 0 or rr >= n or cc >= n or grid[rr][cc] != word[i]: break
                    i += 1
                if i == len(word): return (r, c, dr, dc)
    return None

def read_grid(pg):
    rows = pg.eval_on_selector_all("#grid tr", "trs => trs.map(tr => Array.from(tr.querySelectorAll('td')).map(td => td.textContent).join(''))")
    return rows
def read_bank(pg):
    return pg.eval_on_selector_all("#bank li", "els => els.map(e => e.getAttribute('data-word'))")

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
    pg = br.new_page(viewport={"width": 1280, "height": 900})
    bad = []
    pg.on("request", lambda r: bad.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)
    pg.goto(BASE + "/", wait_until="networkidle")
    check("core loaded", pg.evaluate("typeof window.MilaCore !== 'undefined'"))
    grid, bank = read_grid(pg), read_bank(pg)
    check("home grid rendered", len(grid) >= 10 and all(len(r) == len(grid) for r in grid), str(len(grid)))
    check("home bank has words", len(bank) >= 10, str(len(bank)))
    missing = [w for w in bank if not find(grid, w)]
    check("every home word findable in rendered grid", not missing, missing[:3])
    # custom word list
    pg.fill("#words", "CAT\nDOG\nBIRD\nFISH\nLION\nBEAR")
    pg.select_option("#size", "10")
    pg.select_option("#dirs", "easy")
    pg.click("[data-act='generate']")
    grid, bank = read_grid(pg), read_bank(pg)
    check("custom list bank", sorted(bank) == sorted(["CAT", "DOG", "BIRD", "FISH", "LION", "BEAR"]), bank)
    missing = [w for w in bank if not find(grid, w)]
    check("every custom word findable", not missing, missing[:3])
    # click-to-find: click first and last cell of the first bank word
    w0 = bank[0]; spot = find(grid, w0)
    r, c, dr, dc = spot
    pg.click(f"#grid td[data-r='{r}'][data-c='{c}']")
    pg.click(f"#grid td[data-r='{r + dr*(len(w0)-1)}'][data-c='{c + dc*(len(w0)-1)}']")
    check("click-to-find marks word", pg.evaluate("document.querySelectorAll('#bank li.done').length") == 1)
    check("found counter updates", "1 of 6" in pg.inner_text("#found-count"), pg.inner_text("#found-count"))
    # theme page loads its own list
    pg.goto(BASE + "/animals-word-search", wait_until="networkidle")
    grid, bank = read_grid(pg), read_bank(pg)
    check("animals page bank", len(bank) == 16, str(len(bank)))
    missing = [w for w in bank if not find(grid, w)]
    check("animals words findable", not missing, missing[:3])
    # print sheet: free print includes puzzle + footer line, print media shows only the sheet
    pg.click("[data-act='print']")
    sheet = pg.inner_html("#printsheet")
    check("printsheet has grid + words", "ps-grid" in sheet and "ELEPHANT" in sheet)
    check("free print carries footer line", "Made with Mila Word Search" in sheet)
    pg.emulate_media(media="print")
    vis = pg.evaluate("getComputedStyle(document.getElementById('printsheet')).display")
    tool_vis = pg.evaluate("getComputedStyle(document.getElementById('app')).display")
    check("print media shows sheet only", vis == "block" and tool_vis == "none", vis + "/" + tool_vis)
    pg.emulate_media(media="screen")
    # answer key is Pro-gated for free users
    pg.click("[data-act='answer']")
    err = pg.inner_text("#err")
    check("answer key gated for free", "Pro feature" in err, err[:80])
    # with a key in localStorage the solution shows (client-side gate, same as fleet pattern)
    pg.evaluate("localStorage.setItem('mws_pro_key', JSON.stringify('MILA-TEST-TEST-TEST-TEST'))")
    pg.click("[data-act='answer']")
    check("answer key shows solution with key", pg.evaluate("document.querySelectorAll('#grid td.sol').length") > 0)
    pg.click("[data-act='print']")
    sheet = pg.inner_html("#printsheet")
    check("pro print drops footer line", "Made with Mila Word Search" not in sheet)
    check("zero non-GET requests", len(bad) == 0, bad[:3])
    pg2 = br.new_page(viewport={"width": 390, "height": 844})
    for p in ["/", "/printable-word-search", "/animals-word-search", "/word-search-by-grade", "/pro"]:
        pg2.goto(BASE + p, wait_until="networkidle")
        w = pg2.evaluate("document.documentElement.scrollWidth")
        check("no overflow 390px " + p, w <= 400, w)
    br.close()
print("E2E " + ("FAIL: " + ",".join(fails) if fails else "PASS"))
sys.exit(1 if fails else 0)
