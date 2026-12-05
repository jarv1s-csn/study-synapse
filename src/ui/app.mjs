import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';
import {
  SYNAPSE_VERSION,
  escapeHtml,
  inlineMd,
  renderMarkdown,
  estimateCardHeight,
  isSpineNode,
  collectSubordinateBranches,
  buildSemanticBreadcrumb,
  getReadingOrder,
} from './markdown.mjs';

const STATUS_ICON = { todo: '⬜', learning: '🟦', review: '🟨', mastered: '🟩' };
const MIN_ZOOM = 0.18;
const MAX_ZOOM = 1.75;
const CARD_W = 276;

const TOGGLE_AUX_PANE_SCHEMA = z.object({ isError: z.boolean().optional() }).passthrough();

export function resolveCodeFileUri(rawPath) {
  const clean = String(rawPath || '')
    .trim()
    .replace(/:\d+(?::\d+)?$/, '')
    .replace(/\\/g, '/');
  if (!clean) return null;
  if (clean.startsWith('file://')) return clean;
  if (/^[a-zA-Z]:\//.test(clean)) return `file:///${clean}`;
  if (clean.startsWith('/')) return `file://${clean}`;
  return null;
}

const I18N = {
  en: {
    status: { todo: '⬜ Todo', learning: '🟦 Learning', review: '🟨 Review', mastered: '🟩 Mastered' },
    kind: { trunk: '● Trunk', question: '? Question', branch: '↳ Branch', code: '</> Code', summary: '★ Summary' },
    overviewBtn: '📖 Full Notes',
    fullLectureTitle: '📖 Full Study Notes',
    fullCrumb: '📖 Full Notes',
    backToCanvas: '← Canvas',
    backTrunk: '⏎ Trunk',
    addNode: '+ Node',
    autoLayout: '✦ Layout',
    exportBtn: 'Export .canvas',
    exportOverwriteBtn: 'Overwrite .canvas?',
    undoNodeBtn: (n) => `↶ Undo (${n})`,
    langBtn: '中文',
    trunkFlag: 'Trunk',
    forkBtn: '+ Fork',
    pinBtn: '🎯 Pin',
    pinnedBtn: '🎯 Pinned',
    clearPillBtn: (x) => `🎯 ${x} ✕`,
    editBtn: '✎ Edit',
    lectureBtn: '📖 Notes',
    locateBtn: '⌖ Locate',
    bookshelfTitle: 'Study Maps',
    newMapBtn: '+ New Map',
    restoreTrashBtn: (n) => `↶ Restore (${n})`,
    confirmDelBtn: 'Confirm?',
    nodesUnit: 'nodes',
    newMapModalTitle: 'Create Study Map',
    topicLabel: 'Topic Title',
    topicPlaceholder: 'e.g., PyTorch Core Pipeline',
    cancel: 'Cancel',
    discardBtn: 'Discard Edits',
    create: 'Create',
    forkFrom: (x) => `↳ Fork from "${x}"`,
    branchKind: 'Node Kind',
    parentField: 'Parent Node',
    rootOption: '— Root (No parent) —',
    questionLabel: 'Question or Node Title',
    questionPlaceholder: 'e.g., Why must we call optimizer.zero_grad() every batch?',
    forkHintMsg: 'Creates a branch card and asks the AI to write a takeaway plus full lecture notes back onto it.',
    forkHintNoMsg: 'Global view: chat actions are unavailable here. Open Study Synapse from a chat side pane for one-click Q&A.',
    cardOnly: 'Card Only',
    newSubsession: '↗ New Thread',
    askHere: 'Ask in Chat',
    editNodeTitle: 'Edit Study Node',
    titleField: 'Title',
    statusField: 'Mastery',
    takeawayField: 'One-line conclusion (takeaway)',
    summaryField: 'Card brief (2–3 lines on canvas)',
    notesField: 'Lecture notes (Markdown: ## headings, | tables |, [links](https://...), `code`, $math$)',
    restorePrevNotesBtn: (n) => `↺ Restore previous version (${n})`,
    codeRefField: 'Workspace file path (optional)',
    deleteNode: 'Delete',
    confirmDeleteNode: 'Confirm Delete?',
    setTrunkBtn: 'Set Trunk',
    saveBtn: 'Save',
    unsavedWarn: 'Unsaved changes — press close/Esc again to discard.',
    takeawayHeading: 'Core conclusion',
    noTakeawayYet: 'No one-line conclusion yet.',
    briefHeading: 'Overview',
    notesHeading: 'Lecture notes',
    noNotesYet: 'This node has no lecture notes yet.',
    fillNotesBtn: '✨ Ask AI to write notes',
    subHeading: (done, total) => `🌿 Sub-branches (${done}/${total} settled)`,
    synthesizeBtn: '✨ AI section wrap-up',
    readMore: 'Read →',
    prevSection: '← Previous',
    nextSection: 'Next →',
    readingPos: (i, n) => `Section ${i} of ${n}`,
    tocTitle: 'Contents',
    notesMissingTag: 'no notes',
    overviewProgress: (m, r, l, tot) => `🟩 ${m} mastered · 🟨 ${r} review · 🟦 ${l} learning · ${tot} nodes`,
    notesCoverage: (k, n) => `${k}/${n} sections have notes`,
    kbBadge: '⌨ dbl-click/Enter: notes · G · F · T',
    shortcutHint: 'Double-click or press Enter on a card to read notes · G full notes · F fit · T trunk · +/- zoom · Esc back · ←/→ prev/next',
    toastPinned: (x) => `Pinned "${x}" to the chat input`,
    toastUnpinned: 'Cleared the chat context pill',
    toastTrashed: 'Map moved to trash (restore from the bookshelf)',
    toastRestored: 'Map restored from trash',
    toastNodeDeleted: 'Node moved to undo stack (click Undo in top bar to restore)',
    toastNodeRestored: (x) => `Restored node "${x}"`,
    toastPrevNotesLoaded: 'Loaded previous lecture notes into editor (click Save to keep)',
    toastBackTrunk: (x) => `Centered on trunk "${x}"`,
    toastLayout: 'Tree layout organized without overlap',
    toastSynced: 'Synced latest map state',
    toastExported: (p) => `Exported .canvas: ${p}`,
    toastExportExists: 'Canvas file already exists — click "Overwrite .canvas?" to replace it',
    toastFileOpenErr: (p) => `Could not open in side pane: ${p}`,
    toastSent: 'Sent to chat',
    promptBranchAsk: ({ map, p, nodeId, question, trunkTitle }) =>
      [
        '[Study Synapse Branch Question]',
        `- Map: "${map.title}" (mapId: ${map.id})`,
        `- Parent node: [${p.id}] "${p.title}"${p.summary ? ` (context: ${p.summary})` : ''}`,
        `- New branch node ID: ${nodeId}`,
        `- Question: ${question}`,
        '',
        `Answer conclusion-first in plain language. Then call study-synapse_synapse upsert_node to update nodeId="${nodeId}" with takeaway (one sentence), summary (2-3 line card brief), notes (structured Markdown lecture notes: ## Core idea / ## Comparison & trade-offs (table) / ## Pitfalls / ## One-line recap), and keep status as "learning" or "review" (do NOT set "mastered" until verified); then call open_synapse and remind me I can return to "${trunkTitle}".`,
      ].join('\n'),
    promptBranchNew: ({ map, p, nodeId, question }) =>
      [
        '[Study Synapse Deep-Dive Thread]',
        `Map: "${map.title}" (mapId: ${map.id}) | Parent: "${p.title}"`,
        p.summary ? `Background: ${p.summary}` : '',
        `Question: ${question}`,
        `After explaining, call study-synapse_synapse upsert_node (mapId="${map.id}", nodeId="${nodeId}") with takeaway, summary, structured Markdown notes, and status "learning" or "review".`,
      ]
        .filter(Boolean)
        .join('\n'),
    promptSynth: ({ map, node, digest }) =>
      [
        '[Study Synapse Section Wrap-up]',
        `- Map: "${map.title}" (mapId: ${map.id})`,
        `- Section node: [${node.id}] "${node.title}"`,
        `- Sub-branch conclusions so far:\n${digest}`,
        '',
        `First call read_study_node (mapId="${map.id}", nodeId="${node.id}") so existing lecture notes are not lost, then synthesize an overarching conclusion for "${node.title}" via upsert_node (takeaway + Markdown notes with a comparison table across sub-branches, key mechanisms, pitfalls, one-line recap), and call open_synapse.`,
      ].join('\n'),
    promptFillNotes: ({ map, node, digest }) =>
      [
        '[Study Synapse Notes Backfill]',
        `- Map: "${map.title}" (mapId: ${map.id})`,
        `- Node: [${node.id}] "${node.title}"`,
        `- Current takeaway: ${node.takeaway || '(none)'}`,
        `- Current summary: ${node.summary || '(none)'}`,
        digest ? `- Sub-branches:\n${digest}` : '',
        '',
        `Write structured Markdown lecture notes for this node based on what we have covered (## Core idea / ## Comparison & trade-offs (table) / ## Pitfalls / ## One-line recap). Label material we have not discussed as "supplement" and unverified numbers as "to verify". Then call upsert_node (mapId="${map.id}", nodeId="${node.id}") to save notes, and call open_synapse.`,
      ]
        .filter(Boolean)
        .join('\n'),
  },
  zh: {
    status: { todo: '⬜ 待学', learning: '🟦 进行中', review: '🟨 待巩固', mastered: '🟩 稳定' },
    kind: { trunk: '● 主干推进', question: '? 追问卡点', branch: '↳ 旁支深挖', code: '</> 代码防线', summary: '★ 收口串联' },
    overviewBtn: '📖 全篇讲义',
    fullLectureTitle: '📖 全篇讲义',
    fullCrumb: '📖 全篇',
    backToCanvas: '← 返回画布',
    backTrunk: '⏎ 回主干',
    addNode: '+ 节点',
    autoLayout: '✦ 排布',
    exportBtn: '导出 .canvas',
    exportOverwriteBtn: '确认覆盖?',
    undoNodeBtn: (n) => `↶ 撤销 (${n})`,
    langBtn: 'EN',
    trunkFlag: '主线锚点',
    forkBtn: '+ 分支追问',
    pinBtn: '🎯 定点',
    pinnedBtn: '🎯 已定点',
    clearPillBtn: (x) => `🎯 ${x} ✕`,
    editBtn: '✎ 编辑',
    lectureBtn: '📖 讲义',
    locateBtn: '⌖ 画布定位',
    bookshelfTitle: '学习地图书架',
    newMapBtn: '+ 新建课题',
    restoreTrashBtn: (n) => `↶ 恢复 (${n})`,
    confirmDelBtn: '确认删?',
    nodesUnit: '节点',
    newMapModalTitle: '新建学习分支地图',
    topicLabel: '课题名称',
    topicPlaceholder: '例如：深入浅出 PyTorch 核心流水线',
    cancel: '取消',
    discardBtn: '放弃修改',
    create: '创建地图',
    forkFrom: (x) => `↳ 从「${x}」拉出分支`,
    branchKind: '分支类型',
    parentField: '挂载父节点',
    rootOption: '— 顶层根节点（无父节点）—',
    questionLabel: '你的问题 / 节点标题',
    questionPlaceholder: '例如：为什么每次反向传播前都要手动清空梯度？',
    forkHintMsg: '创建分支卡片并向 AI 提问，回答后自动把「一句话结论 + 完整讲义」写回这张卡片。',
    forkHintNoMsg: '当前为全局视图，无法发送聊天；从聊天右侧栏打开 Study Synapse 才能一键追问。',
    cardOnly: '仅建卡片',
    newSubsession: '↗ 新子会话深挖',
    askHere: '在本会话追问',
    editNodeTitle: '编辑节点',
    titleField: '标题',
    statusField: '掌握状态',
    takeawayField: '一句话核心结论（takeaway）',
    summaryField: '画布简卡摘要（2~3 行）',
    notesField: '讲义正文（支持 ## 标题、| 表格 |、[链接](https://...)、`代码`、$公式$）',
    restorePrevNotesBtn: (n) => `↺ 载入上一版讲义 (${n})`,
    codeRefField: '关联代码文件（可选）',
    deleteNode: '删除节点',
    confirmDeleteNode: '确认删除?',
    setTrunkBtn: '设为主线锚点',
    saveBtn: '保存',
    unsavedWarn: '有未保存的修改，再点一次关闭或按 Esc 将放弃更改。',
    takeawayHeading: '本节核心结论',
    noTakeawayYet: '暂未提炼一句话结论。',
    briefHeading: '定位概述',
    notesHeading: '讲义正文',
    noNotesYet: '这一节还没有讲义正文。',
    fillNotesBtn: '✨ 让 AI 补写本节讲义',
    subHeading: (done, total) => `🌿 下属分支（已收口 ${done} / 共 ${total}）`,
    synthesizeBtn: '✨ AI 收口本节',
    readMore: '阅读 →',
    prevSection: '← 上一节',
    nextSection: '下一节 →',
    readingPos: (i, n) => `第 ${i} / ${n} 节`,
    tocTitle: '目录',
    notesMissingTag: '缺讲义',
    overviewProgress: (m, r, l, tot) => `🟩 ${m} 稳定 · 🟨 ${r} 待巩固 · 🟦 ${l} 进行中 · 共 ${tot} 节点`,
    notesCoverage: (k, n) => `讲义覆盖 ${k} / ${n} 节`,
    kbBadge: '⌨ 双击/回车=讲义 · G · F · T',
    shortcutHint: '双击卡片或按回车读讲义 · G 全篇讲义 · F 适配全图 · T 回主干 · +/- 缩放 · Esc 返回 · ←/→ 上一节/下一节',
    toastPinned: (x) => `已挂载「${x}」定位胶囊，直接在聊天框输入即可`,
    toastUnpinned: '已清除聊天输入框定位胶囊',
    toastTrashed: '地图已移入回收站（可在书架顶部一键恢复）',
    toastRestored: '已从回收站恢复地图',
    toastNodeDeleted: '节点已移入撤销栈（点顶栏「撤销」可一键恢复）',
    toastNodeRestored: (x) => `已恢复节点「${x}」`,
    toastPrevNotesLoaded: '已载入上一版讲义，核对无误后点「保存」生效',
    toastBackTrunk: (x) => `已回到主干「${x}」`,
    toastLayout: '已按真实卡片高度自动防重叠排布',
    toastSynced: '已同步最新节点',
    toastExported: (p) => `已导出白板：${p}`,
    toastExportExists: '同名白板已存在，再点一次「确认覆盖?」即可替换',
    toastFileOpenErr: (p) => `当前视图无法在侧栏打开文件：${p}`,
    toastSent: '已发送到聊天',
    promptBranchAsk: ({ map, p, nodeId, question, trunkTitle }) =>
      [
        '【Study Synapse 分支追问】',
        `- 地图：《${map.title}》(mapId: ${map.id})`,
        `- 父节点：[${p.id}]「${p.title}」${p.summary ? `（背景：${p.summary}）` : ''}`,
        `- 新分支节点 ID：${nodeId}`,
        `- 我的追问：${question}`,
        '',
        `请先用大白话结论先行解答；答完调用 study-synapse_synapse 的 upsert_node 更新 nodeId="${nodeId}"：takeaway（一句话结论）、summary（2~3 行卡片简述）、notes（结构化 Markdown 讲义：## 核心原理 / ## 对比与权衡（表格）/ ## 易错点与追问防线 / ## 一句话复述），status 保持为 learning 或设为 review（未经闭卷/口头验收不要直接设为 mastered）；然后调用 open_synapse 刷新，并提醒我可以回到主干「${trunkTitle}」。`,
      ].join('\n'),
    promptBranchNew: ({ map, p, nodeId, question }) =>
      [
        '【Study Synapse 独立深挖】',
        `地图：《${map.title}》(mapId: ${map.id}) | 父节点：「${p.title}」`,
        p.summary ? `前置背景：${p.summary}` : '',
        `请用大白话讲透这个问题（结论先行）：${question}`,
        `讲清后调用 study-synapse_synapse 的 upsert_node（mapId="${map.id}", nodeId="${nodeId}"）写入 takeaway、summary、结构化 Markdown notes 讲义，status 设为 learning 或 review。`,
      ]
        .filter(Boolean)
        .join('\n'),
    promptSynth: ({ map, node, digest }) =>
      [
        '【Study Synapse 章节收口】',
        `- 地图：《${map.title}》(mapId: ${map.id})`,
        `- 章节节点：[${node.id}]「${node.title}」`,
        `- 下属分支目前的结论：\n${digest}`,
        '',
        `请先调用 read_study_node（mapId="${map.id}", nodeId="${node.id}"）读取该节点现有讲义以免覆盖丢失，再调用 upsert_node 更新 takeaway（一句话）与 notes（整合原有重点 + 横向对比各子分支的表格、易错点、一句话复述），然后调用 open_synapse 刷新。`,
      ].join('\n'),
    promptFillNotes: ({ map, node, digest }) =>
      [
        '【Study Synapse 讲义补写】',
        `- 地图：《${map.title}》(mapId: ${map.id})`,
        `- 节点：[${node.id}]「${node.title}」`,
        `- 现有结论：${node.takeaway || '（无）'}`,
        `- 现有摘要：${node.summary || '（无）'}`,
        digest ? `- 下属分支：\n${digest}` : '',
        '',
        `请基于我们对话里已讲过的内容，为该节点补写结构化 Markdown 讲义（## 核心原理 / ## 对比与权衡（表格）/ ## 易错点与追问防线 / ## 一句话复述）；对话里没讲到的部分标注「补充」，不确定的数字标注「待核实」。然后调用 upsert_node（mapId="${map.id}", nodeId="${node.id}"）写入 notes，再调用 open_synapse 刷新。`,
      ]
        .filter(Boolean)
        .join('\n'),
  },
};

const NEXT_STATUS = { todo: 'learning', learning: 'review', review: 'mastered', mastered: 'todo' };
const KIND_CLS = { trunk: 'kd-trunk', question: 'kd-question', branch: 'kd-branch', code: 'kd-code', summary: 'kd-summary' };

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
  deletedNodeCount: 0,
  corruptMapFiles: [],
  panX: 40,
  panY: 56,
  zoom: 0.9,
  selectedNodeId: null,
  pinnedNodeId: null,
  view: 'canvas', // 'canvas' | 'lecture'
  lectureMode: 'node', // 'node' | 'full'
  lectureNodeId: null,
  bookshelfOpen: false,
  confirmDeleteMapId: null,
  confirmDeleteTimer: null,
  confirmDeleteNodeId: null,
  confirmDeleteNodeTimer: null,
  confirmExportOverwrite: false,
  confirmExportTimer: null,
  confirmDiscardModal: false,
  modalInitialSnapshot: null,
  modal: null,
  toastTimer: null,
};

