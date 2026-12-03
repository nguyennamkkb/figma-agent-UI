# Emotion first, blocks second — feeling, icons and highlight sections

> Effect layer (glows, particles, sheen and rim, floor light, extruded numerals, 3D button lips) with numbers and ops: one home in `ui-visual/references/blend-recipes.md` §8; measure richness against the original with `ui-visual/scripts/fx_profile.py`.

A screen built from blocks, tokens and solid fills, with decoration added at the end, comes out correct but boxy. Decide the feeling of each section **before** its structure, then pick the visual devices that carry it. Read this in Pass 0 of `build-loop.md` for every key screen (home, onboarding, paywall, results) and whenever the user says a section "chưa nổi", "đóng khuôn", "chưa ổn", or points at a section to learn from.

## 1. Three emotion words + one metaphor

Write them before the region map, per app and refined per key section:

```text
App:      longing · secret · intimacy   → metaphor: a love letter read at midnight
Section:  Top picks   → pride of rank   → metaphor: a podium / a top-10 wall
          You Might Like → being understood → metaphor: notes pinned on a mood board
```

The metaphor names concrete things (letter, lock, podium, pinned photo). The design devices come from those things, not from a style name.

## 2. Translate the feeling through five channels

| Channel | Ask | Example (romance reading app) |
|---|---|---|
| Colour and light | Where does the colour come from, from which edge does it glow? | rose tint fading from the top edge, a glow behind the header; not flat solid fills |
| Material | What is the surface made of? | crystal glass, pearl sheen, velvet night |
| Shape and motion | Is the object still or alive? | tilted covers, covers breaking out of their row, covers overlapping a numeral |
| Type | What voice does the app speak in? | italic serif = intimate, whispered; descriptions as quotes |
| Symbol | Which object tells the story? | heart with a keyhole = secret love; crown = rank and privilege |

A section that uses only the colour channel is a recolour, not a feeling.

## 3. Four tiers of icons and images (one job each)

| Tier | Job | How it is made | Rule |
|---|---|---|---|
| 1 Functional icon | an action (search, back, favourite, tab) | library line icon (`icon-libraries`), one weight | never decorated; an action stays a line icon even when an emotional object of the same shape exists |
| 2 Status tag | Hot, New, Top, Free, −50 % | **native vector + live text**: small, a little tilt, gradient, 1–2 tiny sparkles | never an AI image with baked-in letters (blurs when small, typos, cannot be edited) |
| 3 Emotional object | the focal point of a section | AI cut-out (`asset-generator` Part B) or native composite (`ui-visual`) | **at most one per section**; must answer "what does it say about this content?"; premium material |
| 4 Atmosphere | depth behind a section | the tier-3 object again, large, 12–25 % opacity, rotated, cropped by the panel edge; glows, light streaks | never competes with content; nothing readable behind text |

### Status tag (Hot / New on small-icon screens): technique fixed, surface follows the mood

General technique for small status tags; the exact values are never copied from one screen to another.

**Fixed (technique, same on every screen):**
- Native frame + live text (Inter Bold or Bold Italic), tiny size (about 8 px text, ~16 px high, ~26 px wide, never scaled with the icon), auto layout centred.
- One non-standard detail that makes it a tag, not a pill: a cut corner, a small tail pointing at the icon, or a slight tilt (italic).
- Lift: soft shadow or glow so it separates from the icon.
- Absolute position inside the icon tile, out of the layout flow, so grid spacing does not change.
- At most one tag per tile and only on the 1–2 tiles that are really new/hot; component with a `Type` variant, named `tag/hot`, `tag/new`.

