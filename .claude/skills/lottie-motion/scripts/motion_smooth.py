"""Check the smoothness and the loop seam of a Lottie JSON without looking at images.

Usage:
  python3 scripts/motion_smooth.py file.json
  python3 scripts/motion_smooth.py file.json --loop
  python3 scripts/motion_smooth.py file.json --loop --markdown --json

Samples opacity, position, scale and rotation of every layer on every frame (cubic-bezier easing evaluated) and reports:
  SEAM    (--loop) a layer's state at the last frame differs from the first frame: position > 1 px, scale > 1 %,
          rotation (mod 360) > 1 deg, opacity > 2 % while visible. A layer faded out at both ends passes (fade seam).
  KINK    (--loop) speed at the end of the loop differs from speed at the start: the wrap shows as a hitch.
  STOP    (--loop) a moving closed loop eases to rest at both ends: it pauses once per cycle.
  JUMP    one frame moves more than 40 % of the property's whole range while neighbours move little.
  STUTTER keys closer than 2 frames, or a direction reversal smaller than 1 % of the range.
  SYNC    two or more layers peak or reverse within ±3 frames: reads as one beat / a single flick.
  MECH    a chained key where one segment arrives at rest and the next leaves at speed (stop-and-go).
Exit code 1 when SEAM/JUMP findings exist (SEAM only with --loop); other findings are warnings.
"""
import argparse
import json
import sys

PROPS = {"o": "opacity", "r": "rotation", "p": "position", "s": "scale"}
SEAM_TOL = {"o": 2.0, "r": 1.0, "p": 1.0, "s": 1.0}


def as_list(v):
    return list(v) if isinstance(v, (list, tuple)) else [v]


def bezier_y(x, x1, y1, x2, y2):
    lo, hi = 0.0, 1.0
    for _ in range(30):
        t = (lo + hi) / 2
        bx = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t * t * x2 + t ** 3
        lo, hi = (t, hi) if bx < x else (lo, t)
    t = (lo + hi) / 2
    return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3


def segments(keys):
    out = []
    for i in range(len(keys) - 1):
        a, b = keys[i], keys[i + 1]
        s = as_list(a.get("s", [0]))
        e = as_list(a["e"]) if "e" in a else as_list(b.get("s", s))
        out.append((a["t"], b["t"], s, e, a.get("h") == 1, a.get("o"), a.get("i")))
    return out


def eval_prop(prop, t):
    if not prop.get("a"):
        return as_list(prop.get("k", 0))
    keys = [k for k in prop["k"] if "t" in k]
    segs = segments(keys)
    if not segs:
        return as_list(keys[0].get("s", [0])) if keys else [0]
    if t <= segs[0][0]:
        return segs[0][2]
    for t0, t1, s, e, hold, o, i in segs:
        if t0 <= t < t1:
            if hold or t1 == t0:
                return s
            x = (t - t0) / (t1 - t0)
            if o and i:
                y = bezier_y(x, as_list(o["x"])[0], as_list(o["y"])[0], as_list(i["x"])[0], as_list(i["y"])[0])
            else:
                y = x
            return [a + (b - a) * y for a, b in zip(s, e + s[len(e):])]
    last = segs[-1]
    return last[3] if not last[4] else last[2]


def layer_state(layer, t, key):
    prop = layer.get("ks", {}).get(key)
    if prop is None:
        return [100.0] if key in ("o", "s") else [0.0]
    v = eval_prop(prop, t)
    if key == "o":
        visible = layer.get("ip", 0) <= t <= layer.get("op", 1e9)
        return [v[0] if visible else 0.0]
    return v


def dist(a, b, key):
    if key == "r":
        d = abs(a[0] - b[0]) % 360
        return min(d, 360 - d)
    return max(abs(x - y) for x, y in zip(a, b))


def key_info(layer, key):
    prop = layer.get("ks", {}).get(key)
    if not prop or not prop.get("a"):
        return None
    return [k for k in prop["k"] if "t" in k]


