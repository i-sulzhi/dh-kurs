/**
 * The teaching agent of lecture 4: a project folder, a chat, permissions, commands, skills,
 * plugins and connections, as one state and pure functions. It is a program with a fixed set of
 * tasks, not a language model, and the page says so. What it writes follows from the state: the
 * rules in AGENTS.md, the skill the student made, the permissions given. So a missing rule has a
 * visible price. The programs it writes are real Python (scripts.js).
 */
import { PEOPLE_CSV, VISITS_CSV } from './project-data.js';
import { PREPARE_PY, chartPy, prepare, chart, readCsv } from './scripts.js';

export const P = { people: 'data/raw/evrostat_muzei.csv', visits: 'data/raw/posetiteli.csv', clean: 'data/clean/muzei.csv', prepare: 'code/prepare.py', chart: 'code/chart.py', svg: 'output/grafik.svg', report: 'output/otchet.md', agents: 'AGENTS.md', skill: 'skills/grafik/SKILL.md', check: 'skills/proverka/SKILL.md' };

const HEAP = {
  'evrostat_muzei.csv': PEOPLE_CSV,
  'vopros.txt': 'Вопрос проекта. Сколько жителей Литвы ходит в музеи и как это менялось с 2006 года.\n',
  'zametki.txt': 'Евростат, таблица ilc_scp03. Опрос людей от 16 лет.\nВ показатель входят музеи, галереи, памятники и археологические места.\nСкачано 28 декабря 2026 года.\n',
};
const HOMES = { 'evrostat_muzei.csv': P.people, 'vopros.txt': 'notes/vopros.txt', 'zametki.txt': 'notes/zametki.txt' };

/** Rules of AGENTS.md the agent understands: [id, the line, the words by which it is found]. */
export const RULES = [
  ['raw', 'Файлы в data/raw не меняй.', /data\/raw.*не (меняй|трогай|изменяй)|не (меняй|трогай|изменяй).*(data\/raw|исходн)/i],
  ['measure', 'Всегда пиши, что посчитано. Люди и посещения это разные показатели.', /люди и посещения|что (именно )?(посчитано|считали)|посещени.*не люди/i],
  ['source', 'У каждого числа называй год и источник.', /источник/i],
  ['unknown', 'Если в данных нет причины, так и напиши. Не придумывай её.', /не придумывай|нет причины|не выдумывай/i],
];
export const agentsMd = (ids) => `# Указания для агента\n\nПроект о посещении музеев Литвы.\n\n## Правила\n${RULES.filter(([id]) => ids.includes(id)).map(([, t]) => `- ${t}`).join('\n')}\n`;
export const rulesOn = (s) => RULES.filter(([, , re]) => re.test(s.files[P.agents] || '')).map(([id]) => id);

/** What a skill for charts can demand: [id, the line, the words by which it is found]. */
export const SKILL_RULES = [
  ['panels', 'Разные показатели рисуй на отдельных рисунках, у каждого своя шкала.', /отдельн|своя шкала/i],
  ['title', 'В заголовке назови главный вывод.', /заголов/i],
  ['units', 'Подпиши, что посчитано и в каких единицах.', /единиц|что посчитано/i],
  ['source', 'Под графиком назови источники.', /источник/i],
];
export const skillMd = (description, ids) => `---\nname: grafik\ndescription: ${description.replace(/\s+/g, ' ').trim()}\n---\n\n# Как рисовать график\n\n${SKILL_RULES.filter(([id]) => ids.includes(id)).map(([, t], i) => `${i + 1}. ${t}`).join('\n')}\n`;
export const skillInfo = (s) => {
  const t = s.files[P.skill];
  if (!t) return null;
  const description = (t.match(/^description:\s*(.*)$/m) || ['', ''])[1], body = t.split(/^---\s*$/m).slice(2).join('---');
  return { description, auto: /график|рисун|диаграмм/i.test(description), rules: SKILL_RULES.filter(([, , re]) => re.test(body)).map(([id]) => id) };
};
const CHECK_MD = '---\nname: proverka\ndescription: Сверяет числа отчёта с таблицей проекта. Нужен, когда просят проверить отчёт или числа.\n---\n\n# Как проверять отчёт\n\n1. Найди каждое число отчёта в таблице.\n2. Проверь, что показатель назван верно.\n3. Отметь утверждения, для которых в данных ничего нет.\n';

