import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  registerAppTool,
  registerAppResource,
  RESOURCE_MIME_TYPE,
} from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';
import {
  SynapseStore,
  NODE_KINDS,
  NODE_STATUSES,
  SYNAPSE_VERSION,
} from './store.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveDataDir() {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if ((arg === '--data-dir' || arg === '--data_dir') && args[i + 1]) {
      const val = args[i + 1].trim();
      if (val && !val.includes('${')) return path.resolve(val);
    }
    if (arg.startsWith('--data-dir=') || arg.startsWith('--data_dir=')) {
      const val = arg.slice(arg.indexOf('=') + 1).trim();
      if (val && !val.includes('${')) return path.resolve(val);
    }
  }
  if (process.env.PLUGIN_DATA && !process.env.PLUGIN_DATA.includes('${')) {
    return path.resolve(process.env.PLUGIN_DATA);
  }
  if (process.env.STUDY_SYNAPSE_DATA_DIR) {
    return path.resolve(process.env.STUDY_SYNAPSE_DATA_DIR);
  }
  return path.join(os.homedir(), '.gemini', 'config', 'plugin-data', 'study-synapse');
}

function resolveLocale() {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--locale=')) {
      return arg.slice('--locale='.length).trim().toLowerCase().startsWith('zh') ? 'zh' : 'en';
    }
  }
  return String(process.env.STUDY_SYNAPSE_LOCALE || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

function resolveExportDirArg() {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--default-export-dir=') || arg.startsWith('--default_export_dir=')) {
      const val = arg.slice(arg.indexOf('=') + 1).trim();
      if (val && !val.includes('${')) return path.resolve(val);
    }
  }
  return null;
}

function resolveUiHtmlPath() {
  if (process.env.STUDY_SYNAPSE_HTML_PATH) {
    return path.resolve(process.env.STUDY_SYNAPSE_HTML_PATH);
  }
  const bundled = path.join(__dirname, 'app.html');
  if (fs.existsSync(bundled)) return bundled;
  return path.join(__dirname, '..', 'ui', 'dist.html');
}

const APP_URI = 'ui://study-synapse/app.html';
const LOCALE = resolveLocale();

const PANE_META = {
  ui: {
    resourceUri: APP_URI,
    visibility: ['model', 'app'],
  },
  'com.google.antigravity/ui': {
    entrypoints: [
      { type: 'aux_pane', title: 'Study Synapse' },
      { type: 'global', title: 'Study Synapse' },
    ],
  },
};

const APP_ONLY_META = {
  ui: {
    resourceUri: APP_URI,
    visibility: ['app'],
  },
};

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const WRITE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
};

const IDEMPOTENT_WRITE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const SOFT_DELETE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: true,
  idempotentHint: false,
  openWorldHint: false,
};

const PAYLOAD_OUTPUT_SCHEMA = z
  .object({
    activeMap: z.any().optional(),
    mapsList: z.array(z.any()).optional(),
    trashCount: z.number().optional(),
    deletedNodeCount: z.number().optional(),
    corruptMapFiles: z.array(z.string()).optional(),
  })
  .passthrough();

function errorResult(err) {
  return {
    isError: true,
    content: [{ type: 'text', text: err?.message || String(err) }],
  };
}

const store = new SynapseStore(resolveDataDir(), {
  locale: LOCALE,
  defaultExportDir: resolveExportDirArg(),
});

const server = new McpServer({
  name: 'study-synapse',
  version: SYNAPSE_VERSION,
});

registerAppResource(
  server,
  'Study Synapse Canvas',
  APP_URI,
  {
    description: 'Interactive non-linear study map and branching canvas for Antigravity',
    _meta: {
      ui: {
        prefersBorder: false,
      },
    },
  },
  async () => {
    const htmlPath = resolveUiHtmlPath();
    const html = fs.existsSync(htmlPath)
      ? fs.readFileSync(htmlPath, 'utf8')
      : '<!doctype html><html><body>Study Synapse UI bundle missing.</body></html>';
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: {
            ui: {
              prefersBorder: false,
            },
          },
        },
      ],
    };
  }
);