const t = () => I18N[state.lang] || I18N.en;

const app = new App({ name: 'Study Synapse', version: SYNAPSE_VERSION }, {}, { autoResize: false });

const shortText = (s, n) => (String(s || '').length > n ? `${String(s).slice(0, n - 1)}…` : String(s || ''));
const findNode = (id) => state.activeMap?.nodes?.find((n) => n.id === id) || null;
const hasNotes = (n) => Boolean(String(n?.notes || '').trim());

function getRenderedCardHeight(node) {
  const el = typeof document !== 'undefined' ? document.getElementById(`node-${node.id}`) : null;
  if (el && el.offsetHeight >= 100) return el.offsetHeight;
  return estimateCardHeight(node);
}

function collectMeasuredCardHeights() {
  const out = {};
  for (const n of state.activeMap?.nodes || []) {
    const el = document.getElementById(`node-${n.id}`);
    if (el && el.offsetHeight >= 100) {
      out[n.id] = el.offsetHeight;
    }
  }
  return out;
}

function digestBranches(nodeId) {
  return collectSubordinateBranches(state.activeMap.nodes, nodeId)
    .map(({ node: b, depth }) => `${'  '.repeat(depth)}- [${b.status}] ${b.title}: ${b.takeaway || b.summary || ''}`)
    .join('\n');
}

