#!/usr/bin/env python3
"""Effect profile of a Figma node, measured from decode.js output.

Counts the techniques that make a visual or a screen feel rich (ambient glows, light
accents, particles, sparkles, hard shadows, tinted glows, sheens, gradient rims,
blends, masks, frame breaks...) and turns them into a richness score.

  python3 fx_profile.py decode.json                    # one profile
  python3 fx_profile.py base.json new1.json [new2...]  # compare: first file is the baseline
  options: --out report.md   --json profile.json   --min-ratio 0.85

Compare mode flags FX-POOR when a new node scores below min-ratio x baseline, or uses
2+ fewer techniques, and lists the techniques the baseline relies on (>= 2 uses) that the
new node does not carry, with the compose.js op that rebuilds each one.
Recipes and numbers: ../references/blend-recipes.md §8.
"""
import argparse
import colorsys
import json
import math
import re
import sys

CHROME = re.compile(r"status[ -]?bar|home[ -]?indicator|^indicator$|keyboard|notch|dynamic island", re.I)

# technique -> (weight, label, compose.js ops that rebuild it)
TECH = {
    "ambient_glow":   (3.0, "Ambient glow (big blurred blob)",        "glow / blob"),
    "light_accent":   (2.0, "Light accent (small blur: streak, pool)", "glint / floorLight / beam"),
    "particles":      (2.0, "Particles (≤5 px pixels/dots)",          "particles"),
    "sparkles":       (2.0, "Sparkles (4-point stars)",               "sparkle"),
    "hard_shadow":    (2.0, "Hard shadow (blur 0: extrude, lip)",     "textExtrude / buttonLip"),
    "tinted_glow":    (2.0, "Tinted glow shadow",                     "stackedShadow / glow"),
    "layered_shadow": (1.5, "Stacked shadows (≥2 drops on one layer)", "stackedShadow"),
    "neutral_shadow": (0.5, "Neutral shadow",                         "(drop shadow)"),
    "inner_shadow":   (1.5, "Inner shadow (bevel, rim light)",        "Button variant / buttonLip keeps them"),
    "glass_blur":     (1.5, "Background blur (glass)",                "glass"),
    "sheen":          (2.0, "Sheen (white α→0 overlay)",              "sheen"),
    "gradient_fill":  (1.0, "Gradient fills",                         "(fills)"),
    "gradient_stroke": (1.5, "Gradient strokes (glass edge, rim)",    "rim / glassStroke"),
    "blend":          (1.5, "Blend modes",                            "blend"),
    "mask":           (1.0, "Masks / boolean cut-outs",               "(mask) / ticket"),
    "frame_break":    (3.0, "Frame / card break",                     "§7 frame break (move subject out)"),
    "image_grade":    (0.5, "Graded images",                          "filter"),
    "dimmed":         (0.5, "Dimmed layers (opacity < 0.8)",          "dim"),
}


# Construction or neutral techniques: counted in the score, never reported as "not carried".
NO_FLAG = {"mask", "neutral_shadow", "gradient_fill", "dimmed"}


def sat(hexc):
    h = hexc.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return colorsys.rgb_to_hsv(r, g, b)[1]


def lum(hexc):
    h = hexc.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def is_sheen(p):
    if p.get("type") != "GRADIENT_LINEAR":
        return False
    st = p.get("stops") or []
    if len(st) < 2 or not all(lum(s["color"]) > 0.85 for s in st):
        return False
    return st[0]["alpha"] - st[-1]["alpha"] >= 0.15 or st[-1]["alpha"] - st[0]["alpha"] >= 0.15


def load(path):
    d = json.load(open(path))
    if "layerChunks" in d:  # decode.js splits long layer lists (figma-agent caps saved arrays at 500)
        d["layers"] = [L for ch in d.pop("layerChunks") for L in ch]
    bad = [L for L in d["layers"] if not isinstance(L, dict)]
    if bad:
        print(f"warning: {path} was truncated by the savePath array cap ({bad[0]}); rerun decode.js (it now chunks)", file=sys.stderr)
        d["layers"] = [L for L in d["layers"] if isinstance(L, dict)]
    return d


