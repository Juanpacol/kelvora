#!/usr/bin/env python3
"""Makes hard copies of the fixture invoices in fixtures/evals, which git ignores.

Needs pdftoppm (poppler) and Pillow.
"""
import json
import pathlib
import random
import subprocess
import tempfile

from PIL import Image, ImageChops, ImageEnhance, ImageFilter

FIXTURES = pathlib.Path(__file__).resolve().parent.parent / "fixtures"


def pages(pdf, dpi):
    with tempfile.TemporaryDirectory() as folder:
        subprocess.run(["pdftoppm", "-r", str(dpi), "-png", pdf, f"{folder}/page"], check=True)
        return [Image.open(file).convert("RGB") for file in sorted(pathlib.Path(folder).iterdir())]


def noise(image, strength, seed):
    width, height = image.size
    grain = Image.frombytes("L", image.size, random.Random(seed).randbytes(width * height))
    grain = grain.point(lambda value: value * strength // 255).convert("RGB")
    return ImageChops.subtract(image, grain)


def scan(page, seed):
    page = page.convert("L").convert("RGB").rotate(1.3, expand=True, fillcolor="white")
    return noise(page.filter(ImageFilter.GaussianBlur(0.8)), 60, seed)


def photo(page, seed):
    width, height = page.size
    corners = (-60, -20, 0, height + 40, width + 20, height, width + 70, -50)
    page = page.transform(page.size, Image.Transform.QUAD, corners, fillcolor=(70, 60, 50))
    shade = Image.linear_gradient("L").rotate(55).resize(page.size).point(lambda v: 150 + v * 105 // 255)
    page = ImageChops.multiply(page, shade.convert("RGB")).rotate(-3.5, expand=True, fillcolor=(70, 60, 50))
    return noise(page.filter(ImageFilter.GaussianBlur(1.0)), 35, seed)


def poor(page, seed):
    return ImageEnhance.Contrast(noise(page, 40, seed)).enhance(0.6)


# The name of each copy, how it is changed and how many dots per inch it has.
VARIANTS = {"scan": (scan, 150), "photo": (photo, 150), "poor": (poor, 65)}

def main():
    target = FIXTURES / "evals"
    target.mkdir(exist_ok=True)
    made = 0
    for expected in sorted(FIXTURES.glob("*.json")):
        if "data" not in json.loads(expected.read_text()):
            continue
        for name, (change, dpi) in VARIANTS.items():
            images = [change(page, number) for number, page in enumerate(pages(expected.with_suffix(".pdf"), dpi))]
            images[0].save(
                target / f"{expected.stem}.{name}.pdf",
                save_all=True,
                append_images=images[1:],
                resolution=dpi,
                quality=45,
            )
            made += 1
    print(f"Made {made} files in {target}")


if __name__ == "__main__":
    main()
