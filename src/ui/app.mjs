import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const STATUS_ICON = {
  todo: '⬜',
  learning: '🟦',
  review: '🟨',
  mastered: '🟩',
};

const I18N = {
  en: {
    status: {
      todo: '⬜ Todo',
      learning: '🟦 Learning',
      review: '🟨 Review',
      mastered: '🟩 Mastered',
    },
    kind: {
      trunk: '● Trunk',
      question: '? Question',
      branch: '↳ Branch',
      code: '</> Code',
      summary: '★ Summary',
    },
    overviewBtn: '📖 Overview',
    overviewCrumb: '🗺️ Full Map Synthesis',
    backTrunk: '⏎ Trunk',
    addNode: '+ Node',
    autoLayout: '✦ Layout',
    exportBtn: 'Export .canvas',
    langBtn: '中文',
    trunkFlag: 'Trunk Anchor',
    forkBtn: '+ Fork',
    pinBtn: '🎯 Pin',
    pinnedBtn: '🎯 Pinned',
    clearPillBtn: (t) => `🎯 ${t} ✕`,
    editBtn: '✎ Edit',
    bookshelfTitle: 'Study Maps',
    newMapBtn: '+ New Map',
    restoreTrashBtn: (n) => `↶ Restore (${n})`,
    confirmDelBtn: 'Confirm?',
    nodesUnit: 'nodes',
    newMapModalTitle: 'Create Study Map',
    topicLabel: 'Topic Title',
    topicPlaceholder: 'e.g., Distributed Consensus & Raft',
    cancel: 'Cancel',
    create: 'Create',
    forkFrom: (t) => `↳ Fork from "${t}"`,
    branchKind: 'Node Kind',
    questionLabel: 'Question or Node Title',
    questionPlaceholder: 'e.g., How does leader lease prevent split-brain reads?',
    forkHintMsg: 'Creates a branch card and asks AI to record both a 1-line takeaway and structured reader notes.',
    forkHintNoMsg: 'Global view mode: creates the branch card locally. Open Study Synapse in a chat side pane for 1-click Q&A.',
    cardOnly: 'Card Only',
    newSubsession: '↗ New Thread',
    askHere: 'Ask in Chat',
    editNodeTitle: 'Edit Study Node',
    titleField: 'Title',
    statusField: 'Mastery',
    takeawayField: 'One-Line Core Conclusion (Takeaway)',
    summaryField: 'Card Brief (2-3 lines on canvas)',
    notesField: 'Reader Deep Notes (bullets, comparisons, details)',
    codeRefField: 'Workspace File Path (optional)',
    deleteNode: 'Delete',
    setTrunkBtn: 'Set Trunk',
    saveBtn: 'Save',
    takeawayHeading: 'Core Conclusion',
    noTakeawayYet: 'No overarching takeaway distilled yet.',
    cardBriefHeading: 'Overview',
    deepNotesHeading: 'Detailed Study Notes',
    rollupHeading: (done, total) => `🌿 Sub-Branch Conclusions (${done}/${total} settled)`,
    synthesizeBtn: '✨ AI Synthesize Section',
    prevTrunkLbl: '← Prev:',
    nextTrunkLbl: 'Next →:',
    pendingBranchHint: 'Pending:',
    overviewProgress: (m, r, l, tot) => `🟩 ${m} Mastered · 🟨 ${r} Review · 🟦 ${l} Active / ${tot} total`,
    shortcutHint: 'Keys: G Overview · R Reader · F Fit · T Trunk · +/- Zoom · Esc Close',
    toastPinned: (t) => `Pinned "${t}" to chat input context`,
    toastUnpinned: 'Cleared chat context pill',
    toastTrashed: 'Moved map to trash (click Restore in bookshelf to undo)',
    toastRestored: 'Restored map from trash',
    toastBackTrunk: (t) => `Centered on trunk "${t}"`,
    toastLayout: 'Tree layout organized',
    toastSynced: 'Synced latest map state',
    toastExported: (p) => `Exported .canvas: ${p}`,
  },
  zh: {
    status: {
      todo: '⬜ 待学',
      learning: '🟦 进行中',
      review: '🟨 待巩固',
      mastered: '🟩 稳定',
    },
    kind: {
      trunk: '● 主干推进',
      question: '? 追问卡点',
      branch: '↳ 旁支深挖',
      code: '</> 代码防线',
      summary: '★ 收口串联',
    },
    overviewBtn: '📖 总纲',
    overviewCrumb: '🗺️ 全图总纲',
    backTrunk: '⏎ 回主干',
    addNode: '+ 节点',
    autoLayout: '✦ 排布',
    exportBtn: '导出 .canvas',
    langBtn: 'EN',
    trunkFlag: '主线锚点',
    forkBtn: '+ 分支追问',
    pinBtn: '🎯 定点',
    pinnedBtn: '🎯 已定点',
    clearPillBtn: (t) => `🎯 ${t} ✕`,
    editBtn: '✎ 编辑',
    bookshelfTitle: '学习地图书架',
    newMapBtn: '+ 新建课题',
    restoreTrashBtn: (n) => `↶ 恢复 (${n})`,
    confirmDelBtn: '确认删?',
    nodesUnit: '节点',
    newMapModalTitle: '新建学习分支地图',
    topicLabel: '课题名称',
    topicPlaceholder: '例如：Day 4 · M1/C05 Agent 状态编排',
    cancel: '取消',
    create: '创建地图',
    forkFrom: (t) => `↳ 从「${t}」拉出分支`,
    branchKind: '分支类型',
    questionLabel: '你的问题 / 节点标题',
    questionPlaceholder: '例如：为什么旁支追问不会把主对话冲乱？',
    forkHintMsg: '创建分支卡片并向 AI 提问，回答后自动把「一句话结论 + 结构化详稿」沉淀回阅读栏。',
    forkHintNoMsg: '当前为全局视图，可创建卡片与排布；在聊天右侧栏打开时支持一键发送追问。',
    cardOnly: '仅建卡片',
    newSubsession: '↗ 新子会话深挖',
    askHere: '在本会话追问',
    editNodeTitle: '编辑节点',
    titleField: '标题',
    statusField: '掌握状态',
    takeawayField: '一句话核心结论（置顶并汇总进父节点总纲）',
    summaryField: '画布简卡摘要（2~3 行表面定位）',
    notesField: '阅读栏深度详稿（对比维度、机制要点、防线笔记）',
    codeRefField: '关联代码文件（可选）',
    deleteNode: '删除节点',
    setTrunkBtn: '设为主线锚点',
    saveBtn: '保存',
    takeawayHeading: '本节核心结论',
    noTakeawayYet: '暂未提炼一句话总括结论（学完子分支可点下方「✨ AI 收口本节」自动汇总）。',
    cardBriefHeading: '定位概述',
    deepNotesHeading: '深度详稿拆解',
    rollupHeading: (done, total) => `🌿 下属分支结论汇总（已收口 ${done} / 共 ${total} 项）`,
    synthesizeBtn: '✨ AI 收口本节',
    prevTrunkLbl: '← 上一章：',
    nextTrunkLbl: '下一章 →：',
    pendingBranchHint: '待推进：',
    overviewProgress: (m, r, l, tot) => `🟩 ${m} 稳定 · 🟨 ${r} 待巩固 · 🟦 ${l} 进行中（共 ${tot} 节点）`,
    shortcutHint: '快捷键: G 全图总纲 · R 阅读栏 · F 适配 · T 回主干 · +/- 缩放 · Esc 关闭',
    toastPinned: (t) => `已挂载「${t}」定位胶囊，直接在聊天框输入即可`,
    toastUnpinned: '已清除聊天输入框定位胶囊',
    toastTrashed: '地图已移入回收站（可在书架顶部一键恢复）',
    toastRestored: '已从回收站恢复地图',
    toastBackTrunk: (t) => `已回到主干「${t}」`,
    toastLayout: '已自动整理树形排布',
    toastSynced: '已同步最新节点',
    toastExported: (p) => `已导出白板：${p}`,
  },
};

