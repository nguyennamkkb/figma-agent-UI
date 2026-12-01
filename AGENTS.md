<!-- agentkit:start -->
<!-- Managed by agent-work-kit (`npx github:nguyennamkkb/agent-work-kit update`). Do not edit inside. Project notes go below the end marker; project rules go to .desk/rules.local.md. -->
# Desk — Universal (agent-work-kit)
All work lives on the desk (`.desk/desk.json`): goal, the task in progress, queue, waiting work, memory, lessons, workers. Nothing important lives only in chat.
- Load the **desk** skill (`.claude/skills/desk/SKILL.md`, `.agents/skills/desk/SKILL.md`) at the start of every session and follow it: the method + the Universal profession rules.
- Change the desk only with `node .agentkit/desk.mjs <verb>` (`help` lists them); never edit `.desk/desk.json` or `DESK.md` by hand.
- The user never maintains the desk: infer goal, tasks, priorities and what to remember from how they work. Ask only when two readings lead to different work.
- Workers (Orca): read `.agentkit/docs/team.md` first; the first worker of a session needs the user's yes.
- Ask before: deleting files outside the task, `git push`, merges, force operations, deploys, adding/removing dependencies. Changing rules or tooling needs a proposal the user approves.
- Tools without the kit's hooks: run `node .agentkit/desk.mjs status` first, file what the user says with the command, and before ending sort the inbox and set the task done or next.
<!-- agentkit:end -->

# AGENTS.md

## Commands
- `npm install` then `npm run build` (builds `code.js` + `dist/server.mjs`). Targeted: `npm run build:plugin`, `npm run build:server`; `npm run watch` rebuilds `code.js` only. Figma loads the plugin from `~/.figma-agent/plugin` (installer copy), not the repo: `npm run sync:plugin` builds and copies `manifest.json`/`code.js`/`ui.html` there (`FIGMA_AGENT_PLUGIN_DIR` overrides), then reopen the plugin.
- Verify: `npm run typecheck` (two projects: `tsconfig.json` plugin + `tsconfig.server.json`), `npm run lint`, `npm test` (`vitest run`). Always `npm run build` before `npm test` — e2e/smoke tests run against `dist/` and `code.js`.
- Single test: `npx vitest run tests/<name>.test.ts` (e.g. `tokens`, `bridge`, `hub`, `mcp.e2e`, `plugin.smoke`).

## Architecture
- `src/shared/` — single source of truth: `protocol.ts` (ports, wire messages), `schemas.ts` (zod input for every MCP tool / render_tree DSL), pure helpers (`tokens.ts`, `audit.ts`, `values.ts`, `color.ts`). Change schema/protocol here, not in callers.
- `src/plugin/` — Figma sandbox (`main.ts` = serialized command dispatcher → `commands/`; `apply.ts`/`serialize.ts`/`paints.ts`/`fonts.ts`). Built IIFE `es2017` → `code.js` (gitignored).
- `src/server/` — MCP stdio server (`index.ts` registers tools, delegates to `bridge.request`) + `bridge.ts` (WebSocket hub) + `images.ts` (URL/local `src` → inline base64 before sending to plugin). Built ESM `node20`, `packages: external` → `dist/server.mjs`.
- `ui.html` — plugin panel, served from disk (not bundled). `scripts/build.mjs` injects `PORTS` into the `/* @ports-start */` block from `DEFAULT_PORT`/`DEFAULT_PORT_RANGE`; never hand-edit that block.
- Flow: MCP client (stdio) → `dist/server.mjs` → WS `ws://localhost:3055` → `ui.html` → `postMessage` → `code.js` (figma API).

