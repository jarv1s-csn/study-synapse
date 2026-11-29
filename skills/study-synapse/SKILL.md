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

`study-synapse` provides an interactive MCP App (`study-synapse_synapse`) in the Antigravity side pane and global view: a spatial study canvas plus a full-page lecture reader for every node. Users double-click a card (or press "📖 Notes") to read one node, and "📖 Full Notes" to read the whole map as one document.

## When and How to Use

1. **Starting a session**: call `create_study_map` with a concise `title` and 3–5 `trunk` nodes (`"learning"` for the first, `"todo"` for the rest), then call `open_synapse` (`{}`) to open or refresh the side pane.
2. **Side-questions** (`[Study Synapse Focus]` pill or `[Study Synapse Branch Question]`):
   1. Answer conclusion-first in the user's language.
   2. Call `upsert_node` (`kind: "question"` or `"branch"`, `parentId` = parent node) with **takeaway, summary and notes** (see below).
   3. Call `open_synapse` (`{}`) to refresh.
   4. Remind the user in one line they can return to the active trunk node.
3. **Code & mastery**: use `kind: "code"` (optional `codeRef`) for code walkthroughs and `kind: "summary"` for wrap-ups; update `status` among `"todo"`, `"learning"`, `"review"`, `"mastered"`.
4. **Section wrap-up**: when all sub-branches under a parent are done, update the parent's `takeaway` and `notes` with a section-level synthesis (a comparison table across sub-branches works well).
5. **Export**: call `export_obsidian_canvas` when requested.

## Lecture Notes (`notes`) — Mandatory

Every time you explain a node, answer a branch question, or wrap up a section, the same `upsert_node` call MUST include:

| Field | Shown in | Rule |
| --- | --- | --- |
| `title` | Card title | Under 40 characters |
| `takeaway` | Pinned banner, parent rollups, full notes | One crisp sentence |
| `summary` | Canvas card face | 2–3 lines |
| `notes` | Full-page lecture reader | Required structured Markdown, ~150–800 words |

Recommended skeleton:

```
## Core idea
## Comparison & trade-offs   (prefer a Markdown table)
## Pitfalls & follow-up guards
## One-line recap
```

Rules:

- If a tool result contains `⚠️ [notes missing]`, immediately call `upsert_node` again to add notes.
- Distill what was actually discussed. Label extra material as "supplement" and unverified numbers or paper claims as "to verify"; never invent them.
- Do not put `|` inside table cells. Supported Markdown: headings, tables, lists, `inline code`, **bold**, blockquotes, fenced code.
