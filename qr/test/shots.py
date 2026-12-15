# PC-side screenshot captures (Edward's rule: see pages via captures taken ON the PC).
# Captures: local QR home, local Wi-Fi page with Pro active + a rendered Wi-Fi code,
# and the live Stripe checkout page for Mila QR Pro.
import os, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8829"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "shots")
os.makedirs(OUT, exist_ok=True)
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
    pg = br.new_page(viewport={"width": 1280, "height": 950})
    pg.goto(BASE + "/", wait_until="networkidle")
    pg.wait_for_timeout(800)
    pg.screenshot(path=os.path.join(OUT, "qr-home.png"))
    print("shot qr-home.png")
    pg.evaluate("localStorage.setItem('mqr_pro_key', JSON.stringify('MILA-TEST-TEST-TEST-TEST'))")
    pg.goto(BASE + "/wifi-qr-code-generator", wait_until="networkidle")
    pg.fill("#w-pass", "guest1234")
    pg.wait_for_function("document.getElementById('payload').textContent.startsWith('WIFI:T:WPA;')")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, "qr-wifi-pro.png"))
    print("shot qr-wifi-pro.png")
    pg.goto("https://buy.stripe.com/7sY7sK5YV1Mde2Q01G3gk0A", wait_until="networkidle")
    pg.wait_for_timeout(3000)
    pg.screenshot(path=os.path.join(OUT, "qr-checkout.png"))
    print("shot qr-checkout.png")
    br.close()
print("SHOTS DONE")