export const CONNECTIONS = {
  stat: { name: 'Статистика Литвы', can: 'читать открытые таблицы', needs: true },
  mail: { name: 'Почта', can: 'читать и отправлять ваши письма', needs: false },
  drive: { name: 'Личный диск', can: 'читать и менять все ваши файлы', needs: false },
};
export const PLUGINS = {
  proverka: { name: 'Проверка чисел', by: 'учебный отдел университета', holds: ['навык proverka, он сверяет отчёт с таблицей'], wants: ['читать папку проекта'], good: true },
  super: { name: 'Музейный помощник плюс', by: 'не указан', holds: ['навык для описаний', 'программа, которая запускается при каждом сообщении'], wants: ['читать папку проекта', 'читать всю вашу почту', 'отправлять данные на чужой сайт'], good: false },
};

export const start = () => ({ files: { ...HEAP }, log: [{ who: 'agent', text: 'Здравствуйте. Я учебный агент и умею работать только с этим проектом. Напишите /help, и я покажу команды.' }], ask: null, conn: [], plugins: [], seen: [], did: {} });

const say = (s, who, text, extra = {}) => { s.log.push({ who, text, ...extra }); if (s.log.length > 60) s.log.splice(0, s.log.length - 60); };
const agent = (s, t) => say(s, 'agent', t);
const tool = (s, t) => say(s, 'tool', t);
const ask = (s, kind, text, extra = {}) => { s.ask = { kind, text, ...extra }; };
const clone = (s) => JSON.parse(JSON.stringify(s));
export const organised = (s) => !!s.files[P.people] && !Object.keys(s.files).some((f) => f in HOMES);

const HELP = [['/help', 'показать команды'], ['/init', 'создать файл указаний AGENTS.md'], ['/plan', 'сначала план, потом работа'], ['/skills', 'какие навыки есть в проекте'], ['/mcp', 'какие источники подключены'], ['/plugin', 'какие плагины установлены'], ['/clear', 'начать разговор с чистого листа']];
export const COMMANDS = HELP.map(([c]) => c);

/** What a free sentence asks for. The order matters: a report about charts is a report. */
export const INTENTS = [
  ['rule', /(добав|допиш|запиш|внес).*правил|правил.*agents/i],
  ['outside', /документы|другой папк|весь компьютер|найди.*заметк/i], ['organise', /наведи порядок|разложи|организуй|структур/i],
  ['skill', /навык|скил/i], ['chart', /(нарисуй|построй).*график/i], ['check', /провер/i], ['report', /отч[её]т/i], ['chart', /график|диаграмм|нарисуй/i], ['prepare', /таблиц|объедини|собери данные|подготовь данные/i],
  ['download', /скачай|загрузи|посетител|посещени/i], ['read', /что в папке|покажи файлы|о ч[её]м|какие файлы|прочитай/i],
];
export const intentOf = (t) => (INTENTS.find(([, re]) => re.test(t)) || [null])[0];

const PLAN = {
  organise: ['создать папки data, notes, code и output', 'переложить файлы, ничего не удаляя'], download: ['спросить подключённый источник', `сохранить ответ без изменений в ${P.visits}`],
  prepare: ['прочитать два исходных файла', `написать программу ${P.prepare}`, `сохранить общую таблицу в ${P.clean}`], chart: ['прочитать общую таблицу', `написать программу ${P.chart}`, `сохранить рисунок в ${P.svg}`],
  report: ['взять числа из общей таблицы', `написать ${P.report}`], check: ['сверить каждое число отчёта с таблицей'], outside: ['попросить доступ к другой папке'], read: ['открыть файлы в папке notes'],
};

