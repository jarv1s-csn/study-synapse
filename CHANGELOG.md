# Changelog

## v1.0.4 (2026-12-05)

- **Dynamic Non-Overlapping Layout**: Replaced fixed 155px card height assumptions with content-aware height estimation on the server plus DOM-measured height reflow in the UI (`app_auto_layout`) and full-height tree layout in `.canvas` exports.
- **Model Readback & Search**: Added `read_study_node` MCP tool (`readOnlyHint: true`) so agents can read full lecture notes or search across a map before editing; added `notesMode: "append"` and per-node `notesHistory`.
- **Data Safety & Strict Validation**:
  - Added two-step node delete confirmation, soft-delete undo stack (`app_restore_node`), edit modal unsaved-changes guard, parent-node reparenting selector, and automatic rotating snapshots under `backups/`.
  - `upsert_node` now returns `isError` on non-existent `nodeId`/`parentId` instead of silently creating orphan nodes.
  - `open_synapse({ title })` performs case-insensitive / unambiguous substring matching and refuses silent duplicate map creation unless `createIfMissing: true`.
  - Corrupt map JSON files are isolated and surfaced without crashing server startup.
  - `export_obsidian_canvas` validates `.canvas` file extension and guards against silent overwrites unless `overwrite: true`.
- **Markdown, Host Integration & Accessibility**:
  - Added clickable `http`/`https` links via `app.openLink()`, inline code escaping protection, `*italic*`, `~~strikethrough~~`, `- [x]` task lists, `$inline$` / `$$block$$` math, and escaped `\|` pipes in tables.
  - Fixed Windows drive-letter URI parsing and Zod response schema in `openCodeFileInPane`.
  - Added keyboard focus (`tabindex`, `role="group"`, `aria-label`, `:focus-visible`) on canvas cards and fixed `420px` narrow side-pane topbar density and `fitAllNodes` safe-area scaling (`minZoom = 0.18`).
  - Added MCP `annotations` and `outputSchema` across all 14 tools and unified `SYNAPSE_VERSION` (`1.0.4`).

## v1.0.3 (2026-11-29)

- Replaced side drawer with full-pane Markdown lecture reader (`📖 Notes` and `📖 Full Notes`) and mandatory lecture notes warning.

## v1.0.2 (2026-11-28)

- Added synthesis reader with global overview, subtree rollups, and structured notes.

## v1.0.1 (2026-11-28)

- Added reading drawer, explicit context pin pill, map soft-delete trash, and read-only `getMap` fix.

## v1.0.0 (2026-11-28)

- Initial release of Study Synapse MCP App plugin.
