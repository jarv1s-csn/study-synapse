import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { z } from 'zod';
import { safeParse } from '@modelcontextprotocol/sdk/server/zod-compat.js';
import * as mdMod from './ui/markdown.mjs';
import * as storeMod from './server/store.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

function countOverlaps(rects) {
  const pairs = [];
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (ox > 0 && oy > 0) {
        pairs.push(`${a.id}x${b.id}(ox=${ox},oy=${oy})`);
      }
    }
  }
  return pairs;
}

test('A4 + Markdown: links, XSS blocking, code protection, italic/strike, math, task lists, escaped table pipe', () => {
  const html = mdMod.renderMarkdown([
    '## Links & Inline',
    '- Guide: [Datawhale Online](https://datawhalechina.github.io/dive-into-embodied-ai/) and https://pytorch.org/docs',
    '- Evil: [XSS](javascript:alert(1))',
    '- Code protection: `https://not-a-link.test **not bold** $not_math$`',
    '- Formatting: *italic* and **bold** and ~~old~~',
    '- Math: inline $L = \\frac{1}{N}\\sum y_i$ end',
    '$$',
    '\\nabla_\\theta J(\\theta)',
    '$$',
    '- [x] Completed step',
    '- [ ] Pending step',
    '| Expr | Meaning |',
    '| --- | --- |',
    '| `a \\| b` | Bitwise OR |',
  ].join('\n'));

  assert(html.includes('data-ext-url="https://datawhalechina.github.io/dive-into-embodied-ai/"'), 'Markdown link missing data-ext-url');
  assert(html.includes('data-ext-url="https://pytorch.org/docs"'), 'Bare URL not linkified');
  assert(!html.includes('javascript:alert'), 'XSS link scheme must be blocked');
  assert(html.includes('<code class="inline-code">https://not-a-link.test **not bold** $not_math$</code>'), 'Inline code content must stay untouched');
  assert(html.includes('<em>italic</em>'), 'Italic support missing');
  assert(html.includes('<del>old</del>'), 'Strikethrough support missing');
  assert(html.includes('md-math'), 'Math rendering missing');
  assert(html.includes('type="checkbox"') && html.includes('checked'), 'Task list support missing');
  assert(html.includes('Bitwise OR') && html.includes('a | b'), 'Escaped pipe in table cell failed');
});

