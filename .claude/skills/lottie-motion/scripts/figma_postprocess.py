"""Post-process a Lottie JSON exported by Figma Motion (Export -> Animated -> Lottie).

Usage:
  python3 scripts/figma_postprocess.py in.json out.json
  python3 scripts/figma_postprocess.py in.json out.json --blend-normal
  python3 scripts/figma_postprocess.py in.json out.json --image "Crystal Gift=assets/src/gift@3x.png" [--factor 3]

Always:
  - adds the legacy "e" (end value) to every keyframe that lacks it, so old players and lottie_audit read it the same.
Options:
  --blend-normal  sets every layer's blend mode to Normal (bm 0), including layers inside precomps. Screen/Multiply…
                  are partial on mobile runtimes; use it when the design's blend is not essential.
  --image "LAYER=PNG"  Figma rasterises images at 1x of the frame size, so a 1x frame ships a blurry image. This
                  replaces the image used by the layer named LAYER (prefix match) with a sharper PNG of the same
                  subject (exported from the same node at --factor x, default 3). The declared asset size and every
                  transform stay as Figma wrote them: the PNG is fitted into Figma's own raster (size and offset
                  searched by pixel difference), then the asset box is redrawn at --factor x. Repeatable.
                  Prefer drawing the motion frame @3x instead (references/figma-export.md §2.1); this is the fallback.
Needs Pillow only for --image. Prints what changed; exit 1 when a layer is not found or the fit error is > 5 % (wrong PNG or framing).
"""
import argparse
import base64
import io
import json
import sys


def add_e(node):
    count = 0
    if isinstance(node, dict):
        if node.get("a") == 1 and isinstance(node.get("k"), list):
            keys = node["k"]
            for a, b in zip(keys, keys[1:]):
                if isinstance(a, dict) and "s" in a and "e" not in a and "s" in b:
                    a["e"] = b["s"]
                    count += 1
        for v in node.values():
            count += add_e(v)
    elif isinstance(node, list):
        for v in node:
            count += add_e(v)
    return count


def all_layers(doc):
    for layer in doc.get("layers", []):
        yield layer
    for asset in doc.get("assets", []):
        for layer in asset.get("layers", []) or []:
            yield layer


def blend_normal(doc):
    changed = []
    for layer in all_layers(doc):
        if layer.get("bm", 0) not in (0, None):
            changed.append(f"{layer.get('nm')} bm {layer['bm']}->0")
            layer["bm"] = 0
    return changed


def decode(asset):
    from PIL import Image
    data = asset["p"].split(",", 1)[1]
    return Image.open(io.BytesIO(base64.b64decode(data))).convert("RGBA")


def score(candidate, low):
    from PIL import ImageChops
    diff = ImageChops.difference(candidate, low)
    return sum(sum(i * n for i, n in enumerate(diff.getchannel(c).histogram())) for c in "RGBA")


def fit(hi, low, factor):
    """Find size/offset (in hi-res px) of `hi` inside the low-res raster scaled by `factor`."""
    from PIL import Image
    W, H = low.width * factor, low.height * factor
    box = low.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox() or (0, 0, low.width, low.height)
    base = max(box[2] - box[0], 1) * factor
    best = None

    def place(size, dx, dy):
        canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        h = round(size * hi.height / hi.width)
        canvas.alpha_composite(hi.resize((size, h), Image.LANCZOS), (dx, dy))
        return canvas

    def test(size, dx, dy):
        nonlocal best
        c = place(size, dx, dy)
        s = score(c.resize(low.size, Image.LANCZOS), low)
        if best is None or s < best[0]:
            best = (s, size, dx, dy)

    hb = hi.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox() or (0, 0, hi.width, hi.height)
    for size in range(int(base * 0.9), int(base * 1.15) + 1, factor):
        k = size / hi.width
        dx0, dy0 = round(box[0] * factor - hb[0] * k), round(box[1] * factor - hb[1] * k)
        for dx in range(dx0 - 2 * factor, dx0 + 2 * factor + 1, factor):
            for dy in range(dy0 - 2 * factor, dy0 + 2 * factor + 1, factor):
                test(size, dx, dy)
    _, size, dx, dy = best
    for s2 in range(size - factor, size + factor + 1):
        for dx2 in range(dx - factor, dx + factor + 1):
            for dy2 in range(dy - factor, dy + factor + 1):
                test(s2, dx2, dy2)
    s, size, dx, dy = best
    err = s / (low.width * low.height * 4 * 255)
    return place(size, dx, dy), size, dx, dy, err


def replace_image(doc, layer_name, png_path, factor):
    from PIL import Image
    layer = next((l for l in all_layers(doc) if l.get("ty") == 2 and str(l.get("nm", "")).startswith(layer_name)), None)
    if layer is None:
        return f"✗ no image layer named '{layer_name}'", False
    asset = next(a for a in doc["assets"] if a.get("id") == layer.get("refId"))
    low = decode(asset)
    hi = Image.open(png_path).convert("RGBA")
    if low.size != (asset["w"], asset["h"]):
        low = low.resize((asset["w"], asset["h"]), Image.LANCZOS)
    canvas, size, dx, dy, err = fit(hi, low, factor)
    buf = io.BytesIO()
    canvas.save(buf, "PNG", optimize=True)
    asset["p"] = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
    asset["e"] = 1
    asset["u"] = ""
    ok = err < 0.05  # Figma's 1x raster is softer than a downscaled 3x PNG: ~1–4 % is normal, >5 % = wrong image or framing
    mark = "✓" if ok else "✗"
    return (f"{mark} {layer.get('nm')}: {low.width}x{low.height} raster -> {canvas.width}x{canvas.height} px "
            f"(declared {asset['w']}x{asset['h']} kept; fitted size {size}px at {dx},{dy}; mean error {err:.3%})"), ok


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input")
    ap.add_argument("output")
    ap.add_argument("--blend-normal", action="store_true")
    ap.add_argument("--image", action="append", default=[], metavar="LAYER=PNG")
    ap.add_argument("--factor", type=int, default=3)
    args = ap.parse_args()
    doc = json.load(open(args.input))
    ok = True
    print(f"e added to {add_e(doc)} keyframes")
    if args.blend_normal:
        changed = blend_normal(doc)
        print("blend: " + (", ".join(changed) if changed else "all Normal already"))
    for item in args.image:
        name, _, path = item.partition("=")
        line, good = replace_image(doc, name.strip(), path.strip(), args.factor)
        ok = ok and good
        print(line)
    if not ok:
        print("nothing written: fix the layer name or the PNG")
        sys.exit(1)
    json.dump(doc, open(args.output, "w"), separators=(",", ":"))
    print(f"-> {args.output}")


if __name__ == "__main__":
    main()
