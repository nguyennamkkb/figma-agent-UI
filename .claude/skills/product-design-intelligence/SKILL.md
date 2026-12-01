---
name: product-design-intelligence
description: Analyze complete Figma projects and product references to extract reusable product, UX, interaction, and visual-design knowledge; maintain app-category knowledge packs; retrieve knowledge; and transform it into original mobile product concepts and design blueprints. Use when learning from Figma, building or updating a design knowledge library, redesigning/cloning a product category, or generating new app concepts.
---

# Product Design Intelligence

## Mission

Turn product references (especially complete Figma files) into structured, evidence-backed, reusable design intelligence. Use that intelligence to create new concepts and blueprints that preserve essential user value while allowing original product structure, interaction, and visual expression.

This skill is a knowledge system, not a screen-copying prompt.

## Operating modes

Infer the mode from the user's request. If unclear, ask one concise question.

1. **LEARN** — analyze a new Figma/project/reference and extract knowledge.
2. **UPDATE** — compare new evidence with existing knowledge and propose controlled changes.
3. **RETRIEVE** — select relevant knowledge for a task.
4. **DESIGN** — create concept directions and a new design blueprint.
5. **REVIEW** — evaluate a concept or design against product intent and evidence.
6. **CROSS-POLLINATE** — transfer applicable principles across categories without treating category-specific patterns as universal.

## Library location

