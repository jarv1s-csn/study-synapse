---
name: study-synapse
description: >-
  Drive the Study Synapse visual non-linear learning map, branching canvas, and
  full-page Markdown lecture reader. Use when the user is studying a topic,
  course, codebase, algorithm, or paper, wants to grow a progressive learning
  trunk, fork side-questions without derailing the main thread, read or search
  existing lecture notes, track verified mastery status, or export to Obsidian
  .canvas.
license: MIT
compatibility: Requires Node.js >= 20
---

# Study Synapse Workflow

`study-synapse` provides an interactive MCP App (`study-synapse_synapse`) in the Antigravity side pane and global view: a spatial study canvas paired with a full-page Markdown lecture reader for every node (`📖 Notes` / `📖 Full Notes`).

## When and How to Use

1. **Check before creating**: call `open_synapse` (`{}`) first to inspect the active map and bookshelf. Reuse an existing map (`open_synapse({ mapId })`) when continuing a topic instead of creating duplicates.
2. **Progressive trunk growth (do NOT pre-populate empty trees)**: when starting a new topic with `create_study_map`, create **only the current active `trunk` node** (`status: "learning"`) unless the user explicitly asks for a multi-step outline upfront. Grow the next card with `upsert_node` **after** each section is completed and verified.
3. **Read before overwriting**: before updating an existing node's `notes`, call `read_study_node` (`{ nodeId }` or `{ query }`) to inspect prior lecture content, or pass `notesMode: "append"` to append new sections safely.
4. **Side-questions** (`[Study Synapse Focus]` pill or `[Study Synapse Branch Question]`):
   1. Answer conclusion-first in plain, clear language.
   2. Call `upsert_node` (`kind: "question"` or `"branch"`, `parentId` = parent node) with **takeaway, summary, and notes**.
   3. Keep `status` as `"learning"` or `"review"` — **only set `"mastered"` after the user verifies understanding**.
   4. Call `open_synapse` (`{}`) to refresh and remind the user they can return to the active trunk node.
5. **Section wrap-up & export**: call `read_study_node` then `upsert_node` to synthesize sub-branches onto the parent node; call `export_obsidian_canvas` when requested.

## Lecture Notes (`notes`) — Mandatory

Every time you explain a node, answer a branch question, or wrap up a section, the `upsert_node` call MUST include:

| Field | Shown in | Rule |
| --- | --- | --- |
| `title` | Card title | Concise, under 40 characters |
| `takeaway` | Pinned banner, parent rollups, full notes | One crisp sentence |
| `summary` | Canvas card face | 2–3 lines |
| `notes` | Full-page lecture reader | Required structured Markdown, ~150–800 words |

Recommended skeleton:

```markdown
## Core idea
## Comparison & trade-offs   (prefer a Markdown table)
## Pitfalls & follow-up guards
## One-line recap
```

Rules:

- If a tool result contains `⚠️ [notes missing]`, immediately call `upsert_node` again to add `notes`.
- Distill what was actually discussed. Label extra material as "supplement" and unverified numbers or paper claims as "to verify"; never invent them.
- Supported Markdown: `##` headings, tables (escape literal pipes inside cells as `\|`), nested & `- [x]` task lists, `[links](https://...)`, `inline code`, **bold**, *italic*, ~~strikethrough~~, `$inline math$`, `$$display math$$`, blockquotes, and fenced code.