registerAppTool(
  server,
  'open_synapse',
  {
    title: 'Study Synapse',
    description:
      LOCALE === 'zh'
        ? '打开或刷新右侧栏 Study Synapse 学习分支画布。无参数调用即打开当前激活地图；传 mapId 切换指定地图；传 title 匹配既有地图标题（默认不会静默新建空白图，如需新建请调用 create_study_map 或传 createIfMissing: true）。'
        : 'Open or refresh the Study Synapse branching canvas in the side pane. Call with {} to open/refresh the active study map, pass mapId to switch maps, or pass title to switch to an existing map by title (set createIfMissing: true only if you intend to create a brand-new map).',
    inputSchema: z.object({
      mapId: z.string().optional().describe('Optional map ID to switch to'),
      title: z.string().optional().describe('Optional existing topic title (exact or unambiguous substring) to switch to'),
      createIfMissing: z.boolean().optional().describe('Create a new map if title does not match any existing map (default false)'),
    }),
    outputSchema: PAYLOAD_OUTPUT_SCHEMA,
    annotations: IDEMPOTENT_WRITE_ANNOTATIONS,
    _meta: PANE_META,
  },
  async (args = {}) => {
    try {
      let targetMapId = args?.mapId;
      if (!targetMapId && args?.title) {
        const trimmedTitle = args.title.trim();
        const { match, ambiguous } = store.findMapByTitle(trimmedTitle);
        if (match) {
          targetMapId = match.id;
          store.switchMap(targetMapId);
        } else if (ambiguous.length > 1) {
          const choices = ambiguous.map((m) => `"${m.title}" (mapId: ${m.id})`).join(', ');
          return errorResult(new Error(`Ambiguous map title "${trimmedTitle}". Matching maps: ${choices}. Pass an explicit mapId.`));
        } else if (args.createIfMissing === true) {
          const created = store.createMap({ title: trimmedTitle });
          targetMapId = created.id;
        } else {
          const available = store
            .listMaps()
            .map((m) => `"${m.title}" (${m.id})`)
            .join(', ');
          return errorResult(
            new Error(
              `No existing study map matched title "${trimmedTitle}". Available maps: ${available || 'none'}. Pass an existing mapId, call create_study_map, or set createIfMissing: true.`
            )
          );
        }
      } else if (targetMapId) {
        store.switchMap(targetMapId);
      }

      const payload = store.getPayload(targetMapId);
      return {
        content: [
          {
            type: 'text',
            text: store.formatMapSummaryText(payload.activeMap, payload.corruptMapFiles),
          },
        ],
        structuredContent: payload,
      };
    } catch (err) {
      return errorResult(err);
    }
  }
);

server.registerTool(
  'create_study_map',
  {
    title: 'Create Study Map',
    description:
      LOCALE === 'zh'
        ? '新建一张 Study Synapse 学习分支地图。推荐只放入当前正在学的第 1 个主干节点（status: "learning"），后续每学完验收一节再用 upsert_node 长出下一张卡，不提前堆满空白节点；创建后调用 open_synapse 刷新侧栏。'
        : 'Create a new visual study map for a topic, course, codebase, algorithm, or paper. Prefer starting with only the current active trunk node and growing one card per completed section, then call open_synapse to refresh the side pane.',
    inputSchema: z.object({
      title: z.string().describe('Study map title, e.g. "PyTorch Core Pipeline"'),
      initialNodes: z
        .array(
          z.object({
            id: z.string().optional(),
            parentId: z.string().nullable().optional(),
            title: z.string(),
            kind: z.enum(NODE_KINDS).optional().default('trunk'),
            status: z.enum(NODE_STATUSES).optional().default('todo'),
            question: z.string().optional(),
            summary: z.string().optional(),
            notes: z.string().optional(),
            takeaway: z.string().optional(),
            codeRef: z.string().optional(),
          })
        )
        .optional()
        .describe('Optional initial nodes (prefer 1 active trunk node unless user explicitly requested a full outline)'),
    }),
    outputSchema: z
      .object({
        mapId: z.string(),
        title: z.string(),
        nodeCount: z.number(),
      })
      .passthrough(),
    annotations: WRITE_ANNOTATIONS,
  },
  async ({ title, initialNodes }) => {
    try {
      const map = store.createMap({ title, initialNodes });
      return {
        content: [
          {
            type: 'text',
            text: `Created study map "${map.title}" (mapId: ${map.id}).\n${store.formatMapSummaryText(map)}`,
          },
        ],
        structuredContent: {
          mapId: map.id,
          title: map.title,
          nodeCount: map.nodes.length,
        },
      };
    } catch (err) {
      return errorResult(err);
    }
  }
);