const NEXT_STATUS = {
  todo: 'learning',
  learning: 'review',
  review: 'mastered',
  mastered: 'todo',
};

const KIND_CLS = {
  trunk: 'kd-trunk',
  question: 'kd-question',
  branch: 'kd-branch',
  code: 'kd-code',
  summary: 'kd-summary',
};

const CARD_W = 276;
const CARD_H_EST = 148;

const detectDefaultLang = () => {
  const nav = (typeof navigator !== 'undefined' && navigator.language) || 'en';
  return nav.toLowerCase().startsWith('zh') ? 'zh' : 'en';
};

const state = {
  lang: detectDefaultLang(),
  connected: false,
  hostCaps: {},
  activeMap: null,
  mapsList: [],
  trashCount: 0,
  panX: 40,
  panY: 36,
  zoom: 0.92,
  selectedNodeId: null,
  pinnedNodeId: null,
  drawerOpen: false,
  readerMode: 'node', // 'node' | 'overview'
  bookshelfOpen: false,
  confirmDeleteMapId: null,
  confirmDeleteTimer: null,
  modal: null,
  toastTimer: null,
};

const t = () => I18N[state.lang] || I18N.en;

const app = new App(
  { name: 'Study Synapse', version: '1.0.2' },
  {},
  { autoResize: false }
);

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineMd(str) {
  return escapeHtml(str)
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

function formatStructuredBlock(raw) {
  const lines = String(raw || '').split(/\r?\n/);
  const out = [];
  let inList = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }
    if (/^#{1,4}\s+/.test(line)) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<div class="md-h">${formatInlineMd(line.replace(/^#{1,4}\s+/, ''))}</div>`);
    } else if (/^([-*•]|\d+\.)\s+/.test(line)) {
      if (!inList) {
        out.push('<ul class="md-list">');
        inList = true;
      }
      out.push(`<li>${formatInlineMd(line.replace(/^([-*•]|\d+\.)\s+/, ''))}</li>`);
    } else {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<p class="md-p">${formatInlineMd(line)}</p>`);
    }
  }
  if (inList) out.push('</ul>');
  return out.join('');
}

function isSpineNode(n) {
  return n && (n.kind === 'trunk' || n.kind === 'summary');
}

// Collect subordinate non-spine branch descendants under a node in tree order
function collectSubordinateBranches(nodes, rootId) {
  const byParent = new Map();
  for (const n of nodes) {
    if (!n.parentId || isSpineNode(n)) continue;
    if (!byParent.has(n.parentId)) byParent.set(n.parentId, []);
    byParent.get(n.parentId).push(n);
  }
  for (const arr of byParent.values()) {
    arr.sort((a, b) => a.y - b.y);
  }
  const result = [];
  const walk = (pid, depth) => {
    const kids = byParent.get(pid) || [];
    for (const k of kids) {
      result.push({ node: k, depth });
      walk(k.id, depth + 1);
    }
  };
  walk(rootId, 0);
  return result;
}

// Build semantic breadcrumb stopping at owning trunk chapter (not walking up earlier sequential chapters)
function buildSemanticBreadcrumb(nodes, targetNode) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const chain = [];
  let cur = targetNode;
  const seen = new Set();
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    chain.unshift(cur);
    if (isSpineNode(cur)) break;
    cur = cur.parentId ? byId.get(cur.parentId) : null;
  }
  return chain;
}

function getOrderedSpineChapters(nodes) {
  const spine = nodes.filter(isSpineNode);
  if (spine.length > 0) {
    return [...spine].sort((a, b) => a.y - b.y);
  }
  return nodes.filter((n) => !n.parentId);
}

function showToast(msg, isError = false) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = `toast show ${isError ? 'err' : ''}`;
  if (state.toastTimer) clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    el.className = 'toast';
  }, 3200);
}

function applyPayload(payload, preserveViewport = false) {
  if (!payload || !payload.activeMap) return;
  const prevMapId = state.activeMap?.id;
  state.activeMap = payload.activeMap;
  if (Array.isArray(payload.mapsList)) {
    state.mapsList = payload.mapsList;
  }
  if (typeof payload.trashCount === 'number') {
    state.trashCount = payload.trashCount;
  }
  if (!preserveViewport || prevMapId !== state.activeMap.id) {
    const vp = state.activeMap.viewport || { panX: 40, panY: 36, zoom: 0.92 };
    state.panX = typeof vp.panX === 'number' ? vp.panX : 40;
    state.panY = typeof vp.panY === 'number' ? vp.panY : 36;
    state.zoom = typeof vp.zoom === 'number' ? vp.zoom : 0.92;
    if (prevMapId && prevMapId !== state.activeMap.id && state.pinnedNodeId) {
      clearContextPill(true);
    }
  }
  if (!state.selectedNodeId || !state.activeMap.nodes.some((n) => n.id === state.selectedNodeId)) {
    state.selectedNodeId = state.activeMap.activeNodeId || state.activeMap.trunkNodeId || state.activeMap.nodes[0]?.id || null;
  }
  if (state.pinnedNodeId && !state.activeMap.nodes.some((n) => n.id === state.pinnedNodeId)) {
    state.pinnedNodeId = null;
  }
  renderAll();
}

async function callTool(name, args = {}) {
  if (!state.connected) return null;
  try {
    const res = await app.callServerTool({ name, arguments: args });
    if (res?.isError) {
      showToast(res.content?.[0]?.text || 'Operation failed', true);
      return null;
    }
    return res;
  } catch (err) {
    showToast(`Error: ${err?.message || err}`, true);
    return null;
  }
}

async function attachNodeContextPill(node) {
  if (!state.connected || !node || !state.activeMap) return false;
  if (!state.hostCaps?.updateModelContext) {
    showToast(t().forkHintNoMsg, true);
    return false;
  }
  const trunk = state.activeMap.nodes.find((n) => n.id === state.activeMap.trunkNodeId);
  const parent = state.activeMap.nodes.find((n) => n.id === node.parentId);
  const ctxLines = [
    `[Study Synapse Focus]`,
    `- Map: "${state.activeMap.title}" (mapId: ${state.activeMap.id})`,
    `- Focused Node: [${node.id}] "${node.title}" (${node.kind} / ${node.status})`,
  ];
  if (parent) ctxLines.push(`- Parent Node: [${parent.id}] "${parent.title}"`);
  if (trunk && trunk.id !== node.id) ctxLines.push(`- Active Trunk Anchor: [${trunk.id}] "${trunk.title}"`);
  if (node.summary) ctxLines.push(`- Current Summary: ${node.summary}`);
  ctxLines.push(`Answer questions relative to this node, then record takeaway + notes via upsert_node + open_synapse.`);

  try {
    await app.updateModelContext({
      content: [{ type: 'text', text: ctxLines.join('\n') }],
    });
    state.pinnedNodeId = node.id;
    renderTopbar();
    updateSelectionDom();
    renderReadingDrawer();
    return true;
  } catch {
    return false;
  }
}

async function clearContextPill(silent = false) {
  state.pinnedNodeId = null;
  renderTopbar();
  updateSelectionDom();
  renderReadingDrawer();
  if (state.connected && state.hostCaps?.updateModelContext) {
    try {
      await app.updateModelContext({ content: [] });
    } catch {
      // Ignore
    }
  }
  if (!silent) {
    showToast(t().toastUnpinned);
  }
}

async function togglePinContext(node) {
  if (!node) return;
  if (state.pinnedNodeId === node.id) {
    await clearContextPill(false);
  } else {
    const ok = await attachNodeContextPill(node);
    if (ok) showToast(t().toastPinned(node.title));
  }
}

function applyTransform() {
  const stage = document.getElementById('canvas-stage');
  const bg = document.getElementById('canvas-viewport');
  const zoomLabel = document.getElementById('zoom-label');
  if (stage) {
    stage.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
  }
  if (bg) {
    const gridSize = Math.max(12, Math.round(24 * state.zoom));
    bg.style.backgroundSize = `${gridSize}px ${gridSize}px`;
    bg.style.backgroundPosition = `${state.panX}px ${state.panY}px`;
  }
  if (zoomLabel) {
    zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
  }
}

let saveViewportTimer = null;
function scheduleSaveViewport(positions = []) {
  if (!state.activeMap) return;
  if (saveViewportTimer) clearTimeout(saveViewportTimer);
  const mapId = state.activeMap.id;
  const vp = { panX: state.panX, panY: state.panY, zoom: state.zoom };
  saveViewportTimer = setTimeout(() => {
    callTool('app_save_positions', { mapId, positions, viewport: vp });
  }, 280);
}

function centerOnNode(node) {
  if (!node) return;
  const vpEl = document.getElementById('canvas-viewport');
  if (!vpEl) return;
  const rect = vpEl.getBoundingClientRect();
  const drawerOffset = state.drawerOpen && rect.width > 640 ? 180 : 0;
  state.panX = Math.round((rect.width - drawerOffset) / 2 - (node.x + CARD_W / 2) * state.zoom);
  state.panY = Math.round(rect.height / 2 - (node.y + 80) * state.zoom);
  applyTransform();
  scheduleSaveViewport();
}

function fitAllNodes() {
  const nodes = state.activeMap?.nodes || [];
  const vpEl = document.getElementById('canvas-viewport');
  if (!vpEl || nodes.length === 0) return;
  const rect = vpEl.getBoundingClientRect();
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + CARD_W);
    maxY = Math.max(maxY, n.y + CARD_H_EST);
  }
  const availW = state.drawerOpen && rect.width > 680 ? rect.width - 390 : rect.width;
  const contentW = Math.max(320, maxX - minX + 100);
  const contentH = Math.max(240, maxY - minY + 110);
  const scale = Math.min(1.05, Math.max(0.38, Math.min(availW / contentW, rect.height / contentH)));
  state.zoom = Number(scale.toFixed(2));
  state.panX = Math.round((availW - (maxX - minX) * state.zoom) / 2 - minX * state.zoom);
  state.panY = Math.round((rect.height - (maxY - minY) * state.zoom) / 2 - minY * state.zoom + 14);
  applyTransform();
  scheduleSaveViewport();
}

function renderEdges() {
  const svg = document.getElementById('edges-layer');
  if (!svg || !state.activeMap) return;
  svg.innerHTML = `
    <defs>
      <marker id="arrow-trunk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--syn-trunk)" />
      </marker>
      <marker id="arrow-branch" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--syn-branch)" />
      </marker>
    </defs>
  `;

  const nodes = state.activeMap.nodes || [];
  const byId = new Map(nodes.map((n) => [n.id, n]));

  for (const child of nodes) {
    if (!child.parentId || !byId.has(child.parentId)) continue;
    const parent = byId.get(child.parentId);
    const parentEl = document.getElementById(`node-${parent.id}`);
    const childEl = document.getElementById(`node-${child.id}`);
    const pH = parentEl ? parentEl.offsetHeight : CARD_H_EST;
    const cH = childEl ? childEl.offsetHeight : CARD_H_EST;

    const isSpine = isSpineNode(child) && Math.abs(child.x - parent.x) < 120;
    let d = '';
    if (isSpine) {
      const x1 = parent.x + CARD_W / 2;
      const y1 = parent.y + pH;
      const x2 = child.x + CARD_W / 2;
      const y2 = child.y - 4;
      const midY = (y1 + y2) / 2;
      d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
    } else {
      const goingRight = child.x >= parent.x;
      const x1 = goingRight ? parent.x + CARD_W : parent.x;
      const y1 = parent.y + Math.min(64, pH / 2);
      const x2 = goingRight ? child.x - 4 : child.x + CARD_W + 4;
      const y2 = child.y + Math.min(48, cH / 2);
      const dx = Math.max(60, Math.abs(x2 - x1) * 0.48);
      const cx1 = goingRight ? x1 + dx : x1 - dx;
      const cx2 = goingRight ? x2 - dx : x2 + dx;
      d = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
    }

    const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    pathEl.setAttribute('d', d);
    pathEl.setAttribute('class', isSpine ? 'edge-path trunk' : 'edge-path branch');
    pathEl.setAttribute('marker-end', isSpine ? 'url(#arrow-trunk)' : 'url(#arrow-branch)');
    svg.appendChild(pathEl);
  }
}

function renderTopbar() {
  const L = t();
  const ovBtn = document.getElementById('btn-overview');
  if (ovBtn) {
    ovBtn.textContent = L.overviewBtn;
    ovBtn.classList.toggle('active-tab', state.drawerOpen && state.readerMode === 'overview');
  }
  document.getElementById('btn-back-trunk').textContent = L.backTrunk;
  document.getElementById('btn-add-trunk').textContent = L.addNode;
  document.getElementById('btn-auto-layout').textContent = L.autoLayout;
  document.getElementById('btn-export').textContent = L.exportBtn;
  document.getElementById('btn-lang').textContent = L.langBtn;
  const kbHint = document.getElementById('kb-hint');
  if (kbHint) kbHint.title = L.shortcutHint;

  const clearPillBtn = document.getElementById('btn-clear-pill');
  if (clearPillBtn) {
    const pinnedNode = state.activeMap?.nodes?.find((n) => n.id === state.pinnedNodeId);
    if (pinnedNode) {
      const shortT = pinnedNode.title.length > 12 ? `${pinnedNode.title.slice(0, 11)}…` : pinnedNode.title;
      clearPillBtn.textContent = L.clearPillBtn(shortT);
      clearPillBtn.style.display = 'inline-flex';
    } else {
      clearPillBtn.style.display = 'none';
    }
  }

  const titleBtn = document.getElementById('map-title-btn');
  const statsEl = document.getElementById('map-stats');
  if (!state.activeMap) return;
  if (titleBtn) {
    titleBtn.textContent = `📚 ${state.activeMap.title} ▾`;
  }
  if (statsEl) {
    const nodes = state.activeMap.nodes || [];
    const mastered = nodes.filter((n) => n.status === 'mastered').length;
    const review = nodes.filter((n) => n.status === 'review').length;
    statsEl.textContent = `${nodes.length} ${L.nodesUnit} · 🟩${mastered} 🟨${review}`;
  }

  const shelf = document.getElementById('bookshelf-panel');
  if (shelf) {
    shelf.style.display = state.bookshelfOpen ? 'block' : 'none';
    if (state.bookshelfOpen) {
      const itemsHtml = state.mapsList
        .map((m) => {
          const isConfirming = state.confirmDeleteMapId === m.id;
          return `
        <div class="shelf-item ${m.id === state.activeMap.id ? 'active' : ''}" data-map-id="${escapeHtml(m.id)}">
          <div class="shelf-main">
            <div class="shelf-title">${escapeHtml(m.title)}</div>
            <div class="shelf-meta">${m.nodeCount} ${L.nodesUnit} · 🟩${m.masteredCount}</div>
          </div>
          ${
            state.mapsList.length > 1
              ? `<button class="${isConfirming ? 'btn sm danger confirm-del' : 'icon-btn danger'} shelf-del" data-del-map="${escapeHtml(m.id)}">${
                  isConfirming ? escapeHtml(L.confirmDelBtn) : '✕'
                }</button>`
              : ''
          }
        </div>
      `;
        })
        .join('');
      shelf.innerHTML = `
        <div class="shelf-header">
          <span>${escapeHtml(L.bookshelfTitle)}</span>
          <div class="shelf-head-actions">
            ${
              state.trashCount > 0
                ? `<button class="btn sm" id="shelf-restore-btn">${escapeHtml(L.restoreTrashBtn(state.trashCount))}</button>`
                : ''
            }
            <button class="btn sm primary" id="shelf-new-btn">${escapeHtml(L.newMapBtn)}</button>
          </div>
        </div>
        <div class="shelf-list">${itemsHtml}</div>
      `;

      shelf.querySelector('#shelf-new-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        state.bookshelfOpen = false;
        openModal({ type: 'newMap' });
      });

      shelf.querySelector('#shelf-restore-btn')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        const res = await callTool('app_manage_map', { action: 'restore_trash' });
        if (res?.structuredContent) {
          applyPayload(res.structuredContent, false);
          showToast(t().toastRestored);
        }
      });

      shelf.querySelectorAll('.shelf-item').forEach((el) => {
        el.addEventListener('click', async () => {
          const id = el.getAttribute('data-map-id');
          state.confirmDeleteMapId = null;
          state.bookshelfOpen = false;
          const res = await callTool('app_manage_map', { action: 'switch', mapId: id });
          if (res?.structuredContent) applyPayload(res.structuredContent, false);
        });
      });

      shelf.querySelectorAll('.shelf-del').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-del-map');
          if (state.confirmDeleteMapId !== id) {
            state.confirmDeleteMapId = id;
            if (state.confirmDeleteTimer) clearTimeout(state.confirmDeleteTimer);
            state.confirmDeleteTimer = setTimeout(() => {
              state.confirmDeleteMapId = null;
              if (state.bookshelfOpen) renderTopbar();
            }, 3500);
            renderTopbar();
            return;
          }
          state.confirmDeleteMapId = null;
          if (state.confirmDeleteTimer) clearTimeout(state.confirmDeleteTimer);
          const res = await callTool('app_manage_map', { action: 'delete', mapId: id });
          if (res?.structuredContent) {
            applyPayload(res.structuredContent, false);
            showToast(t().toastTrashed);
          }
        });
      });
    }
  }
}

function updateSelectionDom() {
  const L = t();
  document.querySelectorAll('.syn-card').forEach((el) => {
    const id = el.id.replace(/^node-/, '');
    el.classList.toggle('selected', id === state.selectedNodeId);
    const pinBtn = el.querySelector('[data-action="pin-context"]');
    if (pinBtn) {
      const isPinned = id === state.pinnedNodeId;
      pinBtn.classList.toggle('pinned-act', isPinned);
      pinBtn.textContent = isPinned ? L.pinnedBtn : L.pinBtn;
    }
  });
}

function renderNodes() {
  const L = t();
  const container = document.getElementById('nodes-layer');
  if (!container || !state.activeMap) return;
  container.innerHTML = '';

  const trunkId = state.activeMap.trunkNodeId;
  for (const node of state.activeMap.nodes || []) {
    const card = document.createElement('div');
    const stLabel = L.status[node.status] || L.status.todo;
    const kdLabel = L.kind[node.kind] || L.kind.branch;
    const kdCls = KIND_CLS[node.kind] || 'kd-branch';
    const isSelected = node.id === state.selectedNodeId;
    const isTrunkAnchor = node.id === trunkId;
    const isPinned = node.id === state.pinnedNodeId;

    card.id = `node-${node.id}`;
    card.className = `syn-card ${kdCls} ${isSelected ? 'selected' : ''} ${isTrunkAnchor ? 'trunk-anchor' : ''}`;
    card.style.left = `${node.x}px`;
    card.style.top = `${node.y}px`;

    card.innerHTML = `
      <div class="card-header" data-drag-handle="1">
        <span class="kind-badge ${kdCls}">${escapeHtml(kdLabel)}</span>
        <div class="card-header-right">
          ${isTrunkAnchor ? `<span class="trunk-flag">${escapeHtml(L.trunkFlag)}</span>` : ''}
          <button class="status-pill" data-action="cycle-status">${escapeHtml(stLabel)}</button>
        </div>
      </div>
      <div class="card-title">${escapeHtml(node.title)}</div>
      ${node.question ? `<div class="card-question">❓ ${escapeHtml(node.question)}</div>` : ''}
      ${node.summary ? `<div class="card-summary">${escapeHtml(node.summary)}</div>` : ''}
      ${node.takeaway ? `<div class="card-takeaway">💡 ${escapeHtml(node.takeaway)}</div>` : ''}
      ${node.codeRef ? `<div class="card-coderef" data-action="open-code">📄 ${escapeHtml(node.codeRef)}</div>` : ''}
      <div class="card-actions">
        <button class="act-btn primary-act" data-action="fork">${escapeHtml(L.forkBtn)}</button>
        <button class="act-btn ${isPinned ? 'pinned-act' : ''}" data-action="pin-context">${escapeHtml(
          isPinned ? L.pinnedBtn : L.pinBtn
        )}</button>
        <button class="act-btn" data-action="edit">${escapeHtml(L.editBtn)}</button>
      </div>
    `;

    const header = card.querySelector('[data-drag-handle="1"]');
    let dragStart = null;
    header.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.stopPropagation();
      header.setPointerCapture(e.pointerId);
      dragStart = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: node.x,
        origY: node.y,
        moved: false,
      };
    });

    header.addEventListener('pointermove', (e) => {
      if (!dragStart || e.pointerId !== dragStart.pointerId) return;
      const dx = (e.clientX - dragStart.startX) / state.zoom;
      const dy = (e.clientY - dragStart.startY) / state.zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragStart.moved = true;
      node.x = Math.round(dragStart.origX + dx);
      node.y = Math.round(dragStart.origY + dy);
      card.style.left = `${node.x}px`;
      card.style.top = `${node.y}px`;
      renderEdges();
    });

    header.addEventListener('pointerup', (e) => {
      if (!dragStart || e.pointerId !== dragStart.pointerId) return;
      header.releasePointerCapture(e.pointerId);
      const didMove = dragStart.moved;
      dragStart = null;
      if (didMove) {
        scheduleSaveViewport([{ id: node.id, x: node.x, y: node.y }]);
      } else {
        selectNode(node, true);
      }
    });

    card.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) {
        selectNode(node, true);
        return;
      }
      e.stopPropagation();
      const act = actionEl.getAttribute('data-action');
      if (act === 'cycle-status') {
        cycleNodeStatus(node);
      } else if (act === 'fork') {
        selectNode(node, false);
        openModal({ type: 'fork', parentNode: node });
      } else if (act === 'pin-context') {
        selectNode(node, false);
        togglePinContext(node);
      } else if (act === 'edit') {
        selectNode(node, false);
        openModal({ type: 'edit', node });
      } else if (act === 'open-code' && node.codeRef) {
        openCodeFileInPane(node.codeRef);
      }
    });

    container.appendChild(card);
  }

  requestAnimationFrame(() => renderEdges());
}

function cycleNodeStatus(node) {
  const nextStatus = NEXT_STATUS[node.status] || 'todo';
  node.status = nextStatus;
  renderAll();
  callTool('app_save_node', {
    mapId: state.activeMap.id,
    nodeId: node.id,
    status: nextStatus,
    setActive: false,
  }).then((res) => {
    if (res?.structuredContent) applyPayload(res.structuredContent, true);
  });
}

function selectNode(node, openDrawer = true) {
  if (!node) return;
  state.selectedNodeId = node.id;
  if (openDrawer) {
    state.drawerOpen = true;
    state.readerMode = 'node';
  }
  renderTopbar();
  updateSelectionDom();
  renderReadingDrawer();
  callTool('app_focus_node', {
    mapId: state.activeMap.id,
    nodeId: node.id,
    markAsTrunk: false,
  });
}

function openGlobalOverview() {
  state.drawerOpen = true;
  state.readerMode = 'overview';
  renderTopbar();
  renderReadingDrawer();
}

function renderRollupItemsHtml(branchEntries, L) {
  return branchEntries
    .map(({ node: b, depth }) => {
      const icon = STATUS_ICON[b.status] || '⬜';
      const indentPx = depth * 14;
      const bodyHtml = b.takeaway
        ? `<div class="rollup-takeaway">💡 ${formatInlineMd(b.takeaway)}</div>`
        : b.summary
        ? `<div class="rollup-pending">${escapeHtml(L.pendingBranchHint)} ${escapeHtml(b.summary)}</div>`
        : '';
      return `
        <div class="rollup-item" style="margin-left:${indentPx}px" data-jump="${escapeHtml(b.id)}">
          <div class="rollup-item-head">
            <span class="rollup-st">${icon}</span>
            <span class="rollup-title">${escapeHtml(b.title)}</span>
          </div>
          ${bodyHtml}
        </div>
      `;
    })
    .join('');
}

function renderReadingDrawer() {
  const drawer = document.getElementById('reading-drawer');
  if (!drawer || !state.activeMap) return;
  if (!state.drawerOpen) {
    drawer.style.display = 'none';
    drawer.innerHTML = '';
    return;
  }

  const L = t();
  const allNodes = state.activeMap.nodes || [];
  const canMessage = Boolean(state.hostCaps?.message);

  // Mode 1: Global Map Synthesis Overview
  if (state.readerMode === 'overview') {
    const mastered = allNodes.filter((n) => n.status === 'mastered').length;
    const review = allNodes.filter((n) => n.status === 'review').length;
    const learning = allNodes.filter((n) => n.status === 'learning').length;
    const pct = allNodes.length > 0 ? Math.round(((mastered + review * 0.6) / allNodes.length) * 100) : 0;
    const chapters = getOrderedSpineChapters(allNodes);

    const chaptersHtml = chapters
      .map((ch) => {
        const stIcon = STATUS_ICON[ch.status] || '⬜';
        const subBranches = collectSubordinateBranches(allNodes, ch.id);
        return `
          <div class="ov-chapter">
            <div class="ov-ch-head" data-jump="${escapeHtml(ch.id)}">
              <span class="ov-ch-title">${stIcon} ${escapeHtml(ch.title)}</span>
              <span class="ov-jump-hint">→</span>
            </div>
            ${
              ch.takeaway
                ? `<div class="ov-ch-takeaway">💡 ${formatInlineMd(ch.takeaway)}</div>`
                : ch.summary
                ? `<div class="ov-ch-summary">${escapeHtml(ch.summary)}</div>`
                : ''
            }
            ${subBranches.length > 0 ? `<div class="ov-branches">${renderRollupItemsHtml(subBranches, L)}</div>` : ''}
          </div>
        `;
      })
      .join('');

    drawer.style.display = 'flex';
    drawer.innerHTML = `
      <div class="drawer-head">
        <span class="drawer-mode-title">${escapeHtml(L.overviewCrumb)}</span>
        <button class="icon-btn" id="dr-close-btn" title="Esc / R">✕</button>
      </div>
      <div class="drawer-body">
        <div class="ov-map-title">${escapeHtml(state.activeMap.title)}</div>
        <div class="ov-stats">${escapeHtml(L.overviewProgress(mastered, review, learning, allNodes.length))}</div>
        <div class="ov-bar"><div class="ov-bar-fill" style="width:${pct}%"></div></div>
        <div class="ov-list">${chaptersHtml}</div>
      </div>
    `;

    drawer.querySelector('#dr-close-btn').onclick = () => {
      state.drawerOpen = false;
      renderTopbar();
      renderReadingDrawer();
    };
    drawer.querySelectorAll('[data-jump]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const target = allNodes.find((n) => n.id === el.getAttribute('data-jump'));
        if (target) {
          centerOnNode(target);
          selectNode(target, true);
        }
      });
    });
    return;
  }

  // Mode 2: Selected Node Detail + Subtree Takeaways Rollup
  const node = allNodes.find((n) => n.id === state.selectedNodeId);
  if (!node) {
    drawer.style.display = 'none';
    return;
  }

  const kdCls = KIND_CLS[node.kind] || 'kd-branch';
  const kdLabel = L.kind[node.kind] || L.kind.branch;
  const stLabel = L.status[node.status] || L.status.todo;
  const isPinned = state.pinnedNodeId === node.id;

  const crumbs = buildSemanticBreadcrumb(allNodes, node);
  const crumbsHtml = [
    `<button class="crumb-link" id="dr-go-overview">${escapeHtml(L.overviewCrumb)}</button>`,
    ...crumbs.map((c, idx) => {
      const shortC = c.title.length > 16 && idx < crumbs.length - 1 ? `${c.title.slice(0, 15)}…` : c.title;
      return idx === crumbs.length - 1
        ? `<span class="crumb-cur">${escapeHtml(shortC)}</span>`
        : `<button class="crumb-link" data-jump="${escapeHtml(c.id)}">${escapeHtml(shortC)}</button>`;
    }),
  ].join('<span class="crumb-sep">›</span>');

  // Sequential chapter prev/next navigation if current node is on the spine
  let spineNavHtml = '';
  if (isSpineNode(node)) {
    const chapters = getOrderedSpineChapters(allNodes);
    const idx = chapters.findIndex((c) => c.id === node.id);
    const prevCh = idx > 0 ? chapters[idx - 1] : null;
    const nextCh = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;
    if (prevCh || nextCh) {
      spineNavHtml = `
        <div class="spine-seq-nav">
          ${prevCh ? `<button class="chip-btn" data-jump="${escapeHtml(prevCh.id)}">${escapeHtml(L.prevTrunkLbl)} ${escapeHtml(prevCh.title)}</button>` : '<span></span>'}
          ${nextCh ? `<button class="chip-btn" data-jump="${escapeHtml(nextCh.id)}">${escapeHtml(L.nextTrunkLbl)} ${escapeHtml(nextCh.title)}</button>` : '<span></span>'}
        </div>
      `;
    }
  }

  // Collect all subordinate branch conclusions under this node
  const subBranches = collectSubordinateBranches(allNodes, node.id);
  const settledCount = subBranches.filter(({ node: b }) => Boolean(b.takeaway) || b.status === 'mastered' || b.status === 'review').length;

  drawer.style.display = 'flex';
  drawer.innerHTML = `
    <div class="drawer-head">
      <div class="drawer-badges">
        <span class="kind-badge ${kdCls}">${escapeHtml(kdLabel)}</span>
        <button class="status-pill" id="dr-status-btn">${escapeHtml(stLabel)}</button>
      </div>
      <button class="icon-btn" id="dr-close-btn" title="Esc / R">✕</button>
    </div>
    <div class="crumb-bar">${crumbsHtml}</div>
    <div class="drawer-body">
      <div class="drawer-title">${escapeHtml(node.title)}</div>
      ${spineNavHtml}

      <div class="takeaway-banner ${node.takeaway ? '' : 'empty'}">
        <div class="sec-kicker">💡 ${escapeHtml(L.takeawayHeading)}</div>
        <div class="takeaway-text">${node.takeaway ? formatInlineMd(node.takeaway) : escapeHtml(L.noTakeawayYet)}</div>
      </div>

      ${node.question ? `<div class="drawer-question">❓ ${formatInlineMd(node.question)}</div>` : ''}

      ${
        node.summary
          ? `<div class="drawer-sec">
              <div class="sec-label">📌 ${escapeHtml(L.cardBriefHeading)}</div>
              <div class="drawer-summary">${formatStructuredBlock(node.summary)}</div>
            </div>`
          : ''
      }

      ${
        node.notes
          ? `<div class="drawer-sec">
              <div class="sec-label">📖 ${escapeHtml(L.deepNotesHeading)}</div>
              <div class="drawer-notes">${formatStructuredBlock(node.notes)}</div>
            </div>`
          : ''
      }

      ${node.codeRef ? `<div class="card-coderef" id="dr-code-btn">📄 ${escapeHtml(node.codeRef)}</div>` : ''}

      ${
        subBranches.length > 0
          ? `<div class="rollup-box">
              <div class="rollup-head">
                <span>${escapeHtml(L.rollupHeading(settledCount, subBranches.length))}</span>
                ${
                  canMessage
                    ? `<button class="btn sm" id="dr-synth-btn">${escapeHtml(L.synthesizeBtn)}</button>`
                    : ''
                }
              </div>
              <div class="rollup-list">${renderRollupItemsHtml(subBranches, L)}</div>
            </div>`
          : ''
      }
    </div>
    <div class="drawer-foot">
      <button class="btn sm primary" id="dr-fork-btn">${escapeHtml(L.forkBtn)}</button>
      <button class="btn sm ${isPinned ? 'pinned-btn' : ''}" id="dr-pin-btn">${escapeHtml(isPinned ? L.pinnedBtn : L.pinBtn)}</button>
      <button class="btn sm" id="dr-trunk-btn">${escapeHtml(L.setTrunkBtn)}</button>
      <button class="btn sm" id="dr-edit-btn">${escapeHtml(L.editBtn)}</button>
    </div>
  `;

  drawer.querySelector('#dr-close-btn').onclick = () => {
    state.drawerOpen = false;
    renderTopbar();
    renderReadingDrawer();
  };
  drawer.querySelector('#dr-go-overview').onclick = () => openGlobalOverview();
  drawer.querySelector('#dr-status-btn').onclick = () => cycleNodeStatus(node);
  drawer.querySelector('#dr-code-btn')?.addEventListener('click', () => openCodeFileInPane(node.codeRef));
  drawer.querySelector('#dr-fork-btn').onclick = () => openModal({ type: 'fork', parentNode: node });
  drawer.querySelector('#dr-pin-btn').onclick = () => togglePinContext(node);
  drawer.querySelector('#dr-edit-btn').onclick = () => openModal({ type: 'edit', node });
  drawer.querySelector('#dr-trunk-btn').onclick = async () => {
    const res = await callTool('app_focus_node', { mapId: state.activeMap.id, nodeId: node.id, markAsTrunk: true });
    if (res?.structuredContent) applyPayload(res.structuredContent, true);
  };
  drawer.querySelector('#dr-synth-btn')?.addEventListener('click', async () => {
    const branchDigest = subBranches
      .map(({ node: b }) => `- [${b.status}] ${b.title}: ${b.takeaway || b.summary || ''}`)
      .join('\n');
    const prompt = [
      `[Study Synapse Section Synthesis]`,
      `- Map: "${state.activeMap.title}" (mapId: ${state.activeMap.id})`,
      `- Section Node: [${node.id}] "${node.title}"`,
      `- Sub-branch takeaways/notes so far:\n${branchDigest}`,
      ``,
      `Please synthesize an overarching conclusion for "${node.title}" across its sub-branches, and call study-synapse_synapse upsert_node (mapId="${state.activeMap.id}", nodeId="${node.id}") to update its takeaway (1 crisp overarching sentence) and notes (structured comparison/synthesis bullets), followed by open_synapse.`,
    ].join('\n');
    await app.sendMessage({ role: 'user', content: [{ type: 'text', text: prompt }] });
  });
  drawer.querySelectorAll('[data-jump]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = allNodes.find((n) => n.id === el.getAttribute('data-jump'));
      if (target) {
        centerOnNode(target);
        selectNode(target, true);
      }
    });
  });
}

async function openCodeFileInPane(rawPath) {
  const clean = rawPath.split(':')[0].trim().replace(/\\/g, '/');
  const uri = clean.startsWith('file://')
    ? clean
    : /^[a-zA-Z]:\//.test(clean)
    ? `file:///${clean}`
    : clean.startsWith('/')
    ? `file://${clean}`
    : null;
  if (!uri) {
    showToast(rawPath);
    return;
  }
  try {
    await app.request(
      {
        method: 'com.google.antigravity/toggle-aux-pane',
        params: { tabType: 'fileView', uri },
      },
      { ' ~standard': { version: 1, vendor: 'synapse', validate: (v) => ({ value: v }) } }
    );
  } catch {
    showToast(rawPath);
  }
}

