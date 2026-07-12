from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

reference = Image.open(r"C:\Users\pasca\.codex\generated_images\019f39d1-eaec-74d1-8d6c-5e19340cb6f1\exec-42eb7d33-2a16-47a3-ad8b-a6e3bc739266.png").convert("RGB")
prototype = Image.open(Path(__file__).resolve().parents[1] / "qa-desktop-selected.png").convert("RGB")
reference = ImageOps.fit(reference, prototype.size, method=Image.Resampling.LANCZOS)
w, h = prototype.size
canvas = Image.new("RGB", (w * 2 + 28, h + 48), "#d8dde2")
canvas.paste(reference, (0, 48))
canvas.paste(prototype, (w + 28, 48))
draw = ImageDraw.Draw(canvas)
draw.text((12, 15), "REFERENCE CONCEPT", fill="#111111")
draw.text((w + 40, 15), "FINAL IMPLEMENTATION", fill="#111111")
out = Path(__file__).resolve().parents[1] / "qa-comparison.png"
canvas.save(out)
print(out)