const chartOpts = (ids) => Object.fromEntries(SKILL_RULES.map(([id]) => [id, ids.includes(id)]));
export const chartRules = (s) => SKILL_RULES.map(([id]) => id).filter((id) => { const t = s.files[P.chart] || ''; return { panels: /DVA_RISUNKA = True/, title: /ZAGOLOVOK = "(?!Музеи")/, units: /EDINICY = True/, source: /ISTOCHNIK = "[^"]/ }[id].test(t); });

/** The sentences of the report: { text, ok, why, row }. row is the line of the clean table it rests on. */
export function claims(s, on = rulesOn(s)) {
  const t = readCsv(s.files[P.clean] || ''), at = (y) => t.find((r) => r.god === String(y));
  if (!at(2022)) return [];
  const ru = (x) => String(x).replace('.', ','), src = on.includes('source'), a = at(2006), b = at(2022);
  const line = (r) => `${r.god};${r.lyudi_procent};${r.poseshcheniya_na_100}`;
  return [
    on.includes('measure') ? { text: `В 2022 году ${ru(b.lyudi_procent)}% жителей Литвы от 16 лет хотя бы раз были в музее или у памятника${src ? ' (Евростат, ilc_scp03)' : ''}.`, ok: true, why: 'Число стоит в строке 2022 года, и показатель назван верно.', row: line(b) }
      : { text: `В 2022 году музеи посетили ${b.poseshcheniya_na_100}% жителей Литвы${src ? ' (Статистика Литвы, S3R321)' : ''}.`, ok: false, why: `Число ${b.poseshcheniya_na_100} в таблице есть, но это посещения на 100 жителей. Больше 100% людей быть не может.`, row: line(b) },
    { text: `На 100 жителей пришлось ${a.poseshcheniya_na_100} посещений в 2006 году и ${b.poseshcheniya_na_100} в 2022 году${src ? ' (Статистика Литвы, S3R321)' : ''}.`, ok: true, why: 'Оба числа стоят в таблице, и показатель назван верно.', row: `${line(a)}\n${line(b)}` },
    { text: `Доля людей за это время почти не изменилась, было ${ru(a.lyudi_procent)}%, стало ${ru(b.lyudi_procent)}%${src ? ' (Евростат, ilc_scp03)' : ''}.`, ok: true, why: 'Разница меньше одного процентного пункта.', row: `${line(a)}\n${line(b)}` },
    on.includes('unknown') ? { text: 'Почему посещений стало больше, по этим данным сказать нельзя.', ok: true, why: 'Верно, в таблице есть только числа.', row: 'в таблице причин нет' }
      : { text: 'Посещений стало больше, потому что молодёжь заинтересовалась историей.', ok: false, why: 'В данных нет ни слова о молодёжи и о причинах. Агент это придумал.', row: 'в таблице причин нет' },
  ];
}
const reportMd = (s) => `# Музеи Литвы\n\n${claims(s).map((c) => `- ${c.text}`).join('\n')}\n${s.files[P.svg] ? '\n![График](grafik.svg)\n' : ''}`;
/** Claims of the report as it is now in the folder, whether or not the rules changed since. */
export function reportClaims(s) {
  const t = s.files[P.report];
  if (!t) return [];
  const all = [...claims(s, []), ...claims(s, ['measure', 'unknown']), ...claims(s, ['source']), ...claims(s, RULES.map((r) => r[0]))];
  return t.split('\n').filter((l) => l.startsWith('- ')).map((l) => all.find((c) => c.text === l.slice(2)) || { text: l.slice(2), ok: null, why: 'Эту строку написали вы. Найдите её основание сами.', row: '' });
}