function openModal(modalCfg) {
  state.modal = modalCfg;
  renderModal();
}

function closeModal() {
  state.modal = null;
  renderModal();
}

function renderModal() {
  const L = t();
  const overlay = document.getElementById('modal-overlay');
  if (!overlay) return;
  if (!state.modal) {
    overlay.style.display = 'none';
    overlay.innerHTML = '';
    return;
  }
  overlay.style.display = 'flex';
  const canMessage = Boolean(state.hostCaps?.message);

  if (state.modal.type === 'newMap') {
    overlay.innerHTML = `
      <div class="modal-box">
        <div class="modal-head">
          <span>${escapeHtml(L.newMapModalTitle)}</span>
          <button class="icon-btn" id="modal-close">✕</button>
        </div>
        <label class="field-label">${escapeHtml(L.topicLabel)}</label>
        <input id="new-map-title" class="text-input" placeholder="${escapeHtml(L.topicPlaceholder)}" autofocus />
        <div class="modal-foot">
          <button class="btn" id="modal-cancel">${escapeHtml(L.cancel)}</button>
          <button class="btn primary" id="modal-confirm-map">${escapeHtml(L.create)}</button>
        </div>
      </div>
    `;
    overlay.querySelector('#modal-close').onclick = closeModal;
    overlay.querySelector('#modal-cancel').onclick = closeModal;
    overlay.querySelector('#modal-confirm-map').onclick = async () => {
      const title = overlay.querySelector('#new-map-title').value.trim() || 'New Study Map';
      closeModal();
      const res = await callTool('app_manage_map', { action: 'create', title });
      if (res?.structuredContent) applyPayload(res.structuredContent, false);
    };
    setTimeout(() => overlay.querySelector('#new-map-title')?.focus(), 30);
    return;
  }

  if (state.modal.type === 'fork') {
    const p = state.modal.parentNode;
    overlay.innerHTML = `
      <div class="modal-box">
        <div class="modal-head">
          <span>${escapeHtml(L.forkFrom(p.title))}</span>
          <button class="icon-btn" id="modal-close">✕</button>
        </div>
        <label class="field-label">${escapeHtml(L.branchKind)}</label>
        <div class="seg-row">
          <button class="seg-btn active" data-kind="question">${escapeHtml(L.kind.question)}</button>
          <button class="seg-btn" data-kind="branch">${escapeHtml(L.kind.branch)}</button>
          <button class="seg-btn" data-kind="code">${escapeHtml(L.kind.code)}</button>
          <button class="seg-btn" data-kind="trunk">${escapeHtml(L.kind.trunk)}</button>
        </div>
        <label class="field-label">${escapeHtml(L.questionLabel)}</label>
        <textarea id="fork-question" class="text-area" rows="3" placeholder="${escapeHtml(L.questionPlaceholder)}"></textarea>
        <div class="modal-hint">${escapeHtml(canMessage ? L.forkHintMsg : L.forkHintNoMsg)}</div>
        <div class="modal-foot wrap">
          <button class="btn" id="fork-only-card">${escapeHtml(L.cardOnly)}</button>
          ${
            canMessage
              ? `
            <button class="btn" id="fork-new-conv">${escapeHtml(L.newSubsession)}</button>
            <button class="btn primary" id="fork-ask-here">${escapeHtml(L.askHere)}</button>
          `
              : ''
          }
        </div>
      </div>
    `;

    let chosenKind = 'question';
    overlay.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.onclick = () => {
        overlay.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        chosenKind = btn.getAttribute('data-kind');
      };
    });

    const createBranchNode = async () => {
      const rawText = overlay.querySelector('#fork-question').value.trim();
      if (!rawText) return null;
      const shortTitle = rawText.length > 34 ? `${rawText.slice(0, 33)}…` : rawText;
      const res = await callTool('app_save_node', {
        mapId: state.activeMap.id,
        parentId: p.id,
        title: shortTitle,
        kind: chosenKind,
        status: 'learning',
        question: chosenKind === 'trunk' ? '' : rawText,
        setActive: true,
      });
      if (res?.structuredContent) {
        applyPayload(res.structuredContent, true);
        return { savedNodeId: res.structuredContent.savedNodeId, rawText };
      }
      return null;
    };

    overlay.querySelector('#modal-close').onclick = closeModal;
    overlay.querySelector('#fork-only-card').onclick = async () => {
      const created = await createBranchNode();
      if (created) closeModal();
    };

    if (canMessage) {
      overlay.querySelector('#fork-ask-here').onclick = async () => {
        const created = await createBranchNode();
        if (!created) return;
        closeModal();
        const trunk = state.activeMap.nodes.find((n) => n.id === state.activeMap.trunkNodeId) || p;
        const prompt = [
          `[Study Synapse Branch Question]`,
          `- Map: "${state.activeMap.title}" (mapId: ${state.activeMap.id})`,
          `- Parent Node: [${p.id}] "${p.title}"${p.summary ? ` (Context: ${p.summary})` : ''}`,
          `- New Branch Node ID: ${created.savedNodeId}`,
          `- Question: ${created.rawText}`,
          ``,
          `Please answer concisely, then call study-synapse_synapse upsert_node (update nodeId="${created.savedNodeId}" with takeaway [1-sentence conclusion], summary [2-line card brief], notes [structured bulleted deep-dive notes for reader], and status="review" or "mastered") followed by open_synapse, and remind me I can return to "${trunk.title}".`,
        ].join('\n');

        await app.sendMessage({ role: 'user', content: [{ type: 'text', text: prompt }] });
      };

      overlay.querySelector('#fork-new-conv').onclick = async () => {
        const created = await createBranchNode();
        if (!created) return;
        closeModal();
        const prompt = [
          `[Study Synapse Background Deep-Dive]`,
          `Map: "${state.activeMap.title}" (mapId: ${state.activeMap.id}) | Parent: "${p.title}"`,
          p.summary ? `Background: ${p.summary}` : '',
          `Question: ${created.rawText}`,
          `After explaining, call study-synapse_synapse upsert_node to update mapId="${state.activeMap.id}", nodeId="${created.savedNodeId}" with takeaway, summary, and structured notes.`,
        ]
          .filter(Boolean)
          .join('\n');

        const msgRes = await app.sendMessage({
          role: 'user',
          content: [{ type: 'text', text: prompt }],
          _meta: { 'com.google.antigravity/message': { target: 'new' } },
        });
        const newConvId = msgRes?._meta?.['com.google.antigravity/message']?.conversationId || '';
        if (newConvId) {
          await callTool('app_save_node', {
            mapId: state.activeMap.id,
            nodeId: created.savedNodeId,
            branchConversationId: newConvId,
            setActive: false,
          });
        }
      };
    }

    setTimeout(() => overlay.querySelector('#fork-question')?.focus(), 30);
    return;
  }

  if (state.modal.type === 'edit') {
    const n = state.modal.node;
    overlay.innerHTML = `
      <div class="modal-box">
        <div class="modal-head">
          <span>${escapeHtml(L.editNodeTitle)}</span>
          <button class="icon-btn" id="modal-close">✕</button>
        </div>
        <label class="field-label">${escapeHtml(L.titleField)}</label>
        <input id="ed-title" class="text-input" value="${escapeHtml(n.title)}" />
        <div class="row-2">
          <div>
            <label class="field-label">${escapeHtml(L.branchKind)}</label>
            <select id="ed-kind" class="select-input">
              ${Object.entries(L.kind)
                .map(([k, v]) => `<option value="${k}" ${n.kind === k ? 'selected' : ''}>${escapeHtml(v)}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="field-label">${escapeHtml(L.statusField)}</label>
            <select id="ed-status" class="select-input">
              ${Object.entries(L.status)
                .map(([k, v]) => `<option value="${k}" ${n.status === k ? 'selected' : ''}>${escapeHtml(v)}</option>`)
                .join('')}
            </select>
          </div>
        </div>
        <label class="field-label">${escapeHtml(L.takeawayField)}</label>
        <input id="ed-takeaway" class="text-input" value="${escapeHtml(n.takeaway)}" />
        <label class="field-label">${escapeHtml(L.summaryField)}</label>
        <textarea id="ed-summary" class="text-area" rows="2">${escapeHtml(n.summary)}</textarea>
        <label class="field-label">${escapeHtml(L.notesField)}</label>
        <textarea id="ed-notes" class="text-area" rows="4">${escapeHtml(n.notes || '')}</textarea>
        <label class="field-label">${escapeHtml(L.codeRefField)}</label>
        <input id="ed-coderef" class="text-input" value="${escapeHtml(n.codeRef)}" />
        <div class="modal-foot between">
          <button class="btn danger" id="ed-delete">${escapeHtml(L.deleteNode)}</button>
          <div class="foot-right">
            <button class="btn" id="ed-set-trunk">${escapeHtml(L.setTrunkBtn)}</button>
            <button class="btn primary" id="ed-save">${escapeHtml(L.saveBtn)}</button>
          </div>
        </div>
      </div>
    `;

    overlay.querySelector('#modal-close').onclick = closeModal;
    overlay.querySelector('#ed-delete').onclick = async () => {
      closeModal();
      const res = await callTool('app_delete_node', { mapId: state.activeMap.id, nodeId: n.id });
      if (res?.structuredContent) applyPayload(res.structuredContent, true);
    };
    overlay.querySelector('#ed-set-trunk').onclick = async () => {
      closeModal();
      const res = await callTool('app_focus_node', { mapId: state.activeMap.id, nodeId: n.id, markAsTrunk: true });
      if (res?.structuredContent) applyPayload(res.structuredContent, true);
    };
    overlay.querySelector('#ed-save').onclick = async () => {
      const updates = {
        mapId: state.activeMap.id,
        nodeId: n.id,
        title: overlay.querySelector('#ed-title').value.trim(),
        kind: overlay.querySelector('#ed-kind').value,
        status: overlay.querySelector('#ed-status').value,
        takeaway: overlay.querySelector('#ed-takeaway').value.trim(),
        summary: overlay.querySelector('#ed-summary').value.trim(),
        notes: overlay.querySelector('#ed-notes').value.trim(),
        codeRef: overlay.querySelector('#ed-coderef').value.trim(),
      };
      closeModal();
      const res = await callTool('app_save_node', updates);
      if (res?.structuredContent) applyPayload(res.structuredContent, true);
    };
  }
}

function renderAll() {
  renderTopbar();
  applyTransform();
  renderNodes();
  renderReadingDrawer();
}

function goBackToTrunk() {
  if (!state.activeMap) return;
  const trunk =
    state.activeMap.nodes.find((n) => n.id === state.activeMap.trunkNodeId) ||
    state.activeMap.nodes.find((n) => n.kind === 'trunk') ||
    state.activeMap.nodes[0];
  if (trunk) {
    centerOnNode(trunk);
    selectNode(trunk, true);
    showToast(t().toastBackTrunk(trunk.title));
  }
}

function setupViewportInteractions() {
  const vp = document.getElementById('canvas-viewport');
  if (!vp) return;

  let panDrag = null;
  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.syn-card') || e.target.closest('.bookshelf-panel') || e.target.closest('.reading-drawer')) return;
    if (state.bookshelfOpen) {
      state.bookshelfOpen = false;
      state.confirmDeleteMapId = null;
      renderTopbar();
    }
    vp.setPointerCapture(e.pointerId);
    panDrag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: state.panX,
      origPanY: state.panY,
    };
    vp.classList.add('grabbing');
  });

  vp.addEventListener('pointermove', (e) => {
    if (!panDrag || e.pointerId !== panDrag.pointerId) return;
    state.panX = Math.round(panDrag.origPanX + (e.clientX - panDrag.startX));
    state.panY = Math.round(panDrag.origPanY + (e.clientY - panDrag.startY));
    applyTransform();
  });

  vp.addEventListener('pointerup', (e) => {
    if (!panDrag || e.pointerId !== panDrag.pointerId) return;
    vp.releasePointerCapture(e.pointerId);
    panDrag = null;
    vp.classList.remove('grabbing');
    scheduleSaveViewport();
  });

  vp.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const rect = vp.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const prevZoom = state.zoom;
      const delta = e.deltaY < 0 ? 1.09 : 0.91;
      const nextZoom = Math.min(1.75, Math.max(0.35, Number((prevZoom * delta).toFixed(3))));
      state.panX = Math.round(mouseX - ((mouseX - state.panX) / prevZoom) * nextZoom);
      state.panY = Math.round(mouseY - ((mouseY - state.panY) / prevZoom) * nextZoom);
      state.zoom = nextZoom;
      applyTransform();
      scheduleSaveViewport();
    },
    { passive: false }
  );

  document.getElementById('map-title-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.bookshelfOpen = !state.bookshelfOpen;
    state.confirmDeleteMapId = null;
    renderTopbar();
  });

  document.getElementById('btn-overview')?.addEventListener('click', () => {
    if (state.drawerOpen && state.readerMode === 'overview') {
      state.drawerOpen = false;
      renderTopbar();
      renderReadingDrawer();
    } else {
      openGlobalOverview();
    }
  });

  document.getElementById('btn-clear-pill')?.addEventListener('click', () => {
    clearContextPill(false);
  });

  document.getElementById('btn-lang')?.addEventListener('click', () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    renderAll();
    if (state.modal) renderModal();
  });

  document.getElementById('btn-back-trunk')?.addEventListener('click', goBackToTrunk);

  document.getElementById('btn-add-trunk')?.addEventListener('click', () => {
    if (!state.activeMap) return;
    const spine = state.activeMap.nodes.filter((n) => isSpineNode(n));
    const lastTrunk = spine[spine.length - 1] || state.activeMap.nodes[0];
    openModal({ type: 'fork', parentNode: lastTrunk });
  });

  document.getElementById('btn-auto-layout')?.addEventListener('click', async () => {
    if (!state.activeMap) return;
    const res = await callTool('app_auto_layout', { mapId: state.activeMap.id });
    if (res?.structuredContent) {
      applyPayload(res.structuredContent, false);
      showToast(t().toastLayout);
    }
  });

  document.getElementById('btn-sync')?.addEventListener('click', async () => {
    const res = await callTool('app_get_state', { mapId: state.activeMap?.id });
    if (res?.structuredContent) {
      applyPayload(res.structuredContent, true);
      showToast(t().toastSynced);
    }
  });

  document.getElementById('btn-export')?.addEventListener('click', async () => {
    if (!state.activeMap) return;
    const res = await callTool('app_export_canvas', { mapId: state.activeMap.id });
    if (res?.structuredContent?.outPath) {
      showToast(t().toastExported(res.structuredContent.outPath));
    }
  });

  document.getElementById('zoom-in')?.addEventListener('click', () => {
    state.zoom = Math.min(1.75, Number((state.zoom + 0.12).toFixed(2)));
    applyTransform();
    scheduleSaveViewport();
  });
  document.getElementById('zoom-out')?.addEventListener('click', () => {
    state.zoom = Math.max(0.35, Number((state.zoom - 0.12).toFixed(2)));
    applyTransform();
    scheduleSaveViewport();
  });
  document.getElementById('zoom-fit')?.addEventListener('click', fitAllNodes);

  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    const inEditable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable;
    if (e.key === 'Escape') {
      if (state.modal) {
        closeModal();
      } else if (state.bookshelfOpen) {
        state.bookshelfOpen = false;
        state.confirmDeleteMapId = null;
        renderTopbar();
      } else if (state.drawerOpen) {
        state.drawerOpen = false;
        renderTopbar();
        renderReadingDrawer();
      }
      return;
    }
    if (inEditable || state.modal || e.ctrlKey || e.metaKey || e.altKey) return;

    const k = e.key.toLowerCase();
    if (k === 'f' || k === '0') {
      e.preventDefault();
      fitAllNodes();
    } else if (k === 't' || k === 'h') {
      e.preventDefault();
      goBackToTrunk();
    } else if (k === 'g') {
      e.preventDefault();
      openGlobalOverview();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      state.zoom = Math.min(1.75, Number((state.zoom + 0.12).toFixed(2)));
      applyTransform();
      scheduleSaveViewport();
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      state.zoom = Math.max(0.35, Number((state.zoom - 0.12).toFixed(2)));
      applyTransform();
      scheduleSaveViewport();
    } else if (k === 'r') {
      e.preventDefault();
      state.drawerOpen = !state.drawerOpen;
      renderTopbar();
      renderReadingDrawer();
    }
  });

  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && state.connected) {
      const res = await callTool('app_get_state', { mapId: state.activeMap?.id });
      if (res?.structuredContent) applyPayload(res.structuredContent, true);
    }
  });
}

let receivedInitialResult = false;

app.ontoolresult = (result) => {
  if (result?.structuredContent?.activeMap) {
    receivedInitialResult = true;
    applyPayload(result.structuredContent, false);
  }
};

app.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function boot() {
  setupViewportInteractions();
  try {
    await app.connect();
    state.connected = true;
    state.hostCaps = app.getHostCapabilities() || {};
    const ctx = app.getHostContext();
    if (ctx?.locale) {
      state.lang = String(ctx.locale).toLowerCase().startsWith('zh') ? 'zh' : 'en';
    }
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    renderTopbar();

    setTimeout(async () => {
      if (!receivedInitialResult) {
        const res = await callTool('app_get_state', {});
        if (res?.structuredContent) applyPayload(res.structuredContent, false);
      }
    }, 120);
  } catch (err) {
    showToast(`Init error: ${err?.message || err}`, true);
  }
}

boot();
