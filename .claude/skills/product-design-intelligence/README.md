# Product Design Intelligence

A reusable skill for turning Figma projects and product references into evidence-backed design knowledge, then retrieving that knowledge to create original concepts and design blueprints.

## What it does

- Understands product DNA before screen structure.
- Decomposes features into core, value-enhancing, supporting, business/growth, and experimental roles.
- Maps journeys, information architecture, interactions, and states.
- Extracts visual and emotional design principles.
- Maintains reusable knowledge packs by app category.
- Learns new evidence and updates existing knowledge with change control.
- Retrieves relevant knowledge for redesign and concept generation.
- Supports cross-category knowledge transfer without treating patterns as universal.

## Installation

Copy the `product-design-intelligence/` folder into the skill directory supported by your agent. Keep the folder name and `SKILL.md` together.

Typical use:
- Claude Code: place in the configured skills directory.
- Codex: place in the supported skills directory or project skill folder.
- OpenCode: place in its configured skill directory.

Agent-specific skill discovery paths can vary by version; verify your tool's current conventions.

## Knowledge library

The library is stored outside the skill, in `~/.figma-agent/design-knowledge/` (Windows: `%USERPROFILE%\.figma-agent\design-knowledge\`; override with `FIGMA_AGENT_KNOWLEDGE_DIR`), so updating or reinstalling the skill never deletes it. Add category folders there, each with its own `index.md`. Use `templates/app-index.md` and `templates/knowledge-entry.md`.

Sharing: `figma-agent-ui pack-knowledge` packs the library into `knowledge/library.bundle.gz` inside the skill; `figma-agent-ui install` unpacks it into the library folder (same-path files are overwritten, other files are kept; `--no-knowledge` skips it).

The skill is intentionally category-neutral.

## Example requests

- "Analyze this Figma and learn the Mobile AI Chat category."
- "Update the AI Body knowledge pack from this new project."
- "Retrieve the principles needed to design a new AI writing app."
- "Give me three concept directions that preserve the core value but change the experience model."
- "Review this concept against the knowledge library."

## Important

Knowledge updates require actual file write access. If the agent cannot write to the skill library, it should provide a proposed update or save to an explicitly authorized project location. It must never claim that the library has been updated when it has not.