The library lives outside the skill so reinstalling or updating the skill never erases it: `~/.figma-agent/design-knowledge/` (on Windows `%USERPROFILE%\.figma-agent\design-knowledge\`), or the folder in `FIGMA_AGENT_KNOWLEDGE_DIR` when set. Below, `<library>` means that folder. Read and write only there.

This skill's own `knowledge/library.bundle.gz` is the packed starter library. `figma-agent-ui install` unpacks it into `<library>`, overwriting files with the same path and leaving other files alone; `figma-agent-ui pack-knowledge` packs `<library>` back into the bundle before publishing. If `<library>/index.md` is missing, tell the user to run `figma-agent-ui install`, or create the folder from `templates/app-index.md`. If `<library>` is not writable, use a user-provided writable location and report where changes were saved. Never claim persistent knowledge was updated unless files were actually changed.

The library is organized by app category. Every category must have an `index.md` that acts as its knowledge map and retrieval guide.

## Core rules

- Analyze the product before analyzing its screens.
- Separate **product essence**, **functional requirements**, **experience structure**, **interaction patterns**, and **visual expression**.
- Do not infer feature priority from visual size, page order, number of frames, or component count alone.
- Do not treat an observed pattern in one reference as a category requirement.
- Preserve user value and usability; do not preserve the source's UI structure by default.
- Distinguish observed evidence, inference, hypothesis, and unknown.
- Track source, confidence, scope, and exceptions for meaningful knowledge.
- Prefer principles and decision rules over screenshot-specific descriptions.
- Retrieve only relevant knowledge; use progressive disclosure through global index → category index → selected files.
- Avoid forcing a concept to match the library. New evidence may contradict or expand it.
- Do not invent prototype behavior that is not represented. Mark gaps and ask only when they block the task.
- When designing, offer genuinely different product/experience directions, not merely color or styling variations.
- Keep the project’s constraints, brand, target audience, platform, accessibility, and technical limits explicit.

## Workflow overview

### A. LEARN / UPDATE

1. Inventory source material:
   - Figma pages, sections, frames, components, variants, prototype connections, design tokens, assets, and available annotations.
   - If only screenshots are available, record that interactions and hidden states may be unknown.
2. Classify the product and likely subcategory. Use `<library>/taxonomy.md`; propose a new category if needed.
3. Build a source inventory and identify duplicates, incomplete flows, and missing evidence.
4. Analyze product DNA:
   - user, context, problem, motivation, promise, value, differentiation.
5. Reconstruct core experience loops:
   - trigger → action → value/result → feedback → continuation/return.
6. Decompose functions by role:
   - core, value-enhancing, supporting, business/growth, differentiator/experimental.
7. Map experience:
   - journeys, screen/feature map, information architecture, navigation, interactions, states, dependencies.
8. Extract design intelligence:
   - hierarchy, composition, density, typography, color, imagery, motion, spatial behavior, emotional tone.
9. Separate:
   - Observed: directly present in source.
   - Inferred: supported interpretation, not explicit.
   - Hypothesis: plausible idea requiring validation.
   - Unknown: not enough evidence.
10. Compare with existing category knowledge.
11. Prepare a change proposal before writing:
   - add, refine, supersede, contradict, archive, or category-specific exception.
12. Validate evidence and scope; update relevant files and category index.
13. Add a concise changelog entry. Preserve useful prior knowledge; do not overwrite blindly.

### B. RETRIEVE

1. Read `<library>/index.md`.
2. Select one or more category packs using `<library>/taxonomy.md`.
3. Read each selected `index.md`.
4. Load only files required by the task:
   - product understanding → `product-dna.md`
   - prioritization → `feature-architecture.md`
   - journeys/navigation → `user-journeys.md`, `information-architecture.md`
   - interaction design → `interaction-patterns.md`
   - concept creation → `design-principles.md`, `concept-patterns.md`, `anti-patterns.md`
   - visual direction → `visual-language.md`
5. If combining categories, label each borrowed principle with its origin and transfer rationale.
6. Report gaps or conflicts instead of silently resolving uncertain knowledge.

### C. DESIGN

1. Establish the design brief:
   - category, target user, use context, product promise, goals, constraints, platform, scope.
2. Retrieve relevant knowledge.
3. Define the **non-negotiables**:
   - core user value, essential tasks, safety/trust requirements, accessibility, required business constraints.
4. Define **design freedom**:
   - navigation model, information architecture, interaction metaphor, visual language, screen composition, feature packaging.
5. Create 2–4 concept directions with meaningful differences:
   - product angle / positioning
   - experience loop
   - interaction model
   - information architecture
   - visual and emotional language
   - what to preserve, reinterpret, replace, or omit
   - trade-offs and risks
6. Compare concepts against the brief and knowledge, not personal taste alone.
7. Select or combine a direction; explain why.
8. Create a design blueprint:
   - product concept, core loop, feature hierarchy, sitemap, primary journeys, screen briefs, states, design principles, visual direction, open questions.
9. Prioritize screens by value and dependency. Start with the core journey, not necessarily the Home screen.
10. Hand off to the relevant UI/design-generation workflow or tool.

### D. REVIEW

Review in this order:
1. Product promise and user value
2. Core journey completion
3. Functional hierarchy and information architecture
4. Interaction clarity and states
5. Accessibility and platform conventions
6. Visual hierarchy and emotional fit
7. Differentiation and consistency
8. Edge cases and risks

Provide specific findings with severity, evidence, impact, and recommended action.

## Feature priority model

Use judgment, not a mechanical score. Evaluate:
- contribution to product promise
- user value and task criticality
- dependency relationships
- frequency and context
- trust/safety/accessibility
- business role
- evidence quality

A low-frequency feature can still be core if it creates the primary value (for example, a periodic scan or assessment). Business-critical does not automatically mean product-core.

## Knowledge quality standard

A reusable entry should include:
- clear statement
- category and type
- context
- rationale / user impact
- evidence and source
- confidence
- scope and transferability
- exceptions / limitations
- status and date

Use `templates/knowledge-entry.md`.

## File operations and persistence

- Use the provided templates when creating a category pack or entry.
- Update global `<library>/index.md` and category `index.md` whenever pack structure or key knowledge changes.
- Record meaningful updates in the category's `CHANGELOG.md`.
- Keep source evidence in the category's `evidence/` folder when permitted; otherwise link/reference it without copying private assets.
- Do not store personal, confidential, or proprietary source material unless the user has permission and explicitly wants it included.
- If the skill is read-only or unavailable for writing, produce a change proposal or write into the active project only when authorized.

## Completion report

For LEARN/UPDATE, report:
- category detected
- source inspected
- knowledge added/updated
- unresolved contradictions and unknowns
- files changed
- confidence and next validation

For DESIGN, report:
- knowledge packs used
- preserved core value
- concept directions
- selected direction and rationale
- blueprint produced
- assumptions and open questions
