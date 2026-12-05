# Study Synapse

**Visual non-linear study map, branching canvas, and full-page Markdown lecture reader for Google Antigravity.**

Keep your main learning syllabus clean and progressive while freely forking side-questions onto an interactive spatial canvas, reading structured Markdown lecture notes in a full-pane reader, and exporting non-overlapping whiteboards to **Obsidian Canvas (`.canvas`)**.

[简体中文说明](#简体中文说明)

---

## Key Features (v1.0.4)

1. **Progressive Spine + Non-Overlapping Branch Tree**:
   - Grow **Trunk** nodes (`● Trunk`) one verified section at a time along the left spine, and click **`+ Fork`** on any card to sprout side branches (`? Question`, `↳ Branch`, `</> Code`) to the right with dynamic height-aware collision avoidance.
2. **Full-Pane Markdown Lecture Reader (`📖 Notes` & `📖 Full Notes`)**:
   - Double-click or press `Enter` on any card to open structured lecture notes (`## Core idea`, comparison tables, pitfalls, `code`, `[external links](https://...)`, task lists, `$math$`), or read the entire map continuously with a table of contents.
3. **Model Readback & Non-Destructive History (`read_study_node`)**:
   - Dedicated read-only MCP tool lets the agent read or search existing lecture notes before editing, backed by `notesMode: "append"`, per-node `notesHistory`, two-step delete confirmation, 1-click node/map undo, and rotating disk snapshots in `backups/`.
4. **Dual-Mode Branching Q&A**:
   - **Ask in Chat (`🎯 Pin`)**: Attaches a `[Study Synapse Focus]` context pill to your chat input.
   - **New Thread (`↗ New Thread`)**: Spawns an isolated background thread (`target: "new"`) for deep tangents.
5. **Obsidian Canvas 1.0 Export**:
   - Exports full-height, non-overlapping `.canvas` whiteboards with extension validation and overwrite protection.
6. **Responsive & Keyboard Accessible**:
   - Adapts cleanly down to narrow `420px` side panes, supports Light/Dark themes, `EN` / `中文` toggle, and keyboard card navigation (`Tab`, `Enter`, `G`, `F`, `T`, `←`/`→`).

---

## Prerequisites & Installation

- **Node.js `>= 20`** on `PATH` (zero runtime `npm install` required; `scripts/mcp-server.mjs` and `scripts/app.html` ship pre-bundled).

```bash
agy plugin install https://github.com/jarv1s-csn/study-synapse
```

---

## Included MCP Tools & Skill

| Component | Name | Description |
| :--- | :--- | :--- |
| **MCP App Entrypoint** | `open_synapse` | Opens or refreshes Study Synapse in the Side Pane (`aux_pane`) or Global Sidebar (`global`). Matches existing map titles safely without creating accidental duplicates. |
| **MCP Tool** | `create_study_map` | Creates a new study map (recommended: start with the current active trunk step and grow progressively). |
| **MCP Tool** | `upsert_node` | Adds or updates a node (validates `nodeId`/`parentId`, supports `notesMode: "replace" \| "append"`, archives `notesHistory`). |
| **MCP Tool** | `read_study_node` | Reads full lecture notes and child rollups for a node, or searches across the map by keyword. |
| **MCP Tool** | `export_obsidian_canvas` | Exports a non-overlapping JSON Canvas 1.0 `.canvas` file (validates `.canvas` suffix and guards existing files unless `overwrite: true`). |
| **Skill** | `/study-synapse` | Guides progressive card creation, mandatory structured lecture notes, read-before-edit safety, and verified mastery tracking. |

---

## 简体中文说明

**Study Synapse** 是面向 Google Antigravity 的**非线性学习分支画布与全幅讲义阅读器插件（原生 MCP App）**。

### 核心能力
- **按节稳步生长 + 动态防重叠排布**：主线纵向推进（验收一节再长一卡，不提前堆空树）；遇到卡点点 **`+ 分支追问`** 向右分叉，按真实卡片高度自动避让零叠压。
- **全幅沉浸式讲义阅读器**：双击卡片或按回车打开单节讲义，点顶栏 **`📖 全篇讲义`** 通读全图目录与正文，支持表格、代码块、可点击外链、公式与任务列表。
- **数据防呆与安全历史**：内置 `read_study_node` 供 AI 修改前读取旧讲义，支持 `append` 追加、节点讲义历史回滚、删节点二次确认与一键撤销、以及 `backups/` 自动轮转快照。
- **窄侧栏适配与 Obsidian 导出**：兼容 `420px` 窄侧栏全图缩放不裁边，一键导出无重叠 `.canvas` 白板。

### 开发与验证

```bash
npm install
npm run build
npm test
```

## License

[MIT](./LICENSE) © Jarv1s
