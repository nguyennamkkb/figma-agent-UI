# Blend recipes — native techniques with numbers

Values measured on a set of promo visuals (glossy 3D on light and dark grounds). Scale them with the ratios given; `compose.js` op names in brackets.

## §1 Blend-mode map

| Mode | Use for | Why |
|---|---|---|
| `SCREEN` | sparkles, light textures, bubble shine | black vanishes, only light remains |
| `LINEAR_DODGE` | glows, beams, halos (opacity 0.3–0.5) | adds light, saturates toward white |
| `COLOR_DODGE` | thin light streaks, phone/screen uplight | hot, contrasty highlights |
| `COLOR_BURN` | texture over a gradient/scene | deepens colour, adds grain without grey |
| `MULTIPLY` | shadows, dark texture | darkens, keeps hue |
| `OVERLAY` / `SOFT_LIGHT` | environment tint on a cut-out (`colorWrap`) | pushes colour into mid-tones |
| `HARD_LIGHT` | glossy reflections on devices | punchy, keeps edges |
| `COLOR` | force a scene into the palette hue | keeps luminance, swaps hue |

## §2 Image grading (`filter`)

Range −1…1. Grade every AI picture so the set reads as one.

| Goal | Settings |
|---|---|
| Vivid cool promo background | saturation +0.7, temperature −0.25, highlights +0.2, shadows +0.25 |
| Texture layer before COLOR_BURN | saturation 0 → −1, contrast −0.3, highlights −0.4 |
| Lift a dark subject | shadows +0.5 |
| Match a warm scene | temperature +0.2, tint +0.05 |
| Pale pattern at 10% | exposure +1, saturation −1 (white-out), opacity 0.1 |

## §3 Light

- **Glow** [`glow`]: ellipse, colour = palette light tone, opacity 0.5, LINEAR_DODGE, blur = **0.67 × diameter**. Place behind the subject or under the title. Inside a shaped card (tab header, ticket) the frame clip is only a rounded rect: group the glow with an ALPHA-mask clone of the card shape, or the blur lights the transparent corners.
- **Big haze** [`glow` with `height`]: ellipse ≈ 0.8 × frame width, opacity 0.48, LINEAR_DODGE, blur 0.3–0.4 × width. Two stacked (cyan + deep blue) = studio light.
- **Beam** [`beam`]: rect w ≈ 0.22 × frame width, h ≈ 1 × frame height, gradient colour → transparent at 0.88, opacity 0.3–0.8, LINEAR_DODGE, blur ≈ 0.3 × w, rotate ±1–3° for a fan.
- **Sparkle** [`sparkle`]: 4-point star, inner radius 0.22, radial white (0.06) → black (1), SCREEN; size 3–6% of frame width; 3–5 per visual, never symmetric. SCREEN only shows over mid/dark colour: on a light theme or a white half, use a tinted solid star in NORMAL (palette lavender, or gold near a crown/coin).
- **Streaks**: 1 px wide vertical lines 30–135 px, COLOR_DODGE, scattered = data / speed feel.
- **Fade to page** [`fade`]: 9 eased alpha stops 0 → 1 from `start` (0.8 = only the last 20%), colour = page background.

## §4 Glass and edges

- **Glass stroke** [`glassStroke`]: gradient white α0.5 → α0 (0.5) → α0.5, angle 135°, INSIDE. Weight ≈ **2–3% of the block height** (banner 110 → 3, button 29 → 1.5, card → 1).
- **Glass card** [`glass`]: white α0.7–0.85, BACKGROUND_BLUR ≈ 10, drop shadow black α0.1 (1.6, 3.2) blur 12, glass stroke 1.
- **Bubble**: circle, white α0.25 + BACKGROUND_BLUR 16 + drop shadow white α0.2 blur 16; copy above with an image fill in SCREEN.
- **Color blob** [`blob`]: ellipse ≈ 0.7 × card width at the card bottom, saturated darker palette colour, blur ≈ 0.8 × size. Makes white text readable without a scrim.

## §5 Buttons

**CTA two bands** (render_tree): outer frame clip, radius = h/2, gradient darker (bottom lip); inner frame 3 px shorter, gradient light → main (e.g. `#AB6CF9 → #0BA6F4` or `#D8F1FD → #A7DFFB`), glass stroke 1–1.5; optional "Light" group: two slanted white rects at 15% opacity across the button. Label bold, gradient fill on light buttons (`#903CF6 → #0A96DC`).

## §6 Shapes

- **Ticket** [`ticket`]: rect radius ≈ 0.13 × short side minus two circles Ø ≈ 0.22 × height centred on the side edges. `mask: true` to clip a picture into it.
- **Rotated card ladder**: 3°, 34°, 61° (or ±10–15° pairs); opacity 1 → 0.85 → 0.7; each card a glass card.

## §7 Subject

- **Frame break**: the subject sits outside the clipped background frame, in the parent; overflow 10–15% of its own size on one side (top for popups, right/top for banners).
- **Ground shadow** [`groundShadow`]: ellipse 0.6 × subject width, 6% of its height, palette dark (`#052E61`) α0.15–0.2, blur 0.4 × height, under the feet.
- **Environment wrap** [`colorWrap`]: alpha-mask clone of the subject + palette colour rect in OVERLAY α0.2–0.4 (gradient from the light side). Makes a cut-out "sit" in the scene. A pure white subject barely changes in OVERLAY: use SOFT_LIGHT or COLOR at 0.15 instead.
- **Display number**: heavy rounded face (e.g. Nunito Black) ≈ 0.5 × visual height, gradient white → palette tint, drop shadow palette-dark α0.15 (4, 2) blur 8; small side label rotated −90°.