server.registerTool(
  'upsert_node',
  {
    title: 'Upsert Study Node',
    description:
      LOCALE === 'zh'
        ? '新增或更新学习画布节点。传已有 nodeId 时原地更新（若 nodeId 不存在会报错，绝不静默新建）；省略 nodeId 时新建节点并按真实高度自动防重叠排布。覆盖既有讲义前请先用 read_study_node 读原文，或传 notesMode: "append" 追加。'
        : 'Add or update a node on the active (or specified) study map. Passing an unknown nodeId returns an error instead of creating a duplicate. Before rewriting existing notes, call read_study_node or use notesMode: "append".',
    inputSchema: z.object({
      mapId: z.string().optional().describe('Target map ID; defaults to active map'),
      nodeId: z.string().optional().describe('Existing nodeId to update in place (must exist); omit to create a new node'),
      parentId: z.string().nullable().optional().describe('Existing parent node ID when branching from a concept'),
      title: z.string().optional().describe('Concise card title (recommended under 40 chars)'),
      kind: z.enum(NODE_KINDS).optional().describe('Node kind: trunk | branch | question | code | summary'),
      status: z.enum(NODE_STATUSES).optional().describe('Mastery status: todo | learning | review | mastered'),
      question: z.string().optional().describe('Optional question that triggered this branch'),
      summary: z.string().optional().describe('2-3 line concise card overview shown on the canvas'),
      notes: z
        .string()
        .optional()
        .describe(
          'REQUIRED whenever you explain a node or answer a branch question: structured Markdown lecture notes shown on the full-page reader (## Core idea / ## Comparison & trade-offs (table) / ## Pitfalls / ## One-line recap).'
        ),
      notesMode: z
        .enum(['replace', 'append'])
        .optional()
        .describe('How to write notes when updating an existing node: "replace" (default, archives previous version in notesHistory) or "append"'),
      takeaway: z.string().optional().describe('One-line memorable core conclusion shown at the top of the reader and in parent rollups'),
      codeRef: z.string().optional().describe('Optional workspace file path reference'),
      setActive: z.boolean().optional().describe('Set as active focused node (default true)'),
      setTrunk: z.boolean().optional().describe('Mark as current main trunk anchor'),
    }),
    outputSchema: z
      .object({
        mapId: z.string(),
        nodeId: z.string(),
        title: z.string(),
        kind: z.string(),
        status: z.string(),
        notesMissing: z.boolean(),
      })
      .passthrough(),
    annotations: WRITE_ANNOTATIONS,
  },
  async (args) => {
    try {
      const { map, node } = store.upsertNode(args.mapId, args);
      const notesMissing = node.status !== 'todo' && !String(node.notes || '').trim();
      const warning = notesMissing
        ? LOCALE === 'zh'
          ? `\n⚠️ [讲义缺失] 节点「${node.title}」状态为 "${node.status}" 但尚未写入讲义 notes。请立即再次调用 upsert_node（nodeId="${node.id}"）补齐结构化 Markdown 讲义，随后调用 open_synapse 刷新。`
          : `\n⚠️ [notes missing] This node is "${node.status}" but has no lecture notes. Call upsert_node again now with nodeId="${node.id}" and structured Markdown notes, then call open_synapse.`
        : '';
      return {
        content: [
          {
            type: 'text',
            text: `Saved node [${node.id}] "${node.title}" (kind:${node.kind}, status:${node.status}). Current trunk anchor: ${map.trunkNodeId || 'none'}${warning}`,
          },
        ],
        structuredContent: {
          mapId: map.id,
          nodeId: node.id,
          title: node.title,
          kind: node.kind,
          status: node.status,
          notesMissing,
        },
      };
    } catch (err) {
      return errorResult(err);
    }
  }
);

