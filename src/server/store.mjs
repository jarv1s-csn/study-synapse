import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

export const NODE_KINDS = ['trunk', 'branch', 'question', 'code', 'summary'];
export const NODE_STATUSES = ['todo', 'learning', 'review', 'mastered'];

export const STATUS_LABELS = {
  todo: '⬜ Todo',
  learning: '🟦 Learning',
  review: '🟨 Review',
  mastered: '🟩 Mastered',
};

export const KIND_LABELS = {
  trunk: 'Trunk',
  branch: 'Branch',
  question: 'Question',
  code: 'Code Check',
  summary: 'Summary',
};

function shortId(prefix = 'n') {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function atomicWriteJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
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
  return clean.endsWith('.canvas') ? clean : `${clean}.canvas`;
}

function resolveDefaultExportDir(dataDir) {
  if (process.env.OBSIDIAN_VAULT_DIR && fs.existsSync(process.env.OBSIDIAN_VAULT_DIR)) {
    return path.resolve(process.env.OBSIDIAN_VAULT_DIR);
  }
  const docsDir = path.join(os.homedir(), 'Documents');
  if (fs.existsSync(docsDir)) {
    return path.join(docsDir, 'Study-Synapse');
  }
  return path.join(dataDir, 'exports');
}

export class SynapseStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.mapsDir = path.join(dataDir, 'maps');
    this.trashDir = path.join(dataDir, 'trash');
    this.stateFile = path.join(dataDir, 'state.json');
    fs.mkdirSync(this.mapsDir, { recursive: true });
    fs.mkdirSync(this.trashDir, { recursive: true });
    this._ensureSeeded();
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
    const safeId = String(mapId).replace(/[^a-zA-Z0-9_-]/g, '');
    return path.join(this.mapsDir, `${safeId}.json`);
  }

  _ensureSeeded() {
    const files = fs.readdirSync(this.mapsDir).filter((f) => f.endsWith('.json'));
    if (files.length > 0) {
      const state = this._readState();
      if (!state.activeMapId || !fs.existsSync(this._mapFile(state.activeMapId))) {
        const firstId = path.basename(files[0], '.json');
        this._writeState({ activeMapId: firstId });
      }
      return;
    }

    const now = new Date().toISOString();
    const mapId = 'map_welcome';
    const rootId = 'n_root';
    const step2Id = 'n_step2';
    const branchId = 'n_branch1';
    const codeId = 'n_code1';
    const step3Id = 'n_step3';

    const seedMap = {
      id: mapId,
      title: 'Welcome · Study Synapse',
      createdAt: now,
      updatedAt: now,
      activeNodeId: step2Id,
      trunkNodeId: step2Id,
      viewport: { panX: 40, panY: 36, zoom: 0.92 },
      nodes: [
        {
          id: rootId,
          parentId: null,
          title: '1. Start Your Main Study Trunk',
          kind: 'trunk',
          status: 'mastered',
          question: '',
          summary: 'Ask the agent to map out your topic. Trunk nodes grow vertically along the main learning spine.',
          takeaway: 'Keep your main syllabus clean and linear on the left spine.',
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
          title: '2. Deep-Dive & Fork Side Questions',
          kind: 'trunk',
          status: 'learning',
          question: '',
          summary: 'Click "+ Fork" on any card to ask a tangent question on a side branch without derailing your main thread.',
          takeaway: 'Click any card to attach its context pill directly to your chat input.',
          codeRef: '',
          branchConversationId: '',
          x: 70,
          y: 260,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: branchId,
          parentId: step2Id,
          title: 'How does branching keep context clean?',
          kind: 'question',
          status: 'review',
          question: 'Can I explore a side concept without losing my place?',
          summary: 'Ask in the current chat with a pinned node context, or spawn an isolated background thread for deep tangents.',
          takeaway: 'Jump back anytime with the "Back to Trunk" button.',
          codeRef: '',
          branchConversationId: '',
          x: 430,
          y: 190,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: codeId,
          parentId: step2Id,
          title: 'Inspect Architecture Guardrails',
          kind: 'code',
          status: 'todo',
          question: '',
          summary: 'Attach workspace file references to code nodes to jump straight to key implementation lines.',
          takeaway: 'Link concepts directly to real code.',
          codeRef: '',
          branchConversationId: '',
          x: 430,
          y: 375,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: step3Id,
          parentId: step2Id,
          title: '3. Synthesize & Export to Obsidian',
          kind: 'summary',
          status: 'todo',
          question: '',
          summary: 'Cycle mastery badges (Todo / Learning / Review / Mastered) and export to a JSON Canvas (.canvas) file.',
          takeaway: 'Turn active study sessions into permanent visual knowledge maps.',
          codeRef: '',
          branchConversationId: '',
          x: 70,
          y: 470,
          createdAt: now,
          updatedAt: now,
        },
      ],
    };

    atomicWriteJson(this._mapFile(mapId), seedMap);
    this._writeState({ activeMapId: mapId });
  }

  listMaps() {
    const state = this._readState();
    const files = fs.readdirSync(this.mapsDir).filter((f) => f.endsWith('.json'));
    const maps = [];
    for (const file of files) {
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(this.mapsDir, file), 'utf8'));
        const counts = { total: 0, mastered: 0, review: 0 };
        for (const n of raw.nodes || []) {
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
      } catch {
        // Ignore malformed files
      }
    }
    maps.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    return maps;
  }

  getMap(mapId) {
    if (mapId) {
      const explicitFile = this._mapFile(mapId);
      if (!fs.existsSync(explicitFile)) return null;
      return JSON.parse(fs.readFileSync(explicitFile, 'utf8'));
    }
    const state = this._readState();
    if (state.activeMapId) {
      const activeFile = this._mapFile(state.activeMapId);
      if (fs.existsSync(activeFile)) {
        return JSON.parse(fs.readFileSync(activeFile, 'utf8'));
      }
    }
    const list = this.listMaps();
    if (list.length === 0) return null;
    const fallbackId = list[0].id;
    this._writeState({ activeMapId: fallbackId });
    return JSON.parse(fs.readFileSync(this._mapFile(fallbackId), 'utf8'));
  }

  saveMap(map) {
    map.updatedAt = new Date().toISOString();
    atomicWriteJson(this._mapFile(map.id), map);
    return map;
  }

  createMap({ title, initialNodes = [] }) {
    const now = new Date().toISOString();
    const mapId = shortId('map');
    const map = {
      id: mapId,
      title: String(title || 'New Study Map').trim(),
      createdAt: now,
      updatedAt: now,
      activeNodeId: null,
      trunkNodeId: null,
      viewport: { panX: 50, panY: 45, zoom: 0.95 },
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
        takeaway: String(item.takeaway || ''),
        codeRef: String(item.codeRef || ''),
        branchConversationId: String(item.branchConversationId || ''),
        x: typeof item.x === 'number' ? item.x : 0,
        y: typeof item.y === 'number' ? item.y : 0,
        createdAt: now,
        updatedAt: now,
      };
      map.nodes.push(node);
      if (kind === 'trunk' || kind === 'summary') {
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
        summary: 'Main trunk starting point. Progress downward or fork side questions to the right.',
        takeaway: '',
        codeRef: '',
        branchConversationId: '',
        x: 70,
        y: 60,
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
    if (state.activeMapId === safeId || !fs.existsSync(this._mapFile(state.activeMapId))) {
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
    const restored = JSON.parse(fs.readFileSync(latest.fullPath, 'utf8'));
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

  _computeNewNodeCoords(map, kind, parentId) {
    const isSpine = kind === 'trunk' || kind === 'summary';
    const parent = map.nodes.find((n) => n.id === parentId) || null;

    if (isSpine) {
      const spineNodes = map.nodes.filter((n) => n.kind === 'trunk' || n.kind === 'summary');
      if (!parent && spineNodes.length === 0) {
        return { x: 70, y: 60 };
      }
      const baseX = parent ? parent.x : (spineNodes[0]?.x ?? 70);
      const maxSpineY = spineNodes.reduce((acc, n) => Math.max(acc, n.y), parent ? parent.y : 0);
      return { x: baseX, y: maxSpineY + 205 };
    }

    const anchorX = (parent ? parent.x : 70) + 360;
    const baseY = parent ? parent.y : 80;
    const siblings = map.nodes.filter((n) => n.parentId === parentId && n.kind !== 'trunk' && n.kind !== 'summary');
    let candidateY = siblings.length === 0
      ? baseY - 20
      : Math.max(...siblings.map((s) => s.y)) + 185;

    while (map.nodes.some((n) => Math.abs(n.x - anchorX) < 280 && Math.abs(n.y - candidateY) < 155)) {
      candidateY += 175;
    }
    return { x: anchorX, y: Math.max(30, candidateY) };
  }

  upsertNode(mapId, payload) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('No active study map found.');
    const now = new Date().toISOString();

    let node = payload.nodeId ? map.nodes.find((n) => n.id === payload.nodeId) : null;
    if (node) {
      if (payload.title !== undefined) node.title = String(payload.title).trim() || node.title;
      if (payload.kind && NODE_KINDS.includes(payload.kind)) node.kind = payload.kind;
      if (payload.status && NODE_STATUSES.includes(payload.status)) node.status = payload.status;
      if (payload.parentId !== undefined && payload.parentId !== node.id) node.parentId = payload.parentId || null;
      if (payload.question !== undefined) node.question = String(payload.question);
      if (payload.summary !== undefined) node.summary = String(payload.summary);
      if (payload.notes !== undefined) node.notes = String(payload.notes);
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
          const spine = map.nodes.filter((n) => n.kind === 'trunk' || n.kind === 'summary');
          parentId = spine.length > 0 ? spine[spine.length - 1].id : null;
        } else {
          parentId = map.activeNodeId || map.trunkNodeId || map.nodes[0]?.id || null;
        }
      }
      const coords = (typeof payload.x === 'number' && typeof payload.y === 'number')
        ? { x: payload.x, y: payload.y }
        : this._computeNewNodeCoords(map, kind, parentId);

      node = {
        id: shortId('n'),
        parentId: parentId || null,
        title: String(payload.title || 'New Study Node').trim(),
        kind,
        status,
        question: String(payload.question || ''),
        summary: String(payload.summary || ''),
        notes: String(payload.notes || ''),
        takeaway: String(payload.takeaway || ''),
        codeRef: String(payload.codeRef || ''),
        branchConversationId: String(payload.branchConversationId || ''),
        x: coords.x,
        y: coords.y,
        createdAt: now,
        updatedAt: now,
      };
      map.nodes.push(node);
    }

    if (payload.setActive !== false) {
      map.activeNodeId = node.id;
    }
    if ((node.kind === 'trunk' || node.kind === 'summary') && (node.status === 'learning' || payload.setTrunk)) {
      map.trunkNodeId = node.id;
    }

    this.saveMap(map);
    return { map, node };
  }

  deleteNode(mapId, nodeId) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('Map not found');
    const target = map.nodes.find((n) => n.id === nodeId);
    if (!target) return map;

    for (const n of map.nodes) {
      if (n.parentId === nodeId) {
        n.parentId = target.parentId || null;
      }
    }
    map.nodes = map.nodes.filter((n) => n.id !== nodeId);
    if (map.activeNodeId === nodeId) {
      map.activeNodeId = map.trunkNodeId && map.nodes.some((n) => n.id === map.trunkNodeId)
        ? map.trunkNodeId
        : (map.nodes[0]?.id || null);
    }
    if (map.trunkNodeId === nodeId) {
      const spine = map.nodes.filter((n) => n.kind === 'trunk' || n.kind === 'summary');
      map.trunkNodeId = spine[spine.length - 1]?.id || map.nodes[0]?.id || null;
    }
    return this.saveMap(map);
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

  _computeAutoLayout(map) {
    const childrenByParent = new Map();
    const nodeById = new Map(map.nodes.map((n) => [n.id, n]));
    for (const n of map.nodes) {
      const pid = n.parentId && nodeById.has(n.parentId) ? n.parentId : '__root__';
      if (!childrenByParent.has(pid)) childrenByParent.set(pid, []);
      childrenByParent.get(pid).push(n);
    }

    const layoutBranchSubtree = (branchNode, depth, startY) => {
      const x = 70 + depth * 355;
      const kids = childrenByParent.get(branchNode.id) || [];
      if (kids.length === 0) {
        branchNode.x = x;
        branchNode.y = startY;
        return startY + 185;
      }
      let curY = startY;
      for (const k of kids) {
        curY = layoutBranchSubtree(k, depth + 1, curY);
      }
      branchNode.x = x;
      branchNode.y = Math.round((kids[0].y + kids[kids.length - 1].y) / 2);
      return Math.max(curY, branchNode.y + 185);
    };

    let currentSpineY = 60;
    const roots = childrenByParent.get('__root__') || [];
    const visited = new Set();

    const walkSpine = (node) => {
      if (visited.has(node.id)) return;
      visited.add(node.id);
      node.x = 70;
      node.y = currentSpineY;

      const allKids = childrenByParent.get(node.id) || [];
      const sideKids = allKids.filter((k) => k.kind !== 'trunk' && k.kind !== 'summary');
      const nextSpineKids = allKids.filter((k) => k.kind === 'trunk' || k.kind === 'summary');

      let branchEndY = currentSpineY;
      let sideStartY = Math.max(40, currentSpineY - (sideKids.length > 1 ? 40 : 0));
      for (const sk of sideKids) {
        visited.add(sk.id);
        const markSub = (sub) => {
          visited.add(sub.id);
          for (const c of childrenByParent.get(sub.id) || []) markSub(c);
        };
        markSub(sk);
        sideStartY = layoutBranchSubtree(sk, 1, sideStartY);
        branchEndY = Math.max(branchEndY, sideStartY - 185);
      }

      currentSpineY = Math.max(currentSpineY + 205, branchEndY + 185);
      for (const nk of nextSpineKids) {
        walkSpine(nk);
      }
    };

    for (const r of roots) {
      walkSpine(r);
    }
    for (const leftover of map.nodes) {
      if (!visited.has(leftover.id)) {
        leftover.x = 70;
        leftover.y = currentSpineY;
        currentSpineY += 200;
      }
    }
    map.viewport = { panX: 45, panY: 36, zoom: 0.92 };
  }

  autoLayout(mapId) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('Map not found');
    this._computeAutoLayout(map);
    return this.saveMap(map);
  }

  getPayload(mapId) {
    const activeMap = this.getMap(mapId);
    const mapsList = this.listMaps();
    const trashCount = this.getTrashCount();
    return { activeMap, mapsList, trashCount };
  }

  formatMapSummaryText(map) {
    if (!map) return 'No active study map.';
    const activeNode = map.nodes.find((n) => n.id === map.activeNodeId);
    const trunkNode = map.nodes.find((n) => n.id === map.trunkNodeId);
    const lines = [
      `Study Map: "${map.title}" (ID: ${map.id}, ${map.nodes.length} nodes)`,
      `Active Node: ${activeNode ? `${activeNode.title} [${STATUS_LABELS[activeNode.status] || activeNode.status}] (${activeNode.id})` : 'None'}`,
      `Trunk Anchor: ${trunkNode ? `${trunkNode.title} (${trunkNode.id})` : 'None'}`,
      'Nodes:',
    ];
    for (const n of map.nodes) {
      const prefix = n.kind === 'trunk' || n.kind === 'summary' ? '● Trunk' : '↳ Branch';
      const missing = n.status !== 'todo' && !String(n.notes || '').trim() ? ' [notes missing]' : '';
      lines.push(`- ${prefix} [${n.id}] (parent:${n.parentId || 'root'}) ${STATUS_LABELS[n.status] || ''} ${n.title}${n.takeaway ? ` — Takeaway: ${n.takeaway}` : ''}${missing}`);
    }
    return lines.join('\n');
  }

  exportObsidianCanvas(mapId, customOutputPath) {
    const map = this.getMap(mapId);
    if (!map) throw new Error('Map not found');

    const outPath = customOutputPath
      ? path.resolve(customOutputPath)
      : path.join(resolveDefaultExportDir(this.dataDir), sanitizeCanvasFilename(map.title));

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

    const canvasNodes = map.nodes.map((n) => {
      const mdLines = [
        `### ${n.title}`,
        `**Type**: ${KIND_LABELS[n.kind] || n.kind} | **Status**: ${STATUS_LABELS[n.status] || n.status}`,
      ];
      if (n.question) mdLines.push(`\n> **Q**: ${n.question}`);
      if (n.takeaway) mdLines.push(`\n**Takeaway**: ${n.takeaway}`);
      if (n.summary) mdLines.push(`\n${n.summary}`);
      if (n.notes) mdLines.push(`\n---\n${n.notes}`);
      if (n.codeRef) mdLines.push(`\n\`Code: ${n.codeRef}\``);

      const text = mdLines.join('\n');
      const estimatedHeight = Math.min(320, Math.max(175, 110 + Math.ceil(text.length / 28) * 22));
      const color = statusColorMap[n.status] || kindFallbackColor[n.kind] || undefined;

      const item = {
        id: n.id,
        type: 'text',
        x: Math.round(n.x * 1.15),
        y: Math.round(n.y * 1.25),
        width: 320,
        height: estimatedHeight,
        text,
      };
      if (color) item.color = color;
      return item;
    });

    const nodeSet = new Set(map.nodes.map((n) => n.id));
    const canvasEdges = [];
    for (const n of map.nodes) {
      if (n.parentId && nodeSet.has(n.parentId)) {
        const isSpine = n.kind === 'trunk' || n.kind === 'summary';
        canvasEdges.push({
          id: `edge_${n.parentId}_${n.id}`,
          fromNode: n.parentId,
          fromSide: isSpine ? 'bottom' : 'right',
          toNode: n.id,
          toSide: isSpine ? 'top' : 'left',
          label: isSpine ? '' : (KIND_LABELS[n.kind] || 'Branch'),
        });
      }
    }

    atomicWriteJson(outPath, { nodes: canvasNodes, edges: canvasEdges });
    return { outPath, nodeCount: canvasNodes.length, edgeCount: canvasEdges.length };
  }
}