def check_layer(layer, ip, op, loop, report, peaks):
    name = layer.get("nm", str(layer.get("ind")))
    frames = list(range(int(ip), int(op) + 1))
    for key in PROPS:
        keys = key_info(layer, key)
        series = [layer_state(layer, t, key) for t in frames]
        if keys:
            rng = max(dist(a, b, key) for a in series for b in series) or 1e-9
            main = main_axis(series)
            flat = [[v[main]] for v in series]
            check_motion(name, key, keys, frames, flat, rng, report)
            collect_peaks(name, key, frames, flat, rng, peaks)
            if loop:
                check_seam(name, key, layer, ip, op, series, rng, report)
        elif loop and key == "o":
            check_seam(name, key, layer, ip, op, series, 1.0, report)


def main_axis(series):
    width = len(series[0])
    spans = [max(v[a] for v in series) - min(v[a] for v in series) for a in range(width)]
    return spans.index(max(spans))


def collect_peaks(name, key, frames, series, rng, peaks):
    for i in range(1, len(series) - 1):
        before, here, after = series[i - 1][0], series[i][0], series[i + 1][0]
        turned = (here - before) * (after - here) < 0 or (here == after and here != before)
        if turned and rng > 1e-6 and abs(here - series[0][0]) >= 0.2 * rng:
            peaks.append((frames[i], name, PROPS[key], series[i][0], series[0][0]))