## §8 Screen-level effects (cards, buttons, whole screens)

These recipes are not limited to banners: `app-redesign`, `figma-ui-flow` and `screen-from-image` use them on full screens. Numbers measured on a dense dark home screen with 3D objects (≈ 350 layers, ≈ 150 particles) and on three redesigns of it approved only after an effect pass. Ops are in `scripts/compose.js`; the score that tells you whether a screen is rich enough is `scripts/fx_profile.py` (§8.3).

### §8.1 The ten techniques, in build order (bottom → top)

| # | Technique | Numbers | Op |
|---|---|---|---|
| 1 | **Ambient glow** behind the hero | ellipse ≈ 0.85 × screen width, 3–4-stop gradient of the palette, layer blur 100–120, opacity 0.4–0.55 | `glow` / `blob` |
| 2 | **Background pattern** | rounded tiles ≈ 110 × 92, radius 20, white α 0.03–0.10 → 0, group opacity 0.5–0.8; or a grid / scanline / speed-line set in the direction's language | native rects / `beam` |
| 3 | **Curved horizon** where the hero meets the content | panel bulging up by ≈ 15 % of its width, dark gradient; 1–1.5 px neon line along the curve, fading at both ends, glow blur 10 | `horizon` |
| 4 | **Particles** around the 3D subject | 40–80 squares/dots 1–4 px, palette light tones, α 0.35–1, the ≥ 3 px ones with a 4 px glow; sparks = squares rotated 45° | `particles` |
| 5 | **Floor light** under every 3D object | ellipse 0.75 × object width, 12 % of its height, the object's emissive colour α 0.9, blur 10–14 | `floorLight` |
| 6 | **Glow from the shape** (gauge arcs, neon icons) | blurred clone behind, blur 6–10, opacity 0.85; bright end-cap dot (white, 3 px stroke in the arc colour, glow 10) | `blurClone` |
| 7 | **Glass sheen + rim** on selected cards, buttons, chips | sheen: white α 0.25–0.35 → 0 over the top 50–55 %; rim: stroke gradient white α 0.6–0.9 at the top-left → 0 at 60 %; 1–2 glints (white ellipse 20–60 × 5–6, blur 3) | `sheen`, `rim`, `glint` |
| 8 | **Sparkles** | 4-point stars 8–14 px, 3–5 per screen, never symmetric, tinted glow 6 | `sparkle` (SCREEN on dark) |
| 9 | **Extruded numerals / titles** | hard drop shadows, blur 0: (1, 1) for UI text, (2, 3) + (4, 6) darker for a display number; plus a soft palette glow 12–24 | `textExtrude` |
| 10 | **Pressable 3D button + premium pill** | lip: hard drop y 5, blur 0, the button's darkest tone; keep 2 inner shadows (top white α 0.45–0.7 y 1; bottom dark α 0.25 y −3 blur 6); PRO pill: 3 stacked tinted shadows y 3.7 / 10.3 / 24.7, blur 4.8 / 13.4 / 32.3, α .15 / .22 / .19 | `buttonLip`, `stackedShadow` |

Also: unselected siblings at opacity 0.6–0.7 (`dim`); the 3D subject breaks its card by 15–20 % of its own height (§7); icon chips get a glow in the icon's own colour (blur 12–16, y 4–6).

### §8.2 Rules

- **Every effect serves the direction's idea.** A neon line belongs to a tech direction, a pearl sheen to a glass one, sparks to an arcade one. Same ten slots, different material.
- **Equal or richer than the original.** A redesign that scores below 85 % of the baseline in `fx_profile.py` reads poorer even with a better layout (typical feedback: "bố cục tốt nhưng cần tăng hiệu ứng").
- **Unclip before judging.** Glows and layer blurs inside auto-layout frames are cut into boxes by `clipsContent` (render_tree frames clip by default) → run `unclip` on the screen; the screen frame keeps its clip.
- **Overlays sit behind the content.** `sheen` goes at index 0 (under the label); `rim` and `glint` on top; overlays in auto-layout frames are `ABSOLUTE`.
- CTA classes still rule buttons (`figma-ui-flow/references/standards/cta-playbook.md`): the two diagonal bands only on Purchase; a lip and sheen are allowed on Primary.
- Blend modes and image grading are the techniques most often forgotten (three approved redesigns used neither before the check) → sparkles and glows in `SCREEN` / `LINEAR_DODGE` on dark screens, a `filter` pass on every 3D image so the set matches the palette.

### §8.3 Measure it — `fx_profile.py`

```
execute_code{ code: decode.js (OPTIONS.rootId = screen), savePath: <dir>/decode-<name>.json }   # one per screen
python3 scripts/fx_profile.py decode-base.json decode-A.json decode-B.json --out fx-profile.md
```

It counts the techniques above (system chrome — status bar, home indicator — excluded), weights them (ambient glow and frame break 3, most others 2, construction 0.5–1, log-scaled so 400 dots do not beat variety) and prints a score per screen. With several files the first is the baseline: **FX-POOR** when a screen scores < 85 % (`--min-ratio`) or uses 2+ fewer techniques, with the techniques the baseline relies on that the screen does not carry and the op that rebuilds each. Exit code 2 on FX-POOR. Reference values (measured): a dense dark 3D home scored 80; its redesigns after the ten-technique pass scored 63–66, and the remaining gap was blend modes and image grading.
