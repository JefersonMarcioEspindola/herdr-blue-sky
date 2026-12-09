#!/usr/bin/env python3
"""A versão clara do fundo da Home: o mesmo desenho de halftone.py, em pontos azuis sobre quase-branco.

    python3 halftone-light.py        # precisa do Pillow; grava halftone-light.png (2400x1400)
"""
import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw

here = Path(__file__).parent
spec = importlib.util.spec_from_file_location("halftone", here / "halftone.py")
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)

BACKGROUND = "#f6f8fc"
# a luz, do mais fraco ao mais forte: de um azul quase apagado ao azul da marca
base.STOPS = [(l, tuple(bytes.fromhex(c[1:]))) for l, c in [
    (0.00, "#e6edf9"), (0.40, "#bfd2f6"), (0.72, "#8badf4"), (0.90, "#628ff3"), (0.97, "#4a80f3"), (1.00, "#3a74f0"),
]]

base.LARGE = 0.40
image = Image.new("RGB", (base.WIDTH, base.HEIGHT), BACKGROUND)
draw = ImageDraw.Draw(image)
for row in range(base.HEIGHT // base.PITCH):
    y = (row + 0.5) * base.PITCH
    for col in range(base.WIDTH // base.PITCH):
        x = (col + 0.5) * base.PITCH
        value = base.light(x / base.WIDTH, y / base.HEIGHT) + base.grain(col, row) * 0.014
        if value <= 0.045:
            continue
        radius = max(0.9, (base.SMALL + (base.LARGE - base.SMALL) * value ** 1.2) * base.PITCH) * (1 + base.grain(row, col) * 0.02)
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=base.colour_of(min(0.985, value)))
out = here / "halftone-light.png"
image.save(out)
print("wrote", out, image.size)
