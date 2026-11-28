import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const scriptsDir = path.join(rootDir, 'scripts');
fs.mkdirSync(scriptsDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(__dirname, 'server', 'index.mjs')],
  bundle: true,
  platform: 'node',
  target: ['node20'],
  format: 'esm',
  minify: true,
  banner: {
    js: [
      '#!/usr/bin/env node',
      'import { createRequire as __synCreateRequire } from "node:module";',
      'const require = __synCreateRequire(import.meta.url);',
    ].join('\n'),
  },
  outfile: path.join(scriptsDir, 'mcp-server.mjs'),
});

const uiBuild = await esbuild.build({
  entryPoints: [path.join(__dirname, 'ui', 'app.mjs')],
  bundle: true,
  platform: 'browser',
  target: ['es2022'],
  format: 'iife',
  minify: true,
  write: false,
});

const safeJs = uiBuild.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Study Synapse</title>
<style>
  :root {
    --bg-canvas: var(--color-background-primary, #0f1117);
    --bg-panel: var(--color-background-secondary, #181b24);
    --bg-elevated: var(--color-background-tertiary, #222735);
    --fg-primary: var(--color-text-primary, #eef2ff);
    --fg-secondary: var(--color-text-secondary, #94a3b8);
    --fg-muted: var(--color-text-tertiary, #64748b);
    --border-subtle: var(--color-border-primary, rgba(148, 163, 184, 0.22));
    --syn-trunk: #38bdf8;
    --syn-branch: #a78bfa;
    --syn-code: #f59e0b;
    --syn-summary: #34d399;
    --grid-dot: rgba(148, 163, 184, 0.18);
  }
  [data-theme="light"], html.light {
    --bg-canvas: var(--color-background-primary, #f8fafc);
    --bg-panel: var(--color-background-secondary, #ffffff);
    --bg-elevated: var(--color-background-tertiary, #f1f5f9);
    --fg-primary: var(--color-text-primary, #0f172a);
    --fg-secondary: var(--color-text-secondary, #475569);
    --fg-muted: var(--color-text-tertiary, #64748b);
    --border-subtle: var(--color-border-primary, rgba(15, 23, 42, 0.14));
    --syn-trunk: #0284c7;
    --syn-branch: #7c3aed;
    --syn-code: #d97706;
    --syn-summary: #059669;
    --grid-dot: rgba(15, 23, 42, 0.13);
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%; min-height: 540px;
    overflow: hidden; background: var(--bg-canvas); color: var(--fg-primary);
    font-family: var(--font-sans, system-ui, -apple-system, 'Segoe UI', sans-serif);
    font-size: 13px; user-select: none;
  }
  .topbar {
    position: fixed; top: 10px; left: 10px; right: 10px; z-index: 30;
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 7px 10px; background: var(--bg-panel); border: 1px solid var(--border-subtle);
    border-radius: 10px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18); flex-wrap: wrap;
  }
  .topbar-left, .topbar-right { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .map-title-btn {
    background: var(--bg-elevated); color: var(--fg-primary); border: 1px solid var(--border-subtle);
    border-radius: 7px; padding: 5px 10px; font-weight: 600; font-size: 12.5px; cursor: pointer;
    max-width: 210px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .map-title-btn:hover { border-color: var(--syn-trunk); }
  .map-stats { font-size: 11.5px; color: var(--fg-secondary); padding: 0 4px; }
  .btn {
    background: var(--bg-elevated); color: var(--fg-primary); border: 1px solid var(--border-subtle);
    border-radius: 7px; padding: 4px 9px; font-size: 12px; cursor: pointer;
  }
  .btn:hover { border-color: var(--syn-trunk); }
  .btn.primary { background: var(--syn-trunk); color: #fff; border-color: transparent; font-weight: 600; }
  .btn.danger { color: #ef4444; border-color: rgba(239, 68, 68, 0.45); }
  .btn.confirm-del { background: #ef4444; color: #fff; border-color: transparent; font-weight: 600; }
  .btn.pinned-btn, .pill-clear-btn {
    background: rgba(52, 211, 153, 0.16); color: var(--syn-summary);
    border-color: var(--syn-summary); font-weight: 600;
  }
  .btn.sm { padding: 3px 8px; font-size: 11.5px; }
  .icon-btn {
    background: transparent; color: var(--fg-secondary); border: none; cursor: pointer;
    font-size: 13px; padding: 3px 6px; border-radius: 5px;
  }
  .icon-btn:hover { background: var(--bg-elevated); color: var(--fg-primary); }
  .icon-btn.danger:hover { color: #ef4444; }
  .bookshelf-panel {
    position: fixed; top: 54px; left: 10px; width: 320px; max-height: 360px; overflow-y: auto;
    z-index: 40; background: var(--bg-panel); border: 1px solid var(--border-subtle);
    border-radius: 10px; padding: 10px; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28); display: none;
  }
  .shelf-header {
    display: flex; justify-content: space-between; align-items: center; font-weight: 600;
    margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid var(--border-subtle); gap: 6px;
  }
  .shelf-head-actions { display: flex; gap: 5px; align-items: center; }
  .shelf-item {
    display: flex; justify-content: space-between; align-items: center;
    padding: 7px 8px; border-radius: 7px; cursor: pointer; margin-bottom: 4px; gap: 6px;
  }
  .shelf-item:hover { background: var(--bg-elevated); }
  .shelf-item.active { background: var(--bg-elevated); border-left: 3px solid var(--syn-trunk); }
  .shelf-title { font-weight: 600; font-size: 12.5px; }
  .shelf-meta { font-size: 11px; color: var(--fg-secondary); margin-top: 2px; }
  #canvas-viewport {
    position: relative; width: 100%; height: 100%; cursor: grab;
    background-image: radial-gradient(var(--grid-dot) 1.25px, transparent 1.25px);
    background-size: 24px 24px; touch-action: none;
  }
  #canvas-viewport.grabbing { cursor: grabbing; }
  #canvas-stage { position: absolute; top: 0; left: 0; transform-origin: 0 0; will-change: transform; }
  #edges-layer { position: absolute; top: 0; left: 0; width: 6000px; height: 6000px; pointer-events: none; overflow: visible; }
  .edge-path { fill: none; stroke-width: 2.2; }
  .edge-path.trunk { stroke: var(--syn-trunk); stroke-width: 2.8; }
  .edge-path.branch { stroke: var(--syn-branch); stroke-dasharray: 5 4; }
  .syn-card {
    position: absolute; width: 276px; background: var(--bg-panel);
    border: 1.5px solid var(--border-subtle); border-left-width: 4px; border-radius: 11px;
    padding: 10px 11px; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.16); cursor: pointer;
  }
  .syn-card.kd-trunk { border-left-color: var(--syn-trunk); }
  .syn-card.kd-question, .syn-card.kd-branch { border-left-color: var(--syn-branch); }
  .syn-card.kd-code { border-left-color: var(--syn-code); }
  .syn-card.kd-summary { border-left-color: var(--syn-summary); }
  .syn-card.selected {
    border-color: var(--syn-trunk);
    box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.25), 0 10px 24px rgba(0, 0, 0, 0.24);
  }
  .card-header { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin-bottom: 6px; cursor: grab; }
  .card-header:active { cursor: grabbing; }
  .card-header-right { display: flex; align-items: center; gap: 4px; }
  .kind-badge { font-size: 10.5px; font-weight: 600; padding: 2px 6px; border-radius: 5px; background: var(--bg-elevated); color: var(--fg-secondary); }
  .kind-badge.kd-trunk { color: var(--syn-trunk); }
  .kind-badge.kd-question, .kind-badge.kd-branch { color: var(--syn-branch); }
  .kind-badge.kd-code { color: var(--syn-code); }
  .kind-badge.kd-summary { color: var(--syn-summary); }
  .trunk-flag { font-size: 10px; padding: 1px 5px; border-radius: 4px; background: rgba(56, 189, 248, 0.16); color: var(--syn-trunk); font-weight: 600; }
  .status-pill { font-size: 10.5px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); color: var(--fg-primary); border-radius: 99px; padding: 1px 7px; cursor: pointer; }
  .card-title { font-weight: 650; font-size: 13.5px; line-height: 1.35; margin-bottom: 5px; user-select: text; }
  .card-question { font-size: 11.5px; color: var(--syn-branch); background: var(--bg-elevated); padding: 4px 7px; border-radius: 6px; margin-bottom: 5px; line-height: 1.4; user-select: text; }
  .card-summary { font-size: 12px; color: var(--fg-secondary); line-height: 1.45; margin-bottom: 6px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; user-select: text; }
  .card-takeaway { font-size: 11.5px; font-weight: 500; color: var(--syn-summary); background: rgba(52, 211, 153, 0.1); padding: 4px 7px; border-radius: 6px; margin-bottom: 6px; line-height: 1.35; user-select: text; }
  .card-coderef { font-family: Consolas, monospace; font-size: 11px; color: var(--syn-code); margin-bottom: 6px; text-decoration: underline; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .card-actions { display: flex; gap: 5px; padding-top: 6px; border-top: 1px solid var(--border-subtle); }
  .act-btn { flex: 1; background: var(--bg-elevated); color: var(--fg-secondary); border: 1px solid transparent; border-radius: 6px; padding: 3px 5px; font-size: 11px; cursor: pointer; }
  .act-btn:hover { color: var(--fg-primary); border-color: var(--border-subtle); }
  .act-btn.primary-act { color: var(--syn-trunk); font-weight: 600; background: rgba(56, 189, 248, 0.11); }
  .act-btn.pinned-act { color: var(--syn-summary); font-weight: 600; border-color: var(--syn-summary); background: rgba(52, 211, 153, 0.14); }

  .reading-drawer {
    position: fixed; right: 12px; bottom: 12px; z-index: 35;
    width: min(372px, calc(100% - 24px)); max-height: 50vh;
    background: var(--bg-panel); border: 1.5px solid var(--border-subtle);
    border-radius: 12px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
    display: none; flex-direction: column; overflow: hidden;
  }
  .drawer-head {
    display: flex; justify-content: space-between; align-items: center;
    padding: 8px 11px; border-bottom: 1px solid var(--border-subtle);
  }
  .drawer-badges { display: flex; align-items: center; gap: 6px; }
  .drawer-body { padding: 10px 12px; overflow-y: auto; user-select: text; }
  .drawer-title { font-weight: 700; font-size: 14px; line-height: 1.35; margin-bottom: 7px; }
  .drawer-question { font-size: 12px; color: var(--syn-branch); background: var(--bg-elevated); padding: 6px 8px; border-radius: 7px; margin-bottom: 8px; line-height: 1.45; }
  .drawer-summary { font-size: 12.5px; color: var(--fg-primary); line-height: 1.55; margin-bottom: 8px; }
  .drawer-summary .muted { color: var(--fg-muted); font-style: italic; }
  .drawer-takeaway { font-size: 12px; font-weight: 500; color: var(--syn-summary); background: rgba(52, 211, 153, 0.12); padding: 6px 8px; border-radius: 7px; margin-bottom: 8px; line-height: 1.45; }
  .inline-code { font-family: Consolas, monospace; font-size: 11.5px; background: var(--bg-elevated); padding: 1px 5px; border-radius: 4px; }
  .drawer-nav { border-top: 1px dashed var(--border-subtle); padding-top: 7px; margin-top: 4px; display: flex; flex-direction: column; gap: 5px; }
  .nav-row { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .nav-lbl { font-size: 11px; color: var(--fg-muted); }
  .chip-btn { background: var(--bg-elevated); color: var(--fg-secondary); border: 1px solid var(--border-subtle); border-radius: 99px; padding: 1px 8px; font-size: 11px; cursor: pointer; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .chip-btn:hover { color: var(--syn-trunk); border-color: var(--syn-trunk); }
  .drawer-foot { display: flex; gap: 5px; padding: 8px 11px; border-top: 1px solid var(--border-subtle); background: var(--bg-elevated); flex-wrap: wrap; }

  .zoom-bar {
    position: fixed; bottom: 12px; left: 12px; z-index: 30; display: flex; align-items: center; gap: 4px;
    padding: 4px 7px; background: var(--bg-panel); border: 1px solid var(--border-subtle); border-radius: 8px;
  }
  #zoom-label { font-size: 11.5px; min-width: 40px; text-align: center; color: var(--fg-secondary); }
  .kb-badge { font-size: 10.5px; color: var(--fg-muted); padding-left: 4px; border-left: 1px solid var(--border-subtle); cursor: help; }
  .modal-overlay {
    position: fixed; inset: 0; z-index: 50; background: rgba(0, 0, 0, 0.48);
    display: none; align-items: center; justify-content: center; padding: 14px;
  }
  .modal-box {
    width: 100%; max-width: 400px; background: var(--bg-panel); border: 1px solid var(--border-subtle);
    border-radius: 12px; padding: 14px; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
  }
  .modal-head { display: flex; justify-content: space-between; align-items: center; font-weight: 650; font-size: 13.5px; margin-bottom: 10px; }
  .field-label { display: block; font-size: 11.5px; color: var(--fg-secondary); margin-top: 8px; margin-bottom: 4px; }
  .text-input, .text-area, .select-input {
    width: 100%; background: var(--bg-elevated); color: var(--fg-primary);
    border: 1px solid var(--border-subtle); border-radius: 7px; padding: 7px 9px; font-family: inherit; font-size: 12.5px;
  }
  .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .seg-row { display: flex; gap: 5px; flex-wrap: wrap; }
  .seg-btn { flex: 1; min-width: 78px; background: var(--bg-elevated); color: var(--fg-secondary); border: 1px solid var(--border-subtle); border-radius: 6px; padding: 5px 6px; font-size: 11px; cursor: pointer; }
  .seg-btn.active { border-color: var(--syn-trunk); color: var(--syn-trunk); font-weight: 600; }
  .modal-hint { font-size: 11px; color: var(--fg-muted); margin-top: 8px; line-height: 1.4; }
  .modal-foot { display: flex; justify-content: flex-end; gap: 6px; margin-top: 12px; }
  .modal-foot.wrap { flex-wrap: wrap; }
  .modal-foot.between { justify-content: space-between; }
  .foot-right { display: flex; gap: 6px; }
  .toast {
    position: fixed; top: 58px; right: 14px; z-index: 60; max-width: 320px;
    background: var(--bg-panel); color: var(--fg-primary); border: 1px solid var(--syn-trunk);
    border-radius: 8px; padding: 7px 11px; font-size: 12px; opacity: 0; pointer-events: none;
    transform: translateY(-6px); transition: opacity 0.18s, transform 0.18s;
  }
  .toast.show { opacity: 1; transform: translateY(0); }
  .toast.err { border-color: #ef4444; color: #fca5a5; }
</style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-left">
      <button class="map-title-btn" id="map-title-btn">📚 Study Synapse ▾</button>
      <span class="map-stats" id="map-stats"></span>
      <button class="btn sm pill-clear-btn" id="btn-clear-pill" style="display:none" title="Clear pinned chat context pill"></button>
    </div>
    <div class="topbar-right">
      <button class="btn" id="btn-back-trunk">⏎ Trunk</button>
      <button class="btn" id="btn-add-trunk">+ Node</button>
      <button class="btn" id="btn-auto-layout">✦ Layout</button>
      <button class="btn" id="btn-sync" title="Sync">↻</button>
      <button class="btn" id="btn-lang" title="Switch Language / 切换中英文">中文</button>
      <button class="btn primary" id="btn-export">Export .canvas</button>
    </div>
  </div>
  <div class="bookshelf-panel" id="bookshelf-panel"></div>
  <div id="canvas-viewport">
    <div id="canvas-stage">
      <svg id="edges-layer"></svg>
      <div id="nodes-layer"></div>
    </div>
  </div>
  <div class="reading-drawer" id="reading-drawer"></div>
  <div class="zoom-bar">
    <button class="icon-btn" id="zoom-out">−</button>
    <span id="zoom-label">92%</span>
    <button class="icon-btn" id="zoom-in">+</button>
    <button class="icon-btn" id="zoom-fit">⊡</button>
    <span class="kb-badge" id="kb-hint">⌨ F·T·R</span>
  </div>
  <div class="modal-overlay" id="modal-overlay"></div>
  <div class="toast" id="toast"></div>
  <script>${safeJs}</script>
</body>
</html>
`;

const htmlOut = path.join(scriptsDir, 'app.html');
fs.writeFileSync(htmlOut, html, 'utf8');

const srvSize = (fs.statSync(path.join(scriptsDir, 'mcp-server.mjs')).size / 1024).toFixed(1);
const uiSize = (Buffer.byteLength(html) / 1024).toFixed(1);
console.log(`Release bundles generated:\n  scripts/mcp-server.mjs (${srvSize} KiB)\n  scripts/app.html       (${uiSize} KiB)`);
