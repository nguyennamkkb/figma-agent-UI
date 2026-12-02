# Mystical & Tarot Card UI Playbook

Standards for divination, tarot, astrology, and nocturnal mystical apps — balancing ethereal atmosphere with unslopped craft.

## 1. Atmosphere & Palette ("Nocturnal Brass & Ink")

- **Backdrop:** Deep cosmic velvet (`#090617` → `#130C2A` → `#070411`). When using a `9:16` generated cosmic background, keep the lower half calm and overlay a dark gradient scrim (`#07041155` → `#070411EE`) so text stays ≥ 4.5:1 WCAG AA.
- **Neutrals & Text (3 roles max):** Primary `#F3F1F8`, Secondary `#A49FB8`, Muted `#6F6A82`. Raised surfaces `#12101AE6` with quiet `8%` hairlines (`#FFFFFF14`). Weights: `400` and `500` only; sentence case everywhere.
- **Ritual Accent:** Brushed champagne brass (`#F5C469` / `#FCE39D`) for primary capsule CTAs, active tabs, progress bars, and hairline tarot rules — never rainbow/purple-pink gradients or colored drop-shadow glows on chrome.
- **Anti-dryness balance:** Keep chrome (headers, tab bars, secondary buttons) quiet, and place richness into 1–2 **Moments**: the card back/front art, the draw altar/astrolabe, or the cosmic sky behind them.

## 2. Tarot Card Craft

- **Aspect ratio:** Standard vertical `2:3` (`96×144`, `116×174`, `128×192`, `176×264`) so cards feel tactile and flippable.
- **Sharp corners on ornate art:** When a generated `2:3` card already has a gold filigree border near its edge, set `cornerRadius = 0` and remove overlapping `stroke` borders so corners are never clipped. Use a soft neutral `DROP_SHADOW` for depth.
- **No box-in-box:** Never nest a square dark-framed picture inside a rounded glass box. Either use full-bleed card art with a dark bottom `cartouche` for title/subtitle, or use a transparent cutout (`clipsContent: false`) breaking out of the container.
- **SVG Card Back:** Author the shared card back as clean vector SVG (`Astrolabe` dial, crescent moons, 8-point starburst, dashed orbit rings in `#F5C469` + `#7B72FB` on `#0C091C`) so it scales crisply at any size (`Focus`, `Pick`, `Yearly`).

## 3. Assets by Slot Size (`muse2api` / `gemini-image-mcp`)

| Slot | Ratio | Background | Rule |
|---|---|---|---|
| Screen backdrop | `9:16` | `opaque` | Calm dark lower half; pair with a dark scrim in Figma |
| Tarot card front | `2:3` | `opaque` | Full-bleed ornate border; match card name to artwork |
| Synastry / banner | `16:9` or `4:3` | `opaque` | Leave a calm center zone for `%` score or title |
| Small dock icon (`48×48`) | `1:1` | `opaque` (`#12101A`) | Single high-contrast Talisman emblem; never shrink a busy scene |
| Translucent glass/glow | `1:1` | `opaque` on UI hex | Never key on green (`transparent` refracts green inside glass) |
| Solid frame-breaker | `1:1` | `transparent` | Despill thin orbital/gold edges if any green fringe remains |

## 4. Proven Screen Patterns

- **Home (3 archetypes):**
  1. **The Altar (Draw-first):** Top 55% is a live Astrolabe + card deck (`Tap to draw`), bottom is a 4-item Talisman `Switch spread` dock + `Yearly` bar.
  2. **Lunar Almanac Bento:** Top moon-phase + sign energy bar, asymmetric Bento grid showing all spreads above the fold without a carousel.
  3. **Sanctuary Timeline:** 7-day ritual dot strip + `Today` draw card beside `Yesterday`'s revealed card + 2×2 spread grid.
- **Reading & Guidance (`Meaning` / `Daily guidance`):** Prefer an open **Codex** block (vertical brass left rule `2px` `#F5C46977` + clean body copy) and underlined reflection input over heavy stacked boxes.
- **Metadata & Tags:** Use quiet sentence-case text (`1 card`, `1 of 1`, `Upright` in `#F5C469`) instead of glowing uppercase pills or `✦` sparkles.