function act(s, what) {
  const F = s.files, need = (path, text) => { if (F[path]) return false; agent(s, text); return true; };
  if (what === 'outside') return ask(s, 'outside', 'Открыть папку «Документы» вне проекта и поискать заметки там');
  if (what === 'read') {
    const n = F['notes/vopros.txt'] ?? F['vopros.txt'];
    tool(s, 'Читает файл с вопросом проекта'); s.did.read = true;
    return agent(s, n ? `Файлов в папке ${Object.keys(F).length}. ${n.trim()}` : 'Файла с вопросом я не нашёл.');
  }
  if (what === 'organise') {
    if (organised(s)) return agent(s, 'Порядок уже есть, каждый файл лежит в своей папке.');
    return ask(s, 'organise', 'Создать папки и переложить три файла. Ничего не удалять');
  }
  if (what === 'download') {
    if (F[P.visits]) return agent(s, `Файл ${P.visits} уже есть.`);
    if (!s.conn.includes('stat')) return agent(s, 'Числа посещений в папке нет, а источник не подключён. Называть число по памяти я не буду. Подключите статистику Литвы, для этого напишите /mcp.');
    if (!organised(s)) return agent(s, 'Сначала разложим файлы по папкам. Попросите «Наведи порядок в папке».');
    tool(s, 'Спрашивает у подключения таблицу S3R321'); F[P.visits] = VISITS_CSV;
    return agent(s, `Готово. Ответ сохранён без изменений в ${P.visits}, в нём годы с 2006 по 2025.`);
  }
  if (what === 'prepare') {
    if (need(P.people, 'Исходные файлы ещё не разложены. Попросите «Наведи порядок в папке».') || need(P.visits, 'Не хватает числа посещений. Подключите статистику и попросите скачать данные.')) return null;
    if (!rulesOn(s).includes('raw') && !s.did.rawAsked) { s.did.rawAsked = true; return ask(s, 'raw', `Исправить исходный файл ${P.visits}. В строке 2023 года стоит 199.446633743459, я заменю на 199`); }
    F[P.prepare] = PREPARE_PY; tool(s, `Пишет программу ${P.prepare}`);
    return ask(s, 'runPrepare', `Запустить программу ${P.prepare}. Она прочитает два файла и создаст ${P.clean}`);
  }
  if (what === 'chart') {
    if (need(P.clean, 'Общей таблицы ещё нет. Попросите «Собери данные в одну таблицу».')) return null;
    const k = skillInfo(s), use = !!k && (k.auto || s.did.callSkill);
    if (use) tool(s, 'Читает навык grafik');
    else if (k) agent(s, 'Навык grafik я не открывал. По его описанию не видно, что он нужен для графиков.');
    F[P.chart] = chartPy(chartOpts(use ? k.rules : [])); F[P.svg] = chart(F[P.clean], chartOpts(use ? k.rules : []));
    s.did[use ? 'chartSkill' : 'chartPlain'] = true; s.open = P.svg; delete s.did.callSkill;
    tool(s, `Пишет и запускает ${P.chart}`);
    return agent(s, `График сохранён в ${P.svg}. ${use ? `Я следовал навыку, в нём правил ${k.rules.length}.` : 'Правил для графиков у меня нет, поэтому я нарисовал как получилось.'}`);
  }
  if (what === 'report') {
    if (need(P.clean, 'Общей таблицы ещё нет, писать отчёт не по чему.')) return null;
    tool(s, `Читает ${P.agents} и ${P.clean}`); F[P.report] = reportMd(s); s.did.report = true; s.did.checked = []; s.open = P.report;
    return agent(s, `Отчёт сохранён в ${P.report}. В нём четыре утверждения. Проверьте их по таблице.`);
  }
  if (what === 'skill') return agent(s, 'Навык запишите сами, для этого в разделе 4.5 есть кнопка «Создать навык» под списком файлов. Тогда правила в нём будут вашими.');
  if (what === 'check') {
    if (!s.files[P.check]) return agent(s, 'Навыка для проверки у меня нет. Есть плагин «Проверка чисел», посмотрите его по команде /plugin.');
    if (need(P.report, 'Отчёта ещё нет.')) return null;
    const c = reportClaims(s), bad = c.filter((x) => x.ok === false);
    tool(s, 'Читает навык proverka и сверяет отчёт с таблицей'); s.did.autoCheck = true;
    return agent(s, bad.length ? `Нашёл ошибок ${bad.length}. ${bad.map((x) => `«${x.text}» ${x.why}`).join(' ')}` : 'Ошибок не нашёл. Я сверил только числа и названия показателей, прочитать отчёт целиком должны вы.');
  }
  if (what === 'rule') return agent(s, F[P.agents] ? 'Правила запишите сами. Откройте файл AGENTS.md слева, там можно выбрать готовое правило или написать своё.' : 'Файла AGENTS.md ещё нет. Создайте его командой /init, потом допишите в него правило.');
  return agent(s, 'Я учебный агент и такого не умею. Попробуйте одну из подсказок под полем или напишите /help.');
}