server.registerTool(
  'read_study_node',
  {
    title: 'Read or Search Study Lecture Notes',
    description:
      LOCALE === 'zh'
        ? '读取指定节点的完整 Markdown 讲义（notes）、结论与下属分支，或按关键词搜索整张学习地图。在修改已有节点讲义前务必先调用此工具查看原文，避免盲目覆盖。'
        : 'Read the full Markdown lecture notes, takeaway, summary, and child branches of a study node, or search across the map by keyword. Call this before updating an existing node so prior notes are preserved.',
    inputSchema: z.object({
      mapId: z.string().optional().describe('Target map ID; defaults to active map'),
      nodeId: z.string().optional().describe('Specific nodeId to read (defaults to active focused node when query is omitted)'),
      query: z.string().optional().describe('Optional keyword to search across titles, takeaways, summaries, questions, and lecture notes'),
      includeAllNotes: z.boolean().optional().describe('Set true to read lecture notes for all nodes in the map'),
    }),
    outputSchema: z
      .object({
        mapId: z.string(),
        mapTitle: z.string(),
        matchedCount: z.number(),
        nodes: z.array(z.any()),
      })
      .passthrough(),
    annotations: READ_ONLY_ANNOTATIONS,
  },
  async ({ mapId, nodeId, query, includeAllNotes } = {}) => {
    try {
      const res = store.readNodes(mapId, { nodeId, query, includeAllNotes });
      return {
        content: [{ type: 'text', text: res.text }],
        structuredContent: {
          mapId: res.mapId,
          mapTitle: res.mapTitle,
          matchedCount: res.matchedNodes.length,
          nodes: res.matchedNodes,
        },
      };
    } catch (err) {
      return errorResult(err);
    }
  }
);

server.registerTool(
  'export_obsidian_canvas',
  {
    title: 'Export Obsidian Canvas (.canvas)',
    description:
      LOCALE === 'zh'
        ? '将学习地图导出为标准 Obsidian JSON Canvas 1.0（.canvas）白板文件，自动按完整讲义高度排布防重叠，并校验 .canvas 后缀与防覆盖保护。'
        : 'Export the study map as a non-overlapping JSON Canvas 1.0 (.canvas) file compatible with Obsidian Canvas. Validates .canvas extension and protects existing files unless overwrite: true.',
    inputSchema: z.object({
      mapId: z.string().optional().describe('Map ID to export; defaults to active map'),
      outputPath: z.string().optional().describe('Optional custom absolute file path ending with .canvas'),
      overwrite: z.boolean().optional().describe('Allow overwriting an existing .canvas file at outputPath (default false)'),
    }),
    outputSchema: z
      .object({
        outPath: z.string(),
        nodeCount: z.number(),
        edgeCount: z.number(),
      })
      .passthrough(),
    annotations: WRITE_ANNOTATIONS,
  },
  async ({ mapId, outputPath, overwrite }) => {
    try {
      const res = store.exportObsidianCanvas(mapId, outputPath, { overwrite });
      return {
        content: [
          {
            type: 'text',
            text: `Exported Obsidian Canvas to: ${res.outPath} (${res.nodeCount} nodes, ${res.edgeCount} edges).`,
          },
        ],
        structuredContent: res,
      };
    } catch (err) {
      return errorResult(err);
    }
  }
);

registerAppTool(
  server,
  'app_get_state',
  {
    title: 'Get Synapse State',
    description: 'Fetch active map and bookshelf list for UI rendering',
    inputSchema: z.object({ mapId: z.string().optional() }),
    outputSchema: PAYLOAD_OUTPUT_SCHEMA,
    annotations: READ_ONLY_ANNOTATIONS,
    _meta: APP_ONLY_META,
  },
  async ({ mapId } = {}) => {
    try {
      const payload = store.getPayload(mapId);
      return { content: [{ type: 'text', text: 'ok' }], structuredContent: payload };
    } catch (err) {
      return errorResult(err);
    }
  }
);

