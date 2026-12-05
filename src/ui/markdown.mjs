// Pure helpers shared by the Study Synapse server and UI (no DOM access) so they can be unit-tested in Node.

export const SYNAPSE_VERSION = '1.0.4';

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function visualLineCount(text, unitsPerLine = 34) {
  const raw = String(text || '').trim();
  if (!raw) return 0;
  let totalLines = 0;
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) {
      totalLines += 1;
      continue;
    }
    let units = 0;
    for (const ch of line) {
      const code = ch.codePointAt(0) || 0;
      units += code > 0x2e7f ? 2 : 1;
    }
    totalLines += Math.max(1, Math.ceil(units / unitsPerLine));
  }
  return totalLines;
}

export function estimateCardHeight(node) {
  if (!node) return 165;
  // Base chrome: padding (20) + border (3) + header (32) + actions (36) + buffer (20)
  let h = 111;
  const titleLines = Math.max(1, visualLineCount(node.title || 'Node', 29));
  h += titleLines * 20 + 6;
  if (node.question && String(node.question).trim()) {
    h += 14 + visualLineCount(node.question, 34) * 18;
  }
  if (node.summary && String(node.summary).trim()) {
    h += 6 + Math.min(3, visualLineCount(node.summary, 34)) * 18;
  }
  if (node.takeaway && String(node.takeaway).trim()) {
    h += 15 + visualLineCount(node.takeaway, 34) * 18;
  }
  if (node.codeRef && String(node.codeRef).trim()) {
    h += 22;
  }
  return Math.max(152, h);
}

function isSafeHttpUrl(rawUrl) {
  const clean = String(rawUrl || '').trim();
  return /^https?:\/\/[^\s<>"']+$/i.test(clean);
}

function formatPlainInline(escapedText) {
  return escapedText
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
}

export function inlineMd(str) {
  const tokens = [];
  const stash = (html) => {
    const key = `\x00SYNTOK_${tokens.length}_\x00`;
    tokens.push(html);
    return key;
  };

  let s = String(str || '');

  // 1. Protect inline code spans first so URLs, *, $, | inside `code` are untouched.
  s = s.replace(/`([^`]+)`/g, (_, code) => stash(`<code class="inline-code">${escapeHtml(code)}</code>`));

  // 2. Protect inline math $...$ (non-empty, non-whitespace boundaries, avoid currency like "$100 and $200")
  s = s.replace(/\$(?!\$)(\S(?:[^$\n]*?\S)?)\$(?!\$)/g, (full, expr) => {
    if (/^\d[\d,.]*\s+[a-zA-Z]/.test(expr)) return full;
    return stash(`<span class="md-math">${escapeHtml(expr)}</span>`);
  });

  // 3. Markdown links [label](url) — allow only http/https schemes
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, rawUrl) => {
    const cleanUrl = rawUrl.trim();
    const safeLabel = formatPlainInline(escapeHtml(label));
    if (!isSafeHttpUrl(cleanUrl)) {
      return stash(safeLabel);
    }
    const escUrl = escapeHtml(cleanUrl);
    return stash(
      `<a class="md-link" href="${escUrl}" data-ext-url="${escUrl}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`
    );
  });

  // 4. Bare http/https URLs outside tokens
  s = s.replace(/\bhttps?:\/\/[^\s<>\])"']+/gi, (rawUrl) => {
    const trimmed = rawUrl.replace(/[.,;:!?]+$/, '');
    const trailing = rawUrl.slice(trimmed.length);
    if (!isSafeHttpUrl(trimmed)) return rawUrl;
    const escUrl = escapeHtml(trimmed);
    return (
      stash(`<a class="md-link" href="${escUrl}" data-ext-url="${escUrl}" target="_blank" rel="noopener noreferrer">${escUrl}</a>`) +
      trailing
    );
  });

  // 5. Escape remaining plain text and apply bold / strikethrough / italic
  s = formatPlainInline(escapeHtml(s));

  // 6. Restore stashed HTML tokens (two passes in case nested tokens exist)
  for (let pass = 0; pass < 2; pass++) {
    s = s.replace(/\x00SYNTOK_(\d+)_\x00/g, (_, idx) => tokens[Number(idx)] ?? '');
  }
  return s;
}

const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'));
}

// Safe Markdown renderer: headings, tables (with escaped \|), nested & task lists,
// blockquotes, fenced code, display/inline math, links, bold/italic/strikethrough.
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

    if (trimmed.startsWith('$$')) {
      closeLists();
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        out.push(`<div class="md-math-block">${escapeHtml(trimmed.slice(2, -2).trim())}</div>`);
        i += 1;
        continue;
      }
      const buf = [];
      if (trimmed.length > 2) buf.push(trimmed.slice(2));
      i += 1;
      while (i < lines.length && !lines[i].trim().endsWith('$$')) {
        buf.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        const closing = lines[i].trim().slice(0, -2).trim();
        if (closing) buf.push(closing);
        i += 1;
      }
      out.push(`<div class="md-math-block">${escapeHtml(buf.join('\n').trim())}</div>`);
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
      const taskMatch = li[3].match(/^\[( |x|X)\]\s+(.*)$/);
      if (taskMatch) {
        const checked = taskMatch[1].toLowerCase() === 'x';
        out.push(
          `<li class="md-task"><label><input type="checkbox" disabled ${checked ? 'checked' : ''}/> <span>${inlineMd(taskMatch[2])}</span></label></li>`
        );
      } else {
        out.push(`<li>${inlineMd(li[3])}</li>`);
      }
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
  const seen = new Set();
  let cur = targetNode;
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    chain.unshift(cur);
    if (isSpineNode(cur)) break;
    cur = cur.parentId ? byId.get(cur.parentId) : null;
  }
  return chain;
}

// Reading order for the whole map: each trunk chapter followed by its subordinate tree.
export function getReadingOrder(nodes) {
  if (!Array.isArray(nodes) || nodes.length === 0) return [];
  const spines = nodes.filter(isSpineNode).sort((a, b) => a.y - b.y);
  const visited = new Set();
  const order = [];

  for (const sp of spines) {
    if (visited.has(sp.id)) continue;
    visited.add(sp.id);
    order.push({ node: sp, depth: 0, chapter: true });
    for (const sub of collectSubordinateBranches(nodes, sp.id)) {
      if (visited.has(sub.node.id)) continue;
      visited.add(sub.node.id);
      order.push({ node: sub.node, depth: sub.depth + 1, chapter: false });
    }
  }
  for (const n of [...nodes].sort((a, b) => a.y - b.y)) {
    if (!visited.has(n.id)) {
      visited.add(n.id);
      order.push({ node: n, depth: 0, chapter: isSpineNode(n) });
    }
  }
  return order;
}