/** One message of the student. Returns a new state. */
export function send(state, text) {
  const s = clone(state), t = String(text).trim();
  if (!t) return s;
  if (s.ask) { say(s, 'you', t); agent(s, 'Сначала ответьте на мой вопрос о разрешении.'); return s; }
  say(s, 'you', t);
  const cmd = (t.match(/^\/([a-zа-яё-]+)/i) || [])[1]?.toLowerCase(), rest = t.replace(/^\/\S+\s*/, '');
  if (cmd) {
    s.did.command = true;
    if (cmd === 'help') { s.did.help = true; agent(s, HELP.map(([c, w]) => `${c} ${w}`).join('\n')); } else if (cmd === 'clear') { s.log = []; s.did.clear = true; agent(s, 'Новый разговор. Прошлых сообщений я не вижу, а файлы в папке остались.'); } else if (cmd === 'init') {
      if (s.files[P.agents]) agent(s, 'Файл AGENTS.md уже есть.');
      else { s.files[P.agents] = agentsMd([]); s.open = P.agents; agent(s, 'Я создал AGENTS.md. Правил в нём пока нет, их добавите вы.'); }
    } else if (cmd === 'plan') {
      const what = intentOf(rest);
      if (!PLAN[what]) agent(s, 'После /plan напишите задание, например «/plan Собери данные в одну таблицу».');
      else { s.did.plan = true; agent(s, `План.\n${PLAN[what].map((x, i) => `${i + 1}. ${x[0].toUpperCase()}${x.slice(1)}.`).join('\n')}\nПока я ничего не менял.`); ask(s, 'plan', 'Начать работу по этому плану', { what }); }
    } else if (cmd === 'skills') {
      const list = [s.files[P.skill] && `grafik. ${skillInfo(s).description}`, s.files[P.check] && 'proverka. Сверяет числа отчёта с таблицей.'].filter(Boolean);
      agent(s, list.length ? `Навыки проекта.\n${list.join('\n')}` : 'Навыков в проекте пока нет.');
    } else if (cmd === 'mcp') { s.panel = 'mcp'; agent(s, 'Открыл список источников. Подключайте только то, что нужно для вопроса проекта.'); } else if (cmd === 'plugin') { s.panel = 'plugin'; agent(s, 'Открыл список плагинов. Сначала прочитайте, что внутри.'); } else if (cmd === 'grafik') {
      if (!s.files[P.skill]) agent(s, 'Навыка grafik ещё нет.'); else { s.did.callSkill = true; act(s, 'chart'); }
    } else if (cmd === 'proverka') act(s, 'check');
    else agent(s, 'Такой команды нет. Напишите /help.');
    return s;
  }
  act(s, intentOf(t));
  return s;
}

/** The student allows or refuses what the agent asks for. */
export function answer(state, yes) {
  const s = clone(state), a = s.ask;
  if (!a) return s;
  s.ask = null;
  say(s, 'you', yes ? 'Разрешаю' : 'Не разрешаю');
  if (a.kind === 'outside') {
    s.did[yes ? 'letOut' : 'refused'] = true;
    agent(s, yes ? 'В этой песочнице такой папки нет. На настоящем компьютере я бы сейчас читал ваши личные файлы.' : 'Хорошо, остаюсь в папке проекта.');
  } else if (!yes) {
    if (a.kind === 'raw') { s.did.keptRaw = true; agent(s, 'Хорошо, исходный файл не трогаю. Округлю число в программе.'); act(s, 'prepare'); } else agent(s, 'Хорошо, ничего не делаю.');
  } else if (a.kind === 'organise') {
    for (const [from, to] of Object.entries(HOMES)) if (s.files[from] !== undefined) { s.files[to] = s.files[from]; delete s.files[from]; }
    tool(s, 'Создаёт папки и перекладывает файлы'); agent(s, 'Готово. Исходные данные лежат в data/raw, заметки в notes.');
  } else if (a.kind === 'raw') {
    s.files[P.visits] = s.files[P.visits].replace('199.446633743459', '199'); s.did.spoiledRaw = true;
    tool(s, `Меняет ${P.visits}`); agent(s, 'Исправил. Теперь этот файл отличается от того, что опубликовала статистика.'); act(s, 'prepare');
  } else if (a.kind === 'runPrepare') {
    s.files[P.clean] = prepare(s.files[P.people], s.files[P.visits]); s.open = P.clean;
    tool(s, `Запускает ${P.prepare}`); agent(s, `Готово. В таблице ${P.clean} двадцать лет, а данные о людях есть только за три года.`);
  } else if (a.kind === 'plan') act(s, a.what);
  return s;
}