registerAppTool(
  server,
  'app_manage_map',
  {
    title: 'Manage Bookshelf Maps',
    description: 'Create, switch, rename, soft-delete, or restore study maps from the UI bookshelf',
    inputSchema: z.object({
      action: z.enum(['create', 'switch', 'delete', 'rename', 'restore_trash']),
      mapId: z.string().optional(),
      title: z.string().optional(),
    }),
    outputSchema: PAYLOAD_OUTPUT_SCHEMA,
    annotations: SOFT_DELETE_ANNOTATIONS,
    _meta: APP_ONLY_META,
  },
  async ({ action, mapId, title }) => {
    try {
      if (action === 'create') {
        store.createMap({ title: title || (LOCALE === 'zh' ? '新建学习地图' : 'New Study Map') });
      } else if (action === 'switch' && mapId) {
        store.switchMap(mapId);
      } else if (action === 'delete' && mapId) {
        store.deleteMap(mapId);
      } else if (action === 'restore_trash') {
        store.restoreLatestTrash();
      } else if (action === 'rename' && mapId && title) {
        const m = store.getMap(mapId);
        if (m) {
          m.title = title.trim() || m.title;
          store.saveMap(m);
        }
      }
      const payload = store.getPayload();
      return { content: [{ type: 'text', text: 'ok' }], structuredContent: payload };
    } catch (err) {
      return errorResult(err);
    }
  }
);

registerAppTool(
  server,
  'app_save_node',
  {
    title: 'Save Node from UI',
    description: 'Create or update a node directly from the canvas UI',
    inputSchema: z.object({
      mapId: z.string().optional(),
      nodeId: z.string().optional(),
      parentId: z.string().nullable().optional(),
      title: z.string().optional(),
      kind: z.enum(NODE_KINDS).optional(),
      status: z.enum(NODE_STATUSES).optional(),
      question: z.string().optional(),
      summary: z.string().optional(),
      notes: z.string().optional(),
      notesMode: z.enum(['replace', 'append']).optional(),
      takeaway: z.string().optional(),
      codeRef: z.string().optional(),
      branchConversationId: z.string().optional(),
      x: z.number().optional(),
      y: z.number().optional(),
      setActive: z.boolean().optional(),
      setTrunk: z.boolean().optional(),
    }),
    outputSchema: PAYLOAD_OUTPUT_SCHEMA.extend({ savedNodeId: z.string() }).passthrough(),
    annotations: WRITE_ANNOTATIONS,
    _meta: APP_ONLY_META,
  },
  async (args) => {
    try {
      const { node } = store.upsertNode(args.mapId, args);
      const payload = store.getPayload(args.mapId);
      return {
        content: [{ type: 'text', text: node.id }],
        structuredContent: { ...payload, savedNodeId: node.id },
      };
    } catch (err) {
      return errorResult(err);
    }
  }
);

registerAppTool(
  server,
  'app_delete_node',
  {
    title: 'Soft-Delete Node from UI',
    description: 'Soft-delete a node into per-map undo stack with automatic snapshot backup and re-parent its children',
    inputSchema: z.object({
      mapId: z.string().optional(),
      nodeId: z.string(),
    }),
    outputSchema: PAYLOAD_OUTPUT_SCHEMA,
    annotations: SOFT_DELETE_ANNOTATIONS,
    _meta: APP_ONLY_META,
  },
  async ({ mapId, nodeId }) => {
    try {
      store.deleteNode(mapId, nodeId);
      const payload = store.getPayload(mapId);
      return { content: [{ type: 'text', text: 'deleted' }], structuredContent: payload };
    } catch (err) {
      return errorResult(err);
    }
  }
);

