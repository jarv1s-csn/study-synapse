import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { SYNAPSE_VERSION, estimateCardHeight, visualLineCount, isSpineNode } from '../ui/markdown.mjs';

export { SYNAPSE_VERSION, estimateCardHeight };

export const SCHEMA_VERSION = 2;
export const NODE_KINDS = ['trunk', 'branch', 'question', 'code', 'summary'];
export const NODE_STATUSES = ['todo', 'learning', 'review', 'mastered'];

const LABELS_EN = {
  status: {
    todo: '⬜ Todo',
    learning: '🟦 Learning',
    review: '🟨 Review',
    mastered: '🟩 Mastered',
  },
  kind: {
    trunk: 'Trunk',
    branch: 'Branch',
    question: 'Question',
    code: 'Code Check',
    summary: 'Summary',
  },
};

const LABELS_ZH = {
  status: {
    todo: '⬜ 待学',
    learning: '🟦 进行中',
    review: '🟨 待巩固',
    mastered: '🟩 稳定',
  },
  kind: {
    trunk: '主干推进',
    branch: '旁支深挖',
    question: '追问卡点',
    code: '代码防线',
    summary: '收口串联',
  },
};

export const STATUS_LABELS = LABELS_EN.status;
export const KIND_LABELS = LABELS_EN.kind;

const CARD_W = 276;
const COL_STEP = 348;
const GAP_Y = 28;
const SPINE_GAP_Y = 36;

function shortId(prefix = 'n') {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function atomicWriteJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

export function sanitizeCanvasFilename(rawTitle) {
  let clean = String(rawTitle || 'study-map')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!clean) clean = 'study-synapse-map';
  return clean.toLowerCase().endsWith('.canvas') ? clean : `${clean}.canvas`;
}

