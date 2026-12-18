"""Optional local graphical acceptance for the isolated AURUM persona preview.

Requires an existing Playwright Python installation and Chromium. No app
dependency or external connection is introduced. Screenshots stay ignored.
Run from repo root: python scripts/persona-preview-acceptance.py
Set AURUM_CHROMIUM_EXECUTABLE to a local Chromium binary if needed.
"""
from pathlib import Path
import os
import subprocess
import sys
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / ".aurum-private-art" / "persona"
OUTPUT = ROOT / ".aurum-private-art" / "qa"
ASSETS = ("logo", "arrival", "gateway", "atelier", "salon", "ocean-gallery", "editorial-gown")


def run():
    from playwright.sync_api import sync_playwright, expect
    missing = [name for name in ASSETS if not (ART / (name + ".webp")).is_file()]
    if missing:
        raise RuntimeError("Install the reviewed private runtime art pack first: " + ", ".join(missing))
    OUTPUT.mkdir(parents=True, exist_ok=True)
    server = subprocess.Popen(
        ["node", "--input-type=module", "-e",
         "import {createPersonaPreviewServer} from './independent/persona-preview-server.mjs';"
         "const s=createPersonaPreviewServer();s.listen(0,'127.0.0.1',()=>console.log(s.address().port));"],
        cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
    )
    try:
        port = server.stdout.readline().strip()
        if not port.isdecimal():
            raise RuntimeError("Could not start the loopback preview")
        base = "http://127.0.0.1:" + port
        with urlopen(base + "/", timeout=5) as response:
            assert "connect-src 'none'" in response.headers["Content-Security-Policy"]
        with sync_playwright() as pw:
            options = {"headless": True}
            if os.environ.get("AURUM_CHROMIUM_EXECUTABLE"):
                options["executable_path"] = os.environ["AURUM_CHROMIUM_EXECUTABLE"]
            browser = pw.chromium.launch(**options)
            try:
                for width in (360, 768, 1440):
                    ctx = browser.new_context(viewport={"width":width,"height":900},
                                              reduced_motion="reduce", has_touch=width <= 768)
                    try:
                        page = ctx.new_page()
                        errors, outside, failures = [], [], []
                        page.on("pageerror", lambda error: errors.append(str(error)))
                        page.on("response", lambda res: failures.append((res.status,res.url)) if res.status >= 400 else None)
                        def guard(route):
                            if not route.request.url.startswith(base + "/"):
                                outside.append(route.request.url)
                                route.abort()
                            else:
                                route.continue_()
                        page.route("**/*", guard)
                        def click(label):
                            control = page.get_by_role("button", name=label, exact=True)
                            expect(control).to_be_visible()
                            box = control.bounding_box()
                            assert box and box["height"] >= 44, (label,box)
                            if width <= 768:
                                control.tap()
                            else:
                                control.click()
                        def scene(title, asset, shot):
                            heading = page.get_by_role("heading", level=1, name=title, exact=True)
                            expect(heading).to_be_visible()
                            expect(heading).to_be_focused()
                            expect(page.locator(".scene-art")).to_have_attribute("src", "/persona-art/" + asset + ".webp")
                            page.wait_for_function("Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)")
                            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), ("overflow",width,title)
                            page.screenshot(path=str(OUTPUT / f"{width}-{shot}.png"), full_page=True)
                        page.goto(base + "/")
                        scene("Welcome aboard AURUM","arrival","arrival")
                        click("Enter AURUM")
                        scene("The Crystal Gateway","gateway","gateway")
                        click("Enter Persona Atelier")
                        scene("Persona Atelier","atelier","atelier")
                        page.locator('[name=displayName]').fill("x"*81)
                        click("Continue")
                        expect(page.locator('[name=displayName]')).to_be_focused()
                        expect(page.locator('[name=displayName]')).to_have_attribute("aria-invalid","true")
                        page.locator('[name=displayName]').fill("<b>Private fictional test</b>")
                        page.locator('[name=description]').fill("A fictional test story.")
                        page.locator('[name=era]').select_option("retro-future")
                        page.locator('[name=attire]').select_option("silk")
                        page.locator('[name=caption]').fill("Editorial test")
                        expect(page.get_by_role("heading", level=2)).to_have_text("<b>Private fictional test</b>")
                        click("Continue")
                        scene("Your editorial reveal","atelier","reveal")
                        click("Enter Grand Salon")
                        scene("Grand Salon","salon","salon")
                        click("Explore Oceanic Gallery")
                        scene("Oceanic Gallery","ocean-gallery","gallery")
                        click("Return to Grand Salon")
                        click("Edit persona")
                        expect(page.locator('[name=displayName]')).to_have_value("<b>Private fictional test</b>")
                        click("Clear draft")
                        expect(page.locator('[name=displayName]')).to_have_value("")
                        expect(page.locator('[name=displayName]')).to_be_focused()
                        page.locator('[name=displayName]').fill("temporary")
                        click("Skip to Grand Salon")
                        click("Create a persona")
                        expect(page.locator('[name=displayName]')).to_have_value("")
                        click("Exit preview")
                        expect(page.get_by_role("heading",name="Preview closed")).to_be_focused()
                        click("Return to arrival")
                        click("Skip to Grand Salon")
                        click("Create a persona")
                        expect(page.locator('[name=displayName]')).to_have_value("")
                        page.keyboard.press("Tab")
                        assert page.evaluate("document.activeElement !== document.body")
                        assert page.evaluate("localStorage.length===0 && sessionStorage.length===0")
                        assert not ctx.cookies()
                        assert not errors and not outside and not failures, (errors,outside,failures)
                        print("PASS", width, "px actual art, navigation, responsive layout, reduced motion, touch/keyboard, isolation")
                    finally:
                        ctx.close()
            finally:
                browser.close()
        print("Browser checks finished; inspect private screenshots and obtain owner approval separately.")
    finally:
        server.terminate()
        server.wait(timeout=5)


if __name__ == "__main__":
    try:
        run()
    except Exception as error:
        print("NOT ACCEPTED:", error, file=sys.stderr)
        sys.exit(1)