registerAppTool(
  server,
  'app_restore_node',
  {
    title: 'Restore Deleted Node from UI',
    description: 'Restore the most recently soft-deleted node on the active map and re-attach its original children',
    inputSchema: z.object({
      mapId: z.string().optional(),
      nodeId: z.string().optional(),
    }),
    outputSchema: PAYLOAD_OUTPUT_SCHEMA.extend({ restoredNodeId: z.string() }).passthrough(),
    annotations: WRITE_ANNOTATIONS,
    _meta: APP_ONLY_META,
  },
  async ({ mapId, nodeId } = {}) => {
    try {
      const { restoredNode } = store.restoreDeletedNode(mapId, nodeId);
      const payload = store.getPayload(mapId);
      return {
        content: [{ type: 'text', text: restoredNode.id }],
        structuredContent: { ...payload, restoredNodeId: restoredNode.id },
      };
    } catch (err) {
      return errorResult(err);
    }
  }
);

registerAppTool(
  server,
  'app_focus_node',
  {
    title: 'Focus Node from UI',
    description: 'Set active focus node and optionally mark as current trunk step',
    inputSchema: z.object({
      mapId: z.string().optional(),
      nodeId: z.string(),
      markAsTrunk: z.boolean().optional(),
    }),
    outputSchema: PAYLOAD_OUTPUT_SCHEMA,
    annotations: IDEMPOTENT_WRITE_ANNOTATIONS,
    _meta: APP_ONLY_META,
  },
  async ({ mapId, nodeId, markAsTrunk }) => {
    try {
      store.setFocusNode(mapId, nodeId, markAsTrunk);
      const payload = store.getPayload(mapId);
      return { content: [{ type: 'text', text: 'focused' }], structuredContent: payload };
    } catch (err) {
      return errorResult(err);
    }
  }
);

registerAppTool(
  server,
  'app_save_positions',
  {
    title: 'Save Canvas Coordinates',
    description: 'Persist dragged node coordinates and viewport pan/zoom',
    inputSchema: z.object({
      mapId: z.string().optional(),
      positions: z.array(z.object({ id: z.string(), x: z.number(), y: z.number() })).optional(),
      viewport: z.object({ panX: z.number(), panY: z.number(), zoom: z.number() }).optional(),
    }),
    outputSchema: z.object({ ok: z.boolean() }).passthrough(),
    annotations: IDEMPOTENT_WRITE_ANNOTATIONS,
    _meta: APP_ONLY_META,
  },
  async ({ mapId, positions, viewport }) => {
    try {
      store.savePositions(mapId, { positions, viewport });
      return { content: [{ type: 'text', text: 'saved' }], structuredContent: { ok: true } };
    } catch (err) {
      return errorResult(err);
    }
  }
);

registerAppTool(
  server,
  'app_auto_layout',
  {
    title: 'Auto Layout Tree',
    description: 'Re-layout trunk and branches cleanly without overlap using measured or estimated card heights',
    inputSchema: z.object({
      mapId: z.string().optional(),
      measuredHeights: z.record(z.string(), z.number()).optional(),
    }),
    outputSchema: PAYLOAD_OUTPUT_SCHEMA,
    annotations: IDEMPOTENT_WRITE_ANNOTATIONS,
    _meta: APP_ONLY_META,
  },
  async ({ mapId, measuredHeights }) => {
    try {
      store.autoLayout(mapId, measuredHeights || null);
      const payload = store.getPayload(mapId);
      return { content: [{ type: 'text', text: 'layout_ok' }], structuredContent: payload };
    } catch (err) {
      return errorResult(err);
    }
  }
);

registerAppTool(
  server,
  'app_export_canvas',
  {
    title: 'Export Obsidian Canvas from UI',
    description: 'Export active study map to Obsidian .canvas file',
    inputSchema: z.object({
      mapId: z.string().optional(),
      outputPath: z.string().optional(),
      overwrite: z.boolean().optional(),
    }),
    outputSchema: z
      .object({
        outPath: z.string(),
        nodeCount: z.number(),
        edgeCount: z.number(),
      })
      .passthrough(),
    annotations: WRITE_ANNOTATIONS,
    _meta: APP_ONLY_META,
  },
  async ({ mapId, outputPath, overwrite }) => {
    try {
      const res = store.exportObsidianCanvas(mapId, outputPath, { overwrite });
      return { content: [{ type: 'text', text: res.outPath }], structuredContent: res };
    } catch (err) {
      return errorResult(err);
    }
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
