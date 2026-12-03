# Traps met on real builds — the knowledge log

Things that go wrong **without a clear error**, or with an error that does not name the cause. Error text → cause → fix lives in `troubleshooting.md`; this file holds what was learned on real screens.

**Format of a new entry:** `- **<symptom or trigger>** <cause> → <fix>. *(seen: <date>, <file / screen>)*`. Add the entry here the first time; when the same trap is met a second time, promote it to a rule in the file of its layer (`../process/`, `../standards/`, `../tools/`) and leave this line pointing there. Never delete an entry: a fixed plugin bug stays with the version that fixed it, for users on older builds.

## 1. render_tree and the canvas
*(seen: 2026-11-26, a 3-screen rebuild)*

- **Text outside auto layout** (a child of a `layout: "NONE"` frame or of the page) is sized with `textAutoResize`, not layout sizing: no `width` → it hugs (`WIDTH_AND_HEIGHT`), a `width` → it wraps at that width (`HEIGHT`). Plugins before 1.6.19 failed the whole tree with `set_layoutSizingVertical: node must be an auto-layout frame…`; on an older plugin put such labels in a small auto-layout row (`widthMode: "FILL"` + `textAlign`).
- **`color` on an `svg` node recolours every solid fill and stroke inside it.** A two-colour icon (a bag whose handle is drawn in the background colour, a flag) loses its details: leave `color` out and keep the colours in the markup.
- **SVG `<pattern>` fills do not import reliably** (hatched bars, striped tracks come out flat or black). Render the hatching to a PNG at 3× (PIL) and place it as an `image`; regenerate the PNG when the sizes change.
- **No rich text in `render_tree`.** One word in another colour or weight ("**Save $10** on coffee") → render the text, then `execute_code`: `setRangeFills(start, end, [h.solid(hex)])` / `setRangeFontName` after loading the font.
- **Content that runs past the screen edge** (tabs, carousels peeking at the sides): the row gets `clip: false`, the screen frame keeps `clip: true`; a carousel is a `layout: "NONE"` frame with the side cards at negative / overflowing `x`.
- **Two-size numbers** ("$79" big, ".00" small): two text nodes in a `HORIZONTAL` frame with `align: "BASELINE"`.
- Emoji inside text (`"Hey, Den 👋🏻"`) render with any font; no special handling.

## 2. Copying a picture into screens
*(seen: 2026-11-26, same build; used by `screen-from-image`; the render_tree traps above apply too)*

- **A width inside auto layout needs `widthMode: "FIXED"`**, otherwise the frame hugs and clips absolute children (same for height). Rule: `../tools/render-tree-dsl.md` §4.
- **Long single-line copy** wraps once real fonts load: check the line width in the sheet (characters × ~0.55 × font size) against the slot.
- **muse `background: transparent` keys on green**: a green subject (fox with leaves, a map) gets flagged; check the edges by eye, or generate on magenta and run `remove_bg.py`.
- **Generated images have margins**: trim to the alpha bbox before placing, or the subject looks smaller than in the picture.

## 3. Images on screens

- **Onboarding hero fade** drawn by the image model never lands on the exact background hex or height → generate the scene only and bake the fade with `app-redesign/scripts/bake_fade.py` (recipe: `app-redesign/references/imagery.md` → "Onboarding images — the baked bottom fade"). *(seen: 2026-11-26)*

## 4. Requests about style

- **"Sửa lại màn đó theo phong cách đã tạo phía trên" came back as a recolour** — the agent read "phong cách" as tokens and used the source screen as the template, so layout, rows and images stayed the source's and only colours changed → treat "theo phong cách/mẫu" of a reference screen as L3: mapping table, clone the reference, pour the source content in, accept side by side with the reference and with the silhouette test (`../process/rework-after-reference.md`). *(seen: 2026-11-26)*


## 5. Feeling, icons and highlight sections

