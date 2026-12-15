# Mila Audio browser e2e (private headless Chrome, local server only).
import sys, wave, zipfile, io, struct, math
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8799"
SAMPLE = r"D:\Dev\mila-growth\audio\test\sample.wav"
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (" " + str(extra) if extra else ""))
    if not ok: fails.append(name)

# generate sample: 3s @ 8000Hz mono, 1s tone (0.5) + 2s silence
with wave.open(SAMPLE, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000)
    frames = b""
    for i in range(8000):
        v = int(0.5 * 32767 * math.sin(2 * math.pi * 440 * i / 8000))
        frames += struct.pack("<h", v)
    frames += b"\x00\x00" * 16000
    w.writeframes(frames)

def wav_info(path):
    with wave.open(path, "rb") as w:
        return w.getnframes() / w.getframerate(), w.getframerate(), w.getnchannels()

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run", "--autoplay-policy=no-user-gesture-required"])
    pg = br.new_page(viewport={"width": 1280, "height": 900}, accept_downloads=True)
    bad = []
    pg.on("request", lambda r: bad.append(r.method + " " + r.url) if r.method not in ("GET", "HEAD") else None)
    pg.goto(BASE + "/", wait_until="networkidle")
    check("app loaded", pg.evaluate("!!document.getElementById('app')"))
    pg.set_input_files("#file", SAMPLE)
    pg.wait_for_function("document.getElementById('status').textContent.includes('Loaded')", timeout=15000)
    check("file decoded", "3.00s" in pg.inner_text("#status"), pg.inner_text("#status"))
    pg.fill("#start", "0"); pg.fill("#end", "1")
    with pg.expect_download(timeout=20000) as dl:
        pg.click("[data-act='wav']")
    d = dl.value; p = str(d.path())
    dur, sr, ch = wav_info(p)
    check("trim export WAV 1.0s", abs(dur - 1.0) < 0.02, f"dur={dur} sr={sr}")
    with pg.expect_download(timeout=30000) as dl2:
        pg.click("[data-act='mp3']")
    mp = str(dl2.value.path())
    with open(mp, "rb") as f: head = f.read(3)
    import os
    check("MP3 export", os.path.getsize(mp) > 1000 and (head == b"ID3" or head[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2")), f"size={os.path.getsize(mp)} head={head}")
    # Pro gate: desilence without key must be blocked
    pg.click("[data-act='desilence']")
    check("pro gate blocks free", "Pro feature" in pg.inner_text("#err"), pg.inner_text("#err")[:80])
    # activate fake pro key locally, reload
    pg.evaluate("localStorage.setItem('ma_pro_key', JSON.stringify('MILA-TEST-TEST-TEST-TEST'))")
    pg.reload(wait_until="networkidle")
    check("batchwrap visible with pro", pg.evaluate("!document.getElementById('batchwrap').hidden"))
    pg.set_input_files("#file", SAMPLE)
    pg.wait_for_function("document.getElementById('status').textContent.includes('Loaded')", timeout=15000)
    # silence removal: 3s (1s tone + 2s silence) -> ~1s
    with pg.expect_download(timeout=20000) as dl3:
        pg.click("[data-act='desilence']")
    dur2, _, _ = wav_info(str(dl3.value.path()))
    check("desilence export ~1.0s", abs(dur2 - 1.0) < 0.05, f"dur={dur2}")
    check("desilence status", "Silence removed" in pg.inner_text("#status"), pg.inner_text("#status")[:90])
    # split by silence -> ZIP with 1 segment
    with pg.expect_download(timeout=20000) as dl4:
        pg.click("[data-act='split']")
    zp = str(dl4.value.path())
    with zipfile.ZipFile(zp) as z:
        names = z.namelist()
    check("split ZIP 1 segment", len(names) == 1 and names[0].endswith(".wav"), names)
    # batch: two files -> ZIP with 2 trimmed WAVs
    pg.set_input_files("#batchfiles", [SAMPLE, SAMPLE])
    pg.fill("#start", "0"); pg.fill("#end", "0.5")
    with pg.expect_download(timeout=30000) as dl5:
        pg.click("[data-act='batch']")
    with zipfile.ZipFile(str(dl5.value.path())) as z:
        names = z.namelist()
        infos = []
        for n in names:
            data = z.read(n)
            with wave.open(io.BytesIO(data), "rb") as w:
                infos.append(round(w.getnframes() / w.getframerate(), 3))
    check("batch ZIP 2 files 0.5s each", len(names) == 2 and all(abs(x - 0.5) < 0.02 for x in infos), f"{names} {infos}")
    check("zero non-GET requests", len(bad) == 0, bad[:3])
    pg2 = br.new_page(viewport={"width": 390, "height": 844})
    for pth in ["/", "/mp3-cutter", "/ringtone-maker", "/pro", "/voice-memo-trimmer"]:
        pg2.goto(BASE + pth, wait_until="networkidle")
        wpx = pg2.evaluate("document.documentElement.scrollWidth")
        check("no overflow 390px " + pth, wpx <= 400, wpx)
    br.close()
print("E2E " + ("FAIL: " + ",".join(fails) if fails else "PASS"))
sys.exit(1 if fails else 0)