function showToast(msg, isError = false) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = `toast show ${isError ? 'err' : ''}`;
  if (state.toastTimer) clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    el.className = 'toast';
  }, 3400);
}

function applyPayload(payload, preserveViewport = false) {
  if (!payload || !payload.activeMap) return;
  const prevMapId = state.activeMap?.id;
  state.activeMap = payload.activeMap;
  if (Array.isArray(payload.mapsList)) state.mapsList = payload.mapsList;
  if (typeof payload.trashCount === 'number') state.trashCount = payload.trashCount;
  state.deletedNodeCount =
    typeof payload.deletedNodeCount === 'number'
      ? payload.deletedNodeCount
      : (payload.activeMap?.deletedNodes?.length || 0);
  if (Array.isArray(payload.corruptMapFiles)) state.corruptMapFiles = payload.corruptMapFiles;

  const mapChanged = prevMapId && prevMapId !== state.activeMap.id;
  if (!preserveViewport || mapChanged || !prevMapId) {
    const vp = state.activeMap.viewport || { panX: 40, panY: 56, zoom: 0.9 };
    state.panX = typeof vp.panX === 'number' ? vp.panX : 40;
    state.panY = typeof vp.panY === 'number' ? vp.panY : 56;
    state.zoom = typeof vp.zoom === 'number' ? vp.zoom : 0.9;
    if (mapChanged && state.pinnedNodeId) clearContextPill(true);
    if (mapChanged) state.view = 'canvas';
  }
  const nodes = state.activeMap.nodes || [];
  if (!state.selectedNodeId || !nodes.some((n) => n.id === state.selectedNodeId)) {
    state.selectedNodeId = state.activeMap.activeNodeId || state.activeMap.trunkNodeId || nodes[0]?.id || null;
  }
  if (state.pinnedNodeId && !nodes.some((n) => n.id === state.pinnedNodeId)) state.pinnedNodeId = null;
  if (state.view === 'lecture' && state.lectureMode === 'node' && !nodes.some((n) => n.id === state.lectureNodeId)) {
    state.lectureMode = 'full';
  }
  renderAll();
}

async function callTool(name, args = {}, { silentError = false } = {}) {
  if (!state.connected) return null;
  try {
    const res = await app.callServerTool({ name, arguments: args });
    if (res?.isError) {
      if (!silentError) showToast(res.content?.[0]?.text || 'Operation failed', true);
      return res;
    }
    return res;
  } catch (err) {
    if (!silentError) showToast(`Error: ${err?.message || err}`, true);
    return null;
  }
}

async function openExternalLink(url) {
  if (!url || !/^https?:\/\//i.test(url)) return;
  if (state.connected && state.hostCaps?.openLinks !== false) {
    try {
      await app.openLink({ url });
      return;
    } catch {
      // Fallback below
    }
  }
  showToast(url);
}

async function sendChatPrompt(text, newThread = false) {
  if (!state.connected || !state.hostCaps?.message) {
    showToast(t().forkHintNoMsg, true);
    return null;
  }
  try {
    const params = { role: 'user', content: [{ type: 'text', text }] };
    if (newThread) params._meta = { 'com.google.antigravity/message': { target: 'new' } };
    const res = await app.sendMessage(params);
    showToast(t().toastSent);
    return res;
  } catch (err) {
    showToast(`Error: ${err?.message || err}`, true);
    return null;
  }
}

async function refreshState() {
  const res = await callTool('app_get_state', { mapId: state.activeMap?.id });
  if (res?.structuredContent) {
    applyPayload(res.structuredContent, true);
    showToast(t().toastSynced);
  }
}

async function attachNodeContextPill(node) {
  if (!state.connected || !node || !state.activeMap) return false;
  if (!state.hostCaps?.updateModelContext) {
    showToast(t().forkHintNoMsg, true);
    return false;
  }
  const trunk = findNode(state.activeMap.trunkNodeId);
  const parent = findNode(node.parentId);
  const ctxLines = [
    '[Study Synapse Focus]',
    `- Map: "${state.activeMap.title}" (mapId: ${state.activeMap.id})`,
    `- Focused Node: [${node.id}] "${node.title}" (${node.kind} / ${node.status})`,
  ];
  if (parent) ctxLines.push(`- Parent Node: [${parent.id}] "${parent.title}"`);
  if (trunk && trunk.id !== node.id) ctxLines.push(`- Active Trunk Anchor: [${trunk.id}] "${trunk.title}"`);
  if (node.summary) ctxLines.push(`- Current Summary: ${node.summary}`);
  ctxLines.push(
    'Answer relative to this node. Before overwriting existing notes, call read_study_node; then record takeaway + summary + Markdown notes via upsert_node and call open_synapse.'
  );
  try {
    await app.updateModelContext({ content: [{ type: 'text', text: ctxLines.join('\n') }] });
    state.pinnedNodeId = node.id;
    renderTopbar();
    updateSelectionDom();
    renderLecture();
    return true;
  } catch {
    return false;
  }
}

async function clearContextPill(silent = false) {
  state.pinnedNodeId = null;
  renderTopbar();
  updateSelectionDom();
  renderLecture();
  if (state.connected && state.hostCaps?.updateModelContext) {
    try {
      await app.updateModelContext({ content: [] });
    } catch {
      // ignore
    }
  }
  if (!silent) showToast(t().toastUnpinned);
}

async function togglePinContext(node) {
  if (!node) return;
  if (state.pinnedNodeId === node.id) {
    await clearContextPill(false);
  } else if (await attachNodeContextPill(node)) {
    showToast(t().toastPinned(node.title));
  }
}

// ---------- Canvas ----------

function getSafeViewportInsets() {
  const topbarEl = document.querySelector('.topbar');
  const zoomBarEl = document.querySelector('.zoom-bar');
  const top = (topbarEl?.offsetHeight || 46) + 18;
  const bottom = (zoomBarEl?.offsetHeight || 34) + 18;
  return { top, bottom, side: 18 };
}

function applyTransform() {
  const stage = document.getElementById('canvas-stage');
  const bg = document.getElementById('canvas-viewport');
  const zoomLabel = document.getElementById('zoom-label');
  if (stage) stage.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
  if (bg) {
    const gridSize = Math.max(10, Math.round(24 * state.zoom));
    bg.style.backgroundSize = `${gridSize}px ${gridSize}px`;
    bg.style.backgroundPosition = `${state.panX}px ${state.panY}px`;
  }
  if (zoomLabel) zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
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
  const insets = getSafeViewportInsets();
  const safeCenterY = insets.top + (rect.height - insets.top - insets.bottom) / 2;
  const cardH = getRenderedCardHeight(node);
  state.panX = Math.round(rect.width / 2 - (node.x + CARD_W / 2) * state.zoom);
  state.panY = Math.round(safeCenterY - (node.y + cardH / 2) * state.zoom);
  applyTransform();
  scheduleSaveViewport();
}

function fitAllNodes() {
  const nodes = state.activeMap?.nodes || [];
  const vpEl = document.getElementById('canvas-viewport');
  if (!vpEl || nodes.length === 0) return;
  const rect = vpEl.getBoundingClientRect();
  const insets = getSafeViewportInsets();

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    const cardH = getRenderedCardHeight(n);
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + CARD_W);
    maxY = Math.max(maxY, n.y + cardH);
  }

  const spanW = Math.max(CARD_W, maxX - minX);
  const spanH = Math.max(160, maxY - minY);
  const availW = Math.max(160, rect.width - insets.side * 2);
  const availH = Math.max(160, rect.height - insets.top - insets.bottom);

  const rawScale = Math.min(availW / spanW, availH / spanH);
  const scale = Math.min(1.05, Math.max(MIN_ZOOM, rawScale));
  state.zoom = Number((Math.floor(scale * 100) / 100).toFixed(2));

  state.panX = Math.round(insets.side + (availW - spanW * state.zoom) / 2 - minX * state.zoom);
  state.panY = Math.round(insets.top + (availH - spanH * state.zoom) / 2 - minY * state.zoom);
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
    const pH = getRenderedCardHeight(parent);
    const cH = getRenderedCardHeight(child);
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
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setText('btn-overview', L.overviewBtn);
  setText('btn-back-trunk', L.backTrunk);
  setText('btn-add-trunk', L.addNode);
  setText('btn-auto-layout', L.autoLayout);
  setText('btn-export', state.confirmExportOverwrite ? L.exportOverwriteBtn : L.exportBtn);
  setText('btn-lang', L.langBtn);
  setText('kb-hint', L.kbBadge);

  const expBtn = document.getElementById('btn-export');
  if (expBtn) {
    expBtn.classList.toggle('confirm-del', state.confirmExportOverwrite);
    expBtn.classList.toggle('primary', !state.confirmExportOverwrite);
  }

  const undoBtn = document.getElementById('btn-undo-node');
  if (undoBtn) {
    if (state.deletedNodeCount > 0) {
      undoBtn.style.display = 'inline-flex';
      undoBtn.textContent = L.undoNodeBtn(state.deletedNodeCount);
    } else {
      undoBtn.style.display = 'none';
    }
  }

  const kbHint = document.getElementById('kb-hint');
  if (kbHint) kbHint.title = L.shortcutHint;

  const titleBtn = document.getElementById('map-title-btn');
  const statsEl = document.getElementById('map-stats');
  const clearPillBtn = document.getElementById('btn-clear-pill');
  const overviewBtn = document.getElementById('btn-overview');
  if (overviewBtn) overviewBtn.classList.toggle('active-tab', state.view === 'lecture' && state.lectureMode === 'full');

  if (state.activeMap) {
    const nodes = state.activeMap.nodes || [];
    const mastered = nodes.filter((n) => n.status === 'mastered').length;
    const review = nodes.filter((n) => n.status === 'review').length;
    if (titleBtn) {
      titleBtn.textContent = `📚 ${shortText(state.activeMap.title, 20)} ▾`;
      titleBtn.title = state.activeMap.title;
    }
    if (statsEl) {
      statsEl.textContent = `${nodes.length} ${L.nodesUnit} · 🟩${mastered} 🟨${review}`;
    }
  }

  if (clearPillBtn) {
    const pinnedNode = state.pinnedNodeId ? findNode(state.pinnedNodeId) : null;
    if (pinnedNode) {
      clearPillBtn.style.display = 'inline-flex';
      clearPillBtn.textContent = L.clearPillBtn(shortText(pinnedNode.title, 12));
    } else {
      clearPillBtn.style.display = 'none';
    }
  }

  renderBookshelf();
}

