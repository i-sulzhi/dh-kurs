#!/usr/bin/env node
/**
 * Screenshot the built lecture in a given state with headless Chrome (design review).
 * A test person is put into the page's own storage of a throwaway profile, so the lecture
 * opens without the names screen. Transitions are switched off.
 *
 *   node tools/shot.mjs <out.png> <width> <height> <light|dark> "<js run after load>"
 *   js may use: go(sel, step) scrolls to a section and shows a step of its stage.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [out, w = '1280', h = '800', theme = 'light', js = ''] = process.argv.slice(2);
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const dir = mkdtempSync(join(tmpdir(), 'dhshot-'));
const html = readFileSync('dist/lecture-1.html', 'utf8');
const head = `<script>
try { localStorage.setItem('dh-kurs.people', JSON.stringify([{ id: 'pshot', name: 'Тест Снимок' }]));
  sessionStorage.setItem('dh-kurs.current', 'pshot'); } catch (e) {}
</script><style>*,*::before,*::after{transition:none!important;animation:none!important}</style>`;
const tail = `<script>
// Headless --screenshot paints only the top of the page, so the wanted part is brought to the
// top by hiding everything before it instead of scrolling.
function only(node) { for (let n = node; n && n !== document.body; n = n.parentElement)
  for (const sib of n.parentElement.children) if (sib !== n && sib.tagName !== 'SCRIPT') sib.style.display = 'none'; }
function go(sel, step) { const s = document.querySelector(sel); const sc = s.querySelector('.scrolly');
  only(s);
  if (sc && step !== undefined) { sc.activate(step); const steps = sc.querySelectorAll('.step');
    for (let i = 0; i < steps.length; i++) if (i < step) steps[i].style.display = 'none';
    const h = s.querySelector('h2'); if (h) h.style.display = 'none'; } }
function show(sel) { const s = document.querySelector(sel); only(s); s.scrollIntoView(); }
function dbg(m) { const d = document.createElement('pre'); d.style.cssText = 'position:fixed;left:0;bottom:0;z-index:99;background:#fff;color:#c00;font:12px monospace;margin:0;max-width:100%;white-space:pre-wrap'; d.textContent = m; document.body.appendChild(d); }
window.addEventListener('error', function (e) { dbg('ERR ' + e.message); });
window.addEventListener('load', function () { setTimeout(function () { try { ${js} } catch (e) { dbg('ERR ' + e.message); }
  if (${process.env.DBG ? 'true' : 'false'}) dbg('y=' + scrollY + ' h=' + document.body.scrollHeight); }, 400); });
</script>`;
const page = html.replace('<head>', `<head>${head}`).replace('</body>', `${tail}</body>`);
writeFileSync(join(dir, 'p.html'), page);
const args = ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(dir, 'profile')}`,
  `--window-size=${w},${h}`, '--virtual-time-budget=5000', `--screenshot=${resolve(out)}`,
  `--blink-settings=preferredColorScheme=${theme === 'dark' ? 0 : 1}`, `file:///${join(dir, 'p.html').replace(/\\/g, '/')}`];
try { execFileSync(CHROME, args, { stdio: 'ignore', timeout: 60000 }); } finally { rmSync(dir, { recursive: true, force: true }); }
console.log(out);
