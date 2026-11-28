---
name: study-synapse
description: >-
  Drive the Study Synapse visual non-linear learning map and branching canvas.
  Use when the user is studying a topic, course, codebase, algorithm, or paper,
  wants to map out a main learning trunk, fork side-questions without derailing
  the main thread, track mastery status, or export the study map to an Obsidian
  .canvas file.
license: MIT
compatibility: Requires Node.js >= 20
---

# Study Synapse Workflow

`study-synapse` provides an interactive MCP App (`study-synapse_synapse`) in the Antigravity side pane (Aux Pane) and global view for non-linear learning.

## When and How to Use

1. **Starting a Study Session**:
   - Call `create_study_map` with a concise `title` and 3–5 `trunk` nodes representing the core syllabus steps (`status: "learning"` for the first step, `"todo"` for upcoming steps).
   - Immediately call `open_synapse` (`{}`) so the side-pane canvas opens or updates live without inserting redundant inline frames.
2. **Handling Side-Questions & Context Pills (`[Study Synapse Focus]`)**:
   - When a user asks a tangent question or sends a message tagged with `[Study Synapse]` / a parent `nodeId`:
     1. Answer the question concisely and directly in the user's language.
     2. Call `upsert_node` (`kind: "question"` or `"branch"`, `parentId` set to the parent node) to record a concise `summary` (2–4 lines) and a one-line `takeaway`.
     3. Call `open_synapse` (`{}`) to refresh the live side pane.
     4. Remind the user in one short line that they can return to the active trunk node whenever ready.
3. **Code Walkthroughs & Mastery Tracking**:
   - Use `kind: "code"` (with optional `codeRef` file path) for architecture or guardrail code inspections, and `kind: "summary"` for wrap-up syntheses.
   - Update `status` as the user progresses: `"todo"`, `"learning"`, `"review"`, or `"mastered"`.
4. **Exporting to Obsidian**:
   - When requested, call `export_obsidian_canvas` (passing `outputPath` if the user specifies a target folder or vault path) to write a JSON Canvas 1.0 `.canvas` file.

## Node Authoring Guidelines

- **Layer brief cards vs. deep reader notes**:
  - Keep `title` under 40 characters and `summary` to 2–3 concise lines for scannable canvas cards.
  - Put the crispest one-sentence synthesis in `takeaway` (pinned at the top of the reader and automatically rolled up into parent & global synthesis outlines).
  - Write structured deep-dive bullets (mechanisms, comparisons, trade-offs, edge cases) into `notes` so opening a card in the Synthesis Reader provides rich review material beyond the brief card face. When finishing sub-branches under a parent node, update the parent node's `takeaway`/`notes` with an overarching synthesis.
- Match the language used by the user in the conversation.