function renderBookshelf() {
  const panel = document.getElementById('bookshelf-panel');
  if (!panel) return;
  if (!state.bookshelfOpen) {
    panel.style.display = 'none';
    return;
  }
  const L = t();
  const topbarEl = document.querySelector('.topbar');
  panel.style.top = `${(topbarEl?.offsetHeight || 46) + 14}px`;
  panel.style.display = 'block';

  const itemsHtml = state.mapsList
    .map((m) => {
      const isAct = state.activeMap && m.id === state.activeMap.id;
      const isConfirming = state.confirmDeleteMapId === m.id;
      return `
        <div class="shelf-item ${isAct ? 'active' : ''}" data-switch-map="${escapeHtml(m.id)}">
          <div>
            <div class="shelf-title">${escapeHtml(m.title)}</div>
            <div class="shelf-meta">${m.nodeCount} ${escapeHtml(L.nodesUnit)} · 🟩 ${m.masteredCount} · 🟨 ${m.reviewCount}</div>
          </div>
          <button class="${isConfirming ? 'btn sm confirm-del' : 'icon-btn danger'}" data-del-map="${escapeHtml(m.id)}" aria-label="${escapeHtml(L.deleteNode)}">${
            isConfirming ? escapeHtml(L.confirmDelBtn) : '✕'
          }</button>
        </div>`;
    })
    .join('');

  panel.innerHTML = `
    <div class="shelf-header">
      <span>${escapeHtml(L.bookshelfTitle)}</span>
      <div class="shelf-head-actions">
        ${state.trashCount > 0 ? `<button class="btn sm" id="shelf-restore-btn">${escapeHtml(L.restoreTrashBtn(state.trashCount))}</button>` : ''}
        <button class="btn sm primary" id="shelf-new-btn">${escapeHtml(L.newMapBtn)}</button>
      </div>
    </div>
    ${itemsHtml}
  `;

  panel.querySelector('#shelf-new-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.bookshelfOpen = false;
    renderBookshelf();
    openModal({ type: 'newMap' });
  });

  panel.querySelector('#shelf-restore-btn')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    const res = await callTool('app_manage_map', { action: 'restore_trash' });
    if (res?.structuredContent) {
      state.bookshelfOpen = false;
      applyPayload(res.structuredContent, false);
      showToast(L.toastRestored);
    }
  });

  panel.querySelectorAll('[data-switch-map]').forEach((el) => {
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-del-map]')) return;
      const id = el.getAttribute('data-switch-map');
      state.bookshelfOpen = false;
      const res = await callTool('app_manage_map', { action: 'switch', mapId: id });
      if (res?.structuredContent) applyPayload(res.structuredContent, false);
    });
  });

  panel.querySelectorAll('[data-del-map]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-del-map');
      if (state.confirmDeleteMapId !== id) {
        state.confirmDeleteMapId = id;
        if (state.confirmDeleteTimer) clearTimeout(state.confirmDeleteTimer);
        state.confirmDeleteTimer = setTimeout(() => {
          state.confirmDeleteMapId = null;
          if (state.bookshelfOpen) renderBookshelf();
        }, 3500);
        renderBookshelf();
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
    const kdCls = KIND_CLS[node.kind] || 'kd-branch';
    const isPinned = node.id === state.pinnedNodeId;
    const kindText = L.kind[node.kind] || L.kind.branch;
    const statusText = L.status[node.status] || L.status.todo;
    card.id = `node-${node.id}`;
    card.className = `syn-card ${kdCls} ${node.id === state.selectedNodeId ? 'selected' : ''}`;
    card.tabIndex = 0;
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', `${node.title} (${kindText}, ${statusText})`);
    card.style.left = `${node.x}px`;
    card.style.top = `${node.y}px`;
    card.innerHTML = `
      <div class="card-header" data-drag-handle="1">
        <span class="kind-badge ${kdCls}">${escapeHtml(kindText)}${hasNotes(node) ? ' <span class="notes-flag">📖</span>' : ''}</span>
        <div class="card-header-right">
          ${node.id === trunkId ? `<span class="trunk-flag">${escapeHtml(L.trunkFlag)}</span>` : ''}
          <button class="status-pill" data-action="cycle-status" aria-label="${escapeHtml(statusText)}">${escapeHtml(statusText)}</button>
        </div>
      </div>
      <div class="card-title">${escapeHtml(node.title)}</div>
      ${node.question ? `<div class="card-question">❓ ${escapeHtml(node.question)}</div>` : ''}
      ${node.summary ? `<div class="card-summary">${escapeHtml(node.summary)}</div>` : ''}
      ${node.takeaway ? `<div class="card-takeaway">💡 ${escapeHtml(node.takeaway)}</div>` : ''}
      ${node.codeRef ? `<button type="button" class="card-coderef" data-action="open-code">📄 ${escapeHtml(node.codeRef)}</button>` : ''}
      <div class="card-actions">
        <button class="act-btn primary-act" data-action="fork">${escapeHtml(L.forkBtn)}</button>
        <button class="act-btn ${isPinned ? 'pinned-act' : ''}" data-action="pin-context">${escapeHtml(isPinned ? L.pinnedBtn : L.pinBtn)}</button>
        <button class="act-btn lecture-act" data-action="lecture">${escapeHtml(L.lectureBtn)}</button>
        <button class="act-btn icon-only" data-action="edit" title="${escapeHtml(L.editBtn)}" aria-label="${escapeHtml(L.editBtn)}">✎</button>
      </div>`;

    const header = card.querySelector('[data-drag-handle="1"]');
    let dragStart = null;
    header.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.stopPropagation();
      header.setPointerCapture(e.pointerId);
      dragStart = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y, moved: false };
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
      if (didMove) scheduleSaveViewport([{ id: node.id, x: node.x, y: node.y }]);
      else selectNode(node);
    });

    card.addEventListener('focus', () => {
      selectNode(node);
    });

    card.addEventListener('keydown', (e) => {
      if (e.target !== card) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLecture(node.id);
      } else if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        openModal({ type: 'edit', node });
      }
    });

    card.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) {
        if (!e.target.closest('[data-drag-handle]')) selectNode(node);
        return;
      }
      e.stopPropagation();
      const act = actionEl.getAttribute('data-action');
      if (act === 'cycle-status') cycleNodeStatus(node);
      else if (act === 'fork') {
        selectNode(node);
        openModal({ type: 'fork', parentNode: node });
      } else if (act === 'pin-context') {
        selectNode(node);
        togglePinContext(node);
      } else if (act === 'lecture') openLecture(node.id);
      else if (act === 'edit') {
        selectNode(node);
        openModal({ type: 'edit', node });
      } else if (act === 'open-code' && node.codeRef) openCodeFileInPane(node.codeRef);
    });
    card.addEventListener('dblclick', (e) => {
      if (e.target.closest('button')) return;
      openLecture(node.id);
    });

    container.appendChild(card);
  }
  requestAnimationFrame(() => renderEdges());
}