## Spec Kit (spec-driven)
- Scaffolding: `.specify/` (templates, `memory/constitution.md`) + agents `.opencode/commands/speckit.*.md`. OpenCode auto-discovers them; don't duplicate their content here.
- Flow: `/speckit.constitution` → `/speckit.specify` → (`/speckit.clarify` optional) → `/speckit.plan` → `/speckit.tasks` → (`/speckit.analyze` + `/speckit.checklist`) → `/speckit.implement` → `/speckit.converge`. Specs live in `specs/<nnn>-*/` (`spec.md`, `plan.md`, `tasks.md`).
- `specify check` verifies agent CLIs; `specify integration list/upgrade` manages the opencode integration — never hand-edit generated `.opencode/commands/speckit.*.md`.

## Release (when the user says commit / push)
- Do these without being asked: `npm run pack:knowledge` (writes `.claude/skills/product-design-intelligence/knowledge/library.bundle.gz` from `~/.figma-agent/design-knowledge`; skip if that folder is missing or empty), bump `version` in `package.json`, stage the bundle and the bump with the change, then commit.
- On a push request also merge to `main`, push, and push the `vX.Y.Z` tag. Never commit or push unless the user asks in that turn.
- The design library lives outside the skill so `install` never erases it; users get it by running the normal `install`, which unpacks the bundle (same-path files overwritten, others kept).

## Code Style
- No comments in code: do not write `//`, `/* */`, `<!-- -->`, or JSDoc comments in source files (`src/`, `tests/`, `scripts/`, `ui.html`, `eslint.config.js`). Express intent through names and structure instead.
- Exceptions (functional, must stay): `#!/usr/bin/env node` shebangs, `eslint-disable` directives, and the `/* @ports-start */ … /* @ports-end */` marker block in `ui.html` (used by `scripts/build.mjs`).

## Gotchas
- Stdout belongs to MCP: server must log to stderr only.
- Every push bumps `version` in `package.json` (patch at least), in the pushed commit, and ships as a release (see CLAUDE.md): never push two different states under one version.
- Version stamp: bump `version` in `package.json` on plugin changes; build stamps version+commit into both bundles. `figma_status` warns on mismatch → fix is rebuild + close/reopen plugin in Figma. After editing `manifest.json` (e.g. `devAllowedDomains` ports), re-import the plugin in Figma.
- Hub mode is default: first server binds `3055`, later servers join as agents. `FIGMA_AGENT_HUB=0` restores one-port-per-server. Env: `FIGMA_AGENT_TOKEN` / `FIGMA_AGENT_PORT` (def 3055) / `FIGMA_AGENT_PORT_RANGE` (def 21) / `FIGMA_AGENT_PORT_FILE` / `FIGMA_AGENT_MANIFEST` / `FIGMA_AGENT_MAX_OUTPUT` (def 20000). Token file `~/.figma-agent/token` (mode 600); tests must override `FIGMA_AGENT_PORT_FILE`.
- Tool wrapper auto-adds `file` + `page` params — don't add them to `S.*Input` in `src/shared/schemas.ts`. `export_assets`/`export_tokens{path}`/`import_tokens{path}` require absolute paths; server writes files itself.
- `execute_code` cannot be interrupted: an infinite loop kills the plugin sandbox and requires relaunching the plugin (server/bridge survive). Timeouts only stop the MCP wait.
- Manual canvas testing can't run in CI: after touching `src/plugin/`, follow `TESTING.md` checklist in Figma desktop (render_tree DSL quirks, 1-mode collection limit, `setValueForMode` not `setValueByMode`, no `figma.util.solid` — use `h.solid`). `examples/fintech-wallet.json` pastes into the panel's dev-mode test box.
- FigJam: `manifest.json` `editorType` includes `figjam` — editing it requires plugin re-import. FigJam text lives on sublayers (`setSublayerText`), never `TextNode`; `SHAPE_WITH_TEXT.cornerRadius` is readonly; caps vocabulary has no `ARROW` (use `ARROW_EQUILATERAL`); `{var}`/`{style}` rejected in FigJam. Verify on a scratch FigJam board per `TESTING.md` §J.
