# Mila Video Compressor browser e2e (private headless Chrome, local server only).
# The centerpiece: a REAL ffmpeg.wasm compression of the generated clip,
# verified by output bytes (smaller, valid MP4), not by UI claims.
import glob, os, sys
try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except Exception: pass
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8831"
HERE = os.path.dirname(os.path.abspath(__file__))
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (" " + str(extra) if extra else ""))
    if not ok: fails.append(name)

clips = glob.glob(os.path.join(HERE, "_clip.*"))
if not clips:
    print("E2E FAIL: no _clip file, run gen_clip.py first"); sys.exit(1)
CLIP = clips[0]
clip_size = os.path.getsize(CLIP)
print("clip:", CLIP, clip_size, "bytes")

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run", "--mute-audio"])
    pg = br.new_page(viewport={"width": 1280, "height": 1000})
    bad = []
    pg.on("request", lambda r: bad.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)
    pg.goto(BASE + "/", wait_until="networkidle")
    check("core loaded", pg.evaluate("typeof window.MilaCore !== 'undefined'"))
    check("drop zone present", pg.locator("#drop").count() == 1)

    # --- add the clip, metadata must be read from the file itself ---
    pg.set_input_files("#file", CLIP)
    pg.wait_for_function("document.getElementById('counts').textContent.includes('1 file')", timeout=15000)
    pg.wait_for_function(r"/\d+:\d{2}/.test(document.getElementById('queue').textContent) && document.getElementById('queue').textContent.includes('x')", timeout=20000)
    qtext = pg.inner_text("#queue")
    check("metadata read (duration + dimensions)", "reading info" not in qtext, qtext.strip()[:110])

    # --- free gates: target mode ---
    pg.click('#modes button[data-m="target"]')
    pg.click("#go")
    pg.wait_for_timeout(400)
    check("target mode gated for free", "Pro feature" in pg.inner_text("#err"), pg.inner_text("#err")[:60])
    pg.click('#modes button[data-m="quality"]')
    # --- free gates: webm output ---
    pg.click('#fmts button[data-f="webm"]')
    pg.click("#go")
    pg.wait_for_timeout(400)
    check("webm gated for free", "Pro feature" in pg.inner_text("#err"))
    pg.click('#fmts button[data-f="mp4"]')
    # --- free gates: batch ---
    pg.set_input_files("#file", CLIP)
    pg.wait_for_timeout(400)
    check("batch gated for free", "Pro feature" in pg.inner_text("#err"))
    check("queue still holds 1 file", "1 file" in pg.inner_text("#counts"), pg.inner_text("#counts"))

    # --- REAL free compression: quality/Balanced -> MP4 ---
    with pg.expect_download(timeout=420000) as di:
        pg.click("#go")
    out_path = os.path.join(HERE, "_out.mp4"); di.value.save_as(out_path)
    pg.wait_for_function("document.getElementById('msg').textContent.includes('Compression finished')", timeout=30000)
    data = open(out_path, "rb").read()
    check("output is an MP4 (ftyp box)", data[4:8] == b"ftyp", data[4:12])
    check("output smaller than input", 0 < len(data) < clip_size, "%d -> %d bytes" % (clip_size, len(data)))
    rtext = pg.inner_text("#results")
    check("results show real sizes + smaller", "smaller" in rtext and "MB" in rtext, rtext.strip()[:130])
    pg.screenshot(path=os.path.join(HERE, "_shot_done.png"))

    # --- Pro: target-size mode must land near the target ---
    pg.evaluate("localStorage.setItem('mvc_pro_key', JSON.stringify('MILA-TEST-TEST-TEST-TEST'))")
    pg.reload(wait_until="networkidle")
    check("Pro active after key", "Pro" in pg.inner_text("#msg"), pg.inner_text("#msg")[:60])
    pg.set_input_files("#file", CLIP)
    pg.wait_for_function("document.getElementById('counts').textContent.includes('1 file')", timeout=15000)
    pg.wait_for_function(r"/\d+:\d{2}/.test(document.getElementById('queue').textContent)", timeout=20000)
    pg.click('#modes button[data-m="target"]')
    pg.fill("#targetmb", "1")
    pg.dispatch_event("#targetmb", "change")
    with pg.expect_download(timeout=420000) as di2:
        pg.click("#go")
    out2_path = os.path.join(HERE, "_out_target.mp4"); di2.value.save_as(out2_path)
    data2 = open(out2_path, "rb").read()
    check("target output is an MP4", data2[4:8] == b"ftyp")
    check("target output within 15% over 1 MB target", 0 < len(data2) <= int(1.15 * 1024 * 1024), str(len(data2)))
    check("target output smaller than input", len(data2) < clip_size, str(len(data2)))
    check("zero non-GET requests", len(bad) == 0, bad[:3])

    # --- mobile width ---
    pg2 = br.new_page(viewport={"width": 390, "height": 844})
    for p in ["/", "/compress-mp4", "/compress-mov", "/compress-video-for-discord", "/pro"]:
        pg2.goto(BASE + p, wait_until="networkidle")
        wpx = pg2.evaluate("document.documentElement.scrollWidth")
        check("no overflow 390px " + p, wpx <= 400, wpx)
    br.close()
print("E2E " + ("FAIL: " + ",".join(fails) if fails else "PASS"))
sys.exit(1 if fails else 0)