- **First version boxy and flat** — sections built from blocks and solid fills, decoration added last → decide 3 emotion words + metaphor and a focal point per section in Pass 0; each key section ≥ 2 depth devices, squint test (`../process/emotion-and-icons.md` §1–4). *(seen: 2026-12-01)*
- **AI badges with baked-in words (HOT / TOP / NEW, enamel pins) rejected** as toy-like, all the same weight → status tags are native vectors with live text; AI only for one meaningful object per section (`emotion-and-icons.md` §3). *(seen: 2026-12-01, same build)*
- **"Học cách làm nổi bật phần này" answered with a near copy** → take the technique, change the surface (motif + angle/direction/type) (`emotion-and-icons.md` §5). *(seen: 2026-12-01)*
- **Borrowed Top-10 pattern half done** (filled numerals, wrong fade, cover not overlapping #1) → list the pattern's signature details before building (`emotion-and-icons.md` §6). *(seen: 2026-12-01)*
- **Giant numerals placed by their text box** came out shifted and their tops were cut by an ancestor with `clipsContent` → measure the glyph with `absoluteRenderBounds` on a temporary text node off-canvas (it is null on nodes inside some clipped parents), then offset `y = target top − glyph top`; keep the glyph inside the clipping ancestor. *(seen: 2026-12-01, ranking numerals: Bricolage Grotesque 96pt ExtraBold, text box 232 px → glyph ≈ 155 px tall, top offset ≈ 62)*

- **Redesign approved for layout, then "cần tăng hiệu ứng"** — the directions were drawn in Sketch mode with flat fills while the original carried a dense effect layer (blurred blob, neon horizon, 146 particles, card sheens, hard-offset numerals, button lip) → measure the original with `ui-visual/scripts/decode.js` + `fx_profile.py` before drawing, give each direction an effect recipe, run the effect pass with the screens (`app-redesign/references/effects.md`). *(seen: 2026-12-03, 3 L3 directions of a dark 3D home)*

## 6. Shadows cut off

A shadow is painted outside its layer's box, so anything that crops or covers that area eats it. Extent: top = blur + spread − y, bottom = blur + spread + y, sides = blur + spread ± x.

- **Clipped by an ancestor** (`clip: true` on a card, row, scroll list, image frame, the screen) → give the clipping ancestor padding ≥ the shadow extent on every side the shadow reaches (a horizontal carousel needs top/bottom padding too), or put the shadow on a non-clipping wrapper. Never leave a shadowed layer flush against a clipping edge.
- **Covered by the next sibling** (a later layer paints over the previous layer's lower shadow, or a header over the first card's top shadow) → gap between siblings ≥ the shadow's bottom extent; otherwise move the shadowed layer later in layer order than its neighbours.
- **Parent too tight** (hugging frame, tight stack) → a shadow never grows its parent; add the room as parent padding or gap.
- Prefer a soft, short shadow (y 2–8, blur 8–24, 8–16 % opacity): a smaller extent needs less room.
- Check after writing: `screenshot` at `scale: 2` on the top and bottom edges of every shadowed layer; read `effects` with `get_node` to compute the extent.
- **Exporting `LINEAR_DODGE` / `SCREEN` / `BACKGROUND_BLUR` on transparent PNG leaves noisy coloured speckles around the blur edge** (Figma's premultiplied-alpha rounding divides near-zero alpha by a `0` backdrop) → group the exportable graphic layers (glow, card/orb, subject, sparkles, shadow) into a single `img_<name>` frame using `NORMAL` blend only (no `BACKGROUND_BLUR`), separate from live translatable text and interactive buttons (`Close`), and attach `@2x/@3x PNG` export settings there. *(seen: 2026-12-01)*

- **Glows and layer blurs end in straight edges / boxes** (a glowing settings button or PRO pill shows a dark square behind it) — render_tree frames clip by default, so every auto-layout row cuts its children's glow → `unclip` the screen (`ui-visual/scripts/compose.js`, the screen frame keeps its clip) or set `clip: false` on rows holding glowing layers. *(seen: 2026-12-03)*
- **Overlay added into an auto-layout frame jumps into the flow** (sheen, rim, glint become a new row) → set `layoutPositioning = 'ABSOLUTE'` before x/y; `compose.js` `place()` does it. *(seen: 2026-12-03)*

## 7. Mystical UI, Tarot cards and anti-slop
*(seen: 2026-12-02)*

- **Ornate `2:3` Tarot card corners clipped by `cornerRadius` or overlapping `stroke`** → AI-generated Tarot cards with gold filigree borders running to the edge lose their corner flourishes when rounded (`6–16px`) or stroked; set `cornerRadius = 0` and `strokes = []`, using only a soft neutral `DROP_SHADOW` (`../standards/mystical-card-playbook.md` §2).
- **Translucent glass or glowing subjects generated with `background: "transparent"` refract green** inside the glass and leave green fringe on thin orbital rings → generate translucent/glowing subjects with `background: "opaque"` directly on the UI's dark hex (`#090617` / `#12101A`), reserving `transparent` for opaque hard-edged cutouts (plus green-despill if thin rings remain).
- **Box-in-box on dark cosmic cards** (a `1:1` dark-framed picture pasted inside a rounded glass card) → either use full-bleed `2:3` card art with a dark bottom `cartouche`, or a transparent frame-breaking cutout (`clipsContent: false`).
- **Over-unslopping a divination app into a dry SaaS dashboard** (flat dark boxes + plain white rectangular buttons) → keep chrome quiet (no purple-pink gradients, no `✦` sparkles), but preserve nocturnal atmosphere (cosmic backdrop + scrim, moonlight mist, twinkling stars, champagne-brass `#F5C469` ritual accents).

## 8. Saved results (savePath)

- **A saved JSON is missing layers, the last array item is a string `"<297 more>"`** — figma-agent cuts every array longer than 500 items when it writes `savePath` (strings and nested arrays ≤ 500 survive) → return long lists as chunks of ≤ 400 (`ui-visual/scripts/decode.js` → `layerChunks`) or as `JSON.stringify(list)`; check the last item of every big array before trusting a scan. `app-redesign` `analyze.py` / `parity.py` stop on a cut inventory. *(seen: 2026-12-03, a 797-layer decode saved as 500)*
