#!/usr/bin/env node
/**
 * Build the course pages into dist/, one self-contained HTML file each.
 *
 * The bundle must not contain Polish letters (a leak from the shared Polish engine) or any
 * request to the network; tools/build_single_file.mjs refuses the first, the check below the
 * second. Lecture 2 shows Polish and Lithuanian sentences on purpose (tokens), so it skips
 * the first guard.
 *
 *   node build.mjs
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

const PAGES = [
  { entry: 'src/pages/start.js', css: ['src/figures/figure.css', 'src/lecture/lecture.css', 'src/lecture/theme.css', 'src/lecture/fonts.css', 'src/lecture/design.css', 'src/lecture/start.css'], out: 'dist/index.html',
    title: 'Введение в цифровые гуманитарные науки' },
  { entry: 'src/pages/fig-1-4a.js', css: 'src/figures/figure.css', out: 'dist/fig-1-4a.html',
    title: 'Рисунок 1.4 (а). Соберите цвет из трёх кадров' },
  { entry: 'src/pages/lecture-1.js', css: ['src/figures/figure.css', 'src/lecture/lecture.css', 'src/lecture/theme.css', 'src/lecture/fonts.css', 'src/lecture/design.css', 'src/lecture/beginner.css'], out: 'dist/lecture-1.html',
    title: 'Лекция 1. Цифровые гуманитарные науки и ИИ' },
  { entry: 'src/pages/lecture-2.js', css: ['src/figures/figure.css', 'src/lecture/lecture.css', 'src/lecture/theme.css', 'src/lecture/fonts.css', 'src/lecture/design.css', 'src/lecture2/lecture2.css', 'src/lecture/beginner.css'], out: 'dist/lecture-2.html',
    title: 'Лекция 2. Большие языковые модели и культурное наследие', polishAllowed: true },
  { entry: 'src/pages/lecture-3.js', css: ['src/figures/figure.css', 'src/lecture/lecture.css', 'src/lecture/theme.css', 'src/lecture/fonts.css', 'src/lecture/design.css', 'src/lecture2/lecture2.css', 'src/lecture3/lecture3.css', 'src/lecture/beginner.css'], out: 'dist/lecture-3.html',
    title: 'Лекция 3. От сырой модели к агенту' },
  { entry: 'src/pages/lecture-4.js', css: ['src/figures/figure.css', 'src/lecture/lecture.css', 'src/lecture/theme.css', 'src/lecture/fonts.css', 'src/lecture/design.css', 'src/lecture2/lecture2.css', 'src/lecture3/lecture3.css', 'src/lecture4/lecture4.css', 'src/lecture/beginner.css'], out: 'dist/lecture-4.html',
    title: 'Лекция 4. Работа с агентом в песочнице' },
];
const POLISH = '[\\u0104\\u0105\\u0106\\u0107\\u0118\\u0119\\u0141\\u0142\\u0143\\u0144\\u015A\\u015B\\u0179\\u017A\\u017B\\u017C]';

mkdirSync('dist', { recursive: true });
for (const p of PAGES) {
  let css = p.css;
  if (Array.isArray(css)) {
    css = 'dist/.styles.css';
    writeFileSync(css, p.css.map((f) => readFileSync(f, 'utf8')).join('\n'));
  }
  execFileSync(process.execPath, ['tools/build_single_file.mjs', '--root', '.', '--entry', p.entry,
    '--css', css, '--boot', 'App', '--title', p.title, '--lang', 'ru', '--out', p.out,
    ...(p.polishAllowed ? [] : ['--forbid', POLISH])], { stdio: 'inherit' });
  if (css !== p.css) rmSync(css);
  const html = readFileSync(p.out, 'utf8');
  const net = html.match(/\b(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'<)]*/i);
  const inCode = net && /(src|href|url\(|fetch|import)\s*[=(]?\s*["']?$/.test(html.slice(Math.max(0, net.index - 12), net.index));
  if (inCode) throw new Error(`${p.out} loads something from the network: ${net[0]}`);
}
