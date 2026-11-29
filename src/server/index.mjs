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
import { SynapseStore, NODE_KINDS, NODE_STATUSES } from './store.mjs';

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

const APP_URI = 'ui://study-synapse/app.html';
const UI_HTML_PATH = process.env.STUDY_SYNAPSE_HTML_PATH
  ? path.resolve(process.env.STUDY_SYNAPSE_HTML_PATH)
  : path.join(__dirname, 'app.html');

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

const store = new SynapseStore(resolveDataDir());

const server = new McpServer({
  name: 'study-synapse',
  version: '1.0.3',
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
    const html = fs.existsSync(UI_HTML_PATH)
      ? fs.readFileSync(UI_HTML_PATH, 'utf8')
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
      'Open or refresh the Study Synapse branching canvas in the side pane. Call with {} to open/refresh the active study map, pass mapId to switch maps, or pass title to open/create a map by topic.',
    inputSchema: z.object({
      mapId: z.string().optional().describe('Optional map ID to switch to'),
      title: z.string().optional().describe('Optional topic title to open or create if mapId is omitted'),
    }),
    _meta: PANE_META,
  },
  async (args = {}) => {
    let targetMapId = args?.mapId;
    if (!targetMapId && args?.title) {
      const existing = store.listMaps().find((m) => m.title === args.title.trim());
      if (existing) {
        targetMapId = existing.id;
        store.switchMap(targetMapId);
      } else {
        const created = store.createMap({ title: args.title.trim() });
        targetMapId = created.id;
      }
    } else if (targetMapId) {
      store.switchMap(targetMapId);
    }

    const payload = store.getPayload(targetMapId);
    return {
      content: [
        {
          type: 'text',
          text: store.formatMapSummaryText(payload.activeMap),
        },
      ],
      structuredContent: payload,
    };
  }
);

server.registerTool(
  'create_study_map',
  {
    title: 'Create Study Map',
    description:
      'Create a new visual study map for a topic, course, module, algorithm, or paper with optional initial trunk and branch nodes. Follow with open_synapse to refresh the side pane.',
    inputSchema: z.object({
      title: z.string().describe('Study map title, e.g. "Distributed Consensus & Raft"'),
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
        .describe('Optional initial skeleton nodes'),
    }),
  },
  async ({ title, initialNodes }) => {
    const map = store.createMap({ title, initialNodes });
    return {
      content: [
        {
          type: 'text',
          text: `Created study map "${map.title}" (mapId: ${map.id}).\n${store.formatMapSummaryText(map)}`,
        },
      ],
    };
  }
);

server.registerTool(
  'upsert_node',
  {
    title: 'Upsert Study Node',
    description:
      'Add or update a node on the active (or specified) study map. Supports trunk (main syllabus spine), branch (deep dive), question (side Q&A), code (code guardrail inspection), and summary; status supports todo, learning, review, and mastered.',
    inputSchema: z.object({
      mapId: z.string().optional().describe('Target map ID; defaults to active map'),
      nodeId: z.string().optional().describe('Existing nodeId to update in place; omit to create a new node'),
      parentId: z.string().nullable().optional().describe('Parent node ID when branching from an existing concept'),
      title: z.string().optional().describe('Concise card title (recommended under 40 chars)'),
      kind: z.enum(NODE_KINDS).optional().describe('Node kind: trunk | branch | question | code | summary'),
      status: z.enum(NODE_STATUSES).optional().describe('Mastery status: todo | learning | review | mastered'),
      question: z.string().optional().describe('Optional question that triggered this branch'),
      summary: z.string().optional().describe('2-3 line concise card overview shown on the canvas'),
      notes: z.string().optional().describe('REQUIRED whenever you explain a node or answer a branch question: structured Markdown lecture notes shown on the full-page reader (## Core idea / ## Comparison & trade-offs as a table / ## Pitfalls / ## One-line recap). Do not put | inside table cells.'),
      takeaway: z.string().optional().describe('One-line memorable core conclusion shown at the top of the reader and in parent rollups'),
      codeRef: z.string().optional().describe('Optional workspace file path reference'),
      setActive: z.boolean().optional().describe('Set as active focused node (default true)'),
      setTrunk: z.boolean().optional().describe('Mark as current main trunk anchor'),
    }),
  },
  async (args) => {
    const { map, node } = store.upsertNode(args.mapId, args);
    const notesMissing = node.status !== 'todo' && !String(node.notes || '').trim();
    const warning = notesMissing
      ? `\n⚠️ [notes missing] This node is "${node.status}" but has no lecture notes. Call upsert_node again now with nodeId="${node.id}" and structured Markdown notes (## Core idea / ## Comparison & trade-offs (table) / ## Pitfalls / ## One-line recap), then call open_synapse.`
      : '';
    return {
      content: [
        {
          type: 'text',
          text: `Saved node [${node.id}] "${node.title}" (kind:${node.kind}, status:${node.status}). Current trunk anchor: ${map.trunkNodeId || 'none'}${warning}`,
        },
      ],
    };
  }
);