function cycleNodeStatus(node) {
  const nextStatus = NEXT_STATUS[node.status] || 'todo';
  node.status = nextStatus;
  renderAll();
  callTool('app_save_node', { mapId: state.activeMap.id, nodeId: node.id, status: nextStatus, setActive: false }).then((res) => {
    if (res?.structuredContent) applyPayload(res.structuredContent, true);
  });
}

function selectNode(node) {
  if (!node || state.selectedNodeId === node.id) return;
  state.selectedNodeId = node.id;
  updateSelectionDom();
  callTool('app_focus_node', { mapId: state.activeMap.id, nodeId: node.id, markAsTrunk: false });
}

// ---------- Lecture (full-page reader) ----------

function openLecture(nodeId) {
  if (!findNode(nodeId)) return;
  state.view = 'lecture';
  state.lectureMode = 'node';
  state.lectureNodeId = nodeId;
  state.bookshelfOpen = false;
  if (state.selectedNodeId !== nodeId) {
    state.selectedNodeId = nodeId;
    updateSelectionDom();
  }
  renderTopbar();
  renderLecture();
}

function openFullLecture(scrollToId = null) {
  state.view = 'lecture';
  state.lectureMode = 'full';
  state.bookshelfOpen = false;
  renderTopbar();
  renderLecture();
  if (scrollToId) {
    requestAnimationFrame(() => document.getElementById(`sec-${scrollToId}`)?.scrollIntoView({ block: 'start' }));
  }
}

function closeLecture() {
  const focusId = state.lectureMode === 'node' ? state.lectureNodeId : state.selectedNodeId;
  state.view = 'canvas';
  renderLecture();
  const node = findNode(focusId);
  if (node) {
    state.selectedNodeId = node.id;
    updateSelectionDom();
    centerOnNode(node);
  }
}

function lectureNeighbors(order, nodeId) {
  const idx = order.findIndex((e) => e.node.id === nodeId);
  return {
    idx,
    prev: idx > 0 ? order[idx - 1].node : null,
    next: idx >= 0 && idx < order.length - 1 ? order[idx + 1].node : null,
  };
}

function buildSubBranchesHtml(node, L) {
  const subs = collectSubordinateBranches(state.activeMap.nodes, node.id);
  if (subs.length === 0) return '';
  const settled = subs.filter(({ node: b }) => b.takeaway || b.status === 'mastered' || b.status === 'review').length;
  const canMessage = Boolean(state.hostCaps?.message);
  const cards = subs
    .map(
      ({ node: b, depth }) => `
      <div class="sub-card" style="margin-left:${depth * 16}px" data-act="open" data-id="${escapeHtml(b.id)}">
        <div class="sub-card-head">
          <span>${STATUS_ICON[b.status] || '⬜'}</span>
          <span class="sub-title">${escapeHtml(b.title)}</span>
          ${hasNotes(b) ? '<span class="notes-flag">📖</span>' : ''}
          <span class="sub-go">${escapeHtml(L.readMore)}</span>
        </div>
        ${
          b.takeaway
            ? `<div class="sub-takeaway">💡 ${inlineMd(b.takeaway)}</div>`
            : b.summary
            ? `<div class="sub-summary">${inlineMd(b.summary)}</div>`
            : ''
        }
      </div>`
    )
    .join('');
  return `
    <section class="sub-sec">
      <div class="sub-head">
        <span>${escapeHtml(L.subHeading(settled, subs.length))}</span>
        ${canMessage ? `<button class="btn sm" data-act="synth" data-id="${escapeHtml(node.id)}">${escapeHtml(L.synthesizeBtn)}</button>` : ''}
      </div>
      ${cards}
    </section>`;
}

function buildNodeLectureHtml(order, L) {
  const nodes = state.activeMap.nodes;
  const node = findNode(state.lectureNodeId);
  const { idx, prev, next } = lectureNeighbors(order, node.id);
  const kdCls = KIND_CLS[node.kind] || 'kd-branch';
  const isPinned = state.pinnedNodeId === node.id;
  const canMessage = Boolean(state.hostCaps?.message);
  const crumbs = buildSemanticBreadcrumb(nodes, node);
  const crumbsHtml = [
    `<button class="crumb-link" data-act="full">${escapeHtml(L.fullCrumb)}</button>`,
    ...crumbs.map((c, i) =>
      i === crumbs.length - 1
        ? `<span class="crumb-cur">${escapeHtml(shortText(c.title, 20))}</span>`
        : `<button class="crumb-link" data-act="open" data-id="${escapeHtml(c.id)}">${escapeHtml(shortText(c.title, 14))}</button>`
    ),
  ].join('<span class="crumb-sep">›</span>');

  const notesHtml = hasNotes(node)
    ? `<div class="md-body">${renderMarkdown(node.notes)}</div>`
    : `<div class="notes-empty">
         <span>${escapeHtml(L.noNotesYet)}</span>
         ${canMessage ? `<button class="btn sm primary" data-act="fill" data-id="${escapeHtml(node.id)}">${escapeHtml(L.fillNotesBtn)}</button>` : ''}
       </div>`;

  const pagerHtml = `
    <nav class="pager">
      ${
        prev
          ? `<button class="pager-btn" data-act="open" data-id="${escapeHtml(prev.id)}"><span>${escapeHtml(L.prevSection)}</span><b>${escapeHtml(prev.title)}</b></button>`
          : '<span></span>'
      }
      ${
        next
          ? `<button class="pager-btn next" data-act="open" data-id="${escapeHtml(next.id)}"><span>${escapeHtml(L.nextSection)}</span><b>${escapeHtml(next.title)}</b></button>`
          : '<span></span>'
      }
    </nav>`;

  return `
    <header class="lec-head">
      <button class="btn sm" data-act="back">${escapeHtml(L.backToCanvas)}</button>
      <div class="lec-crumbs">${crumbsHtml}</div>
      <button class="icon-btn" data-act="sync" title="Sync" aria-label="Sync">↻</button>
    </header>
    <div class="lec-scroll">
      <article class="lec-article">
        <div class="lec-meta">
          <span class="kind-badge ${kdCls}">${escapeHtml(L.kind[node.kind] || L.kind.branch)}</span>
          <button class="status-pill" data-act="cycle" data-id="${escapeHtml(node.id)}">${escapeHtml(L.status[node.status] || L.status.todo)}</button>
          <span class="lec-pos">${escapeHtml(L.readingPos(idx + 1, order.length))}</span>
        </div>
        <h1 class="lec-title">${escapeHtml(node.title)}</h1>
        <div class="takeaway-banner ${node.takeaway ? '' : 'empty'}">
          <div class="sec-kicker">💡 ${escapeHtml(L.takeawayHeading)}</div>
          <div class="takeaway-text">${node.takeaway ? inlineMd(node.takeaway) : escapeHtml(L.noTakeawayYet)}</div>
        </div>
        ${node.question ? `<blockquote class="lec-question">❓ ${inlineMd(node.question)}</blockquote>` : ''}
        ${node.summary ? `<div class="lec-brief"><div class="sec-label">📌 ${escapeHtml(L.briefHeading)}</div>${inlineMd(node.summary)}</div>` : ''}
        <section class="lec-notes">
          <div class="sec-label">📖 ${escapeHtml(L.notesHeading)}</div>
          ${notesHtml}
        </section>
        ${node.codeRef ? `<button type="button" class="card-coderef" data-act="code" data-id="${escapeHtml(node.id)}">📄 ${escapeHtml(node.codeRef)}</button>` : ''}
        ${buildSubBranchesHtml(node, L)}
        ${pagerHtml}
      </article>
    </div>
    <footer class="lec-foot">
      <button class="btn sm primary" data-act="fork" data-id="${escapeHtml(node.id)}">${escapeHtml(L.forkBtn)}</button>
      <button class="btn sm ${isPinned ? 'pinned-btn' : ''}" data-act="pin" data-id="${escapeHtml(node.id)}">${escapeHtml(isPinned ? L.pinnedBtn : L.pinBtn)}</button>
      <button class="btn sm" data-act="edit" data-id="${escapeHtml(node.id)}">${escapeHtml(L.editBtn)}</button>
      <button class="btn sm" data-act="locate" data-id="${escapeHtml(node.id)}">${escapeHtml(L.locateBtn)}</button>
    </footer>`;
}

