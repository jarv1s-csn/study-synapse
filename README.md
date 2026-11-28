# Study Synapse

**Visual non-linear study map and branching canvas for Google Antigravity.**

Keep your main learning syllabus clean and linear while freely forking side-questions onto an interactive spatial canvas—then export your entire study tree directly to **Obsidian Canvas (`.canvas`)**.

[简体中文说明](#简体中文说明)

---

## Why Study Synapse?

Studying complex topics (distributed systems, ML papers, unfamiliar codebases, or algorithms) in a single linear chat thread creates a classic dilemma:
- Asking 3 tangent *"Wait, how does X work under the hood?"* questions buries your main learning progress and bloats context;
- Opening a brand-new blank chat loses your current context and forces you to re-explain everything.

**Study Synapse** brings an interactive **MCP App** canvas directly into Antigravity's side pane (**Aux Pane**):
1. **Main Spine vs. Side Branches**: Progress down your structured **Trunk** nodes (`● Trunk`), and click **`+ Fork`** on any card to sprout side branches (`? Question`, `↳ Branch`, `</> Code`) to the right.
2. **Dual-Mode Branching Q&A**:
   - **Ask in Current Chat (Pinned Context)**: Automatically attaches a `[Study Synapse Focus]` context pill and records the distilled takeaway back onto your branch card.
   - **Spawn Isolated Background Thread**: Launches a fresh background conversation pre-loaded with parent context (`target: "new"`), keeping your primary study thread 100% noise-free.
3. **4-Stage Mastery Tracking**: Cycle each concept card through `⬜ Todo` → `🟦 Learning` → `🟨 Review` → `🟩 Mastered`.
4. **Multi-Map Bookshelf & 1-Click Obsidian Export**: Switch across multiple study topics and export standard [JSON Canvas 1.0](https://jsoncanvas.org/) (`.canvas`) files ready to open in Obsidian.
5. **Bilingual Adaptive UI**: Automatically adapts to Light/Dark themes and English / Simplified Chinese (`EN` / `中文` toggle).

---

## Prerequisites

- **Node.js `>= 20`** available on your system `PATH` (`node -v`).
- **Zero runtime `npm install` required**—both the MCP server (`scripts/mcp-server.mjs`) and the sandboxed UI (`scripts/app.html`) ship as self-contained bundles.

## Installation

### Install via Antigravity CLI (GitHub Direct)

```bash
agy plugin install https://github.com/jarv1s-csn/study-synapse
```

### Install via Antigravity Marketplace (Once Listed)

```bash
agy plugin install study-synapse@antigravity-plugins-partners
```

Or open directly in the Antigravity App: `antigravity://plugin/study-synapse?marketplace=antigravity-plugins-partners`

---

## Included Components

| Component | Name | Description |
| :--- | :--- | :--- |
| **MCP App Entrypoint** | `open_synapse` | Opens or refreshes the **Study Synapse** panel in the right Side Pane (`aux_pane`) or left Global Sidebar (`global`). |
| **MCP Tool** | `create_study_map` | Creates a structured study map with initial trunk & branch nodes. |
| **MCP Tool** | `upsert_node` | Adds or updates trunk, branch, question, code-inspection, or summary cards with automatic non-overlapping tree layout. |
| **MCP Tool** | `export_obsidian_canvas` | Exports any study map to a JSON Canvas 1.0 `.canvas` file (defaults to `~/Documents/Study-Synapse/` or `$OBSIDIAN_VAULT_DIR` if set). |
| **Skill** | `/study-synapse` | Guides the agent to maintain clean trunk/branch topology and write concise takeaways back onto your study map. |

## Quick Usage

1. Click **`+`** in the Antigravity right **Side Pane** and select **Study Synapse** (or simply ask in chat: *"Open Study Synapse and map out a learning plan for Raft consensus"*).
2. Click any card's **`+ Fork`** button to ask a side-question, or **`🎯 Pin`** to attach that node's context pill to your chat input.
3. Click **`⏎ Trunk`** anytime to recenter on your active main-line step, or **`Export .canvas`** to save an Obsidian whiteboard.

---

## 简体中文说明

**Study Synapse** 是一款专为 Google Antigravity 打造的**非线性学习会话地图与知识分支画布插件（原生 MCP App）**，灵感源自会话分支画布理念。

### 核心功能
- **主干与旁支分离**：主线课程/模块沿纵向主轴推进；遇到陌生细节点击卡片上的 **`+ 分支追问`** 即可向右分叉，不再把主对话冲歪。
- **双模式分支提问**：支持「在本会话挂载节点胶囊定点追问」或「一键拉起独立后台子会话深挖」，回答结论自动沉淀回对应分支卡片，问完点 **`⏎ 回主干`** 秒回主线。
- **四态掌握度标记**：支持 `⬜ 待学`、`🟦 进行中`、`🟨 待巩固`、`🟩 稳定` 一键切换，内置多课题地图书架与防重叠自动排布。
- **一键导出 Obsidian 白板**：支持导出标准 JSON Canvas 1.0（`.canvas`）文件（若配置环境变量 `OBSIDIAN_VAULT_DIR` 则默认导出至该目录，否则保存至 `~/Documents/Study-Synapse/`）。

### 开发与构建（Contributors）

```bash
npm install
npm run build
npm test
```

## License

[MIT](./LICENSE) © Jarv1s
