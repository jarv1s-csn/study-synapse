// Pure helpers shared by the Study Synapse UI (no DOM access) so they can be unit-tested in Node.

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function inlineMd(str) {
  return escapeHtml(str)
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

// Minimal, safe Markdown renderer: headings, tables, nested lists, blockquotes,
// fenced code, horizontal rules, paragraphs, inline code and bold. All text is escaped.
export function renderMarkdown(raw) {
  const lines = String(raw || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  const listStack = [];
  const closeLists = () => {
    while (listStack.length) out.push(`</${listStack.pop()}>`);
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      closeLists();
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      closeLists();
      const buf = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(`<pre class="md-pre"><code>${escapeHtml(buf.join('\n'))}</code></pre>`);
      continue;
    }

    if (trimmed.includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1])) {
      closeLists();
      const header = splitTableRow(trimmed);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const thead = header.map((h) => `<th>${inlineMd(h)}</th>`).join('');
      const tbody = rows
        .map((r) => `<tr>${header.map((_, ci) => `<td>${inlineMd(r[ci] || '')}</td>`).join('')}</tr>`)
        .join('');
      out.push(`<div class="md-table-wrap"><table class="md-table"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`);
      continue;
    }

    const heading = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      closeLists();
      const lvl = Math.min(5, heading[1].length + 1);
      out.push(`<h${lvl} class="md-h">${inlineMd(heading[2])}</h${lvl}>`);
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      closeLists();
      out.push('<hr class="md-hr"/>');
      i += 1;
      continue;
    }

    if (trimmed.startsWith('>')) {
      closeLists();
      const buf = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        buf.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote class="md-quote">${buf.map(inlineMd).join('<br/>')}</blockquote>`);
      continue;
    }

    const li = line.match(/^(\s*)([-*•]|\d+[.)])\s+(.*)$/);
    if (li) {
      const indent = li[1].replace(/\t/g, '  ').length;
      const depth = Math.min(2, Math.floor(indent / 2));
      const type = /\d/.test(li[2]) ? 'ol' : 'ul';
      while (listStack.length > depth + 1) out.push(`</${listStack.pop()}>`);
      if (listStack.length === depth + 1 && listStack[depth] !== type) out.push(`</${listStack.pop()}>`);
      while (listStack.length < depth + 1) {
        out.push(`<${type} class="md-list">`);
        listStack.push(type);
      }
      out.push(`<li>${inlineMd(li[3])}</li>`);
      i += 1;
      continue;
    }

    closeLists();
    out.push(`<p class="md-p">${inlineMd(trimmed)}</p>`);
    i += 1;
  }
  closeLists();
  return out.join('');
}

export function isSpineNode(n) {
  return Boolean(n) && (n.kind === 'trunk' || n.kind === 'summary');
}

// Subordinate (non-spine) descendants of a node in visual (y) order, with depth.
export function collectSubordinateBranches(nodes, rootId) {
  const byParent = new Map();
  for (const n of nodes) {
    if (!n.parentId || isSpineNode(n)) continue;
    if (!byParent.has(n.parentId)) byParent.set(n.parentId, []);
    byParent.get(n.parentId).push(n);
  }
  for (const arr of byParent.values()) arr.sort((a, b) => a.y - b.y);
  const result = [];
  const seen = new Set();
  const walk = (pid, depth) => {
    for (const k of byParent.get(pid) || []) {
      if (seen.has(k.id)) continue;
      seen.add(k.id);
      result.push({ node: k, depth });
      walk(k.id, depth + 1);
    }
  };
  walk(rootId, 0);
  return result;
}

// Breadcrumb that stops at the owning trunk chapter (does not climb earlier chapters).
export function buildSemanticBreadcrumb(nodes, targetNode) {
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

export function getOrderedSpineChapters(nodes) {
  const spine = nodes.filter(isSpineNode);
  if (spine.length > 0) return [...spine].sort((a, b) => a.y - b.y);
  return nodes.filter((n) => !n.parentId);
}

// Linear reading order for the lecture reader: each chapter followed by its branch subtree.
export function getReadingOrder(nodes) {
  const order = [];
  const seen = new Set();
  for (const ch of getOrderedSpineChapters(nodes)) {
    if (seen.has(ch.id)) continue;
    seen.add(ch.id);
    order.push({ node: ch, depth: 0, chapter: true });
    for (const e of collectSubordinateBranches(nodes, ch.id)) {
      if (seen.has(e.node.id)) continue;
      seen.add(e.node.id);
      order.push({ node: e.node, depth: e.depth + 1, chapter: false });
    }
  }
  for (const n of nodes) {
    if (!seen.has(n.id)) order.push({ node: n, depth: 0, chapter: isSpineNode(n) });
  }
  return order;
}