export function sanitizeVaultCanvasName(rawTitle) {
  let clean = String(rawTitle || '学习课题')
    .replace(/^(claude|codex|zcode|hermes|antigravity)[-_:\s]+/i, '')
    .replace(/\b\d{4}[-_]\d{2}[-_]\d{2}\b/g, '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!clean) clean = '学习分支地图';
  if (clean.toLowerCase().endsWith('.canvas')) clean = clean.slice(0, -7);
  if (!clean.endsWith('画布') && !clean.endsWith('地图')) {
    clean = `${clean}-学习画布`;
  }
  return `${clean}.canvas`;
}

function resolveDefaultExportDir(dataDir, customDefaultDir) {
  if (process.env.OBSIDIAN_VAULT_DIR && fs.existsSync(process.env.OBSIDIAN_VAULT_DIR)) {
    return path.resolve(process.env.OBSIDIAN_VAULT_DIR);
  }
  if (customDefaultDir && fs.existsSync(customDefaultDir)) {
    return path.resolve(customDefaultDir);
  }
  const docsDir = path.join(os.homedir(), 'Documents');
  if (fs.existsSync(docsDir)) {
    return path.join(docsDir, 'Study-Synapse');
  }
  return path.join(dataDir, 'exports');
}

function estimateCanvasCardSize(text, hasNotes) {
  const width = hasNotes ? 420 : 340;
  const unitsPerLine = hasNotes ? 42 : 34;
  const lines = Math.max(3, visualLineCount(text, unitsPerLine));
  const height = Math.min(1800, Math.max(185, 88 + lines * 22));
  return { width, height };
}

function deoverlapRectsInColumns(items, gapY = 32) {
  // Repeat sweep until no pair overlaps horizontally and vertically
  const sorted = [...items].sort((a, b) => (a.y - b.y) || (a.x - b.x));
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    sorted.sort((a, b) => (a.y - b.y) || (a.x - b.x));
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        if (ox <= 0) continue;
        const oy = Math.min(a.y + a.height + gapY, b.y + b.height + gapY) - Math.max(a.y, b.y);
        if (oy > 0) {
          b.y = a.y + a.height + gapY;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
}

export class SynapseStore {
  constructor(dataDir, options = {}) {
    this.dataDir = dataDir;
    this.locale = options.locale || (String(process.env.STUDY_SYNAPSE_LOCALE || '').toLowerCase().startsWith('zh') ? 'zh' : 'en');
    this.defaultExportDir = options.defaultExportDir || null;
    this.mapsDir = path.join(dataDir, 'maps');
    this.trashDir = path.join(dataDir, 'trash');
    this.backupsDir = path.join(dataDir, 'backups');
    this.stateFile = path.join(dataDir, 'state.json');
    fs.mkdirSync(this.mapsDir, { recursive: true });
    fs.mkdirSync(this.trashDir, { recursive: true });
    fs.mkdirSync(this.backupsDir, { recursive: true });
    this._ensureSeeded();
  }

  _labels() {
    return this.locale === 'zh' ? LABELS_ZH : LABELS_EN;
  }

  _readState() {
    if (!fs.existsSync(this.stateFile)) {
      return { activeMapId: null };
    }
    try {
      return JSON.parse(fs.readFileSync(this.stateFile, 'utf8'));
    } catch {
      return { activeMapId: null };
    }
  }

  _writeState(state) {
    atomicWriteJson(this.stateFile, state);
  }

  _mapFile(mapId) {
    const safeId = String(mapId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    return path.join(this.mapsDir, `${safeId}.json`);
  }

  _normalizeMap(raw) {
    if (!raw || typeof raw !== 'object' || !raw.id) return null;
    raw.schemaVersion = SCHEMA_VERSION;
    if (!Array.isArray(raw.nodes)) raw.nodes = [];
    if (!Array.isArray(raw.deletedNodes)) raw.deletedNodes = [];
    for (const n of raw.nodes) {
      if (typeof n.notes !== 'string') n.notes = '';
      if (!Array.isArray(n.notesHistory)) n.notesHistory = [];
    }
    return raw;
  }

  _readMapSafe(filePath) {
    if (!fs.existsSync(filePath)) return null;
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return this._normalizeMap(raw);
    } catch {
      return null;
    }
  }

  _writeBackupSnapshot(map, reason = 'edit') {
    if (!map || !map.id) return;
    const safeId = String(map.id).replace(/[^a-zA-Z0-9_-]/g, '');
    const bakPath = path.join(this.backupsDir, `${safeId}.${Date.now()}.${reason}.bak.json`);
    atomicWriteJson(bakPath, map);

    // Prune older automatic .bak.json files for this map beyond latest 15
    try {
      const prefix = `${safeId}.`;
      const bakFiles = fs
        .readdirSync(this.backupsDir)
        .filter((f) => f.startsWith(prefix) && f.endsWith('.bak.json'))
        .map((f) => ({
          fullPath: path.join(this.backupsDir, f),
          mtimeMs: fs.statSync(path.join(this.backupsDir, f)).mtimeMs,
        }))
        .sort((a, b) => b.mtimeMs - a.mtimeMs);
      for (const old of bakFiles.slice(15)) {
        fs.unlinkSync(old.fullPath);
      }
    } catch {
      // Ignore cleanup race
    }
  }

  scanMaps() {
    const state = this._readState();
    const files = fs.readdirSync(this.mapsDir).filter((f) => f.endsWith('.json'));
    const maps = [];
    const corruptMapFiles = [];

    for (const file of files) {
      const fullPath = path.join(this.mapsDir, file);
      const raw = this._readMapSafe(fullPath);
      if (!raw) {
        corruptMapFiles.push(file);
        continue;
      }
      const counts = { total: 0, mastered: 0, review: 0 };
      for (const n of raw.nodes) {
        counts.total += 1;
        if (n.status === 'mastered') counts.mastered += 1;
        if (n.status === 'review') counts.review += 1;
      }
      maps.push({
        id: raw.id,
        title: raw.title,
        updatedAt: raw.updatedAt,
        createdAt: raw.createdAt,
        nodeCount: counts.total,
        masteredCount: counts.mastered,
        reviewCount: counts.review,
        isActive: raw.id === state.activeMapId,
      });
    }
    maps.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    return { maps, corruptMapFiles };
  }

  listMaps() {
    return this.scanMaps().maps;
  }

  _ensureSeeded() {
    const { maps } = this.scanMaps();
    if (maps.length > 0) {
      const state = this._readState();
      if (!state.activeMapId || !maps.some((m) => m.id === state.activeMapId)) {
        this._writeState({ activeMapId: maps[0].id });
      }
      return;
    }

    const now = new Date().toISOString();
    const mapId = 'map_welcome';
    const rootId = 'n_root';
    const step2Id = 'n_step2';
    const branchId = 'n_branch1';
    const codeId = 'n_code1';

    const zh = this.locale === 'zh';
    const seedMap = {
      schemaVersion: SCHEMA_VERSION,
      id: mapId,
      title: zh ? '示例 · Study Synapse 分支学习流' : 'Welcome · Study Synapse',
      createdAt: now,
      updatedAt: now,
      activeNodeId: step2Id,
      trunkNodeId: step2Id,
      viewport: { panX: 40, panY: 56, zoom: 0.9 },
      deletedNodes: [],
      nodes: [
        {
          id: rootId,
          parentId: null,
          title: zh ? '1. 按节推进主干课题' : '1. Progress One Trunk Step at a Time',
          kind: 'trunk',
          status: 'mastered',
          question: '',
          summary: zh
            ? '主干节点沿左侧纵向生长；学完验收一节再长下一张卡，不提前堆空卡片。'
            : 'Trunk nodes grow vertically along the main spine as you complete and verify each section.',
          notes: zh
            ? '## 核心原理\n- 主线保持干净线性，双击任意卡片阅读完整讲义。\n- 支持外链点击跳转，如 [JSON Canvas 规范](https://jsoncanvas.org/)。'
            : '## Core idea\n- Keep your main study thread linear and clean; double-click any card to read full lecture notes.\n- Links like [JSON Canvas Spec](https://jsoncanvas.org/) open outside the sandbox.',
          notesHistory: [],
          takeaway: zh ? '主线纵向稳步推进，验收一节沉淀一节。' : 'Keep your main syllabus clean and progressive on the left spine.',
          codeRef: '',
          branchConversationId: '',
          x: 70,
          y: 60,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: step2Id,
          parentId: rootId,
          title: zh ? '2. 旁支追问不跑偏主线' : '2. Fork Side Questions Cleanly',
          kind: 'trunk',
          status: 'learning',
          question: '',
          summary: zh
            ? '点卡片上的「+ 分支追问」向右拉出旁支，答完自动写回讲义，点「回主干」秒回主线。'
            : 'Click "+ Fork" on any card to ask a tangent question on a side branch without derailing your main thread.',
          notes: zh
            ? '## 核心原理\n旁支卡挂在对应主干节右侧，既保留上下文又不冲乱主线进度。'
            : '## Core idea\nSide branches attach to the right of their parent concept so context stays organized.',
          notesHistory: [],
          takeaway: zh ? '定点挂载胶囊追问，问完一键回主干。' : 'Pin any card context to your chat input and jump back anytime.',
          codeRef: '',
          branchConversationId: '',
          x: 70,
          y: 350,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: branchId,
          parentId: step2Id,
          title: zh ? '为什么旁支不会冲乱上下文？' : 'How does branching keep context clean?',
          kind: 'question',
          status: 'review',
          question: zh ? '追问细节时怎么避免主对话歪楼？' : 'Can I explore a side concept without losing my place?',
          summary: zh
            ? '当前会话定点胶囊可精确锚定父节点，也支持拉起独立后台子会话深挖。'
            : 'Ask in the current chat with a pinned node context, or spawn an isolated background thread.',
          notes: zh
            ? '## 对比与权衡\n| 模式 | 适用场景 |\n| --- | --- |\n| 当前会话定点 | 2~3 句能答清的小卡点 |\n| 独立子会话 | 需要长篇推导的深水区 |'
            : '## Comparison & trade-offs\n| Mode | Best for |\n| --- | --- |\n| Ask in Chat | Quick clarifications |\n| New Thread | Deep multi-turn tangents |',
          notesHistory: [],
          takeaway: zh ? '小追问定点答，大深挖开子会话。' : 'Pin quick questions inline; isolate deep dives in background threads.',
          codeRef: '',
          branchConversationId: '',
          x: 418,
          y: 280,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: codeId,
          parentId: step2Id,
          title: zh ? '关联代码文件防线' : 'Inspect Code Guardrails',
          kind: 'code',
          status: 'todo',
          question: '',
          summary: zh
            ? '在代码节点记录工作区文件路径，可在侧栏直接打开对应源码。'
            : 'Attach workspace file references to code nodes to jump straight to implementation files.',
          notes: '',
          notesHistory: [],
          takeaway: zh ? '概念与真实代码文件双向锚定。' : 'Link concepts directly to real workspace files.',
          codeRef: '',
          branchConversationId: '',
          x: 418,
          y: 590,
          createdAt: now,
          updatedAt: now,
        },
      ],
    };

    this._computeAutoLayout(seedMap);
    atomicWriteJson(this._mapFile(mapId), seedMap);
    this._writeState({ activeMapId: mapId });
  }

  getMap(mapId) {
    if (mapId) {
      return this._readMapSafe(this._mapFile(mapId));
    }
    const state = this._readState();
    if (state.activeMapId) {
      const active = this._readMapSafe(this._mapFile(state.activeMapId));
      if (active) return active;
    }
    const list = this.listMaps();
    if (list.length > 0) {
      const fallbackId = list[0].id;
      this._writeState({ activeMapId: fallbackId });
      return this._readMapSafe(this._mapFile(fallbackId));
    }
    this._ensureSeeded();
    const seededState = this._readState();
    return seededState.activeMapId ? this._readMapSafe(this._mapFile(seededState.activeMapId)) : null;
  }

  saveMap(map) {
    map.schemaVersion = SCHEMA_VERSION;
    map.updatedAt = new Date().toISOString();
    atomicWriteJson(this._mapFile(map.id), map);
    return map;
  }

  findMapByTitle(rawTitle) {
    const query = String(rawTitle || '').trim().toLowerCase();
    if (!query) return { match: null, ambiguous: [] };
    const maps = this.listMaps();
    const exact = maps.find((m) => String(m.title || '').trim().toLowerCase() === query);
    if (exact) return { match: exact, ambiguous: [] };

    const partial = maps.filter((m) => {
      const t = String(m.title || '').trim().toLowerCase();
      return t.includes(query) || (query.length >= 4 && query.includes(t));
    });
    if (partial.length === 1) return { match: partial[0], ambiguous: [] };
    return { match: null, ambiguous: partial };
  }

  createMap({ title, initialNodes = [] }) {
    const now = new Date().toISOString();
    const mapId = shortId('map');
    const map = {
      schemaVersion: SCHEMA_VERSION,
      id: mapId,
      title: String(title || (this.locale === 'zh' ? '新建学习地图' : 'New Study Map')).trim(),
      createdAt: now,
      updatedAt: now,
      activeNodeId: null,
      trunkNodeId: null,
      viewport: { panX: 50, panY: 56, zoom: 0.92 },
      deletedNodes: [],
      nodes: [],
    };

    let prevTrunkId = null;
    for (const item of initialNodes) {
      const id = item.id || shortId('n');
      const kind = NODE_KINDS.includes(item.kind) ? item.kind : 'trunk';
      const status = NODE_STATUSES.includes(item.status) ? item.status : 'todo';
      const parentId = item.parentId !== undefined ? item.parentId : prevTrunkId;
      const node = {
        id,
        parentId: parentId || null,
        title: String(item.title || 'Untitled Node').trim(),
        kind,
        status,
        question: String(item.question || ''),
        summary: String(item.summary || ''),
        notes: String(item.notes || ''),
        notesHistory: [],
        takeaway: String(item.takeaway || ''),
        codeRef: String(item.codeRef || ''),
        branchConversationId: String(item.branchConversationId || ''),
        x: typeof item.x === 'number' ? item.x : 0,
        y: typeof item.y === 'number' ? item.y : 0,
        createdAt: now,
        updatedAt: now,
      };
      map.nodes.push(node);
      if (isSpineNode(node)) {
        prevTrunkId = id;
        if (!map.trunkNodeId || status === 'learning') {
          map.trunkNodeId = id;
        }
      }
    }

    if (map.nodes.length === 0) {
      const rootId = shortId('n');
      map.nodes.push({
        id: rootId,
        parentId: null,
        title: map.title,
        kind: 'trunk',
        status: 'learning',
        question: '',
        summary:
          this.locale === 'zh'
            ? '当前主干起点。学完验收后向下新增下一节，或向右拉出旁支追问。'
            : 'Main trunk starting point. Progress downward section by section or fork side questions to the right.',
        notes: '',
        notesHistory: [],
        takeaway: '',
        codeRef: '',
        branchConversationId: '',
        x: 70,
        y: 64,
        createdAt: now,
        updatedAt: now,
      });
      map.activeNodeId = rootId;
      map.trunkNodeId = rootId;
    } else {
      this._computeAutoLayout(map);
      map.activeNodeId = map.trunkNodeId || map.nodes[0].id;
    }

    this.saveMap(map);
    this._writeState({ activeMapId: map.id });
    return map;
  }

  switchMap(mapId) {
    const map = this.getMap(mapId);
    if (!map) throw new Error(`Map not found: ${mapId}`);
    this._writeState({ activeMapId: map.id });
    return map;
  }

  deleteMap(mapId) {
    const safeId = String(mapId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const file = this._mapFile(safeId);
    const existing = this._readMapSafe(file);
    if (existing) {
      this._writeBackupSnapshot(existing, 'delmap');
    }
    if (fs.existsSync(file)) {
      fs.mkdirSync(this.trashDir, { recursive: true });
      const trashFile = path.join(this.trashDir, `${safeId}.${Date.now()}.deleted.json`);
      fs.renameSync(file, trashFile);
    }
    const state = this._readState();
    const remaining = this.listMaps();
    if (remaining.length === 0) {
      this._ensureSeeded();
      return this.getMap();
    }
    if (state.activeMapId === safeId || !this._readMapSafe(this._mapFile(state.activeMapId))) {
      this._writeState({ activeMapId: remaining[0].id });
      return this.getMap(remaining[0].id);
    }
    return this.getMap(state.activeMapId);
  }

  getTrashCount() {
    if (!fs.existsSync(this.trashDir)) return 0;
    return fs.readdirSync(this.trashDir).filter((f) => f.endsWith('.deleted.json')).length;
  }

  restoreLatestTrash() {
    if (!fs.existsSync(this.trashDir)) return this.getMap();
    const files = fs
      .readdirSync(this.trashDir)
      .filter((f) => f.endsWith('.deleted.json'))
      .map((f) => ({
        name: f,
        fullPath: path.join(this.trashDir, f),
        mtimeMs: fs.statSync(path.join(this.trashDir, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtimeMs - a.mtimeMs);
    if (files.length === 0) return this.getMap();
    const latest = files[0];
    const restored = this._normalizeMap(JSON.parse(fs.readFileSync(latest.fullPath, 'utf8')));
    let targetId = String(restored.id || shortId('map')).replace(/[^a-zA-Z0-9_-]/g, '');
    if (fs.existsSync(this._mapFile(targetId))) {
      targetId = shortId('map');
      restored.id = targetId;
    }
    atomicWriteJson(this._mapFile(targetId), restored);
    fs.unlinkSync(latest.fullPath);
    this._writeState({ activeMapId: targetId });
    return this.getMap(targetId);
  }

  _nodeHeight(node, measuredHeights = null) {
    const measured = measuredHeights && node?.id ? Number(measuredHeights[node.id]) : NaN;
    if (Number.isFinite(measured) && measured >= 110) {
      return Math.ceil(measured);
    }
    return estimateCardHeight(node);
  }

  _resolveNonOverlappingY(existingNodes, anchorX, startY, newHeight, gapY = GAP_Y) {
    let candidateY = Math.max(36, Math.round(startY));
    for (let guard = 0; guard < 250; guard++) {
      const blocker = existingNodes.find((n) => {
        const ox = Math.min(anchorX + CARD_W + 20, n.x + CARD_W + 20) - Math.max(anchorX, n.x);
        if (ox <= 0) return false;
        const nH = estimateCardHeight(n);
        const oy = Math.min(candidateY + newHeight + gapY, n.y + nH + gapY) - Math.max(candidateY, n.y);
        return oy > 0;
      });
      if (!blocker) break;
      candidateY = Math.round(blocker.y + estimateCardHeight(blocker) + gapY);
    }
    return candidateY;
  }

  _computeNewNodeCoords(map, kind, parentId, draftNode) {
    const isSpine = kind === 'trunk' || kind === 'summary';
    const parent = map.nodes.find((n) => n.id === parentId) || null;
    const newH = estimateCardHeight(draftNode);

    if (isSpine) {
      const spineNodes = map.nodes.filter(isSpineNode);
      if (!parent && spineNodes.length === 0) {
        return { x: 70, y: 64 };
      }
      const baseX = parent ? parent.x : (spineNodes[0]?.x ?? 70);
      const maxSpineBottom = spineNodes.reduce(
        (acc, n) => Math.max(acc, n.y + estimateCardHeight(n)),
        parent ? parent.y + estimateCardHeight(parent) : 64
      );
      const y = this._resolveNonOverlappingY(map.nodes, baseX, maxSpineBottom + SPINE_GAP_Y, newH, SPINE_GAP_Y);
      return { x: baseX, y };
    }

    const anchorX = (parent ? parent.x : 70) + COL_STEP;
    const baseY = parent ? parent.y : 64;
    const siblings = map.nodes.filter((n) => n.parentId === parentId && !isSpineNode(n));
    const initialY =
      siblings.length === 0
        ? baseY
        : Math.max(...siblings.map((s) => s.y + estimateCardHeight(s))) + GAP_Y;
    const y = this._resolveNonOverlappingY(map.nodes, anchorX, initialY, newH, GAP_Y);
    return { x: anchorX, y };
  }

  _wouldCreateCycle(nodes, nodeId, candidateParentId) {
    if (!candidateParentId) return false;
    if (candidateParentId === nodeId) return true;
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const seen = new Set([nodeId]);
    let curId = candidateParentId;
    while (curId) {
      if (seen.has(curId)) return true;
      seen.add(curId);
      curId = byId.get(curId)?.parentId || null;
    }
    return false;
  }

  upsertNode(mapId, payload) {
    const map = this.getMap(mapId);
    if (!map) throw new Error(mapId ? `Map not found: ${mapId}` : 'No active study map found.');
    const now = new Date().toISOString();

    const requestedNodeId = payload.nodeId !== undefined && payload.nodeId !== null ? String(payload.nodeId).trim() : '';
    let node = null;
    if (requestedNodeId) {
      node = map.nodes.find((n) => n.id === requestedNodeId) || null;
      if (!node) {
        throw new Error(
          `Node "${requestedNodeId}" not found in map "${map.id}". Omit nodeId to create a new node, or pass a valid nodeId from open_synapse.`
        );
      }
    }

    if (payload.parentId !== undefined && payload.parentId !== null && String(payload.parentId).trim() !== '') {
      const pid = String(payload.parentId).trim();
      if (!map.nodes.some((n) => n.id === pid)) {
        throw new Error(`Parent node "${pid}" not found in map "${map.id}".`);
      }
      if (node && this._wouldCreateCycle(map.nodes, node.id, pid)) {
        throw new Error(`Cannot set parentId "${pid}" on node "${node.id}": cycle detected.`);
      }
    }

    if (node) {
      if (payload.title !== undefined) node.title = String(payload.title).trim() || node.title;
      if (payload.kind && NODE_KINDS.includes(payload.kind)) node.kind = payload.kind;
      if (payload.status && NODE_STATUSES.includes(payload.status)) node.status = payload.status;
      if (payload.parentId !== undefined) {
        const pid = payload.parentId ? String(payload.parentId).trim() : null;
        node.parentId = pid || null;
      }
      if (payload.question !== undefined) node.question = String(payload.question);
      if (payload.summary !== undefined) node.summary = String(payload.summary);
      if (payload.notes !== undefined) {
        const incoming = String(payload.notes);
        const nextNotes =
          payload.notesMode === 'append' && String(node.notes || '').trim()
            ? `${node.notes.replace(/\s+$/, '')}\n\n${incoming}`
            : incoming;
        if (String(node.notes || '').trim() && String(node.notes).trim() !== nextNotes.trim()) {
          this._writeBackupSnapshot(map, 'notes');
          if (!Array.isArray(node.notesHistory)) node.notesHistory = [];
          node.notesHistory.push({
            notes: node.notes,
            takeaway: node.takeaway || '',
            summary: node.summary || '',
            savedAt: now,
          });
          if (node.notesHistory.length > 5) {
            node.notesHistory = node.notesHistory.slice(-5);
          }
        }
        node.notes = nextNotes;
      }
      if (payload.takeaway !== undefined) node.takeaway = String(payload.takeaway);
      if (payload.codeRef !== undefined) node.codeRef = String(payload.codeRef);
      if (payload.branchConversationId !== undefined) node.branchConversationId = String(payload.branchConversationId);
      if (typeof payload.x === 'number') node.x = payload.x;
      if (typeof payload.y === 'number') node.y = payload.y;
      node.updatedAt = now;
    } else {
      const kind = NODE_KINDS.includes(payload.kind) ? payload.kind : 'branch';
      const status = NODE_STATUSES.includes(payload.status) ? payload.status : (kind === 'trunk' ? 'learning' : 'todo');
      let parentId = payload.parentId;
      if (parentId === undefined) {
        if (kind === 'trunk' || kind === 'summary') {
          const spine = map.nodes.filter(isSpineNode);
          parentId = spine.length > 0 ? spine[spine.length - 1].id : null;
        } else {
          parentId = map.activeNodeId || map.trunkNodeId || map.nodes[0]?.id || null;
        }
      }
      const draftNode = {
        id: shortId('n'),
        parentId: parentId ? String(parentId).trim() : null,
        title: String(payload.title || 'New Study Node').trim(),
        kind,
        status,
        question: String(payload.question || ''),
        summary: String(payload.summary || ''),
        notes: String(payload.notes || ''),
        notesHistory: [],
        takeaway: String(payload.takeaway || ''),
        codeRef: String(payload.codeRef || ''),
        branchConversationId: String(payload.branchConversationId || ''),
        x: 0,
        y: 0,
        createdAt: now,
        updatedAt: now,
      };
      const coords =
        typeof payload.x === 'number' && typeof payload.y === 'number'
          ? { x: payload.x, y: payload.y }
          : this._computeNewNodeCoords(map, kind, draftNode.parentId, draftNode);
      draftNode.x = coords.x;
      draftNode.y = coords.y;
      node = draftNode;
      map.nodes.push(node);
    }

    if (payload.setActive !== false) {
      map.activeNodeId = node.id;
    }
    if (isSpineNode(node) && (node.status === 'learning' || payload.setTrunk)) {
      map.trunkNodeId = node.id;
    }

    this.saveMap(map);
    return { map, node };
  }

  deleteNode(mapId, nodeId) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('Map not found');
    const target = map.nodes.find((n) => n.id === nodeId);
    if (!target) throw new Error(`Node not found: ${nodeId}`);

    this._writeBackupSnapshot(map, 'delnode');

    const originalChildrenIds = [];
    for (const n of map.nodes) {
      if (n.parentId === nodeId) {
        originalChildrenIds.push(n.id);
        n.parentId = target.parentId || null;
      }
    }

    if (!Array.isArray(map.deletedNodes)) map.deletedNodes = [];
    map.deletedNodes.push({
      ...target,
      originalChildrenIds,
      deletedAt: new Date().toISOString(),
    });
    if (map.deletedNodes.length > 30) {
      map.deletedNodes = map.deletedNodes.slice(-30);
    }

    map.nodes = map.nodes.filter((n) => n.id !== nodeId);
    if (map.activeNodeId === nodeId) {
      map.activeNodeId =
        map.trunkNodeId && map.nodes.some((n) => n.id === map.trunkNodeId)
          ? map.trunkNodeId
          : (map.nodes[0]?.id || null);
    }
    if (map.trunkNodeId === nodeId) {
      const spine = map.nodes.filter(isSpineNode);
      map.trunkNodeId = spine[spine.length - 1]?.id || map.nodes[0]?.id || null;
    }
    return this.saveMap(map);
  }

  restoreDeletedNode(mapId, targetNodeId = null) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('Map not found');
    if (!Array.isArray(map.deletedNodes) || map.deletedNodes.length === 0) {
      throw new Error('No deleted nodes available to restore.');
    }

    let idx = map.deletedNodes.length - 1;
    if (targetNodeId) {
      idx = map.deletedNodes.findIndex((n) => n.id === targetNodeId);
      if (idx < 0) throw new Error(`Deleted node not found: ${targetNodeId}`);
    }
    const [removed] = map.deletedNodes.splice(idx, 1);
    const { originalChildrenIds = [], deletedAt, ...restoredNode } = removed;

    if (restoredNode.parentId && !map.nodes.some((n) => n.id === restoredNode.parentId)) {
      restoredNode.parentId = map.trunkNodeId || map.nodes[0]?.id || null;
    }
    if (map.nodes.some((n) => n.id === restoredNode.id)) {
      restoredNode.id = shortId('n');
    }
    restoredNode.y = this._resolveNonOverlappingY(
      map.nodes,
      restoredNode.x ?? 70,
      restoredNode.y ?? 64,
      estimateCardHeight(restoredNode),
      GAP_Y
    );
    restoredNode.updatedAt = new Date().toISOString();
    map.nodes.push(restoredNode);

    for (const cid of originalChildrenIds) {
      const child = map.nodes.find((n) => n.id === cid);
      if (child && child.id !== restoredNode.id && !this._wouldCreateCycle(map.nodes, child.id, restoredNode.id)) {
        child.parentId = restoredNode.id;
      }
    }
    map.activeNodeId = restoredNode.id;
    this.saveMap(map);
    return { map, restoredNode };
  }

  setFocusNode(mapId, nodeId, markAsTrunk = false) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('Map not found');
    const node = map.nodes.find((n) => n.id === nodeId);
    if (node) {
      map.activeNodeId = node.id;
      if (markAsTrunk || node.kind === 'trunk') {
        map.trunkNodeId = node.id;
      }
      this.saveMap(map);
    }
    return map;
  }

  savePositions(mapId, { positions = [], viewport }) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('Map not found');
    const byId = new Map(map.nodes.map((n) => [n.id, n]));
    for (const pos of positions) {
      const n = byId.get(pos.id);
      if (n && typeof pos.x === 'number' && typeof pos.y === 'number') {
        n.x = Math.round(pos.x);
        n.y = Math.round(pos.y);
      }
    }
    if (viewport && typeof viewport.panX === 'number' && typeof viewport.panY === 'number' && typeof viewport.zoom === 'number') {
      map.viewport = {
        panX: Math.round(viewport.panX),
        panY: Math.round(viewport.panY),
        zoom: Number(viewport.zoom.toFixed(3)),
      };
    }
    return this.saveMap(map);
  }

  _computeAutoLayout(map, measuredHeights = null) {
    const childrenByParent = new Map();
    const nodeById = new Map(map.nodes.map((n) => [n.id, n]));
    for (const n of map.nodes) {
      const pid = n.parentId && nodeById.has(n.parentId) ? n.parentId : '__root__';
      if (!childrenByParent.has(pid)) childrenByParent.set(pid, []);
      childrenByParent.get(pid).push(n);
    }

    const layoutBranchSubtree = (branchNode, depth, startY) => {
      const x = 70 + depth * COL_STEP;
      const selfH = this._nodeHeight(branchNode, measuredHeights);
      const kids = childrenByParent.get(branchNode.id) || [];
      if (kids.length === 0) {
        branchNode.x = x;
        branchNode.y = Math.round(startY);
        return branchNode.y + selfH + GAP_Y;
      }
      let curY = startY;
      for (const k of kids) {
        curY = layoutBranchSubtree(k, depth + 1, curY);
      }
      const firstY = kids[0].y;
      const lastKid = kids[kids.length - 1];
      const lastBottom = lastKid.y + this._nodeHeight(lastKid, measuredHeights);
      branchNode.x = x;
      branchNode.y = Math.max(Math.round(startY), Math.round((firstY + lastBottom - selfH) / 2));
      return Math.max(curY, branchNode.y + selfH + GAP_Y);
    };

    let currentSpineY = 64;
    const roots = childrenByParent.get('__root__') || [];
    const visited = new Set();

    const walkSpine = (node) => {
      if (visited.has(node.id)) return;
      visited.add(node.id);
      const selfH = this._nodeHeight(node, measuredHeights);
      node.x = 70;
      node.y = Math.round(currentSpineY);

      const allKids = childrenByParent.get(node.id) || [];
      const sideKids = allKids.filter((k) => !isSpineNode(k));
      const nextSpineKids = allKids.filter(isSpineNode);

      let sideCursorY = Math.max(48, currentSpineY);
      for (const sk of sideKids) {
        const markSub = (sub) => {
          visited.add(sub.id);
          for (const c of childrenByParent.get(sub.id) || []) markSub(c);
        };
        markSub(sk);
        sideCursorY = layoutBranchSubtree(sk, 1, sideCursorY);
      }

      const branchBlockBottom = sideKids.length > 0 ? sideCursorY - GAP_Y : node.y + selfH;
      currentSpineY = Math.max(node.y + selfH + SPINE_GAP_Y, branchBlockBottom + SPINE_GAP_Y);
      for (const nk of nextSpineKids) {
        walkSpine(nk);
      }
    };

    for (const r of roots) {
      walkSpine(r);
    }
    for (const leftover of map.nodes) {
      if (!visited.has(leftover.id)) {
        const h = this._nodeHeight(leftover, measuredHeights);
        leftover.x = 70;
        leftover.y = Math.round(currentSpineY);
        currentSpineY += h + SPINE_GAP_Y;
      }
    }

    // Final guarantee: sweep all placed cards so zero AABB overlaps remain
    const rects = map.nodes.map((n) => ({
      ref: n,
      x: n.x,
      y: n.y,
      width: CARD_W,
      height: this._nodeHeight(n, measuredHeights),
    }));
    deoverlapRectsInColumns(rects, GAP_Y);
    for (const r of rects) {
      r.ref.x = Math.round(r.x);
      r.ref.y = Math.round(r.y);
    }

    map.viewport = { panX: 45, panY: 56, zoom: 0.9 };
  }

  autoLayout(mapId, measuredHeights = null) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('Map not found');
    this._computeAutoLayout(map, measuredHeights);
    return this.saveMap(map);
  }

  readNodes(mapId, { nodeId, query, includeAllNotes = false } = {}) {
    const map = this.getMap(mapId);
    if (!map) throw new Error(mapId ? `Map not found: ${mapId}` : 'No active study map found.');
    const L = this._labels();

    let matched = [];
    if (nodeId) {
      const target = map.nodes.find((n) => n.id === nodeId);
      if (!target) {
        throw new Error(`Node "${nodeId}" not found in map "${map.id}".`);
      }
      matched = [target];
    } else if (query && String(query).trim()) {
      const q = String(query).trim().toLowerCase();
      matched = map.nodes.filter((n) =>
        [n.title, n.takeaway, n.summary, n.question, n.notes, n.codeRef].some((field) =>
          String(field || '').toLowerCase().includes(q)
        )
      );
    } else if (includeAllNotes) {
      matched = [...map.nodes];
    } else {
      const focus =
        map.nodes.find((n) => n.id === map.activeNodeId) ||
        map.nodes.find((n) => n.id === map.trunkNodeId) ||
        map.nodes[0];
      if (focus) matched = [focus];
    }

    const blocks = [
      `Study Map: "${map.title}" (mapId: ${map.id}, matched ${matched.length}/${map.nodes.length} nodes)`,
    ];
    for (const n of matched) {
      const children = map.nodes.filter((c) => c.parentId === n.id);
      blocks.push(`\n### [${n.id}] ${n.title}`);
      blocks.push(`- Kind: ${L.kind[n.kind] || n.kind} | Status: ${L.status[n.status] || n.status} | Parent: ${n.parentId || 'root'}`);
      if (n.question) blocks.push(`- Question: ${n.question}`);
      if (n.takeaway) blocks.push(`- Takeaway: ${n.takeaway}`);
      if (n.summary) blocks.push(`- Summary: ${n.summary}`);
      if (n.codeRef) blocks.push(`- CodeRef: ${n.codeRef}`);
      if (children.length > 0) {
        blocks.push(`- Children (${children.length}): ${children.map((c) => `[${c.id}] ${c.title}`).join(', ')}`);
      }
      blocks.push(n.notes && n.notes.trim() ? `\n${n.notes.trim()}` : '\n(No lecture notes yet)');
    }
    return {
      mapId: map.id,
      mapTitle: map.title,
      matchedNodes: matched,
      text: blocks.join('\n'),
    };
  }

  getPayload(mapId) {
    const activeMap = this.getMap(mapId);
    const { maps: mapsList, corruptMapFiles } = this.scanMaps();
    const trashCount = this.getTrashCount();
    const deletedNodeCount = activeMap?.deletedNodes?.length || 0;
    return { activeMap, mapsList, trashCount, deletedNodeCount, corruptMapFiles };
  }

  formatMapSummaryText(map, corruptMapFiles = []) {
    if (!map) return 'No active study map.';
    const L = this._labels();
    const activeNode = map.nodes.find((n) => n.id === map.activeNodeId);
    const trunkNode = map.nodes.find((n) => n.id === map.trunkNodeId);
    const lines = [
      `Study Map: "${map.title}" (ID: ${map.id}, ${map.nodes.length} nodes)`,
      `Active Node: ${activeNode ? `${activeNode.title} [${L.status[activeNode.status] || activeNode.status}] (${activeNode.id})` : 'None'}`,
      `Trunk Anchor: ${trunkNode ? `${trunkNode.title} (${trunkNode.id})` : 'None'}`,
      'Nodes (call read_study_node to read full lecture notes before editing):',
    ];
    for (const n of map.nodes) {
      const prefix = isSpineNode(n) ? `● ${L.kind.trunk}` : `↳ ${L.kind[n.kind] || L.kind.branch}`;
      const missing =
        n.status !== 'todo' && !String(n.notes || '').trim()
          ? (this.locale === 'zh' ? ' [⚠️ 讲义缺失]' : ' [notes missing]')
          : '';
      lines.push(
        `- ${prefix} [${n.id}] (parent:${n.parentId || 'root'}) ${L.status[n.status] || ''} ${n.title}${
          n.takeaway ? ` — Takeaway: ${n.takeaway}` : ''
        }${missing}`
      );
    }
    if (corruptMapFiles.length > 0) {
      lines.push(`⚠️ Corrupt map files skipped (untouched on disk): ${corruptMapFiles.join(', ')}`);
    }
    return lines.join('\n');
  }

  exportObsidianCanvas(mapId, customOutputPath, options = {}) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('Map not found');

    if (customOutputPath !== undefined && customOutputPath !== null && String(customOutputPath).trim() !== '') {
      if (path.extname(String(customOutputPath).trim()).toLowerCase() !== '.canvas') {
        throw new Error('Invalid outputPath: exported Obsidian Canvas file must end with ".canvas".');
      }
    }

    const defaultFilename =
      this.locale === 'zh' ? sanitizeVaultCanvasName(map.title) : sanitizeCanvasFilename(map.title);
    const outPath = customOutputPath
      ? path.resolve(customOutputPath)
      : path.join(resolveDefaultExportDir(this.dataDir, this.defaultExportDir), defaultFilename);

    const overwrite = Boolean(options?.overwrite);
    if (fs.existsSync(outPath) && !overwrite) {
      throw new Error(`Canvas file already exists at "${outPath}". Pass overwrite: true or specify a new .canvas outputPath.`);
    }

    const L = this._labels();
    const statusColorMap = {
      mastered: '4',
      review: '3',
      learning: '5',
    };
    const kindFallbackColor = {
      question: '6',
      branch: '6',
      code: '2',
      summary: '4',
    };

    // Build Canvas node items with realistic full-note dimensions first
    const itemById = new Map();
    const childrenByParent = new Map();
    const nodeById = new Map(map.nodes.map((n) => [n.id, n]));

    for (const n of map.nodes) {
      const mdLines = [
        `### ${n.title}`,
        `**Type**: ${L.kind[n.kind] || n.kind} | **Status**: ${L.status[n.status] || n.status}`,
      ];
      if (n.question) mdLines.push(`\n> **Q**: ${n.question}`);
      if (n.takeaway) mdLines.push(`\n**Takeaway**: ${n.takeaway}`);
      if (n.summary) mdLines.push(`\n${n.summary}`);
      if (n.notes && n.notes.trim()) mdLines.push(`\n---\n${n.notes.trim()}`);
      if (n.codeRef) mdLines.push(`\n\`Code: ${n.codeRef}\``);

      const text = mdLines.join('\n');
      const hasNotes = Boolean(n.notes && n.notes.trim());
      const { width, height } = estimateCanvasCardSize(text, hasNotes);
      const color = statusColorMap[n.status] || kindFallbackColor[n.kind] || undefined;

      const item = {
        id: n.id,
        type: 'text',
        x: 0,
        y: 0,
        width,
        height,
        text,
      };
      if (color) item.color = color;
      itemById.set(n.id, item);

      const pid = n.parentId && nodeById.has(n.parentId) ? n.parentId : '__root__';
      if (!childrenByParent.has(pid)) childrenByParent.set(pid, []);
      childrenByParent.get(pid).push(n);
    }

    // Tree layout tailored to exported .canvas card widths & full heights
    const CANVAS_COL_STEP = 500;
    const CANVAS_GAP_Y = 44;
    const layoutCanvasBranch = (branchNode, depth, startY) => {
      const item = itemById.get(branchNode.id);
      const x = 80 + depth * CANVAS_COL_STEP;
      const kids = childrenByParent.get(branchNode.id) || [];
      if (kids.length === 0) {
        item.x = x;
        item.y = Math.round(startY);
        return item.y + item.height + CANVAS_GAP_Y;
      }
      let curY = startY;
      for (const k of kids) {
        curY = layoutCanvasBranch(k, depth + 1, curY);
      }
      const firstItem = itemById.get(kids[0].id);
      const lastItem = itemById.get(kids[kids.length - 1].id);
      item.x = x;
      item.y = Math.max(
        Math.round(startY),
        Math.round((firstItem.y + lastItem.y + lastItem.height - item.height) / 2)
      );
      return Math.max(curY, item.y + item.height + CANVAS_GAP_Y);
    };

    let spineY = 80;
    const visited = new Set();
    const walkCanvasSpine = (node) => {
      if (visited.has(node.id)) return;
      visited.add(node.id);
      const item = itemById.get(node.id);
      item.x = 80;
      item.y = Math.round(spineY);

      const allKids = childrenByParent.get(node.id) || [];
      const sideKids = allKids.filter((k) => !isSpineNode(k));
      const nextSpineKids = allKids.filter(isSpineNode);

      let sideCursorY = spineY;
      for (const sk of sideKids) {
        const markSub = (sub) => {
          visited.add(sub.id);
          for (const c of childrenByParent.get(sub.id) || []) markSub(c);
        };
        markSub(sk);
        sideCursorY = layoutCanvasBranch(sk, 1, sideCursorY);
      }

      const branchBottom = sideKids.length > 0 ? sideCursorY - CANVAS_GAP_Y : item.y + item.height;
      spineY = Math.max(item.y + item.height + CANVAS_GAP_Y, branchBottom + CANVAS_GAP_Y);
      for (const nk of nextSpineKids) {
        walkCanvasSpine(nk);
      }
    };

    for (const r of childrenByParent.get('__root__') || []) {
      walkCanvasSpine(r);
    }
    for (const leftover of map.nodes) {
      if (!visited.has(leftover.id)) {
        const item = itemById.get(leftover.id);
        item.x = 80;
        item.y = Math.round(spineY);
        spineY += item.height + CANVAS_GAP_Y;
      }
    }

    const canvasNodes = map.nodes.map((n) => itemById.get(n.id));
    deoverlapRectsInColumns(canvasNodes, CANVAS_GAP_Y);

    const canvasEdges = [];
    for (const n of map.nodes) {
      if (n.parentId && nodeById.has(n.parentId)) {
        const spineEdge = isSpineNode(n);
        canvasEdges.push({
          id: `edge_${n.parentId}_${n.id}`,
          fromNode: n.parentId,
          fromSide: spineEdge ? 'bottom' : 'right',
          toNode: n.id,
          toSide: spineEdge ? 'top' : 'left',
          label: spineEdge ? '' : (L.kind[n.kind] || 'Branch'),
        });
      }
    }

    atomicWriteJson(outPath, { nodes: canvasNodes, edges: canvasEdges });
    return { outPath, nodeCount: canvasNodes.length, edgeCount: canvasEdges.length };
  }
}
