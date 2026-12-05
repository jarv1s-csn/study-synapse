import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { SYNAPSE_VERSION, renderMarkdown } from './ui/markdown.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

console.log('1. Validating plugin.json and version single-source-of-truth...');
const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(repoRoot, 'plugin.json'), 'utf8'));
assert.equal(pkg.version, SYNAPSE_VERSION, 'package.json version out of sync with SYNAPSE_VERSION');
assert.equal(manifest.version, SYNAPSE_VERSION, 'plugin.json version out of sync with SYNAPSE_VERSION');

const allowedKeys = new Set([
  '$schema', 'name', 'displayName', 'description', 'version', 'disabled',
  'logo', 'suggestedPrompts', 'skills', 'author', 'homepage', 'repository',
  'license', 'keywords', 'extensions',
]);
for (const k of Object.keys(manifest)) {
  assert(allowedKeys.has(k), `Disallowed top-level key in plugin.json: ${k}`);
}
assert.match(manifest.name, /^[a-z0-9]+(-[a-z0-9]+)*$/, 'Invalid kebab-case plugin name');
assert(!/^(antigravity|gemini|claude|cursor)/i.test(manifest.displayName), 'displayName cannot lead with forbidden brand');
assert(!/\b(plugin|mcp)$/i.test(manifest.displayName), 'displayName should omit Plugin/MCP suffix');
assert(manifest.description.length >= 80 && manifest.description.length <= 200, 'description length out of recommended range');
assert(Array.isArray(manifest.suggestedPrompts) && manifest.suggestedPrompts.length <= 3, 'suggestedPrompts maxItems is 3');
assert(
  typeof manifest.author?.name === 'string' &&
    manifest.author.name.trim().length > 0 &&
    manifest.author?.url?.startsWith('https://'),
  'Invalid author object'
);
assert(fs.existsSync(path.join(repoRoot, manifest.logo)), 'Bundled logo missing');

const skillMd = fs.readFileSync(path.join(repoRoot, 'skills', 'study-synapse', 'SKILL.md'), 'utf8');
assert.match(skillMd, /^---\r?\nname:\s*study-synapse\r?\n/, 'SKILL.md frontmatter name must match folder');

console.log('2. Running cross-platform hardcoded-path audit across tracked files...');
const forbiddenPatterns = [
  /\b[A-Z]:\\\\(Users|node|code|Windows)/i,
  /\b[A-Z]:\/Users\//i,
  /\/Users\/[a-zA-Z0-9._-]+\//,
  /\/home\/[a-zA-Z0-9._-]+\//,
];

function walkTrackedFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.local'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkTrackedFiles(full));
    else results.push(full);
  }
  return results;
}

const trackedFiles = walkTrackedFiles(repoRoot);
for (const file of trackedFiles) {
  if (path.resolve(file) === __filename) continue;
  const content = fs.readFileSync(file, 'utf8');
  for (const pat of forbiddenPatterns) {
    assert(!pat.test(content), `Hardcoded path (${pat}) found in ${path.relative(repoRoot, file)}`);
  }
}

console.log('3. Simulating zero-node_modules clean Marketplace installation...');
const simRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-clean-plugin-'));
const simData = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-clean-data-'));