test('A1: Dynamic card height estimate prevents overlap when adding multiple rich branch nodes', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'synapse-a1-'));
  try {
    assert.equal(typeof storeMod.estimateCardHeight, 'function', 'estimateCardHeight must be exported');
    const store = new storeMod.SynapseStore(tmpDir);
    const map = store.createMap({
      title: 'PyTorch Core Pipeline',
      initialNodes: [
        {
          title: '1. Embodied Overview: 2-Hour Big Picture',
          kind: 'trunk',
          status: 'mastered',
          summary: 'Read Datawhale intro in Chinese to understand industry roles, camera vision vs control.',
          takeaway: 'Focus on camera perception and imitation learning; skip low-level motor loops.',
        },
        {
          title: '2. Hands-on PyTorch Chapters 2-5',
          kind: 'trunk',
          status: 'learning',
          summary: 'Build Dataset, DataLoader, training loop, and checkpoint saving end-to-end.',
          takeaway: 'Master the universal 4-step training pipeline used by every AI model.',
        },
      ],
    });
    const trunk1 = map.nodes[0];
    assert(storeMod.estimateCardHeight(trunk1) >= 210, 'Realistic card height estimate must reflect multi-line fields');

    for (let i = 1; i <= 3; i++) {
      store.upsertNode(map.id, {
        parentId: trunk1.id,
        kind: 'question',
        status: 'learning',
        title: `Follow-up Question ${i}: Why zero_grad?`,
        question: 'Why must we call optimizer.zero_grad() every batch and how does backward accumulate gradients?',
        summary: 'PyTorch accumulates gradients into .grad buffers by default; forgetting zero_grad mixes old directions.',
        takeaway: 'Always clear old gradients before backward() in standard mini-batch loops.',
        notes: '## Core idea\nDetailed notes',
      });
    }

    const updatedMap = store.getMap(map.id);
    const cardRects = updatedMap.nodes.map((n) => ({
      id: n.id,
      x: n.x,
      y: n.y,
      width: 276,
      height: Math.max(245, storeMod.estimateCardHeight(n)),
    }));
    assert.deepEqual(countOverlaps(cardRects), [], 'Auto-placed rich cards must not overlap');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('A2, A3, A5, Corrupt Map: validation, soft-delete + backup + restore, notesHistory + append', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'synapse-a235-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'maps'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'maps', 'map_broken.json'), '{bad json', 'utf8');

    const store = new storeMod.SynapseStore(tmpDir);
    const payload0 = store.getPayload();
    assert(Array.isArray(payload0.corruptMapFiles) && payload0.corruptMapFiles.includes('map_broken.json'), 'Corrupt map files must be surfaced');
    assert.equal(payload0.activeMap.schemaVersion, 2, 'schemaVersion 2 expected');

    const map = store.createMap({ title: 'Safety Test' });
    const countBefore = map.nodes.length;
    assert.throws(
      () => store.upsertNode(map.id, { nodeId: 'n_does_not_exist', title: 'Should Fail' }),
      /not found/i,
      'A3: Bogus nodeId must throw'
    );
    assert.equal(store.getMap(map.id).nodes.length, countBefore, 'A3: Node count unchanged');

    const branch = store.upsertNode(map.id, {
      parentId: map.nodes[0].id,
      kind: 'branch',
      title: 'Original Branch',
      notes: '## V1\nOriginal content',
    }).node;

    store.upsertNode(map.id, { nodeId: branch.id, notes: '## V2\nReplaced content' });
    const v2 = store.getMap(map.id).nodes.find((n) => n.id === branch.id);
    assert.equal(v2.notesHistory?.length, 1, 'A5: Previous notes saved in notesHistory');
    assert.equal(v2.notesHistory[0].notes, '## V1\nOriginal content');

    store.upsertNode(map.id, { nodeId: branch.id, notes: '## V3\nAppended tail', notesMode: 'append' });
    const v3 = store.getMap(map.id).nodes.find((n) => n.id === branch.id);
    assert(v3.notes.includes('Replaced content') && v3.notes.includes('Appended tail'), 'A5: notesMode=append works');

    const sub = store.upsertNode(map.id, { parentId: branch.id, kind: 'question', title: 'Child Node' }).node;
    store.deleteNode(map.id, branch.id);
    assert.equal(store.getMap(map.id).deletedNodes?.length, 1, 'A2: Soft-deleted node stored');
    assert(fs.existsSync(path.join(tmpDir, 'backups')) && fs.readdirSync(path.join(tmpDir, 'backups')).length >= 1, 'A2: Snapshot backup created');

    assert.equal(typeof store.restoreDeletedNode, 'function', 'restoreDeletedNode must exist');
    store.restoreDeletedNode(map.id);
    const restoredMap = store.getMap(map.id);
    assert(restoredMap.nodes.some((n) => n.id === branch.id), 'A2: Deleted node restored');
    assert.equal(restoredMap.nodes.find((n) => n.id === sub.id)?.parentId, branch.id, 'A2: Child re-attached');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('A1b & C4: Export validates .canvas extension, guards overwrite, avoids 320px truncation & overlaps', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'synapse-export-'));
  try {
    const store = new storeMod.SynapseStore(tmpDir);
    const map = store.createMap({
      title: 'Export Geometry Map',
      initialNodes: [
        { title: 'Chapter 1', kind: 'trunk', status: 'mastered', notes: 'Line of detailed markdown notes.\n'.repeat(45) },
        { title: 'Chapter 2', kind: 'trunk', status: 'learning', notes: 'Another long chapter.\n'.repeat(45) },
      ],
    });
    for (let i = 0; i < 3; i++) {
      store.upsertNode(map.id, {
        parentId: map.nodes[0].id,
        kind: 'branch',
        title: `Branch ${i}`,
        notes: 'Branch lecture notes line.\n'.repeat(40),
      });
    }

    assert.throws(
      () => store.exportObsidianCanvas(map.id, path.join(tmpDir, 'not-a-canvas.txt')),
      /\.canvas/i,
      'C4: Must reject non-.canvas extension'
    );
    const out = path.join(tmpDir, 'out.canvas');
    store.exportObsidianCanvas(map.id, out);
    assert.throws(
      () => store.exportObsidianCanvas(map.id, out),
      /exists|overwrite/i,
      'C4: Must guard against silent overwrite'
    );
    store.exportObsidianCanvas(map.id, out, { overwrite: true });
    const parsed = JSON.parse(fs.readFileSync(out, 'utf8'));
    assert(parsed.nodes.some((n) => n.height > 360), 'A1b: Long notes must not be capped at 320px');
    assert.deepEqual(countOverlaps(parsed.nodes), [], 'A1b: Exported .canvas nodes must not overlap');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('MCP Server: read_study_node, A3b title matching, A3 isError, annotations & outputSchema', async () => {
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'synapse-mcp-'));
  const transport = new StdioClientTransport({
    command: 'node',
    args: [path.join(repoRoot, 'src', 'server', 'index.mjs'), '--data-dir', tmpData],
  });
  const client = new Client({ name: 'regression-tester', version: '1.0.0' });
  await client.connect(transport);
  try {
    const { tools } = await client.listTools();
    assert(tools.some((t) => t.name === 'read_study_node'), 'read_study_node tool missing');
    for (const tool of tools) {
      assert(tool.annotations && typeof tool.annotations === 'object', `Tool ${tool.name} missing annotations`);
      assert(tool.outputSchema && typeof tool.outputSchema === 'object', `Tool ${tool.name} missing outputSchema`);
    }

    await client.callTool({
      name: 'create_study_map',
      arguments: {
        title: '春招正规跟学路线：Datawhale 具身导论 + 深入浅出 PyTorch',
        initialNodes: [
          { title: '1. 具身导论', kind: 'trunk', status: 'mastered', notes: '## 核心原理\n摄像头感知与机械臂模仿学习。', takeaway: '抓感知与模仿学习' },
        ],
      },
    });

    const mapsBefore = (await client.callTool({ name: 'app_get_state', arguments: {} })).structuredContent.mapsList.length;
    const fuzzyOpen = await client.callTool({ name: 'open_synapse', arguments: { title: '春招正规跟学' } });
    assert(!fuzzyOpen.isError, 'Substring title should match existing map');
    assert.equal((await client.callTool({ name: 'app_get_state', arguments: {} })).structuredContent.mapsList.length, mapsBefore);

    const unknownOpen = await client.callTool({ name: 'open_synapse', arguments: { title: 'Unrelated Topic XYZ' } });
    assert(unknownOpen.isError, 'Unknown title on open_synapse must return isError without createIfMissing');
    assert.equal((await client.callTool({ name: 'app_get_state', arguments: {} })).structuredContent.mapsList.length, mapsBefore);

    const readRes = await client.callTool({ name: 'read_study_node', arguments: { query: '模仿学习' } });
    assert(!readRes.isError && readRes.content[0].text.includes('模仿学习'), 'read_study_node must return matching notes');

    const badUpsert = await client.callTool({ name: 'upsert_node', arguments: { nodeId: 'n_nonexistent', title: 'Bad' } });
    assert(badUpsert.isError, 'Bogus nodeId must return isError=true');
  } finally {
    await client.close();
    fs.rmSync(tmpData, { recursive: true, force: true });
  }
});

test('UI & Version Contracts: A6 Zod safeParse + Windows URI, C6a tabindex, prompts, single version 1.0.4', () => {
  const toggleSchema = z.object({ isError: z.boolean().optional() }).passthrough();
  assert.equal(safeParse(toggleSchema, { isError: false }).success, true);

  const appSrc = fs.readFileSync(path.join(repoRoot, 'src', 'ui', 'app.mjs'), 'utf8');
  assert(!appSrc.includes('~standard'), 'A6: Hand-rolled ~standard schema must be removed');
  assert(!appSrc.includes("rawPath.split(':')[0]"), 'A6: Windows drive-letter colon bug must be removed');
  assert(appSrc.includes('tabIndex') || appSrc.includes('tabindex'), 'C6a: Cards must set tabindex');
  assert(!appSrc.includes('status "review" or "mastered"') && !appSrc.includes('status 设为 review 或 mastered'), 'Prompts must not auto-mark mastered');

  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  const plug = JSON.parse(fs.readFileSync(path.join(repoRoot, 'plugin.json'), 'utf8'));
  assert.equal(pkg.version, '1.0.4');
  assert.equal(plug.version, '1.0.4');
});