def check_sync(peaks, report, fps, window=3):
    peaks = sorted(peaks)
    reported = set()
    for frame, _, _, _, _ in peaks:
        group = [p for p in peaks if abs(p[0] - frame) <= window]
        layers = sorted({p[1] for p in group})
        if len(layers) < 2 or tuple(layers) in reported:
            continue
        reported.add(tuple(layers))
        centre = sorted(p[0] for p in group)[len(group) // 2]
        lines = "; ".join(
            f"{name} {prop} {start:g} -> {value:g} at {t / fps:.2f}s" for t, name, prop, value, start in group
        )
        report(
            "SYNC",
            ", ".join(layers),
            f"at {centre / fps:.2f}s (frame {centre}) {len(layers)} layers reach their peak or turn back together: {lines}. "
            f"Seen as one hard beat or flick. Fix: move one layer's peak by 6+ frames (about {6 / fps:.2f}s) or soften its amplitude",
            False,
        )


def rest_frames(series, key, from_end, tol):
    n = 0
    order = range(len(series) - 1, 0, -1) if from_end else range(0, len(series) - 1)
    for i in order:
        j = i - 1 if from_end else i + 1
        if dist(series[i], series[j], key) > tol:
            break
        n += 1
    return n


def speed(series, i, key, fps):
    j = min(i + 1, len(series) - 1)
    i = max(0, j - 1)
    return dist(series[j], series[i], key) * fps


def check_motion(name, key, keys, frames, series, rng, report):
    label = f"{name}.{PROPS[key]}"
    steps = [dist(series[i + 1], series[i], key) for i in range(len(series) - 1)]
    for i, step in enumerate(steps):
        nbrs = [steps[j] for j in (i - 1, i + 1) if 0 <= j < len(steps)]
        calm = sum(nbrs) / len(nbrs) if nbrs else 0
        if step > 0.4 * rng and calm < 0.1 * rng:
            report("JUMP", label, f"frame {frames[i]}→{frames[i + 1]} moves {step:.1f} of range {rng:.1f}", True)
    times = [k["t"] for k in keys]
    for a, b in zip(times, times[1:]):
        if 0 < b - a < 2:
            report("STUTTER", label, f"keys at {a} and {b} are {b - a:g} frame apart", False)
    segs = segments(keys)
    for n in range(1, len(segs)):
        prev, nxt = segs[n - 1], segs[n]
        if prev[4] or nxt[4]:
            continue
        out_end = abs(step_at(prev, 1.0, key))
        in_start = abs(step_at(nxt, 0.0, key))
        mean_next = abs(nxt[3][0] - nxt[2][0]) / max(nxt[1] - nxt[0], 1)
        if mean_next > 0 and out_end < 0.05 * mean_next and in_start > 0.5 * mean_next and abs(prev[3][0] - prev[2][0]) > 0:
            report("MECH", label, f"stops at frame {nxt[0]} then restarts at speed", False)
    for i in range(1, len(series) - 1):
        d1 = signed(series[i], series[i - 1], key)
        d2 = signed(series[i + 1], series[i], key)
        if d1 * d2 < 0 and max(abs(d1), abs(d2)) < 0.01 * rng and all(abs(frames[i] - t) > 1 for t in times):
            report("STUTTER", label, f"tiny direction reversal at frame {frames[i]}", False)
            break


def signed(a, b, key):
    return a[0] - b[0]


def step_at(seg, x, key):
    t0, t1, s, e, hold, o, i = seg
    h = 0.01
    xa, xb = max(0.0, x - h), min(1.0, x + h)

    def y(v):
        if o and i:
            return bezier_y(v, as_list(o["x"])[0], as_list(o["y"])[0], as_list(i["x"])[0], as_list(i["y"])[0])
        return v

    return (e[0] - s[0]) * (y(xb) - y(xa)) / (xb - xa) / max(t1 - t0, 1)


def check_seam(name, key, layer, ip, op, series, rng, report):
    label = f"{name}.{PROPS[key]}"
    first, last = layer_state(layer, ip, key), layer_state(layer, op, key)
    hidden = key == "o" and first[0] <= 1 and last[0] <= 1
    if key != "o":
        opa_first, opa_last = layer_state(layer, ip, "o")[0], layer_state(layer, op, "o")[0]
        hidden = opa_first <= 1 and opa_last <= 1
    if hidden:
        return
    gap = dist(first, last, key)
    if gap > SEAM_TOL[key]:
        report("SEAM", label, f"last frame differs from first by {gap:.1f} (first {first[0]:.1f}, last {last[0]:.1f}): jumps at the wrap", True)
        return
    if rng < 1e-6 or len(series) < 4:
        return
    fps = 1.0
    v_start = speed(series, 1, key, fps)
    v_end = speed(series, len(series) - 1, key, fps)
    big = max(v_start, v_end)
    if big > 0.02 * rng and abs(v_start - v_end) > 0.5 * big:
        report("KINK", label, f"speed {v_end:.2f}/f at the end vs {v_start:.2f}/f at the start: visible hitch at the wrap", False)
    elif rng > 1 and min(rest_frames(series, key, False, 0.002 * rng), rest_frames(series, key, True, 0.002 * rng)) >= 10:
        report("STOP", label, "holds still for 10+ frames at both ends: pauses once per cycle (fine for a deliberate pause)", False)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file")
    ap.add_argument("--loop", action="store_true", help="the asset repeats: check the wrap")
    ap.add_argument("--markdown", action="store_true")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()
    doc = json.load(open(args.file))
    ip, op = doc.get("ip", 0), doc.get("op", 0)
    findings = []

    def report(kind, where, msg, blocker):
        findings.append({"kind": kind, "where": where, "message": msg, "blocker": blocker})

    peaks = []
    for layer in doc.get("layers", []):
        check_layer(layer, ip, op, args.loop, report, peaks)
    check_sync(peaks, report, doc.get("fr", 30))
    blockers = [f for f in findings if f["blocker"]]
    if args.json:
        print(json.dumps({"loop": args.loop, "blockers": len(blockers), "findings": findings}, indent=2))
    else:
        head = "# Smoothness" if args.markdown else "Smoothness"
        print(f"{head}: {args.file} · {'loop' if args.loop else 'one-shot'} · {len(blockers)} blocker(s), {len(findings) - len(blockers)} warning(s)")
        for f in findings:
            mark = "✗" if f["blocker"] else "!"
            line = f"{mark} {f['kind']} {f['where']}: {f['message']}"
            print(f"- {line}" if args.markdown else line)
        if not findings:
            print("✓ no seam, jump or stutter found")
    sys.exit(1 if blockers else 0)


if __name__ == "__main__":
    main()
