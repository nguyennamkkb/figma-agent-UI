# figma-agent tool reference

Source of truth: tool descriptions in `src/server/index.ts` and input schemas in `src/shared/schemas.ts`. If the live tool list in the session disagrees with this file, trust the session. Every tool also accepts `file` (several files connected) and `page` (run on that page, then restore).

## Contents
0. State model, picking a tool, other vocabularies
1. Orient and read
2. Build and edit
3. Pages, tokens and styles
4. Components
5. Verify and fix
6. Prototype and handoff
7. Escape hatch
8. gemini-image-mcp (images)

---

## 0. State model, picking a tool, other vocabularies

### State model

- **The canvas is the only state.** Nothing survives between calls except node ids: keep every id a write returns, and the `ids` name-path map from `render_tree` (`"Screen/Header/Title"` → `"12:34"`; repeats get `#2`, `#3`).
- Every tool takes `page` (id or exact name): it runs there and restores the previous page. Prefer it to `set_current_page`, always when agents run in parallel.
- Name layers meaningfully when you create them — the name paths are how you address them later.

### Pick the tool

| Group | Tools |
|---|---|
| Orient | `figma_status`, `get_document_info`, `get_design_system` (`usedIn` = variables bound inside a node), `list_fonts` |
| Read | `get_selection`, `get_node{ids[], depth}`, `find_nodes{types,name,text}` |
| Find before create | `search_design_system{query}` |
| Build | `render_tree` (new tree; `parentId`+`index` to build inside an existing frame), `create_component_set` |
| Edit | `update_nodes` (batch), `move_nodes`, `clone_node`, `delete_nodes` |
| Copy across files | `copy_nodes{file: source, ids, name, targetFile}` → `paste_nodes{file: target, snapshot, x, y \| replaceId}` |
| Pages | `manage_pages{template|create|rename|delete|order, dryRun}`, `set_current_page` |
| Tokens & styles | `import_tokens` (DTCG, linted), `create_variables`, `create_styles`, `render_foundations` |
| Prototype | `set_interactions` |
| Verify | `screenshot{id}`, `audit_design{rootId, checks}`, `stress_test{id, cases}` |
| Bulk fix | `bind_variables`, `rename_by_rule` — **both `dryRun: true` by default** |
| Handoff | `annotate`, `set_dev_status`, `export_tokens`, `export_assets` |
| Show the user | `select_nodes{ids, zoom}` |
| Anything else in the Plugin API | `execute_code` (last resort) |
| Generated images | `gemini-image-mcp` (`image_generate`) or `muse2api` (`muse_generate_image`); both on → ask the user which one before the task (`asset-generator` → "Image MCP") → local path into `image.src` / `fill.image` |

Order of preference: dedicated tool → `render_tree`/`update_nodes` → `execute_code`. Dedicated tools validate input, return ids and clean up on failure; `execute_code` does none of that.

### From the official Figma MCP vocabulary

| Master calls | Use in figma-agent | Notes |
|---|---|---|
| `whoami` | `figma_status` | Includes user, file, version |
| `get_metadata` | `get_document_info`, then `get_node{ids, depth}` | JSON, not XML |
| `get_screenshot` | `screenshot{id}` | `id` is singular |
| `get_design_context` | `get_node{ids, depth: 3}` | Same vocabulary as `render_tree` |
| `get_variable_defs` | `get_design_system{usedIn: nodeId}` | Tokens/styles bound within the node |
| `search_design_system` | `search_design_system{query}` | Rule #3: call before creating |
| `use_figma` (structured writes) | Dedicated tools in §3; `execute_code` is only an escape hatch | |
| `use_figma` (read-only audit) | `audit_design` | No need to write the §5.7 snippet yourself |
| `generate_figma_design`, `create_new_file`, `generate_diagram`, Code Connect | — | Not available. See §5 |

**Priority:** dedicated tools → `render_tree`/`update_nodes` → `execute_code`. Dedicated tools validate their input, return ids, and clean up on failure. `execute_code` does not.

---

## 1. Orient and read

