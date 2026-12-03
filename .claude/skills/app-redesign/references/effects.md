# Effects — never poorer than the original

A redesign with a better layout still reads as a downgrade when its effect layer is thinner than the original's (typical: three L3 directions approved for layout, then "bố cục tốt nhưng cần tăng hiệu ứng"). So the original's effect layer is **measured in `start`**, written into the plan as an **effect recipe per direction**, built **with** the main screens (not as a later polish), and **checked in `audit`**.

The techniques, numbers and ops live in `ui-visual` (one home): `ui-visual/references/blend-recipes.md` §8 (the ten techniques), `ui-visual/scripts/decode.js` (measure), `ui-visual/scripts/fx_profile.py` (score and compare), `ui-visual/scripts/compose.js` (build). This file only says when and how the redesign uses them.

## 1. Measure the original (`start` §3, step 5)

1. Pick the 2–3 richest baseline screens (usually Home, the hero of onboarding, the paywall).
2. `decode.js` on each (`OPTIONS.rootId`), `savePath: redesign/<app>/fx/decode-<code>.json`.
3. `python3 ui-visual/scripts/fx_profile.py fx/decode-<code>.json … --out fx/baseline.md`.
4. Read the decode yourself for what the score cannot name: where the light comes from, which objects glow, what is extruded, what breaks a frame, which blend modes and on what. Write 5–10 lines **"What makes the original feel rich"** in `analysis.md` (e.g. a big blurred blob in the brand colours, a curved horizon with a neon edge, ~150 pixel particles, glossy card sheens, hard 1 px offsets on display numerals, a 3-step shadow on the PRO pill, a hard lip under the main button).

## 2. Effect recipe per direction (`start` §5, in `plan.md` §4)

For each direction fill the ten slots of `blend-recipes.md` §8.1 with that direction's own material — the same slot, a different substance. Material families to start from:

| Slot | Tech / neon | Glass / calm premium | Arcade / esports | Soft / playful |
|---|---|---|---|---|
| Ambient glow | cold blob (cyan→indigo) | aurora of 2 pastel blobs | heat blob (amber→red) | candy blob, low blur |
| Pattern | HUD grid | rounded tiles 3–5 % | scanlines + speed lines | dots / confetti |
| Horizon | curved, neon edge | the glass card edge itself | straight base line under a dial | wavy edge |
| Particles | pixels | pearl dots | sparks (squares at 45°) | stars, hearts |
| Floor light | emissive colour of the object | soft brand tint | hot orange pool | pastel pool |
| Shape glow | blurred arcs / neon icons | blurred rings | blurred dial | — |
| Sheen + rim | sharp, cyan rim | wide pearl sheen, white rim | hard sheen, warm rim | rounded gloss |
| Sparkles | 3–4 tinted | 3–4 white / pastel | 2–3 amber | many, coloured |
| Extrude | numerals + glow | glow only | 2-step hard extrude | soft 1-step offset |
| Lip / PRO stack | yes | yes, low contrast | yes, dark lip | yes, chunky |

Fill the table with the original's measured column plus one column per direction in `plan.md` §4.

Rules: each direction fills ≥ 8 of 10 slots (a calm direction may leave 2 empty and says why); blend modes (`SCREEN` sparkles, `LINEAR_DODGE` glows) and a `filter` grade on generated images are part of the recipe, not optional. The effect language is axis 11 of the distance table (`questions.md` §2).

## 3. Build it with the screens (`start` §6, `build`)

- Draw the layout first (render_tree), check it, then the effect pass on the same screen in one `compose.js` batch: `unclip` → background (glow, pattern, horizon, particles) → objects (floor light, blur clones, frame break) → surfaces (sheen, rim, glint) → type and buttons (extrude, lip, stacked shadow) → sparkles. Screenshot once.
- In `build`, effects that repeat go into the foundations: effect styles (glow, lip, stacked shadow, inner bevel), the `Button` variants carry sheen / lip / inner shadows (`cta-rules.md`), cards carry sheen + rim as component layers. Screen-only effects (ambient, particles, horizon) stay on the screen, named `fx/…`.
- Do not let an effect cover copy: nothing glowing behind body text, particles kept out of text boxes.

## 4. Check it (`start` §6 step 5, `audit` §2)

`fx_profile.py fx/decode-<baseline>.json fx/decode-<new>.json …` for each main screen pair. **FX-POOR** (score < 85 % of its baseline screen, or 2+ fewer techniques) is a warning in `start` and an error in `audit`, unless `project.md` → Decisions records that the user wants a calmer look. Report the missing techniques with the op that adds them, then run the effect pass (`/ui-visual fx`).