**Follows the mood (decide per screen, write it in the screen contract):**
- Colour: derive from the screen's palette, not a fixed pair. Pick one accent family from the brand/mood (e.g. neon violet-pink for tech/AI, warm amber-red for energy, soft gold for premium, mint for calm) and make Hot and New two steps of that same family (hue shift ≤ 40°, or one warm + one cool that already exist in the palette). Tag text and tail use the screen's tokens; text contrast ≥ 4.5:1.
- Material: gradient, flat, glass or outline, matching how the screen's icons and cards are made.
- Corner shape and radius: match the screen's radius scale (sharp UI → small cut corner, soft UI → pill with a round tail).
- Position: choose the corner and overlap by the icon shape and its label. Top-right by default; move to top-left if the icon's own badge/notification dot or reading direction takes top-right; never cover the icon's main shape or label.
- Intensity: calm moods (meditation, sleep) get quieter tags (low-saturation, no shadow); energetic moods get saturated gradient + glow.

**Synchronised (stand out without breaking the system):**
- All tags on one screen share size, radius, type, shadow and position rule; only the colour step and the word differ.
- Tags are the only saturated small objects in the icon area, so they stand out by contrast, not by size.
- Check at 25 % zoom: the tags read first, then the icons, and tags and icons look like one set.

Typical mistake: tiers 2 and 3 merged into one set of AI badges with words in them, all with the same weight. They read as toys and none of them is a focal point.

## 4. Anti-boxy checklist (per section)

Each key section uses **at least two** of these devices:

- colour or light fading from one edge (tint, glow, light streak)
- an object breaking its frame (cover above its row, subject over the panel edge)
- tilt (±2–5°), alternated in a list
- cropping by the edge (watermark, peeking next card)
- strong size contrast (a giant numeral next to small text, a big title next to a tiny label)
- material (glass, depth, inner light)

Squint test: look at the screen at 25 % zoom. If it reads as a stack of rectangles, the section is still boxy — add devices, do not add colours.

## 5. Learning from a reference: technique vs surface

When the user points at a section (of the original app or of another product) to learn from:

1. Write **why it stands out** as techniques: "cover pops 12 px out of its row", "own panel with a tint from the top", "a big faded glass object cropped at the corner".
2. Write **what it looks like** as surface: motif (winged heart), angle, type, layout order, colours.
3. **Take the techniques, change the surface.** A sibling app must not look like the reference: alter at least the motif and one of angle / direction / typography. Example: "cover pops from the top" → "covers tilted and popping out on the left, top and bottom"; "winged glass heart" → "glass heart with a keyhole".
4. Check side by side at the same zoom: the techniques are present, a stranger would not call it a copy.

This is the opposite of `rework-after-reference.md` (where the user wants the result to look like the reference). Read the request: "học hỏi / làm nổi bật như ở đây" = techniques; "làm giống / theo mẫu này" = rework.

## 6. Borrowed patterns: list the signature first

A familiar pattern (Netflix Top 10, Stories ring, Spotify Wrapped card, Tinder stack) only reads when its small details are all present. Before building, write its signature details and tick them on the result:

```text
Top-10 row:  numeral as tall as the cover · hollow numeral (no fill) · outline bright on the far side
             fading out where it meets the cover · cover overlaps the numeral's right side (#1 included)
             · heavy grotesque numerals · covers in a horizontal scroll
```

Missing one detail turns "the pattern" into "something like it".

## 7. Process

- Build and review **one section at a time** for key screens, next to the reference at the same zoom; do not finish the whole screen and then rework it.
- For each section ask: *is this a feeling, or only a layout?*
- Record the decisions (emotion words, metaphor, tier-3 objects per section) in the project notes so later screens reuse them.

## 8. Quick map for other app types

| App | Emotion | Tier-3 object / material | Devices |
|---|---|---|---|
| AI chatbot | curiosity, companionship | glowing orb, spark of light | glow, particles |
| Fitness | energy, breakthrough | giant numbers, motion streaks | tilt, motion blur, strong contrast |
| Finance | safety, growth | metal or glass coin, shield | clean light, metallic sheen, little tilt |
| Kids learning | play, discovery | clay 3D character | bounce, tilt, saturated colour |
| Meditation, sleep | calm | fog, paper, moonlight | soft gradients, no loud tags, lots of space |