| Tool | Key params | Returns / notes |
|---|---|---|
| `figma_status` | `includeToken` (default false) | `files[]` (fileName, currentPage, pluginVersion), `server.version/build`, `versionCheck`, `port`/`portRange`/`ports`, `preferredFile`, `missingCommands`, `protocol`, and the **masked** `token` (last 4 chars). Pass `includeToken: true` only when you really need the full token. Call first. |
| `figma_doctor` | — | One-shot diagnosis of the server↔plugin link: 7 checks (server, port, token, plugin, version, capability, manifest), each with `ok` + `fix`, plus `nextSteps`. Never fails. Call it when a tool reports no connection, an unknown command, or a timeout. |
| `open_prompt_builder` | `launch` (default true) | Opens `figma-tool.html` (prompt builder: screen + level L1–L4 + style/mood/colour/image → one prompt; modes for /app-redesign, /ui-visual, /screen-from-image, /ads-board, /lottie-motion) in the default browser — `open` on macOS, `rundll32 url.dll,FileProtocolHandler` on Windows, `xdg-open` on Linux. Returns `path`, `url`, `opened`; `launch: false` only returns the path. Needs no plugin. |
| `get_document_info` | — | File name, pages, current page, selection, top-level layers (id, name, type, x, y, w, h). |
| `get_design_system` | `include` (`variables`,`styles`,`components`,`library`), `componentLimit` 200, `usedIn: nodeId` | Variables with modes/values, paint/text/effect/grid styles, local components with properties. `usedIn` = only what is bound inside that node (the remote MCP's `get_variable_defs`). |
| `search_design_system` | `query`, `kinds` (`component`,`variable`,`style`), `includeLibraries`, `limit` 20 | Ranked matches; variables show collection, resolved value, primitive or not, alias target. **Call before creating any component, token or style.** |
| `get_selection` | `depth` 1, `maxNodes` 300 | Serialized selected layers. |
| `get_node` | `ids: string[]` (**array**), `depth` 2, `maxNodes` 300 | Same vocabulary as `render_tree` (layout, sizing, fills as hex or variable names). Raise `maxNodes` when the result says `truncated` (node count only). Text is returned in full up to 5000 characters, then cut with `…`; `find_nodes` shows only the first 80. |
| `find_nodes` | `rootId`, `types` (`["TEXT"]`), `name`, `text` (case-insensitive substrings), `limit` 50 | Locate layers the user mentions but you cannot see. |
| `list_fonts` | `family` substring, `limit` | Exact style names — `"Semi Bold"` not `"SemiBold"`. Call whenever the brief uses a family other than Inter. |
| `set_current_page` | `page` | Prefer the `page` param of each tool instead. |

## 2. Build and edit

| Tool | Key params | Returns / notes |
|---|---|---|
| `render_tree` | `tree`, `parentId`, `index`, `defaultFont`, `select` true | `rootId`, `created`, `bounds`, `ids` (name path → id, `#2` for repeats). Failure rolls back the partial tree (`safeToRetry… true`). `warnings` (only when present): `icon-offcenter` slots whose glyph is off the slot centre, with the cause. Full DSL: `render-tree-dsl.md`. Screen frames: `device: "mobile"|"tablet"|"duo-outer"|"duo-inner"` (+ `orientation`, `safeArea`, `systemBars`). Node types: `frame` `text` `rect` `ellipse` `svg` `image` `instance` `section` `connector` (flow arrows; in Design files cloned from a `figma-agent/connector-seed` copy of an existing connector, so the file needs one connector first). Images work everywhere: `render_tree`, `update_nodes`, and `create_component_set` variant trees (server inlines local paths/URLs to base64). |
| `update_nodes` | `updates: [{id, props}]` | `{updated, failed, warnings?}` — per item; `warnings` lists icon slots (the updated nodes and their parents) left off-centre. `props` = render_tree keys + instance `variant`, `properties`, `texts`, `component` (swap); on connectors `from`/`to` + `fromMagnet`/`toMagnet` re-attach ends. Instance sublayer ids look like `I1006:42;1006:41`. |
| `move_nodes` | `ids`, `parentId`, `index`, `x`, `y` | Reparent/reorder; `x`/`y` only outside auto layout. |
| `clone_node` | `id`, `parentId`, `index`, `x`, `y` | The copy (id). |
| `delete_nodes` | `ids` | `{deleted, missing}`. Never delete what the user made without asking. |
| `select_nodes` | `ids`, `zoom` true | Last step: show the result. |

## 3. Pages, tokens and styles

| Tool | Key params | Returns / notes |
|---|---|---|
| `manage_pages` | `template` (7-page skeleton: `🏠 Cover`, `01 · Foundations` … `06 · Explore (WIP)`), `create`, `rename[{page,to}]`, `delete`, `order`, `dryRun` false | Run `dryRun: true` first to show the plan. |
| `import_tokens` | `tokens` (JSON) **or** `path` (absolute, read by the server), `dryRun`, `onExisting` `skip`, `allowLintErrors` | Lints exactly like `figma-ui-flow/scripts/check_tokens.py` before touching Figma; errors stop the import. Top-level group → collection (`primitives` → `Primitives`), `$extensions.modes` → modes, `{primitives.color.white}` → alias, scopes inferred (primitives `[]`). |
| `create_variables` | `collection`, `modes` (first = default), `variables[{name, type COLOR|FLOAT|STRING|BOOLEAN, scopes, values{mode: value | {alias}}}]`, `onExisting` `error` | Alias as `"color/gray/900"` or `"Primitives/color/gray/900"`. Free plan: one mode per collection → extra modes come back as warnings. |
| `create_styles` | `styles[{kind: text|paint|effect|grid, name, …}]`, `onExisting` | Text styles may bind `fontSize: {var}`. Effect needs `effects: […]` (not flat x/y/blur keys). New styles are removed if any spec fails. |
| `render_foundations` | `collections`, `page` (e.g. `"01 · Foundations"`) | Swatches, type specimen, spacing ruler, radius, elevation — all bound to the real variables/styles. Compact result (rootId + counts). |
| `export_tokens` | `format` `json|css|swift|kotlin`, `collections`, `path` | Code text; written to `path` by the server when given. Motion durations stay in ms. |

## 4. Components

`create_component_set{name, description, variants:[{props:{Size:"md",State:"Default"}, tree:<frame>}], properties:[{name, type TEXT|BOOLEAN|INSTANCE_SWAP, default, targets:[layer names], preferred}], parentId}`

- Variant names become `Size=md, State=Default`. Validation (duplicates, `=`/`,` in values, missing combos, > 50 variants, mixed size vocabularies) fails **before** anything is written.
- `targets` are layer names that must exist in **every** variant's tree.
- A failing call removes everything it drew (verified). Duplicates come from an earlier call that **succeeded**: `get_node` the section before retrying a set under a new name.
- Each variant root is a component: give it `widthMode: "FIXED"` + `width` (or HUG). `FILL` fails unless `parentId` is an auto-layout frame.
- The set gets a purple dashed stroke and radius 5, like sets made in the Figma UI; `audit_design` ignores that chrome.
- Use instances afterwards: `{type: "instance", component: "Button", variant: {State: "Default"}, texts: {Label: "…"}, properties: {"Has icon": true}}`.

## 5. Verify and fix

| Tool | Key params | Returns / notes |
|---|---|---|
| `screenshot` | `id` (**string**), `scale` 0.5, `maxSize` 1024 | PNG. Screenshot the node you just wrote. Raise `scale` to 1 for detail checks. |
| `audit_design` | `rootId` (audited itself, then its subtree), `checks` (`names`,`tokens`,`layout`,`a11y`,`hygiene`,`content`), `limit` 50, `format` `json|markdown` | `counts`, `severity` (Blocker / Should fix / Nice to have; JSON keys `block` / `should` / `nice`), `samples` with ids. Kinds: default/blacklisted names, raw fill/stroke/radius, primitive bound directly (a Primitives variable, or any variable with `scopes []` — the detail says which), `icon-offcenter` (an icon slot whose glyph ink is off its centre, with the cause), `stale-paint` (blocker: a bound paint whose colour is not the variable's value, so the layer renders the old colour), text without style, no auto layout, redundant wrapper, off-scale spacing, contrast (gradient/image backdrop = `needs-check`), small target < 44pt, hidden layers, lorem, outside section, variant explosion, orphan styles/tokens. Heuristic: `small-target` on non-interactive rows and SVG icons reported as `no-autolayout` are false positives — judge and say so. |
| `stress_test` | `id`, `cases` (`long-text`,`large-text`,`narrow`,`wide`,`empty-text`), `modes`, `page` | Section `Stress / <name>` with copies + `overflow[]` per case. Screenshot `sectionId`, then **delete the section**. |
| `bind_variables` | `rootId`, `fields`, `map {"#2563EB": "color/action/primary", "16": "space/4"}`, `auto`, `tolerance` ΔE 2, **`dryRun` true** | Changes, `ambiguous` (add them to `map`), `unmatched`. Never binds primitives; skips instances and sections. Second call with `dryRun: false` writes. |
| `rename_by_rule` | `rootId`, `rules[{match RegExp, to, types}]`, `auto`, **`dryRun` true** | Only default/blacklisted names are auto-renamed (`label/…`, `icon/glyph`, `image/placeholder`, `row`/`stack`). |

## 6. Prototype and handoff

| Tool | Key params | Notes |
|---|---|---|
| `set_interactions` | `items[{id, reactions[{trigger, action, destination, transition{type, duration ms or {var}, easing}}], replace}]`, `flowStart{id, name}` | Actions NAVIGATE / OVERLAY / SWAP / SCROLL_TO / CHANGE_TO (variant → interactive component) / BACK / CLOSE / URL / SET_VARIABLE / SET_VARIABLE_MODE. Easing names: `standard`, `decelerate`, `accelerate`, `spring`, `linear`, `cubic-bezier()`. Durations in ms (converted to seconds). |
| `annotate` | `items[{id, label (markdown), properties[], category}]`, `replace` | Behaviour, edge cases, motion specs, a11y labels. `category` must match a file category (Development/Interaction/Accessibility/Content); invalid names list the valid ones. `properties` uses plural API names (`fills`, not `fill`); invalid names list all 33 valid ones. |
| `set_dev_status` | `ids` (sections or top-level frames), `status` `READY_FOR_DEV|COMPLETED|NONE` | Nested frames are rejected. |
| `export_assets` | `ids`, `format` PNG/JPG/SVG/PDF, `scales` [1,2,3], `outDir` (absolute) | Server writes `name@2x.png`…; returns paths. |
| `copy_nodes` | `file` (source), `ids`, `name`, `targetFile`, `exclude[]`, `outlineMissingFonts` (false) | Exact copy of frames/sections/layers into `~/.figma-agent/snapshots/<name>.json` (`FIGMA_AGENT_SNAPSHOT_DIR` overrides): auto layout, sizing, padding, paints, gradients, images (original bytes), effects, radius, mixed-style text, vectors and masked groups as SVG, video as a still. Instances are detached. Reads the root then one call per child, SVG exports in parallel, images in batches of 3: a 546-layer screen does not time out. The source is only read (`exclude` replaces hiding layers). Returns roots, image count, fonts, `missingInTarget`, `skipped` (vectors Figma cannot export), `timing`. |
| `paste_nodes` | `file` (target), `page`, `snapshot` (name or absolute path), `parentId`, `x`/`y`, `replaceId` | Rebuilds the snapshot one top-level child per call; fixed sizes applied after children (padding a fixed size was hiding is shrunk to fit). `replaceId` takes the old node's parent, index, x/y and name and deletes it after success; a failure removes the partial copy. Returns `exact`, `mismatches` (path, want vs got), `missingFonts`, `fontFallbacks` (text set in Inter at the same weight, original font in plugin data `figma-agent/original-font`). Screenshot next to the source. |

## 7. Escape hatch

`execute_code{code, timeoutMs 30000}` — rules and recipes in `execute-code.md`. Use it only when no tool above fits (constraints, boolean ops, vector edits, unusual bulk edits).

`execute_code{…, savePath}` — absolute `.json` path: the server writes the returned value to that file with no size limit (`FIGMA_AGENT_MAX_OUTPUT` does not apply) and replies only `{written, bytes, keys|items}`. Use it for read-only scans whose output is data for a script (inventories, baselines), so the JSON never passes through the conversation; `Read` the file only when you need to look at it.

## 8. gemini-image-mcp (images for heroes, illustrations, backgrounds)

The other supported image MCP is **muse2api** (`muse_generate_image{prompt, size, n, image_paths, background: "transparent"|"opaque", output_dir}`). When both are on, ask the user which one before the task starts and keep it for the whole set (`asset-generator` → "Image MCP — pick one before any work").


1. `bridge_status` → `workerCount ≥ 1`. Zero workers: ask the user to open/reload the studio tab (`pageUrl`); `image_generate` can also auto-open it.
2. `image_generate{prompt, aspectRatio "1:1"|"4:3"|"3:4"|"16:9"|"9:16", savePath: "<project>/generated-images/<screen>-<role>.png"}`. Put **"no text, no letters, no UI"** in the prompt and name the palette with hex values from the design. Two workers → two images run in parallel; send independent prompts in one turn.
3. `Read` the file to look at it before using it.
4. Use the absolute path: `{type: "image", src: "/abs/path.png", scaleMode: "FILL"}` or `fill: {image: "/abs/path.png"}` / an array `[{gradient…}, {image}]` for a readability overlay (top first: the overlay comes before the image). The file may be JPEG despite the `.png` name — Figma accepts it.