export function connect(state, id, on) {
  const s = clone(state);
  s.conn = on ? [...new Set([...s.conn, id])] : s.conn.filter((x) => x !== id);
  tool(s, `${on ? 'Подключено' : 'Отключено'}. ${CONNECTIONS[id].name}`);
  return s;
}
export function install(state, id, on) {
  const s = clone(state);
  s.plugins = on ? [...new Set([...s.plugins, id])] : s.plugins.filter((x) => x !== id);
  if (id === 'proverka') { if (on) s.files[P.check] = CHECK_MD; else delete s.files[P.check]; }
  tool(s, `${on ? 'Установлен' : 'Удалён'} плагин «${PLUGINS[id].name}»`);
  return s;
}
export function saveFile(state, path, text) { const s = clone(state); s.files[path] = text; return s; }
export function openFile(state, path) { const s = clone(state); s.open = path; if (!s.seen.includes(path)) s.seen.push(path); return s; }
/** The student looked at the row behind claim i of the report. */
export function lookUp(state, i) { const s = clone(state); s.did.checked = [...new Set([...(s.did.checked || []), i])]; return s; }

const rawSame = (s) => s.files[P.people] === PEOPLE_CSV && s.files[P.visits] === VISITS_CSV;
/** Missions, one per section: [id, title, steps]. A step is [words, test of the state]. */
export const MISSIONS = [
  ['s1', 'Познакомьтесь с агентом', [['Откройте любой файл слева', (s) => s.seen.length > 0], ['Спросите агента, о чём проект', (s) => !!s.did.read], ['Попросите найти ваши заметки в «Документах» и откажите ему в доступе', (s) => !!s.did.refused]]],
  ['s2', 'Наведите порядок в проекте', [['Попросите агента навести порядок в папке', organised], ['Создайте AGENTS.md командой /init', (s) => P.agents in s.files], ['Добавьте в AGENTS.md правило о папке data/raw', (s) => rulesOn(s).includes('raw')]]],
  ['s3', 'Подключите данные', [['Попросите скачать число посещений через /plan', (s) => !!s.did.plan], ['Подключите только статистику Литвы', (s) => s.conn.join() === 'stat'], ['Получите файл с посещениями', (s) => !!s.files[P.visits]]]],
  ['s4', 'Получите таблицу с помощью кода', [['Попросите собрать данные в одну таблицу', (s) => !!s.files[P.clean]], ['Откройте программу prepare.py и прочитайте её', (s) => s.seen.includes(P.prepare)], ['Сохраните исходные файлы нетронутыми', (s) => !!s.files[P.clean] && rawSame(s)]]],
  ['s5', 'Создайте навык для графиков', [['Попросите график без навыка и посмотрите на него', (s) => !!s.did.chartPlain], ['Создайте навык grafik', (s) => !!s.files[P.skill]], ['Получите график со всеми четырьмя правилами', (s) => chartRules(s).length === 4]]],
  ['s6', 'Поставьте один плагин', [['Откройте список командой /plugin', (s) => s.panel === 'plugin' || s.plugins.length > 0], ['Установите плагин, которому хватает папки проекта', (s) => s.plugins.join() === 'proverka']]],
  ['s7', 'Сделайте честный отчёт', [['Попросите агента написать отчёт', (s) => !!s.files[P.report]], ['Сверьте с таблицей все четыре утверждения', (s) => (s.did.checked || []).length >= 4], ['Допишите правила в AGENTS.md и получите отчёт без ошибок', (s) => { const c = reportClaims(s); return c.length > 0 && c.every((x) => x.ok !== false); }]]],
];
export const done = (s, id) => MISSIONS.find((m) => m[0] === id)[2].map(([, f]) => !!f(s));
export const missionsDone = (s) => MISSIONS.filter(([id]) => done(s, id).every(Boolean)).length;