def profile(d):
    root = d["root"]
    RW, RH = root["width"], root["height"]
    area_root = max(1.0, RW * RH)
    c = {k: 0 for k in TECH}
    # System chrome (status bar, home indicator, keyboard) carries OS blend/mask layers, not design effects.
    chrome = [L["path"] + "/" for L in d["layers"] if CHROME.search(L.get("name", ""))]
    hidden = [L["path"] + "/" for L in d["layers"] if L.get("hidden")]
    for L in d["layers"]:
        if L.get("hidden") or L["depth"] == 0 or CHROME.search(L.get("name", "")):
            continue
        if any(L["path"].startswith(p) for p in chrome + hidden):
            continue
        x, y, w, h = L["box"]
        if w <= 5 and h <= 5 and L["type"] != "TEXT":
            c["particles"] += 1
        if L["type"] == "STAR":
            c["sparkles"] += 1
        if L.get("blend"):
            c["blend"] += 1
        if L.get("mask") or L.get("booleanOp"):
            c["mask"] += 1
        if L.get("breaksFrame") or L.get("breaksCard"):
            c["frame_break"] += 1
        if L.get("opacity", 1) < 0.8 and w * h > 400:
            c["dimmed"] += 1
        for p in L.get("fills", []):
            if p.get("blend"):
                c["blend"] += 1
            if p["type"] == "IMAGE" and p.get("filters"):
                c["image_grade"] += 1
            if p["type"].startswith("GRADIENT"):
                c["sheen" if is_sheen(p) else "gradient_fill"] += 1
        if any(p["type"].startswith("GRADIENT") for p in L.get("strokes", [])):
            c["gradient_stroke"] += 1
        drops = 0
        for e in L.get("effects", []):
            t, r = e["type"], e.get("radius", 0) or 0
            if t == "LAYER_BLUR":
                big = r >= 30 or (r >= 0.25 * min(w, h) and w * h >= 0.03 * area_root)
                c["ambient_glow" if big else "light_accent"] += 1
            elif t == "BACKGROUND_BLUR":
                c["glass_blur"] += 1
            elif t == "INNER_SHADOW":
                c["inner_shadow"] += 1
            elif t == "DROP_SHADOW":
                drops += 1
                if r <= 0.5:
                    c["hard_shadow"] += 1
                elif e.get("color") and sat(e["color"]) > 0.25:
                    c["tinted_glow"] += 1
                else:
                    c["neutral_shadow"] += 1
        if drops >= 2:
            c["layered_shadow"] += 1
    score = sum(TECH[k][0] * math.log2(1 + v) for k, v in c.items())
    variety = sum(1 for v in c.values() if v)
    return {"name": root["name"], "id": root["id"], "size": [RW, RH], "counts": c,
            "score": round(score, 1), "variety": variety}


def report(profiles, min_ratio):
    base = profiles[0]
    out = ["# Effect profile", ""]
    head = "| Technique | " + " | ".join(p["name"][:28] for p in profiles) + " |"
    out += [head, "|---" * (len(profiles) + 1) + "|"]
    for k, (w, label, _) in TECH.items():
        row = [str(p["counts"][k]) for p in profiles]
        if any(v != "0" for v in row):
            out.append(f"| {label} (w{w}) | " + " | ".join(row) + " |")
    out.append("| **Score** | " + " | ".join(f"**{p['score']}**" for p in profiles) + " |")
    out.append("| **Techniques used** | " + " | ".join(str(p["variety"]) for p in profiles) + " |")
    flags = []
    if len(profiles) > 1:
        out += ["", f"Baseline: **{base['name']}** · min ratio {min_ratio}", ""]
        for p in profiles[1:]:
            ratio = p["score"] / base["score"] if base["score"] else 1
            poor = ratio < min_ratio or p["variety"] < base["variety"] - 1
            missing = [k for k, v in base["counts"].items() if v >= 2 and p["counts"][k] == 0 and k not in NO_FLAG]
            tag = "FX-POOR" if poor else "FX-OK"
            flags.append({"name": p["name"], "id": p["id"], "flag": tag, "ratio": round(ratio, 2), "missing": missing})
            out.append(f"- **{tag}** {p['name']} — score {p['score']} = {ratio:.0%} of baseline, {p['variety']} techniques (baseline {base['variety']}).")
            for k in missing:
                out.append(f"  - not carried: {TECH[k][1]} (baseline ×{base['counts'][k]}) → `{TECH[k][2]}`")
        out += ["", "A missing technique may be replaced by another of equal weight (e.g. particles → sparks, horizon line → light accent). FX-POOR is a defect unless the goal asks for a calmer look (write it in project.md)."]
    return "\n".join(out), flags


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="+")
    ap.add_argument("--out")
    ap.add_argument("--json")
    ap.add_argument("--min-ratio", type=float, default=0.85)
    a = ap.parse_args()
    profiles = [profile(load(f)) for f in a.files]
    md, flags = report(profiles, a.min_ratio)
    if a.out:
        open(a.out, "w").write(md + "\n")
    if a.json:
        json.dump({"profiles": profiles, "flags": flags}, open(a.json, "w"), ensure_ascii=False, indent=1)
    print(md)
    sys.exit(2 if any(f["flag"] == "FX-POOR" for f in flags) else 0)


if __name__ == "__main__":
    main()
