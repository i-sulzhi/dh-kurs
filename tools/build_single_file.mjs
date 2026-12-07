#!/usr/bin/env node
/**
 * Bundle ES modules + one stylesheet into ONE self-contained HTML file.
 *
 * ES modules cannot load from file://, and a lecture must open from disk offline, so
 * modules become one classic script. Each module keeps its OWN scope: it becomes a
 * function that reads imports from a registry and writes its exports back. (Putting
 * everything in one scope and renaming clashes with a regex once rewrote a string
 * literal inside the bundle only -- separate scopes remove that bug class.)
 *
 * Rule for the source: relative imports only, no circular imports (exports are
 * copied once, not live-bound), `export const|let|function|class`, `export { a as b }`
 * or `export default`.
 *
 * Usage:
 *   node build_single_file.mjs --root . --entry src/ui/app.js --css src/ui/styles.css \
 *     --boot App --title "My lecture" --lang pl --out dist/lecture.html \
 *     [--forbid "[\\u0400-\\u04FF]"] [--fragment]
 *
 *   --boot      exported class of the entry module; booted as `new Boot(#root)` on
 *               DOMContentLoaded and exposed as window.app (tests drive it)
 *   --forbid    regex of characters the interface must never contain (e.g. another
 *               language's script); the build fails and names the line
 *   --fragment  emit only <title>, <style>, #root and <script>, for hosts that add
 *               their own <html>/<head>/<body> (e.g. a published artifact page)
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';

const argv = process.argv.slice(2);
const opt = (name, dflt = null) => { const i = argv.indexOf(`--${name}`); return i === -1 ? dflt : argv[i + 1]; };
const root = resolve(opt('root', '.'));
const ENTRY = opt('entry', 'src/ui/app.js');
const CSS = opt('css', null);
const BOOT = opt('boot', 'App');
const TITLE = opt('title', 'Lecture');
const LANG = opt('lang', 'en');
const outPath = resolve(root, opt('out', 'dist/lecture.html'));
const forbid = opt('forbid', null);
const fragment = argv.includes('--fragment');

const resolveImport = (fromFile, spec) =>
  relative(root, resolve(dirname(resolve(root, fromFile)), spec)).replace(/\\/g, '/');

const IMPORT_RE = /^\s*import\s+([\s\S]*?)\s+from\s+['"](\.[^'"]+)['"];?\s*$/gm;
const BARE_IMPORT_RE = /^\s*import\s+['"](\.[^'"]+)['"];?\s*$/gm;

const seen = new Set();
const order = [];
function collect(file, stack = []) {
  if (seen.has(file)) return;
  if (stack.includes(file)) throw new Error(`Circular import: ${[...stack, file].join(' -> ')}`);
  const src = readFileSync(resolve(root, file), 'utf8');
  const deps = new Set();
  for (const re of [IMPORT_RE, BARE_IMPORT_RE]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(src)) !== null) deps.add(resolveImport(file, m[m.length - 1]));
  }
  for (const d of deps) collect(d, [...stack, file]);
  seen.add(file);
  order.push({ file, src });
}
collect(ENTRY);

function importBindings(clause, from) {
  const mod = `__modules[${JSON.stringify(from)}]`;
  const text = clause.trim();
  let m = text.match(/^\*\s+as\s+([\w$]+)$/);
  if (m) return `const ${m[1]} = ${mod};`;
  let def = null;
  let named = null;
  if ((m = text.match(/^([\w$]+)\s*,\s*\{([\s\S]*)\}$/))) [, def, named] = m;
  else if ((m = text.match(/^\{([\s\S]*)\}$/))) [, named] = m;
  else if ((m = text.match(/^([\w$]+)$/))) [, def] = m;
  else throw new Error(`Unsupported import clause: ${text}`);
  const out = [];
  if (def) out.push(`const ${def} = ${mod}.default;`);
  if (named) {
    const binds = named.split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
      const [name, alias] = s.split(/\s+as\s+/).map((x) => x.trim());
      return alias ? `${name}: ${alias}` : name;
    });
    out.push(`const { ${binds.join(', ')} } = ${mod};`);
  }
  return out.join(' ');
}

const EXPORT_DECL_RE = /^\s*export\s+(?:const|let|var|function|class|async\s+function)\s+([A-Za-z_$][\w$]*)/gm;
const EXPORT_LIST_RE = /^\s*export\s*\{([^}]*)\}\s*;?\s*$/gm;

function exportPairs(src) {
  const pairs = new Map();
  let m;
  EXPORT_DECL_RE.lastIndex = 0;
  while ((m = EXPORT_DECL_RE.exec(src)) !== null) pairs.set(m[1], m[1]);
  EXPORT_LIST_RE.lastIndex = 0;
  while ((m = EXPORT_LIST_RE.exec(src)) !== null) {
    for (const part of m[1].split(',')) {
      const [local, alias] = part.trim().split(/\s+as\s+/).map((x) => x.trim());
      if (local) pairs.set(alias || local, local);
    }
  }
  if (/^\s*export\s+default\s+/m.test(src)) pairs.set('default', '__default__');
  return pairs;
}

function wrap({ file, src }) {
  let body = src.replace(IMPORT_RE, (_, clause, spec) => importBindings(clause, resolveImport(file, spec)));
  body = body
    .replace(BARE_IMPORT_RE, '')
    .replace(/^\s*export\s+default\s+/gm, 'var __default__ = ')
    .replace(/^(\s*)export\s+(?=(?:const|let|var|function|class|async)\b)/gm, '$1')
    .replace(EXPORT_LIST_RE, '');
  const exportsObj = [...exportPairs(src)].map(([n, l]) => `${JSON.stringify(n)}: ${l}`).join(', ');
  return `/* ===== ${file} ===== */\n(function () {\n${body}\n__modules[${JSON.stringify(file)}] = { ${exportsObj} };\n})();`;
}

const bundle = order.map(wrap).join('\n\n');
const css = CSS ? readFileSync(resolve(root, CSS), 'utf8') : '';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const head = fragment ? '' : `<!doctype html>\n<html lang="${LANG}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n`;
const html = `${head}<title>${esc(TITLE)}</title>
<style>
${css}
</style>
${fragment ? '' : '</head>\n<body>\n'}<div id="root" lang="${LANG}"></div>
<script>
"use strict";
(function () {
const __modules = {};

${bundle}

const Boot = __modules[${JSON.stringify(ENTRY)}][${JSON.stringify(BOOT)}];
document.addEventListener('DOMContentLoaded', function () {
  window.app = new Boot(document.getElementById('root'));
});
})();
</script>
${fragment ? '' : '</body>\n</html>\n'}`;

function refuse(re, what, advice) {
  const m = html.match(re);
  if (!m) return;
  const at = html.indexOf(m[0]);
  throw new Error(`${what} in the bundle at line ${html.slice(0, at).split('\n').length}: `
    + `${JSON.stringify(html.slice(Math.max(0, at - 40), at + 40))}\n${advice}`);
}
// Inside <script> the HTML parser turns U+0000 into U+FFFD: the file would run
// different code from the one under test.
refuse(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/, 'Control byte', 'Write it as an escape (\\u0000) in the source.');
if (forbid) refuse(new RegExp(forbid), 'Forbidden characters', 'The interface must not contain them; write regex ranges as \\u escapes.');

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, html, 'utf8');
console.log(`built ${relative(process.cwd(), outPath)} -- ${order.length} modules, ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB, no external requests`);