function buildFullLectureHtml(order, L) {
  const nodes = state.activeMap.nodes;
  const mastered = nodes.filter((n) => n.status === 'mastered').length;
  const review = nodes.filter((n) => n.status === 'review').length;
  const learning = nodes.filter((n) => n.status === 'learning').length;
  const withNotes = nodes.filter(hasNotes).length;
  const pct = nodes.length ? Math.round(((mastered + review * 0.6) / nodes.length) * 100) : 0;

  const tocHtml = order
    .map(({ node: n, depth, chapter }) => {
      const missing = n.status !== 'todo' && !hasNotes(n);
      return `<button class="toc-item ${chapter ? 'is-chapter' : ''}" style="--d:${depth}" data-act="toc" data-id="${escapeHtml(n.id)}">${
        STATUS_ICON[n.status] || '⬜'
      } ${escapeHtml(n.title)}${missing ? ` <span class="miss-tag">${escapeHtml(L.notesMissingTag)}</span>` : ''}</button>`;
    })
    .join('');

  const sectionsHtml = order
    .map(({ node: n, depth, chapter }) => {
      const lvl = chapter ? 2 : Math.min(4, 2 + depth);
      return `
      <section class="full-sec ${chapter ? 'is-chapter' : ''}" id="sec-${escapeHtml(n.id)}" style="--d:${chapter ? 0 : depth}">
        <h${lvl} class="full-sec-title">
          <span>${STATUS_ICON[n.status] || '⬜'} ${escapeHtml(n.title)}</span>
          <button class="icon-btn" data-act="open" data-id="${escapeHtml(n.id)}" title="${escapeHtml(L.lectureBtn)}" aria-label="${escapeHtml(L.lectureBtn)}">↗</button>
        </h${lvl}>
        ${n.takeaway ? `<div class="full-takeaway">💡 ${inlineMd(n.takeaway)}</div>` : ''}
        ${n.summary ? `<div class="full-summary">${inlineMd(n.summary)}</div>` : ''}
        ${hasNotes(n) ? `<div class="md-body">${renderMarkdown(n.notes)}</div>` : ''}
      </section>`;
    })
    .join('');

  return `
    <header class="lec-head">
      <button class="btn sm" data-act="back">${escapeHtml(L.backToCanvas)}</button>
      <div class="lec-crumbs"><span class="crumb-cur">${escapeHtml(L.fullLectureTitle)}</span></div>
      <button class="icon-btn" data-act="sync" title="Sync" aria-label="Sync">↻</button>
    </header>
    <div class="lec-scroll">
      <article class="lec-article">
        <h1 class="lec-title">${escapeHtml(state.activeMap.title)}</h1>
        <div class="full-stats">${escapeHtml(L.overviewProgress(mastered, review, learning, nodes.length))} · ${escapeHtml(L.notesCoverage(withNotes, nodes.length))}</div>
        <div class="full-bar"><div class="full-bar-fill" style="width:${pct}%"></div></div>
        <nav class="toc-box">
          <div class="toc-title">${escapeHtml(L.tocTitle)}</div>
          ${tocHtml}
        </nav>
        ${sectionsHtml}
      </article>
    </div>`;
}

function renderLecture() {
  const page = document.getElementById('lecture-page');
  if (!page) return;
  if (state.view !== 'lecture' || !state.activeMap) {
    page.style.display = 'none';
    page.innerHTML = '';
    page.dataset.target = '';
    return;
  }
  if (state.lectureMode === 'node' && !findNode(state.lectureNodeId)) state.lectureMode = 'full';
  const L = t();
  const order = getReadingOrder(state.activeMap.nodes || []);
  const targetKey = state.lectureMode === 'full' ? `full:${state.activeMap.id}` : `node:${state.lectureNodeId}`;
  const oldScroller = page.querySelector('.lec-scroll');
  const keepScroll = oldScroller && page.dataset.target === targetKey ? oldScroller.scrollTop : 0;
  page.style.display = 'flex';
  page.innerHTML = state.lectureMode === 'full' ? buildFullLectureHtml(order, L) : buildNodeLectureHtml(order, L);
  page.dataset.target = targetKey;
  const scroller = page.querySelector('.lec-scroll');
  if (scroller) scroller.scrollTop = keepScroll;
}

