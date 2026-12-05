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
    --ring-focus: var(--color-ring-primary, #38bdf8);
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
    --ring-focus: var(--color-ring-primary, #0284c7);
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
    font-family: var(--font-sans, 'Microsoft YaHei UI', system-ui, -apple-system, 'Segoe UI', sans-serif);
    font-size: 13px; user-select: none;
  }
  button:focus-visible, .syn-card:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible, a:focus-visible {
    outline: 2px solid var(--ring-focus);
    outline-offset: 2px;
  }
  .topbar {
    position: fixed; top: 10px; left: 10px; right: 10px; z-index: 30;
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
    padding: 6px 10px; background: var(--bg-panel); border: 1px solid var(--border-subtle);
    border-radius: 10px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18); flex-wrap: wrap;
  }
  .topbar-left, .topbar-right { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; min-width: 0; }
  .map-title-btn {
    background: var(--bg-elevated); color: var(--fg-primary); border: 1px solid var(--border-subtle);
    border-radius: 7px; padding: 5px 10px; font-weight: 600; font-size: 12.5px; cursor: pointer;
    max-width: 210px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .map-title-btn:hover { border-color: var(--syn-trunk); }
  .map-stats { font-size: 11.5px; color: var(--fg-secondary); padding: 0 4px; white-space: nowrap; }
  .btn {
    display: inline-flex; align-items: center; justify-content: center;
    background: var(--bg-elevated); color: var(--fg-primary); border: 1px solid var(--border-subtle);
    border-radius: 7px; padding: 4px 8px; font-size: 12px; cursor: pointer; white-space: nowrap;
  }
  .btn:hover, .btn.active-tab { border-color: var(--syn-trunk); color: var(--syn-trunk); }
  .btn.primary { background: var(--syn-trunk); color: #fff; border-color: transparent; font-weight: 600; }
  .btn.danger { color: #ef4444; border-color: rgba(239, 68, 68, 0.45); }
  .btn.confirm-del { background: #ef4444; color: #fff; border-color: transparent; font-weight: 600; }
  .btn.pinned-btn, .pill-clear-btn {
    background: rgba(52, 211, 153, 0.16); color: var(--syn-summary);
    border-color: var(--syn-summary); font-weight: 600;
  }
  .btn.sm { padding: 3px 7px; font-size: 11.5px; }
  .icon-btn {
    background: transparent; color: var(--fg-secondary); border: none; cursor: pointer;
    font-size: 13px; padding: 3px 6px; border-radius: 5px;
  }
  .icon-btn:hover { background: var(--bg-elevated); color: var(--fg-primary); }
  .icon-btn.danger:hover { color: #ef4444; }

  @media (max-width: 640px) {
    .topbar { top: 8px; left: 8px; right: 8px; padding: 5px 7px; gap: 4px; }
    .topbar-left, .topbar-right { gap: 4px; }
    .map-stats { display: none; }
    .map-title-btn { max-width: 144px; padding: 3px 7px; font-size: 11.5px; }
    .btn { padding: 3px 6px; font-size: 11px; border-radius: 6px; }
    .kb-badge { display: none; }
  }

  .bookshelf-panel {
    position: fixed; top: 54px; left: 10px; width: min(320px, calc(100vw - 20px)); max-height: 360px; overflow-y: auto;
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
  .notes-flag { font-size: 10.5px; opacity: 0.9; }
  .trunk-flag { font-size: 10px; padding: 1px 5px; border-radius: 4px; background: rgba(56, 189, 248, 0.16); color: var(--syn-trunk); font-weight: 600; }
  .status-pill { font-size: 10.5px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); color: var(--fg-primary); border-radius: 99px; padding: 1px 7px; cursor: pointer; }
  .card-title { font-weight: 650; font-size: 13.5px; line-height: 1.35; margin-bottom: 5px; user-select: text; }
  .card-question { font-size: 11.5px; color: var(--syn-branch); background: var(--bg-elevated); padding: 4px 7px; border-radius: 6px; margin-bottom: 5px; line-height: 1.4; user-select: text; }
  .card-summary { font-size: 12px; color: var(--fg-secondary); line-height: 1.45; margin-bottom: 6px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; user-select: text; }
  .card-takeaway { font-size: 11.5px; font-weight: 500; color: var(--syn-summary); background: rgba(52, 211, 153, 0.1); padding: 4px 7px; border-radius: 6px; margin-bottom: 6px; line-height: 1.35; user-select: text; }
  .card-coderef {
    display: block; width: 100%; text-align: left; background: transparent; border: none; padding: 0;
    font-family: Consolas, monospace; font-size: 11px; color: var(--syn-code); margin-bottom: 6px;
    text-decoration: underline; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .card-actions { display: flex; gap: 4px; padding-top: 6px; border-top: 1px solid var(--border-subtle); }
  .act-btn { flex: 1; background: var(--bg-elevated); color: var(--fg-secondary); border: 1px solid transparent; border-radius: 6px; padding: 3px 4px; font-size: 11px; cursor: pointer; white-space: nowrap; }
  .act-btn.icon-only { flex: 0 0 26px; text-align: center; }
  .act-btn:hover { color: var(--fg-primary); border-color: var(--border-subtle); }
  .act-btn.primary-act { color: var(--syn-trunk); font-weight: 600; background: rgba(56, 189, 248, 0.11); }
  .act-btn.lecture-act { color: var(--syn-branch); font-weight: 600; background: rgba(167, 139, 250, 0.11); }
  .act-btn.pinned-act { color: var(--syn-summary); font-weight: 600; border-color: var(--syn-summary); background: rgba(52, 211, 153, 0.14); }

  /* Full-Pane Immersive Lecture Page */
  .lecture-page {
    position: fixed; inset: 0; z-index: 42;
    background: var(--bg-canvas);
    display: none; flex-direction: column; overflow: hidden;
  }
  .lec-head {
    display: flex; align-items: center; gap: 8px;
    padding: 9px 14px; background: var(--bg-panel);
    border-bottom: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }
  .lec-crumbs {
    flex: 1; display: flex; align-items: center; gap: 4px; flex-wrap: wrap;
    min-width: 0; font-size: 11.5px;
  }
  .crumb-link {
    background: transparent; border: none; color: var(--syn-trunk); cursor: pointer;
    padding: 2px 4px; border-radius: 4px; font-size: 11.5px; font-weight: 600;
  }
  .crumb-link:hover { background: var(--bg-elevated); text-decoration: underline; }
  .crumb-sep { color: var(--fg-muted); }
  .crumb-cur { color: var(--fg-secondary); font-weight: 600; }

  .lec-scroll {
    flex: 1; overflow-y: auto; padding: 20px 18px 40px; user-select: text;
  }
  .lec-article {
    max-width: 740px; width: 100%; margin: 0 auto;
  }
  .lec-meta {
    display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px;
  }
  .lec-pos { font-size: 11.5px; color: var(--fg-muted); margin-left: auto; }
  .lec-title {
    margin: 0 0 14px; font-size: 20px; font-weight: 750; line-height: 1.32; letter-spacing: -0.01em;
  }
  .takeaway-banner {
    background: rgba(52, 211, 153, 0.11); border: 1px solid rgba(52, 211, 153, 0.36);
    border-left: 4px solid var(--syn-summary);
    border-radius: 10px; padding: 11px 14px; margin-bottom: 16px;
  }
  .takeaway-banner.empty {
    background: var(--bg-panel); border-color: var(--border-subtle); border-left-color: var(--fg-muted);
  }
  .sec-kicker { font-size: 11.5px; font-weight: 700; color: var(--syn-summary); margin-bottom: 4px; }
  .takeaway-banner.empty .sec-kicker { color: var(--fg-secondary); }
  .takeaway-text { font-size: 14px; font-weight: 650; line-height: 1.52; color: var(--fg-primary); }
  .takeaway-banner.empty .takeaway-text { font-weight: 400; font-size: 12.5px; color: var(--fg-muted); }

  .lec-question {
    margin: 0 0 14px; padding: 9px 12px; border-radius: 8px;
    background: var(--bg-panel); border-left: 3px solid var(--syn-branch);
    color: var(--syn-branch); font-size: 13px; line-height: 1.5;
  }
  .lec-brief {
    margin-bottom: 18px; padding: 11px 13px; border-radius: 9px;
    background: var(--bg-panel); border: 1px solid var(--border-subtle);
    font-size: 13px; line-height: 1.6; color: var(--fg-secondary);
  }
  .sec-label {
    font-size: 11.5px; font-weight: 700; color: var(--fg-secondary);
    text-transform: uppercase; letter-spacing: 0.03em; margin-bottom: 8px;
  }
  .lec-notes { margin-bottom: 20px; }
  .notes-empty {
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    padding: 14px; border-radius: 9px; border: 1px dashed var(--border-subtle);
    background: var(--bg-panel); color: var(--fg-muted); font-size: 12.5px;
  }

  /* Rich Markdown Typography, Links, Math, Task Lists & Tables */
  .md-body {
    font-size: 13.5px; line-height: 1.68; color: var(--fg-primary);
  }
  .md-h {
    margin: 18px 0 8px; font-weight: 720; line-height: 1.35; color: var(--syn-trunk);
    padding-bottom: 4px; border-bottom: 1px solid var(--border-subtle);
  }
  h2.md-h, h3.md-h { font-size: 15px; }
  h4.md-h, h5.md-h { font-size: 13.5px; border-bottom: none; margin-bottom: 5px; }
  .md-p { margin: 0 0 10px; }
  .md-link {
    color: var(--syn-trunk); text-decoration: underline; text-underline-offset: 2px;
    cursor: pointer; word-break: break-word;
  }
  .md-link:hover { opacity: 0.85; }
  .md-math {
    font-family: 'Cambria Math', Georgia, Consolas, serif; font-size: 13px;
    background: var(--bg-elevated); padding: 1px 5px; border-radius: 4px;
  }
  .md-math-block {
    margin: 10px 0 14px; padding: 10px 14px; border-radius: 8px;
    background: var(--bg-panel); border: 1px solid var(--border-subtle);
    font-family: 'Cambria Math', Georgia, Consolas, serif; font-size: 13.5px; overflow-x: auto;
  }
  .md-list { margin: 0 0 12px; padding-left: 20px; }
  .md-list li { margin-bottom: 5px; }
  .md-list li.md-task { list-style: none; margin-left: -16px; }
  .md-list li.md-task label { display: inline-flex; align-items: baseline; gap: 6px; }
  .md-quote {
    margin: 10px 0 12px; padding: 8px 12px; border-left: 3px solid var(--syn-trunk);
    background: var(--bg-panel); border-radius: 0 7px 7px 0; color: var(--fg-secondary);
  }
  .md-hr { border: none; border-top: 1px solid var(--border-subtle); margin: 16px 0; }
  .md-pre {
    margin: 10px 0 14px; padding: 11px 13px; border-radius: 8px;
    background: var(--bg-panel); border: 1px solid var(--border-subtle);
    overflow-x: auto; font-family: Consolas, 'Courier New', monospace; font-size: 12px; line-height: 1.5;
  }
  .inline-code {
    font-family: Consolas, 'Courier New', monospace; font-size: 12px;
    background: var(--bg-elevated); border: 1px solid var(--border-subtle);
    padding: 1px 5px; border-radius: 4px;
  }
  .md-table-wrap {
    width: 100%; overflow-x: auto; margin: 10px 0 16px;
    border: 1px solid var(--border-subtle); border-radius: 9px; background: var(--bg-panel);
  }
  .md-table {
    width: 100%; border-collapse: collapse; font-size: 12.5px; line-height: 1.5;
  }
  .md-table th, .md-table td {
    padding: 8px 10px; text-align: left; vertical-align: top;
    border-bottom: 1px solid var(--border-subtle); border-right: 1px solid var(--border-subtle);
  }
  .md-table th:last-child, .md-table td:last-child { border-right: none; }
  .md-table tr:last-child td { border-bottom: none; }
  .md-table th {
    background: var(--bg-elevated); font-weight: 700; color: var(--fg-primary); white-space: nowrap;
  }

  /* Sub-branch Rollup Cards inside Lecture Page */
  .sub-sec {
    margin-top: 22px; padding-top: 16px; border-top: 1.5px solid var(--border-subtle);
  }
  .sub-head {
    display: flex; justify-content: space-between; align-items: center; gap: 8px;
    font-size: 13px; font-weight: 700; margin-bottom: 10px;
  }
  .sub-card {
    background: var(--bg-panel); border: 1px solid var(--border-subtle);
    border-radius: 9px; padding: 10px 12px; margin-bottom: 8px; cursor: pointer;
    transition: border-color 0.14s;
  }
  .sub-card:hover { border-color: var(--syn-trunk); }
  .sub-card-head { display: flex; align-items: center; gap: 6px; font-weight: 650; font-size: 13px; }
  .sub-title { flex: 1; }
  .sub-go { font-size: 11.5px; color: var(--syn-trunk); font-weight: 600; }
  .sub-takeaway { font-size: 12.5px; color: var(--syn-summary); margin-top: 5px; line-height: 1.48; }
  .sub-summary { font-size: 12px; color: var(--fg-secondary); margin-top: 4px; line-height: 1.45; }

  .pager {
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
    margin-top: 26px; padding-top: 16px; border-top: 1px solid var(--border-subtle);
  }
  .pager-btn {
    display: flex; flex-direction: column; gap: 3px; text-align: left;
    padding: 10px 12px; border-radius: 9px; background: var(--bg-panel);
    border: 1px solid var(--border-subtle); color: var(--fg-primary); cursor: pointer;
  }
  .pager-btn.next { text-align: right; }
  .pager-btn:hover { border-color: var(--syn-trunk); }
  .pager-btn span { font-size: 11px; color: var(--fg-muted); }
  .pager-btn b { font-size: 12.5px; color: var(--syn-trunk); }

  .lec-foot {
    display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
    padding: 9px 14px; background: var(--bg-panel); border-top: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }

  /* Full Map Continuous Lecture Mode */
  .full-stats { font-size: 12px; color: var(--fg-secondary); margin-bottom: 8px; }
  .full-bar { height: 6px; background: var(--bg-panel); border-radius: 99px; overflow: hidden; margin-bottom: 16px; }
  .full-bar-fill { height: 100%; background: linear-gradient(90deg, var(--syn-trunk), var(--syn-summary)); }
  .toc-box {
    background: var(--bg-panel); border: 1px solid var(--border-subtle);
    border-radius: 10px; padding: 12px 14px; margin-bottom: 24px;
    display: flex; flex-direction: column; gap: 3px;
  }
  .toc-title { font-size: 11.5px; font-weight: 700; color: var(--fg-secondary); text-transform: uppercase; margin-bottom: 6px; }
  .toc-item {
    background: transparent; border: none; color: var(--fg-primary); text-align: left;
    padding: 4px 6px; padding-left: calc(6px + var(--d, 0) * 16px);
    border-radius: 6px; font-size: 12.5px; cursor: pointer;
  }
  .toc-item.is-chapter { font-weight: 700; margin-top: 4px; color: var(--syn-trunk); }
  .toc-item:hover { background: var(--bg-elevated); }
  .miss-tag {
    font-size: 10px; padding: 1px 5px; border-radius: 4px;
    background: rgba(245, 158, 11, 0.16); color: var(--syn-code); margin-left: 4px;
  }
  .full-sec {
    padding: 16px 0 18px; padding-left: calc(var(--d, 0) * 12px);
    border-bottom: 1px solid var(--border-subtle);
  }
  .full-sec.is-chapter {
    margin-top: 12px; padding-top: 22px; border-top: 2px solid rgba(56, 189, 248, 0.35);
  }
  .full-sec-title {
    margin: 0 0 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
    font-size: 16.5px; font-weight: 730; line-height: 1.35;
  }
  .full-takeaway {
    padding: 8px 12px; border-radius: 8px; margin-bottom: 10px;
    background: rgba(52, 211, 153, 0.1); border-left: 3px solid var(--syn-summary);
    font-size: 13px; font-weight: 600; color: var(--fg-primary); line-height: 1.5;
  }
  .full-summary { font-size: 13px; color: var(--fg-secondary); margin-bottom: 10px; line-height: 1.58; }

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
    width: 100%; max-width: 420px; max-height: 90vh; overflow-y: auto; background: var(--bg-panel);
    border: 1px solid var(--border-subtle); border-radius: 12px; padding: 14px; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
  }
  .modal-box.wide { max-width: 560px; }
  .modal-head { display: flex; justify-content: space-between; align-items: center; font-weight: 650; font-size: 13.5px; margin-bottom: 10px; }
  .field-head-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 8px; margin-bottom: 4px; }
  .field-head-row .field-label { margin: 0; }
  .field-label { display: block; font-size: 11.5px; color: var(--fg-secondary); margin-top: 8px; margin-bottom: 4px; }
  .text-input, .text-area, .select-input {
    width: 100%; background: var(--bg-elevated); color: var(--fg-primary);
    border: 1px solid var(--border-subtle); border-radius: 7px; padding: 7px 9px; font-family: inherit; font-size: 12.5px;
  }
  .text-area.mono { font-family: Consolas, 'Microsoft YaHei UI', monospace; font-size: 12px; line-height: 1.5; }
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
    position: fixed; top: 58px; left: 50%; z-index: 60; max-width: 380px;
    background: var(--bg-panel); color: var(--fg-primary); border: 1px solid var(--syn-trunk);
    border-radius: 8px; padding: 7px 12px; font-size: 12px; opacity: 0; pointer-events: none;
    transform: translate(-50%, -6px); transition: opacity 0.18s, transform 0.18s;
  }
  .toast.show { opacity: 1; transform: translate(-50%, 0); }
  .toast.err { border-color: #ef4444; color: #fca5a5; }
</style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-left">
      <button class="map-title-btn" id="map-title-btn">📚 Study Synapse ▾</button>
      <span class="map-stats" id="map-stats"></span>
      <button class="btn sm pill-clear-btn" id="btn-clear-pill" style="display:none" title="Clear pinned chat context pill"></button>
      <button class="btn sm" id="btn-undo-node" style="display:none" title="Restore last deleted node"></button>
    </div>
    <div class="topbar-right">
      <button class="btn" id="btn-overview" title="Full Study Notes (G)">📖 Full Notes</button>
      <button class="btn" id="btn-back-trunk">⏎ Trunk</button>
      <button class="btn" id="btn-add-trunk">+ Node</button>
      <button class="btn" id="btn-auto-layout">✦ Layout</button>
      <button class="btn" id="btn-sync" title="Sync" aria-label="Sync">↻</button>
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
  <div class="lecture-page" id="lecture-page"></div>
  <div class="zoom-bar">
    <button class="icon-btn" id="zoom-out" aria-label="Zoom out">−</button>
    <span id="zoom-label">90%</span>
    <button class="icon-btn" id="zoom-in" aria-label="Zoom in">+</button>
    <button class="icon-btn" id="zoom-fit" aria-label="Fit all cards">⊡</button>
    <span class="kb-badge" id="kb-hint">⌨ dbl-click: notes</span>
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
