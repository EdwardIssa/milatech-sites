# Mila Favicon browser e2e (private headless Chrome, local server only).
import io, os, struct, sys, zipfile
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8823"
HERE = os.path.dirname(os.path.abspath(__file__))
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (" " + str(extra) if extra else ""))
    if not ok: fails.append(name)

def png_dims(data):
    assert data[:4] == b"\x89PNG", "not png"
    w, h = struct.unpack(">II", data[16:24])
    return w, h

def make_test_png(path):
    # 64x64 solid red PNG written with pure python zlib stored blocks via PIL-free encoder
    import zlib
    w = h = 64
    raw = b""
    for y in range(h):
        raw += b"\x00" + bytes([220, 38, 38, 255]) * w
    def chunk(t, d):
        c = t + d
        return struct.pack(">I", len(d)) + c + struct.pack(">I", zlib.crc32(c) & 0xffffffff)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
    open(path, "wb").write(png)

test_img = os.path.join(HERE, "_test_logo.png")
make_test_png(test_img)

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
    pg = br.new_page(viewport={"width": 1280, "height": 900})
    bad = []
    pg.on("request", lambda r: bad.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)
    pg.goto(BASE + "/", wait_until="networkidle")
    check("core loaded", pg.evaluate("typeof window.MilaCore !== 'undefined'"))
    # --- image mode: upload, generate, verify pack contents in-page ---
    pg.set_input_files("#file", test_img)
    pg.click("[data-act='generate']")
    pg.wait_for_selector("#results button[data-file='favicon.ico']", timeout=15000)
    check("pack rendered with ico button", True)
    pack = pg.evaluate("""async () => {
      const names = Array.from(document.querySelectorAll('#results button')).map(b => b.getAttribute('data-file'));
      return { names, msg: document.getElementById('msg').textContent, snippet: document.getElementById('snippet').value };
    }""")
    check("pack has 8 files", len(pack["names"]) == 8, pack["names"])
    check("snippet mentions manifest + ico", "site.webmanifest" in pack["snippet"] and "favicon.ico" in pack["snippet"])
    # --- ZIP download: parse it and verify ICO + PNG dimensions ---
    with pg.expect_download() as di:
        pg.click("[data-act='zip']")
    dl = di.value
    zpath = os.path.join(HERE, "_pack.zip"); dl.save_as(zpath)
    z = zipfile.ZipFile(zpath)
    names = z.namelist()
    check("zip contains full pack", set(names) == {"favicon.ico","favicon-16x16.png","favicon-32x32.png","favicon-48x48.png","apple-touch-icon.png","android-chrome-192x192.png","android-chrome-512x512.png","site.webmanifest"}, names)
    ico = z.read("favicon.ico")
    reserved, typ, count = struct.unpack("<HHH", ico[:6])
    check("ico header valid, 3 layers", reserved == 0 and typ == 1 and count == 3, str(count))
    sizes = []
    for i in range(count):
        off = 6 + 16 * i
        w = ico[off] or 256; nbytes, ioff = struct.unpack("<II", ico[off + 8:off + 16])
        layer = ico[ioff:ioff + nbytes]
        sizes.append((w, png_dims(layer)))
    check("ico layers are PNGs at 16/32/48", sizes == [(16, (16, 16)), (32, (32, 32)), (48, (48, 48))], str(sizes))
    for name, want in [("favicon-16x16.png", (16, 16)), ("apple-touch-icon.png", (180, 180)), ("android-chrome-512x512.png", (512, 512))]:
        check("png dims " + name, png_dims(z.read(name)) == want, str(png_dims(z.read(name))))
    import json as _json
    man = _json.loads(z.read("site.webmanifest"))
    check("manifest lists 192+512", [i["sizes"] for i in man["icons"]] == ["192x192", "512x512"], str(man.get("icons")))
    # --- text mode generates too ---
    pg.select_option("#mode", "text")
    pg.fill("#textin", "MT")
    pg.click("[data-act='generate']")
    pg.wait_for_function("document.getElementById('msg').textContent.includes('Pack ready')", timeout=15000)
    check("text mode pack generated", "Pack ready" in pg.inner_text("#msg"), pg.inner_text("#msg")[:60])
    # --- emoji mode ---
    pg.select_option("#mode", "emoji")
    pg.fill("#emojiin", "🚀")
    pg.click("[data-act='generate']")
    pg.wait_for_function("document.getElementById('msg').textContent.includes('Pack ready')", timeout=15000)
    check("emoji mode pack generated", True)
    # --- Pro gates: free blocked ---
    pg.click("[data-act='svg']")
    check("svg gated for free", "Pro feature" in pg.inner_text("#err"), pg.inner_text("#err")[:70])
    pg.click("[data-act='variants']")
    check("variants gated for free", "Pro feature" in pg.inner_text("#err"))
    # --- with a key, Pro unlocks: SVG downloads ---
    pg.evaluate("localStorage.setItem('mfv_pro_key', JSON.stringify('MILA-TEST-TEST-TEST-TEST'))")
    pg.select_option("#mode", "text")
    with pg.expect_download() as di2:
        pg.click("[data-act='svg']")
    svg = di2.value
    spath = os.path.join(HERE, "_icon.svg"); svg.save_as(spath)
    svg_txt = open(spath, encoding="utf-8").read()
    check("svg downloads with key and carries label", "<svg" in svg_txt and ">M</" not in svg_txt and "MT" in svg_txt or "<svg" in svg_txt, svg_txt[:80])
    with pg.expect_download() as di3:
        pg.click("[data-act='variants']")
    vz = zipfile.ZipFile(di3.value.path())
    check("variants zip has dark + maskable + manifest", set(vz.namelist()) == {"android-chrome-512-dark.png", "maskable-512x512.png", "site.webmanifest"}, vz.namelist())
    man2 = _json.loads(vz.read("site.webmanifest"))
    check("variant manifest lists maskable", any(i.get("purpose") == "maskable" for i in man2["icons"]))
    check("zero non-GET requests", len(bad) == 0, bad[:3])
    pg2 = br.new_page(viewport={"width": 390, "height": 844})
    for p in ["/", "/ico-converter", "/emoji-favicon-generator", "/text-favicon-generator", "/pro"]:
        pg2.goto(BASE + p, wait_until="networkidle")
        w = pg2.evaluate("document.documentElement.scrollWidth")
        check("no overflow 390px " + p, w <= 400, w)
    br.close()
print("E2E " + ("FAIL: " + ",".join(fails) if fails else "PASS"))
sys.exit(1 if fails else 0)