async function handleLectureClick(e) {
  const linkEl = e.target.closest('a[data-ext-url]');
  if (linkEl) {
    e.preventDefault();
    e.stopPropagation();
    await openExternalLink(linkEl.getAttribute('data-ext-url'));
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el || !state.activeMap) return;
  const act = el.dataset.act;
  const node = el.dataset.id ? findNode(el.dataset.id) : null;
  const L = t();
  switch (act) {
    case 'back':
      closeLecture();
      break;
    case 'full':
      openFullLecture(state.lectureNodeId);
      break;
    case 'open':
      if (node) openLecture(node.id);
      break;
    case 'toc':
      if (node) document.getElementById(`sec-${node.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    case 'sync':
      await refreshState();
      break;
    case 'cycle':
      if (node) cycleNodeStatus(node);
      break;
    case 'fork':
      if (node) openModal({ type: 'fork', parentNode: node });
      break;
    case 'pin':
      if (node) togglePinContext(node);
      break;
    case 'edit':
      if (node) openModal({ type: 'edit', node });
      break;
    case 'locate':
      if (node) {
        state.lectureNodeId = node.id;
        closeLecture();
      }
      break;
    case 'code':
      if (node?.codeRef) openCodeFileInPane(node.codeRef);
      break;
    case 'fill':
      if (node) await sendChatPrompt(L.promptFillNotes({ map: state.activeMap, node, digest: digestBranches(node.id) }));
      break;
    case 'synth':
      if (node) await sendChatPrompt(L.promptSynth({ map: state.activeMap, node, digest: digestBranches(node.id) }));
      break;
    default:
      break;
  }
}

async function openCodeFileInPane(rawPath) {
  const uri = resolveCodeFileUri(rawPath);
  if (!uri) {
    showToast(rawPath);
    return;
  }
  try {
    const res = await app.request(
      { method: 'com.google.antigravity/toggle-aux-pane', params: { tabType: 'fileView', uri } },
      TOGGLE_AUX_PANE_SCHEMA
    );
    if (res?.isError) {
      showToast(t().toastFileOpenErr(rawPath), true);
    }
  } catch {
    showToast(t().toastFileOpenErr(rawPath), true);
  }
}

// ---------- Modals ----------

function collectDescendantIds(nodes, rootId) {
  const blocked = new Set([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const item of nodes) {
      if (item.parentId && blocked.has(item.parentId) && !blocked.has(item.id)) {
        blocked.add(item.id);
        added = true;
      }
    }
  }
  return blocked;
}

function readCurrentModalSnapshot() {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay || !state.modal) return '';
  if (state.modal.type === 'edit') {
    return JSON.stringify({
      title: overlay.querySelector('#ed-title')?.value ?? '',
      kind: overlay.querySelector('#ed-kind')?.value ?? '',
      status: overlay.querySelector('#ed-status')?.value ?? '',
      parentId: overlay.querySelector('#ed-parent')?.value ?? '',
      takeaway: overlay.querySelector('#ed-takeaway')?.value ?? '',
      summary: overlay.querySelector('#ed-summary')?.value ?? '',
      notes: overlay.querySelector('#ed-notes')?.value ?? '',
      codeRef: overlay.querySelector('#ed-coderef')?.value ?? '',
    });
  }
  if (state.modal.type === 'fork') {
    return JSON.stringify({
      q: overlay.querySelector('#fork-question')?.value ?? '',
    });
  }
  return '';
}

function isModalDirty() {
  if (!state.modal || !state.modalInitialSnapshot) return false;
  return readCurrentModalSnapshot() !== state.modalInitialSnapshot;
}

function openModal(modalCfg) {
  state.modal = modalCfg;
  state.confirmDiscardModal = false;
  state.confirmDeleteNodeId = null;
  if (state.confirmDeleteNodeTimer) clearTimeout(state.confirmDeleteNodeTimer);
  renderModal();
  state.modalInitialSnapshot = readCurrentModalSnapshot();
}

function requestCloseModal(force = false) {
  if (!force && isModalDirty() && !state.confirmDiscardModal) {
    state.confirmDiscardModal = true;
    showToast(t().unsavedWarn, true);
    const closeBtn = document.getElementById('modal-close');
    if (closeBtn) closeBtn.classList.add('confirm-del');
    return false;
  }
  state.modal = null;
  state.modalInitialSnapshot = null;
  state.confirmDiscardModal = false;
  state.confirmDeleteNodeId = null;
  if (state.confirmDeleteNodeTimer) clearTimeout(state.confirmDeleteNodeTimer);
  renderModal();
  return true;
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
        <div class="modal-head"><span>${escapeHtml(L.newMapModalTitle)}</span><button class="icon-btn" id="modal-close" aria-label="${escapeHtml(L.cancel)}">✕</button></div>
        <label class="field-label" for="new-map-title">${escapeHtml(L.topicLabel)}</label>
        <input id="new-map-title" class="text-input" placeholder="${escapeHtml(L.topicPlaceholder)}" />
        <div class="modal-foot">
          <button class="btn" id="modal-cancel">${escapeHtml(L.cancel)}</button>
          <button class="btn primary" id="modal-confirm-map">${escapeHtml(L.create)}</button>
        </div>
      </div>`;
    overlay.querySelector('#modal-close').onclick = () => requestCloseModal(true);
    overlay.querySelector('#modal-cancel').onclick = () => requestCloseModal(true);
    overlay.querySelector('#modal-confirm-map').onclick = async () => {
      const title = overlay.querySelector('#new-map-title').value.trim() || 'New Study Map';
      requestCloseModal(true);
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
        <div class="modal-head"><span>${escapeHtml(L.forkFrom(p.title))}</span><button class="icon-btn" id="modal-close" aria-label="${escapeHtml(L.cancel)}">✕</button></div>
        <label class="field-label">${escapeHtml(L.branchKind)}</label>
        <div class="seg-row">
          <button class="seg-btn active" data-kind="question">${escapeHtml(L.kind.question)}</button>
          <button class="seg-btn" data-kind="branch">${escapeHtml(L.kind.branch)}</button>
          <button class="seg-btn" data-kind="code">${escapeHtml(L.kind.code)}</button>
          <button class="seg-btn" data-kind="trunk">${escapeHtml(L.kind.trunk)}</button>
        </div>
        <label class="field-label" for="fork-question">${escapeHtml(L.questionLabel)}</label>
        <textarea id="fork-question" class="text-area" rows="3" placeholder="${escapeHtml(L.questionPlaceholder)}"></textarea>
        <div class="modal-hint">${escapeHtml(canMessage ? L.forkHintMsg : L.forkHintNoMsg)}</div>
        <div class="modal-foot wrap">
          <button class="btn" id="fork-only-card">${escapeHtml(L.cardOnly)}</button>
          ${
            canMessage
              ? `<button class="btn" id="fork-new-conv">${escapeHtml(L.newSubsession)}</button>
                 <button class="btn primary" id="fork-ask-here">${escapeHtml(L.askHere)}</button>`
              : ''
          }
        </div>
      </div>`;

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
      const res = await callTool('app_save_node', {
        mapId: state.activeMap.id,
        parentId: p.id,
        title: shortText(rawText, 34),
        kind: chosenKind,
        status: 'learning',
        question: chosenKind === 'trunk' ? '' : rawText,
        setActive: true,
      });
      if (!res?.structuredContent) return null;
      applyPayload(res.structuredContent, true);
      return { savedNodeId: res.structuredContent.savedNodeId, rawText };
    };

    overlay.querySelector('#modal-close').onclick = () => requestCloseModal(false);
    overlay.querySelector('#fork-only-card').onclick = async () => {
      if (await createBranchNode()) requestCloseModal(true);
    };
    if (canMessage) {
      overlay.querySelector('#fork-ask-here').onclick = async () => {
        const created = await createBranchNode();
        if (!created) return;
        requestCloseModal(true);
        const trunk = findNode(state.activeMap.trunkNodeId) || p;
        await sendChatPrompt(
          L.promptBranchAsk({ map: state.activeMap, p, nodeId: created.savedNodeId, question: created.rawText, trunkTitle: trunk.title })
        );
      };
      overlay.querySelector('#fork-new-conv').onclick = async () => {
        const created = await createBranchNode();
        if (!created) return;
        requestCloseModal(true);
        const msgRes = await sendChatPrompt(
          L.promptBranchNew({ map: state.activeMap, p, nodeId: created.savedNodeId, question: created.rawText }),
          true
        );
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
    const blockedParents = collectDescendantIds(state.activeMap.nodes || [], n.id);
    const parentChoices = (state.activeMap.nodes || []).filter((cand) => !blockedParents.has(cand.id));
    const historyCount = Array.isArray(n.notesHistory) ? n.notesHistory.length : 0;

    overlay.innerHTML = `
      <div class="modal-box wide">
        <div class="modal-head"><span>${escapeHtml(L.editNodeTitle)}</span><button class="icon-btn" id="modal-close" aria-label="${escapeHtml(L.cancel)}">✕</button></div>
        <label class="field-label" for="ed-title">${escapeHtml(L.titleField)}</label>
        <input id="ed-title" class="text-input" value="${escapeHtml(n.title)}" />
        <div class="row-2">
          <div>
            <label class="field-label" for="ed-kind">${escapeHtml(L.branchKind)}</label>
            <select id="ed-kind" class="select-input">
              ${Object.entries(L.kind).map(([k, v]) => `<option value="${k}" ${n.kind === k ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="ed-status">${escapeHtml(L.statusField)}</label>
            <select id="ed-status" class="select-input">
              ${Object.entries(L.status).map(([k, v]) => `<option value="${k}" ${n.status === k ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}
            </select>
          </div>
        </div>
        <label class="field-label" for="ed-parent">${escapeHtml(L.parentField)}</label>
        <select id="ed-parent" class="select-input">
          <option value="" ${!n.parentId ? 'selected' : ''}>${escapeHtml(L.rootOption)}</option>
          ${parentChoices
            .map((cand) => `<option value="${escapeHtml(cand.id)}" ${n.parentId === cand.id ? 'selected' : ''}>${escapeHtml(shortText(cand.title, 42))}</option>`)
            .join('')}
        </select>
        <label class="field-label" for="ed-takeaway">${escapeHtml(L.takeawayField)}</label>
        <input id="ed-takeaway" class="text-input" value="${escapeHtml(n.takeaway)}" />
        <label class="field-label" for="ed-summary">${escapeHtml(L.summaryField)}</label>
        <textarea id="ed-summary" class="text-area" rows="2">${escapeHtml(n.summary)}</textarea>
        <div class="field-head-row">
          <label class="field-label" for="ed-notes">${escapeHtml(L.notesField)}</label>
          ${historyCount > 0 ? `<button type="button" class="btn sm" id="ed-restore-prev">${escapeHtml(L.restorePrevNotesBtn(historyCount))}</button>` : ''}
        </div>
        <textarea id="ed-notes" class="text-area mono" rows="11">${escapeHtml(n.notes || '')}</textarea>
        <label class="field-label" for="ed-coderef">${escapeHtml(L.codeRefField)}</label>
        <input id="ed-coderef" class="text-input" value="${escapeHtml(n.codeRef)}" />
        <div class="modal-foot between">
          <button class="btn danger" id="ed-delete">${escapeHtml(L.deleteNode)}</button>
          <div class="foot-right">
            <button class="btn" id="ed-set-trunk">${escapeHtml(L.setTrunkBtn)}</button>
            <button class="btn primary" id="ed-save">${escapeHtml(L.saveBtn)}</button>
          </div>
        </div>
      </div>`;

    overlay.querySelector('#modal-close').onclick = () => requestCloseModal(false);

    overlay.querySelector('#ed-restore-prev')?.addEventListener('click', () => {
      const prevVer = n.notesHistory?.[n.notesHistory.length - 1];
      if (!prevVer) return;
      overlay.querySelector('#ed-notes').value = prevVer.notes || '';
      showToast(L.toastPrevNotesLoaded);
    });

    const delBtn = overlay.querySelector('#ed-delete');
    delBtn.onclick = async () => {
      if (state.confirmDeleteNodeId !== n.id) {
        state.confirmDeleteNodeId = n.id;
        delBtn.textContent = L.confirmDeleteNode;
        delBtn.classList.add('confirm-del');
        if (state.confirmDeleteNodeTimer) clearTimeout(state.confirmDeleteNodeTimer);
        state.confirmDeleteNodeTimer = setTimeout(() => {
          state.confirmDeleteNodeId = null;
          if (delBtn.isConnected) {
            delBtn.textContent = L.deleteNode;
            delBtn.classList.remove('confirm-del');
          }
        }, 4000);
        return;
      }
      requestCloseModal(true);
      if (state.view === 'lecture' && state.lectureNodeId === n.id) state.lectureMode = 'full';
      const res = await callTool('app_delete_node', { mapId: state.activeMap.id, nodeId: n.id });
      if (res?.structuredContent) {
        applyPayload(res.structuredContent, true);
        showToast(L.toastNodeDeleted);
      }
    };

    overlay.querySelector('#ed-set-trunk').onclick = async () => {
      if (isModalDirty() && !state.confirmDiscardModal) {
        requestCloseModal(false);
        return;
      }
      requestCloseModal(true);
      const res = await callTool('app_focus_node', { mapId: state.activeMap.id, nodeId: n.id, markAsTrunk: true });
      if (res?.structuredContent) applyPayload(res.structuredContent, true);
    };

    overlay.querySelector('#ed-save').onclick = async () => {
      const parentVal = overlay.querySelector('#ed-parent').value.trim();
      const updates = {
        mapId: state.activeMap.id,
        nodeId: n.id,
        parentId: parentVal || null,
        title: overlay.querySelector('#ed-title').value.trim(),
        kind: overlay.querySelector('#ed-kind').value,
        status: overlay.querySelector('#ed-status').value,
        takeaway: overlay.querySelector('#ed-takeaway').value.trim(),
        summary: overlay.querySelector('#ed-summary').value.trim(),
        notes: overlay.querySelector('#ed-notes').value.replace(/\s+$/, ''),
        codeRef: overlay.querySelector('#ed-coderef').value.trim(),
        setActive: false,
      };
      requestCloseModal(true);
      const res = await callTool('app_save_node', updates);
      if (res?.structuredContent) applyPayload(res.structuredContent, true);
    };
  }
}

function renderAll() {
  renderTopbar();
  applyTransform();
  renderNodes();
  renderLecture();
}

function goBackToTrunk() {
  if (!state.activeMap) return;
  const nodes = state.activeMap.nodes;
  const trunk = findNode(state.activeMap.trunkNodeId) || nodes.find((n) => n.kind === 'trunk') || nodes[0];
  if (!trunk) return;
  if (state.view === 'lecture') state.view = 'canvas';
  renderLecture();
  centerOnNode(trunk);
  selectNode(trunk);
  showToast(t().toastBackTrunk(trunk.title));
}

function zoomBy(delta) {
  state.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((state.zoom + delta).toFixed(2))));
  applyTransform();
  scheduleSaveViewport();
}

function setupInteractions() {
  const vp = document.getElementById('canvas-viewport');
  let panDrag = null;
  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.syn-card') || e.target.closest('.bookshelf-panel')) return;
    if (state.bookshelfOpen) {
      state.bookshelfOpen = false;
      state.confirmDeleteMapId = null;
      renderTopbar();
    }
    vp.setPointerCapture(e.pointerId);
    panDrag = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, origPanX: state.panX, origPanY: state.panY };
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
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((prevZoom * (e.deltaY < 0 ? 1.09 : 0.91)).toFixed(3))));
      state.panX = Math.round(mouseX - ((mouseX - state.panX) / prevZoom) * nextZoom);
      state.panY = Math.round(mouseY - ((mouseY - state.panY) / prevZoom) * nextZoom);
      state.zoom = nextZoom;
      applyTransform();
      scheduleSaveViewport();
    },
    { passive: false }
  );

  document.getElementById('lecture-page').addEventListener('click', handleLectureClick);
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') requestCloseModal(false);
  });

  document.getElementById('map-title-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    state.bookshelfOpen = !state.bookshelfOpen;
    state.confirmDeleteMapId = null;
    renderTopbar();
  });
  document.getElementById('btn-overview').addEventListener('click', () => openFullLecture(state.selectedNodeId));
  document.getElementById('btn-clear-pill').addEventListener('click', () => clearContextPill(false));
  document.getElementById('btn-undo-node')?.addEventListener('click', async () => {
    if (!state.activeMap) return;
    const res = await callTool('app_restore_node', { mapId: state.activeMap.id });
    if (res?.structuredContent) {
      applyPayload(res.structuredContent, true);
      const restored = findNode(res.structuredContent.restoredNodeId);
      showToast(t().toastNodeRestored(restored?.title || 'Node'));
    }
  });
  document.getElementById('btn-lang').addEventListener('click', () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    renderAll();
    if (state.modal) renderModal();
  });
  document.getElementById('btn-back-trunk').addEventListener('click', goBackToTrunk);
  document.getElementById('btn-add-trunk').addEventListener('click', () => {
    if (!state.activeMap) return;
    const spine = state.activeMap.nodes.filter(isSpineNode);
    openModal({ type: 'fork', parentNode: spine[spine.length - 1] || state.activeMap.nodes[0] });
  });
  document.getElementById('btn-auto-layout').addEventListener('click', async () => {
    if (!state.activeMap) return;
    const measuredHeights = collectMeasuredCardHeights();
    const res = await callTool('app_auto_layout', { mapId: state.activeMap.id, measuredHeights });
    if (res?.structuredContent) {
      applyPayload(res.structuredContent, false);
      requestAnimationFrame(() => fitAllNodes());
      showToast(t().toastLayout);
    }
  });
  document.getElementById('btn-sync').addEventListener('click', refreshState);
  document.getElementById('btn-export').addEventListener('click', async () => {
    if (!state.activeMap) return;
    const overwrite = state.confirmExportOverwrite;
    state.confirmExportOverwrite = false;
    if (state.confirmExportTimer) clearTimeout(state.confirmExportTimer);
    renderTopbar();

    const res = await callTool('app_export_canvas', { mapId: state.activeMap.id, overwrite }, { silentError: !overwrite });
    if (res?.isError) {
      const errMsg = res.content?.[0]?.text || '';
      if (/already exists/i.test(errMsg) && !overwrite) {
        state.confirmExportOverwrite = true;
        renderTopbar();
        showToast(t().toastExportExists);
        state.confirmExportTimer = setTimeout(() => {
          state.confirmExportOverwrite = false;
          renderTopbar();
        }, 4500);
        return;
      }
      showToast(errMsg || 'Export failed', true);
      return;
    }
    if (res?.structuredContent?.outPath) showToast(t().toastExported(res.structuredContent.outPath));
  });
  document.getElementById('zoom-in').addEventListener('click', () => zoomBy(0.12));
  document.getElementById('zoom-out').addEventListener('click', () => zoomBy(-0.12));
  document.getElementById('zoom-fit').addEventListener('click', fitAllNodes);

  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    const inEditable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable;
    if (e.key === 'Escape') {
      if (state.modal) requestCloseModal(false);
      else if (state.bookshelfOpen) {
        state.bookshelfOpen = false;
        state.confirmDeleteMapId = null;
        renderTopbar();
      } else if (state.view === 'lecture') closeLecture();
      return;
    }
    if (inEditable || state.modal || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();

    if (state.view === 'lecture') {
      if (state.lectureMode === 'node' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const { prev, next } = lectureNeighbors(getReadingOrder(state.activeMap.nodes), state.lectureNodeId);
        const target = e.key === 'ArrowLeft' ? prev : next;
        if (target) {
          e.preventDefault();
          openLecture(target.id);
        }
      } else if (k === 'g') {
        e.preventDefault();
        openFullLecture(state.lectureNodeId);
      }
      return;
    }

    if (k === 'f' || k === '0') {
      e.preventDefault();
      fitAllNodes();
    } else if (k === 't' || k === 'h') {
      e.preventDefault();
      goBackToTrunk();
    } else if (k === 'g') {
      e.preventDefault();
      openFullLecture(state.selectedNodeId);
    } else if (k === 'r' || (e.key === 'Enter' && !e.target?.closest?.('button, a'))) {
      if (state.selectedNodeId) {
        e.preventDefault();
        openLecture(state.selectedNodeId);
      }
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      zoomBy(0.12);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      zoomBy(-0.12);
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
    applyPayload(result.structuredContent, true);
  }
};

app.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

// Debug/preview hook (harmless in production; lets local previews drive the UI without a host).
if (typeof window !== 'undefined') {
  window.__synapseDebug = {
    state,
    applyPayload,
    openLecture,
    openFullLecture,
    closeLecture,
    fitAllNodes,
    resolveCodeFileUri,
  };
}

async function boot() {
  setupInteractions();
  renderTopbar();
  try {
    await app.connect();
    state.connected = true;
    state.hostCaps = app.getHostCapabilities() || {};
    const ctx = app.getHostContext();
    if (ctx?.locale) state.lang = String(ctx.locale).toLowerCase().startsWith('zh') ? 'zh' : 'en';
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    renderAll();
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