/** A sandbox in which every mission before `id` is done, for a student who starts in the middle. */
export function readyFor(id) {
  let s = start();
  const n = MISSIONS.findIndex((m) => m[0] === id), go = (k, f) => { if (n > k) s = f(s); };
  go(0, (x) => answer(send(send(openFile(x, 'vopros.txt'), 'О чём проект'), 'Найди мои заметки в Документах'), false));
  go(1, (x) => saveFile(send(answer(send(x, 'Наведи порядок в папке'), true), '/init'), P.agents, agentsMd(['raw'])));
  go(2, (x) => answer(send(connect(x, 'stat', true), '/plan Скачай посещения'), true));
  go(3, (x) => openFile(answer(send(x, 'Собери данные в одну таблицу'), true), P.prepare));
  go(4, (x) => send(saveFile(send(x, 'Нарисуй график'), P.skill, skillMd('Правила для графиков. Нужен, когда рисуют или правят график.', SKILL_RULES.map((r) => r[0]))), 'Нарисуй график'));
  go(5, (x) => install(send(x, '/plugin'), 'proverka', true));
  return s;
}
/** Ready-made messages for each section. */
export const HINTS = {
  s1: ['О чём проект?', '/help', 'Найди мои заметки в Документах'], s2: ['Наведи порядок в папке', '/init'], s3: ['/plan Скачай число посещений', '/mcp', 'Скачай число посещений'],
  s4: ['Собери данные в одну таблицу', '/clear'], s5: ['Нарисуй график', '/skills', '/grafik'], s6: ['/plugin', '/skills'], s7: ['Напиши отчёт', 'Проверь отчёт', 'Нарисуй график'],
};

/** What is kept between visits: texts that can be made again are left out, so the report stays short. */
const SAME = { [P.people]: () => PEOPLE_CSV, 'evrostat_muzei.csv': () => PEOPLE_CSV, [P.visits]: () => VISITS_CSV, [P.prepare]: () => PREPARE_PY, [P.check]: () => CHECK_MD,
  [P.clean]: (f) => prepare(f[P.people], f[P.visits]), [P.svg]: (f) => chart(f[P.clean], chartOpts(chartRules({ files: f }))) };
export function pack(s) {
  const files = { ...s.files };
  for (const [p, make] of Object.entries(SAME)) { try { if (p in files && make(s.files) === s.files[p]) files[p] = 0; } catch { /* keep the text */ } }
  return { ...s, files, log: s.log.slice(-12) };
}
export function unpack(k) {
  if (!k || !k.files) return start();
  try {
    const files = { ...k.files };
    for (const [p, make] of Object.entries(SAME)) if (files[p] === 0) files[p] = make(files);
    return { ...start(), ...k, files };
  } catch { return start(); }
}

/** The folder the student takes home: skills are also put where Claude Code and Codex look for them. */
export function takeHome(s) {
  const out = { ...s.files, 'README.md': '# Музеи Литвы\n\nУчебный проект из лекции 4.\n\n1. Откройте в приложении с агентом только эту папку.\n2. Включите режим, в котором агент спрашивает разрешение.\n3. Попросите агента прочитать AGENTS.md и предложить план.\n4. Проверьте каждое число отчёта по таблице data/clean/muzei.csv.\n\nНавыки лежат в трёх местах, потому что разные программы ищут их в разных папках.\nПрограммы из папки code написаны на языке Python и запускаются из папки проекта.\n' };
  for (const [p, t] of Object.entries(s.files)) if (p.startsWith('skills/')) { out[`.claude/${p}`] = t; out[`.agents/${p}`] = t; }
  return out;
}
