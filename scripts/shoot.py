#!/usr/bin/env python3
"""Capture the real panel and verify the real export path.

The page mounts the production client bundle (lib/client.js) with a small React
stand-in and talks to the production host handler in-process. That is the same
component tree and stylesheet the DSH Web UI mounts, not a mock-up.

Requires Python Playwright + Pillow. On this machine:
  C:\\Users\\123\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\python\\python.exe

Usage: python scripts/shoot.py [port]
"""

import io
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
import zipfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
PORT = int(sys.argv[1] if len(sys.argv) > 1 else os.environ.get("PG_SHOOT_PORT", "4174"))
BASE = f"http://127.0.0.1:{PORT}/"


def load_font(size):
    for candidate in (
        "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ):
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


PALETTES = [
    ("#E4572E", "#0F0F10", "#F4F1EA", "FIELD NOTES"),
    ("#2D5BFF", "#F4F1EA", "#101010", "COBALT"),
    ("#5B7B4A", "#F4F1EA", "#141414", "MOSS"),
    ("#E9D8A6", "#141414", "#F4F1EA", "SAND"),
    ("#F4F1EA", "#101010", "#101010", "BONE"),
    ("#FF8A4C", "#141414", "#F4F1EA", "EMBER"),
    ("#7DD3FC", "#0B1B24", "#F4F1EA", "SKY"),
    ("#B8A1FF", "#141020", "#F4F1EA", "VIOLET"),
    ("#D8FF4A", "#10130C", "#10130C", "SIGNAL"),
]

SIZES = [
    (1200, 1500),
    (1500, 1000),
    (1000, 1000),
    (1600, 900),
    (1200, 1500),
    (1400, 1050),
    (1000, 1250),
    (1500, 1000),
    (1200, 1500),
]


def make_samples(directory):
    paths = []
    for index in range(9):
        accent, background, foreground, label = PALETTES[index]
        width, height = SIZES[index]
        image = Image.new("RGB", (width, height), background)
        draw = ImageDraw.Draw(image)
        short = min(width, height)

        # A flat block and a thin rule; no gradients, so the sample content does
        # not hide what the composer does with margins and cell edges.
        draw.rectangle([0, int(height * 0.62), width, height], fill=accent)
        draw.line([(int(width * 0.06), int(height * 0.55)), (int(width * 0.94), int(height * 0.55))], fill=foreground, width=max(2, short // 240))
        draw.ellipse(
            [int(width * 0.62), int(height * 0.12), int(width * 0.92), int(height * 0.42)],
            outline=foreground,
            width=max(3, short // 180),
        )
        draw.text((int(width * 0.06), int(height * 0.70)), label, font=load_font(max(18, int(short * 0.055))), fill=background)

        path = directory / f"sample-{index + 1:02d}.png"
        image.save(path)
        paths.append(str(path))
    return paths


def wait_for_server(timeout=20):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(BASE, timeout=1) as response:
                if response.status == 200:
                    return True
        except Exception:
            time.sleep(0.25)
    return False


def main():
    DOCS.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="dsh-poster-grid-") as tmp:
        tmp_path = Path(tmp)
        samples = make_samples(tmp_path)

        server = subprocess.Popen(
            ["node", "scripts/preview.mjs", str(PORT)],
            cwd=ROOT,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        try:
            if not wait_for_server():
                output = server.stdout.read() if server.stdout else ""
                raise RuntimeError("preview server did not start:\n" + output)

            console_errors = []
            page_errors = []
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(headless=True)
                page = browser.new_page(viewport={"width": 1440, "height": 1100}, device_scale_factor=1.5)
                page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
                page.on("pageerror", lambda error: page_errors.append(str(error)))
                page.goto(BASE, wait_until="networkidle")
                page.get_by_text("拼版台", exact=True).wait_for(timeout=10000)

                page.set_input_files("input[type=file]", samples[:6])
                page.wait_for_function(
                    "() => { const c = document.querySelector('canvas'); return c && c.width > 0 && c.height > 0 }",
                    timeout=15000,
                )
                page.wait_for_timeout(400)
                page.screenshot(path=str(DOCS / "screenshot-1.png"), full_page=True)
                summary = page.locator(".pg-preview-head p").inner_text()

                download_path = tmp_path / "export.zip"
                with page.expect_download(timeout=30000) as download_info:
                    page.get_by_role("button", name="全部导出 ZIP", exact=True).click()
                download = download_info.value
                download.save_as(str(download_path))
                with zipfile.ZipFile(download_path) as archive:
                    names = sorted(archive.namelist())
                    sizes = []
                    for name in names:
                        with Image.open(io.BytesIO(archive.read(name))) as exported:
                            sizes.append({"name": name, "width": exported.width, "height": exported.height})
                    assert len(sizes) == 3, sizes
                    assert [(entry["width"], entry["height"]) for entry in sizes] == [
                        (1080, 905),
                        (1440, 1207),
                        (2048, 1717),
                    ], sizes

                page.reload(wait_until="networkidle")
                page.get_by_text("拼版台", exact=True).wait_for(timeout=10000)
                page.set_input_files("input[type=file]", samples)
                page.wait_for_function(
                    "() => { const c = document.querySelector('canvas'); return c && c.width > 0 && c.height > 0 }",
                    timeout=15000,
                )
                page.get_by_role("button", name="角落数字", exact=True).click()
                page.wait_for_timeout(500)
                page.screenshot(path=str(DOCS / "screenshot-2.png"), full_page=True)
                nine_summary = page.locator(".pg-preview-head p").inner_text()

                browser.close()

            if page_errors:
                raise RuntimeError("page errors: " + json.dumps(page_errors, ensure_ascii=False))
            if console_errors:
                print("console errors:", json.dumps(console_errors, ensure_ascii=False))

            result = {
                "six_summary": summary,
                "nine_summary": nine_summary,
                "zip_entries": sizes,
                "zip_bytes": download_path.stat().st_size,
                "screenshot_1": str(DOCS / "screenshot-1.png"),
                "screenshot_2": str(DOCS / "screenshot-2.png"),
            }
            print(json.dumps(result, ensure_ascii=False, indent=2))
        finally:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()


if __name__ == "__main__":
    main()
