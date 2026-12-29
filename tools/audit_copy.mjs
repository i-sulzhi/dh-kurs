#!/usr/bin/env node
/**
 * Reading copies of a built lecture for reviewers (audits): what a student sees, taken from the
 * running page in headless Chrome over the DevTools protocol (no packages needed).
 *
 *   node tools/audit_copy.mjs <lecture number> <out dir> [width] [height] [light|dark] [noshots]
 *
 * Writes lecture-N.md (every paragraph, the text of its figure, what each button of the figure
 * changes, tasks, sources, questions without answers), one PNG per stage state, and
 * lecture-N-measure.json (clipped layers, horizontal overflow, console errors).
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [num, out, w = '1366', h = '768', theme = 'light', noshots] = process.argv.slice(2);
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'dhaudit-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

async function connect() {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    try { [port] = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n'); } catch { await wait(100); }
  }
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { const p = pending.get(d.id); pending.delete(d.id); if (d.error) p.no(new Error(d.error.message)); else p.ok(d.result); } else events.push(d);
  });
  const send = (method, params = {}) => new Promise((ok, no) => { pending.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  return { send, events, ws };
}

// a hung browser must not hold the run: give up after 150 s
setTimeout(() => { console.error('audit_copy: no result in 150 s, stopped'); chrome.kill(); process.exit(1); }, 150000).unref();
const { send, events, ws } = await connect();
const js = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
try {
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: +w < 768 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('dh-kurs.people',JSON.stringify([{id:'paudit',name:'Тест Аудит'}]));sessionStorage.setItem('dh-kurs.current','paudit')}catch(e){}` });
  await send('Page.navigate', { url: pathToFileURL(resolve(`dist/lecture-${num}.html`)).href });
  for (let i = 0; i < 150 && !(await js(`document.readyState==='complete'&&!!document.querySelector('.lsection .layer-s,.lsection .fig4')`)); i++) await wait(200);
  await wait(500);
  await js(`document.head.insertAdjacentHTML('beforeend','<style>*,*::before,*::after{transition:none!important;animation:none!important}</style>');
    window.pause=(ms)=>new Promise(r=>setTimeout(r,ms));
    window.txt=(n)=>{ const c=(n.innerText||'').split('\\n').map(s=>s.trim()).filter(Boolean); return c; };
    window.svgtxt=(n)=>[...n.querySelectorAll('svg')].map(s=>[...s.querySelectorAll('text')].map(t=>t.textContent.trim()).filter(Boolean).join(' | ')).filter(Boolean);
    0`);
  const shot = async (name) => {
    if (noshots) return;
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}.png`), Buffer.from(data, 'base64'));
  };
  const md = [];
  const measure = { clipped: [], notes: [] };
  md.push(await js(`[...document.querySelectorAll('.lhead,.idea,.how,.plan')].map(n=>txt(n).join('\\n')).join('\\n\\n')`));
  await js('window.scrollTo(0,0)'); await wait(200); await shot(`L${num}-start`);
  const ids = await js(`[...document.querySelectorAll('.lsection')].filter(s=>s.querySelector('.scrolly,.flow4')).map(s=>s.id)`);
  for (const id of ids) {
    md.push(`\n\n## ${await js(`document.querySelector('#${id} h2').innerText.replace(/\\s+/g,' ')`)}`);
    const n = await js(`document.querySelectorAll('#${id} .step,#${id} .beat4').length`);
    for (let i = 0; i < n; i++) {
      const r = await js(`(async()=>{const sec=document.getElementById('${id}'),beat=sec.querySelectorAll('.beat4')[${i}],st=beat?beat.querySelector('.text4'):sec.querySelectorAll('.step')[${i}];
        if(beat){beat.scrollIntoView({block:'start'});await pause(120);const f=beat.querySelector('.fig4');return {p:st.innerText.trim(),t:txt(f),svg:svgtxt(f),clip:0,cue:false,off:0,h:document.documentElement.scrollWidth-innerWidth}}
        st.scrollIntoView({block:'center'});await pause(80);st.click();await pause(120);
        const stage=sec.querySelector('.stage-wrap'),l=stage.querySelector('.layer-s.on');
        const vis=()=>[...stage.querySelectorAll('.layer-s.on')].flatMap(x=>txt(x)).concat((stage.querySelector('.layer-s.on')?[]:txt(stage)));
        const R=(l||stage).getBoundingClientRect();
        return {p:st.innerText.trim(),t:vis().length?vis():txt(stage),svg:svgtxt(l||stage),clip:l?l.scrollHeight-l.clientHeight:0,cue:!!stage.querySelector('.more'),off:Math.round(R.bottom-innerHeight),h:document.documentElement.scrollWidth-innerWidth}})()`);
      if (r.clip > 4 || r.off > 4 || r.h > 0) measure.clipped.push({ at: `${id}.${i}`, clip: r.clip, cue: r.cue, below: r.off, hscroll: r.h });
      await shot(`L${num}-${id}-p${i + 1}`);
      const buttons = await js(`(async()=>{const stage=document.querySelectorAll('#${id} .beat4 .fig4')[${i}]||document.querySelector('#${id} .stage-wrap');const l=stage.querySelector('.layer-s.on')||stage;
        const out=[];let prev=new Set(txt(l));const bs=[...l.querySelectorAll('button,summary')].slice(0,14);
        for(const b of bs){const name=(b.innerText||b.getAttribute('aria-label')||'').trim();if(!b.isConnected||b.disabled)continue;const tog=!!b.closest('.toggles');b.click();await pause(60);for(const d of l.querySelectorAll('details'))d.open=true;await pause(20);const now=txt(l);const add=b.closest('.seg')?now:now.filter(x=>!prev.has(x));if(add.length)out.push('['+name+(tog?', выключено только это':'')+'] '+add.join(' / '));if(tog){b.click();await pause(40)}prev=new Set(now);while(name==='›'&&!b.disabled){b.click();await pause(60);out.push('[›] '+txt(l).join(' / '))}}
        return out})()`);
      md.push(`\n**Абзац ${i + 1}.** ${r.p}\n\nРисунок к абзацу (L${num}-${id}-p${i + 1}.png). ${r.t.join(' / ')}${r.svg.length ? `\nПодписи на графике. ${r.svg.join(' || ')}` : ''}`);
      if (buttons.length) md.push(`Что меняют кнопки рисунка.\n${buttons.map((b) => `- ${b}`).join('\n')}`);
    }
    const extra = await js(`[...document.getElementById('${id}').children].filter(c=>!c.matches('h2,.scrolly,.flow4,.to-plan')).map(c=>txt(c).join('\\n')).join('\\n')`);
    if (extra) {
      md.push(`\nЗадание или рисунок после текста раздела.\n${extra}`);
      const count = await js(`(()=>{window.ex=[...document.getElementById('${id}').children].filter(c=>!c.matches('h2,.scrolly,.flow4,.to-plan'));return ex.length})()`);
      for (let k = 0; k < count; k++) { await js(`ex[${k}].scrollIntoView({block:'start'});pause(150)`); await shot(`L${num}-${id}-extra${k + 1}`); }
    }
  }
  for (const id of ['glossary', 'sources', 'questions', 'report']) if (await js(`!!document.getElementById('${id}')`)) md.push(`\n\n## ${id}\n${await js(`txt(document.getElementById('${id}')).join('\\n')`)}`);
  await js(`document.getElementById('questions').scrollIntoView();pause(150)`); await shot(`L${num}-questions`);
  measure.errors = events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error'))
    .map((e) => JSON.stringify(e.params).slice(0, 300));
  writeFileSync(join(out, `lecture-${num}.md`), md.join('\n'), 'utf8');
  writeFileSync(join(out, `lecture-${num}-measure.json`), JSON.stringify(measure, null, 1), 'utf8');
  console.log(`lecture ${num} ${w}x${h} ${theme}: ${md.join('\n').length} chars, problems ${measure.clipped.length}, errors ${measure.errors.length}`);
} finally {
  ws.close(); chrome.kill(); await wait(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome still closing */ }
}
process.exit(0);
