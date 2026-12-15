# Mila QR browser e2e (private headless Chrome, local server only).
import os, struct, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8829"
HERE = os.path.dirname(os.path.abspath(__file__))
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + ((" " + str(extra)) if extra else ""))
    if not ok: fails.append(name)

def png_dims(data):
    assert data[:4] == b"\x89PNG", "not png"
    w, h = struct.unpack(">II", data[16:24])
    return w, h

def try_decode(path):
    try:
        import cv2
        img = cv2.imread(path)
        det = cv2.QRCodeDetector()
        data, pts, _ = det.detectAndDecode(img)
        return data
    except Exception as e:
        return None

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
    pg = br.new_page(viewport={"width": 1280, "height": 900})
    bad = []
    pg.on("request", lambda r: bad.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)
    pg.goto(BASE + "/", wait_until="networkidle")
    check("core loaded", pg.evaluate("typeof window.MilaCore !== 'undefined'"))
    check("preview canvas visible", pg.is_visible("#qr-canvas"))
    check("payload shows url", pg.inner_text("#payload") == "https://example.com", pg.inner_text("#payload"))
    dark = pg.evaluate("""() => { const c = document.getElementById('qr-canvas'); const x = c.getContext('2d'); const d = x.getImageData(0,0,c.width,c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 60 && d[i+1] < 60 && d[i+2] < 60) n++; return n; }""")
    check("canvas has dark modules", dark > 200, dark)
    before = pg.evaluate("document.getElementById('qr-canvas').toDataURL()")
    pg.fill("#url", "https://milatech.tech/pricing")
    pg.wait_for_function("document.getElementById('payload').textContent === 'https://milatech.tech/pricing'")
    after = pg.evaluate("document.getElementById('qr-canvas').toDataURL()")
    check("canvas re-renders on edit", before != after)
    # free PNG download at standard size
    with pg.expect_download() as di:
        pg.click("[data-act='png']")
    p1 = os.path.join(HERE, "_qr1.png"); di.value.save_as(p1)
    data1 = open(p1, "rb").read()
    dims = png_dims(data1)
    check("png square, <=512", dims[0] == dims[1] and 300 <= dims[0] <= 512, str(dims))
    dec = try_decode(p1)
    if dec is not None:
        check("png decodes to the URL", dec == "https://milatech.tech/pricing", dec)
    else:
        print("SKIP opencv decode not available")
    # SVG is Pro-gated for free users
    pg.click("[data-act='svg']")
    check("svg gated for free", "Pro feature" in pg.inner_text("#err"))
    # Wi-Fi type is Pro-gated
    pg.select_option("#type", "wifi")
    pg.wait_for_function("document.getElementById('err').textContent.includes('Pro feature')")
    check("wifi gated for free", True)
    check("canvas hidden when gated", not pg.is_visible("#qr-canvas"))
    # activate Pro (any key in localStorage flips the client gate; server validation is covered by the license tests)
    pg.evaluate("localStorage.setItem('mqr_pro_key', JSON.stringify('MILA-TEST-TEST-TEST-TEST'))")
    pg.reload(wait_until="networkidle")
    pg.select_option("#type", "wifi")
    pg.fill("#w-pass", "guest1234")
    pg.wait_for_function("document.getElementById('payload').textContent.startsWith('WIFI:T:WPA;S:My Wi-Fi;')")
    check("wifi payload builds with Pro", True, pg.inner_text("#payload")[:40])
    check("canvas back with Pro", pg.is_visible("#qr-canvas"))
    # SVG export works with Pro
    with pg.expect_download() as di:
        pg.click("[data-act='svg']")
    sp = os.path.join(HERE, "_qr.svg"); di.value.save_as(sp)
    svg = open(sp, encoding="utf-8").read()
    check("svg export valid", svg.startswith("<svg") and "viewBox" in svg and "<path" in svg)
    # hi-res PNG with Pro
    pg.select_option("#size", "2048")
    with pg.expect_download() as di:
        pg.click("[data-act='png']")
    p2 = os.path.join(HERE, "_qr2.png"); di.value.save_as(p2)
    dims2 = png_dims(open(p2, "rb").read())
    check("hi-res png > 1500px", dims2[0] > 1500, str(dims2))
    # vCard type builds with Pro
    pg.select_option("#type", "vcard")
    pg.wait_for_function("document.getElementById('payload').textContent.includes('FN:Jane Doe')")
    check("vcard payload builds", True)
    check("zero non-GET requests", len(bad) == 0, bad[:3])
    # mobile width: no horizontal overflow
    pg2 = br.new_page(viewport={"width": 390, "height": 844})
    for path in ["/", "/wifi-qr-code-generator", "/vcard-qr-code-generator", "/pro"]:
        pg2.goto(BASE + path, wait_until="networkidle")
        w = pg2.evaluate("document.documentElement.scrollWidth")
        check("390px no overflow " + path, w <= 391, w)
    br.close()

print("E2E " + ("ALL PASS" if not fails else "FAILURES: " + ", ".join(fails)))
sys.exit(1 if fails else 0)