try {
  for (const rel of ['plugin.json', 'mcp_config.json', 'README.md', 'LICENSE', 'assets', 'scripts', 'skills']) {
    fs.cpSync(path.join(repoRoot, rel), path.join(simRoot, rel), { recursive: true });
  }
  assert(!fs.existsSync(path.join(simRoot, 'node_modules')), 'Simulation dir must not have node_modules');

  const mcpCfg = JSON.parse(fs.readFileSync(path.join(simRoot, 'mcp_config.json'), 'utf8'));
  assert.equal(mcpCfg.mcpServers.synapse.command, 'node', 'MCP command must be cross-platform "node"');

  const serverScript = path.join(simRoot, 'scripts', 'mcp-server.mjs');
  const transport = new StdioClientTransport({
    command: 'node',
    args: [serverScript, '--data-dir', simData],
  });

  const client = new Client({ name: 'marketplace-sim-client', version: SYNAPSE_VERSION });
  await client.connect(transport);

  try {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 14, 'Expected 14 registered tools (5 model-visible + 9 app-only)');
    for (const t of tools) {
      assert(t.annotations && t.outputSchema, `Tool ${t.name} missing annotations or outputSchema`);
    }

    const res = await client.readResource({ uri: 'ui://study-synapse/app.html' });
    const html = res.contents[0].text;
    assert.equal(res.contents[0].mimeType, 'text/html;profile=mcp-app');
    assert(!/<script\s+src=/i.test(html), 'CSP check failed: external script');

    await client.callTool({
      name: 'create_study_map',
      arguments: {
        title: 'Raft Consensus Study',
        initialNodes: [
          { title: '1. Leader Election', kind: 'trunk', status: 'mastered', notes: '## Election\nRandomized timeout.' },
          { title: '2. Log Replication', kind: 'trunk', status: 'learning' },
        ],
      },
    });

    const opened = await client.callTool({ name: 'open_synapse', arguments: {} });
    assert.equal(opened.structuredContent.activeMap.nodes.length, 2);

    const readBack = await client.callTool({
      name: 'read_study_node',
      arguments: { query: 'Randomized timeout' },
    });
    assert(!readBack.isError && readBack.content[0].text.includes('Randomized timeout'), 'read_study_node failed in bundled server');

    const canvasTarget = path.join(simData, 'raft.canvas');
    const exp = await client.callTool({
      name: 'export_obsidian_canvas',
      arguments: { outputPath: canvasTarget },
    });
    assert(!exp.isError);
    const canvasJson = JSON.parse(fs.readFileSync(canvasTarget, 'utf8'));
    assert.equal(canvasJson.nodes.length, 2);
    assert.equal(canvasJson.edges.length, 1);

    const raftMapId = opened.structuredContent.activeMap.id;
    await client.callTool({
      name: 'create_study_map',
      arguments: { title: 'Second Active Map' },
    });
    const stateBefore = await client.callTool({ name: 'app_get_state', arguments: {} });
    const secondMapId = stateBefore.structuredContent.activeMap.id;
    assert.notEqual(secondMapId, raftMapId);

    await client.callTool({
      name: 'export_obsidian_canvas',
      arguments: { mapId: raftMapId, outputPath: path.join(simData, 'raft2.canvas') },
    });
    const stateAfterRead = await client.callTool({ name: 'app_get_state', arguments: {} });
    assert.equal(stateAfterRead.structuredContent.activeMap.id, secondMapId, 'getMap(mapId) mutated activeMapId!');

    const afterDel = await client.callTool({
      name: 'app_manage_map',
      arguments: { action: 'delete', mapId: raftMapId },
    });
    assert.equal(afterDel.structuredContent.trashCount, 1, 'Deleted map should be in trash');
    const afterRestore = await client.callTool({
      name: 'app_manage_map',
      arguments: { action: 'restore_trash' },
    });
    assert.equal(afterRestore.structuredContent.trashCount, 0, 'Trash should be empty after restore');
    assert.equal(afterRestore.structuredContent.activeMap.title, 'Raft Consensus Study');

    const mdHtml = renderMarkdown('## Core\n| Mode | Latency |\n| --- | --- |\n| [RT-2](https://example.com) | `3Hz` |\n');
    assert(
      mdHtml.includes('<table class="md-table">') &&
        mdHtml.includes('<code class="inline-code">3Hz</code>') &&
        mdHtml.includes('data-ext-url="https://example.com"'),
      'Markdown table or link render failed'
    );

    const missingWarn = await client.callTool({
      name: 'upsert_node',
      arguments: {
        title: 'Node Without Notes',
        kind: 'branch',
        status: 'learning',
        takeaway: 'Short takeaway only',
      },
    });
    assert(missingWarn.content[0].text.includes('[notes missing]'), 'Expected missing-notes warning when status !== todo');

    const filledRes = await client.callTool({
      name: 'upsert_node',
      arguments: {
        title: 'Leader Lease Details',
        kind: 'branch',
        status: 'review',
        notes: '## Core idea\n- Clock drift bound\n- Read-only quorum bypass',
        takeaway: 'Bounded clock lease avoids read quorum',
      },
    });
    assert(!filledRes.content[0].text.includes('[notes missing]'), 'Warning should clear when notes provided');
    assert(html.includes('id="lecture-page"') && html.includes('md-table') && html.includes('btn-undo-node'), 'Expected UI v1.0.4 markers missing in bundle');

    console.log('MARKETPLACE_RELEASE_VERIFIED_OK', {
      version: SYNAPSE_VERSION,
      trackedFilesScanned: trackedFiles.length,
      serverBundleKiB: (fs.statSync(serverScript).size / 1024).toFixed(1),
      uiBundleKiB: (Buffer.byteLength(html) / 1024).toFixed(1),
    });
  } finally {
    await client.close();
  }
} finally {
  fs.rmSync(simRoot, { recursive: true, force: true });
  fs.rmSync(simData, { recursive: true, force: true });
}
