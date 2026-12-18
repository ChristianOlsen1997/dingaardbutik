"""Prepare app images locally. Never uploads or changes source files."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageOps

parser = argparse.ArgumentParser()
parser.add_argument("folder", type=Path)
args = parser.parse_args()
folder = args.folder.resolve()
files = sorted(p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})
files.sort(key=lambda p: (0 if p.stem.lower() == "forside" else 1 if p.stem.lower() == "logo" else 2, p.name.lower()))
if not files:
    raise SystemExit("No supported source images found.")
output = folder / "optimeret"
output.mkdir(exist_ok=True)
records = []
previews = []
for source in files:
    original = source.read_bytes()
    digest = hashlib.sha256(original).hexdigest()
    with Image.open(source) as opened:
        upright = ImageOps.exif_transpose(opened)
        mode = "RGBA" if "A" in upright.getbands() or "transparency" in upright.info else "RGB"
        # Copy pixels into a fresh image so EXIF/GPS and other source metadata are not carried over.
        clean = Image.new(mode, upright.size)
        clean.paste(upright.convert(mode))
    variants = {}
    for kind, edge in [("galleri", 1200), ("mini", 400)]:
        resized = clean.copy()
        resized.thumbnail((edge, edge), Image.Resampling.LANCZOS)
        target = output / (source.stem + "-" + digest[:12] + "-" + kind + ".webp")
        resized.save(target, "WEBP", quality=82, method=6)
        with Image.open(target) as verify:
            assert verify.size == resized.size and verify.format == "WEBP"
            assert not verify.getexif()
        variants[kind] = {"file": target.name, "width": resized.width, "height": resized.height, "bytes": target.stat().st_size}
    assert hashlib.sha256(source.read_bytes()).hexdigest() == digest
    records.append({"source": source.name, "sha256": digest, "source_bytes": len(original), "variants": variants})
    preview = clean.convert("RGB")
    preview.thumbnail((300, 200))
    tile = Image.new("RGB", (320, 220), "#f3f0e7")
    tile.paste(preview, ((320-preview.width)//2, (220-preview.height)//2))
    previews.append(tile)
manifest = {"farm_id": folder.name, "usage": "Din Gårdbutik app only", "permission_status": "pending", "uploaded": False, "images": records}
(output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
contact = Image.new("RGB", (960, 220 * ((len(previews)+2)//3)), "#f3f0e7")
for i, tile in enumerate(previews):
    contact.paste(tile, ((i%3)*320, (i//3)*220))
contact.save(output / "oversigt.jpg", quality=85)
original_bytes = sum(item["source_bytes"] for item in records)
gallery_bytes = sum(item["variants"]["galleri"]["bytes"] for item in records)
thumbnail_bytes = sum(item["variants"]["mini"]["bytes"] for item in records)
print(json.dumps({"images": len(records), "original_bytes": original_bytes, "gallery_bytes": gallery_bytes, "thumbnail_bytes": thumbnail_bytes, "reduction_percent": round(100*(1-gallery_bytes/original_bytes),1), "output": str(output)}, ensure_ascii=False))