server.registerTool(
  'export_obsidian_canvas',
  {
    title: 'Export Obsidian Canvas (.canvas)',
    description:
      'Export the study map as a standard JSON Canvas 1.0 (.canvas) file compatible with Obsidian Canvas.',
    inputSchema: z.object({
      mapId: z.string().optional().describe('Map ID to export; defaults to active map'),
      outputPath: z.string().optional().describe('Optional custom absolute file path for the exported .canvas file'),
    }),
  },
  async ({ mapId, outputPath }) => {
    const res = store.exportObsidianCanvas(mapId, outputPath);
    return {
      content: [
        {
          type: 'text',
          text: `Exported Obsidian Canvas to: ${res.outPath} (${res.nodeCount} nodes, ${res.edgeCount} edges).`,
        },
      ],
    };
  }
);

registerAppTool(
  server,
  'app_get_state',
  {
    title: 'Get Synapse State',
    description: 'Fetch active map and bookshelf list for UI rendering',
    inputSchema: z.object({ mapId: z.string().optional() }),
    _meta: APP_ONLY_META,
  },
  async ({ mapId } = {}) => {
    const payload = store.getPayload(mapId);
    return { content: [{ type: 'text', text: 'ok' }], structuredContent: payload };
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
    _meta: APP_ONLY_META,
  },
  async ({ action, mapId, title }) => {
    if (action === 'create') {
      store.createMap({ title: title || 'New Study Map' });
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
      takeaway: z.string().optional(),
      codeRef: z.string().optional(),
      branchConversationId: z.string().optional(),
      x: z.number().optional(),
      y: z.number().optional(),
      setActive: z.boolean().optional(),
      setTrunk: z.boolean().optional(),
    }),
    _meta: APP_ONLY_META,
  },
  async (args) => {
    const { node } = store.upsertNode(args.mapId, args);
    const payload = store.getPayload(args.mapId);
    return {
      content: [{ type: 'text', text: node.id }],
      structuredContent: { ...payload, savedNodeId: node.id },
    };
  }
);

registerAppTool(
  server,
  'app_delete_node',
  {
    title: 'Delete Node from UI',
    description: 'Delete a node and re-parent its children',
    inputSchema: z.object({
      mapId: z.string().optional(),
      nodeId: z.string(),
    }),
    _meta: APP_ONLY_META,
  },
  async ({ mapId, nodeId }) => {
    store.deleteNode(mapId, nodeId);
    const payload = store.getPayload(mapId);
    return { content: [{ type: 'text', text: 'deleted' }], structuredContent: payload };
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
    _meta: APP_ONLY_META,
  },
  async ({ mapId, nodeId, markAsTrunk }) => {
    store.setFocusNode(mapId, nodeId, markAsTrunk);
    const payload = store.getPayload(mapId);
    return { content: [{ type: 'text', text: 'focused' }], structuredContent: payload };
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
      positions: z
        .array(z.object({ id: z.string(), x: z.number(), y: z.number() }))
        .optional(),
      viewport: z
        .object({ panX: z.number(), panY: z.number(), zoom: z.number() })
        .optional(),
    }),
    _meta: APP_ONLY_META,
  },
  async ({ mapId, positions, viewport }) => {
    store.savePositions(mapId, { positions, viewport });
    return { content: [{ type: 'text', text: 'saved' }], structuredContent: { ok: true } };
  }
);

registerAppTool(
  server,
  'app_auto_layout',
  {
    title: 'Auto Layout Tree',
    description: 'Re-layout trunk and branches cleanly without overlap',
    inputSchema: z.object({ mapId: z.string().optional() }),
    _meta: APP_ONLY_META,
  },
  async ({ mapId }) => {
    store.autoLayout(mapId);
    const payload = store.getPayload(mapId);
    return { content: [{ type: 'text', text: 'layout_ok' }], structuredContent: payload };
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
    }),
    _meta: APP_ONLY_META,
  },
  async ({ mapId, outputPath }) => {
    const res = store.exportObsidianCanvas(mapId, outputPath);
    return { content: [{ type: 'text', text: res.outPath }], structuredContent: res };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
