# Visual check of the live Stripe checkout page for Mila QR Pro (headless Chrome).
import sys
from playwright.sync_api import sync_playwright
URL = "https://buy.stripe.com/7sY7sK5YV1Mde2Q01G3gk0A"
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe", args=["--no-first-run"])
    pg = br.new_page(viewport={"width": 1280, "height": 900})
    pg.goto(URL, wait_until="networkidle")
    pg.wait_for_timeout(2500)
    text = pg.inner_text("body")
    ok_name = "Mila QR Pro" in text
    ok_price = "$9.00" in text
    print("checkout shows product name:", ok_name)
    print("checkout shows $9.00:", ok_price)
    print("page title:", pg.title())
    br.close()
    sys.exit(0 if (ok_name and ok_price) else 1)
