/**
 * The two Python programs the agent of the sandbox writes, and the same work done in the page.
 * The page cannot run Python, so prepare() and chart() repeat the programs line for line;
 * test/lecture-4.mjs runs the real programs and compares the files they write, byte for byte.
 */

export const PREPARE_PY = `# Собирает два файла с данными в одну таблицу.
import csv

people = {}
with open("data/raw/evrostat_muzei.csv", encoding="utf-8") as f:
    for row in csv.DictReader(f, delimiter=";"):
        if row["otvet"] == "hotya_by_raz":
            people[row["god"]] = row["procent"]

with open("data/raw/posetiteli.csv", encoding="utf-8") as f:
    visits = {row["god"]: row["na_100_zhitelej"] for row in csv.DictReader(f, delimiter=";")}

with open("data/clean/muzei.csv", "w", encoding="utf-8", newline="") as f:
    f.write("god;lyudi_procent;poseshcheniya_na_100\\n")
    for year in sorted(visits):
        f.write(f"{year};{people.get(year, '')};{round(float(visits[year]))}\\n")
`;
/** What each part of the program does: [first line, last line, words]. Lines are counted from 1. */
export const PREPARE_SAY = [
  [1, 2, 'Первая строка это пояснение для человека. Вторая подключает готовое средство для чтения таблиц.'],
  [4, 8, 'Программа открывает данные Евростата и берёт только строки «hotya_by_raz», то есть людей, которые были хотя бы раз. Строки «ни разу» она пропускает.'],
  [10, 11, 'Здесь она читает второй файл и запоминает число посещений для каждого года.'],
  [13, 14, 'Она создаёт новый файл в папке data/clean и пишет заголовок. Исходные файлы остаются прежними.'],
  [15, 16, 'Для каждого года она пишет одну строку. Число посещений округляется. Если данных о людях за этот год нет, место остаётся пустым.'],
];

const rows = (csv) => { const [h, ...r] = csv.trim().split('\n').map((l) => l.split(';')); return r.map((x) => Object.fromEntries(h.map((k, i) => [k, x[i] ?? '']))); };
export { rows as readCsv };
/** Python's round(): a half goes to the even neighbour. */
const pyRound = (x) => { const f = Math.floor(x), d = x - f; return d > 0.5 || (d === 0.5 && f % 2) ? f + 1 : f; };

export function prepare(peopleCsv, visitsCsv) {
  const people = Object.fromEntries(rows(peopleCsv).filter((r) => r.otvet === 'hotya_by_raz').map((r) => [r.god, r.procent]));
  const visits = Object.fromEntries(rows(visitsCsv).map((r) => [r.god, r.na_100_zhitelej]));
  return `god;lyudi_procent;poseshcheniya_na_100\n${Object.keys(visits).sort().map((y) => `${y};${people[y] ?? ''};${pyRound(Number(visits[y]))}\n`).join('')}`;
}

/** The chart program. opts: panels (each measure on its own scale), title, units, source. */
export const chartPy = (o) => `# Рисует график по таблице data/clean/muzei.csv.
import csv

DVA_RISUNKA = ${o.panels ? 'True' : 'False'}  # у каждого показателя своя шкала
ZAGOLOVOK = "${o.title ? 'Посещений в музеях Литвы больше, а доля посетителей почти прежняя' : 'Музеи'}"
EDINICY = ${o.units ? 'True' : 'False'}  # подписать, что посчитано
ISTOCHNIK = "${o.source ? 'Источники. Евростат, ilc_scp03. Статистика Литвы, S3R321.' : ''}"

with open("data/clean/muzei.csv", encoding="utf-8") as f:
    table = list(csv.DictReader(f, delimiter=";"))
visits = [(int(r["god"]), float(r["poseshcheniya_na_100"])) for r in table]
people = [(int(r["god"]), float(r["lyudi_procent"])) for r in table if r["lyudi_procent"]]

out = []


def text(x, y, s, size=14):
    out.append(f'<text x="{x}" y="{y}" font-size="{size}">{s}</text>')


def panel(top, height, most, series, name):
    for value in (0, most // 2, most):
        y = round(top + height - height * value / most)
        out.append(f'<path d="M50 {y}H610" stroke="#bbb"/>')
        text(10, y + 5, value, 13)
    for color, points in series:
        xy = [(round(60 + (year - 2006) * 28), round(top + height - height * v / most)) for year, v in points]
        out.append(f'<path d="M{" L".join(f"{x} {y}" for x, y in xy)}" fill="none" stroke="{color}" stroke-width="3"/>')
        for x, y in xy:
            out.append(f'<circle cx="{x}" cy="{y}" r="4" fill="{color}"/>')
    for year in (2006, 2010, 2015, 2020, 2025):
        text(round(60 + (year - 2006) * 28) - 16, top + height + 18, year, 13)
    if EDINICY:
        text(50, top - 8, name)


text(10, 20, ZAGOLOVOK, 16)
if DVA_RISUNKA:
    panel(58, 110, 250, [("#1f6f8b", visits)], "Посещений на 100 жителей")
    panel(228, 110, 100, [("#b3541e", people)], "Доля жителей от 16 лет, были хотя бы раз за год, %")
else:
    panel(58, 280, 250, [("#1f6f8b", visits), ("#b3541e", people)], "Посещения на 100 жителей и доля людей, %")
text(10, 385, ISTOCHNIK, 13)

with open("output/grafik.svg", "w", encoding="utf-8", newline="") as f:
    f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 395" font-family="sans-serif">')
    f.write("".join(out) + "</svg>\\n")
`;

export function chart(cleanCsv, o) {
  const table = rows(cleanCsv), out = [];
  const visits = table.map((r) => [Number(r.god), Number(r.poseshcheniya_na_100)]);
  const people = table.filter((r) => r.lyudi_procent).map((r) => [Number(r.god), Number(r.lyudi_procent)]);
  const text = (x, y, s, size = 14) => out.push(`<text x="${x}" y="${y}" font-size="${size}">${s}</text>`);
  const panel = (top, height, most, series, name) => {
    for (const v of [0, Math.floor(most / 2), most]) {
      const y = pyRound(top + height - (height * v) / most);
      out.push(`<path d="M50 ${y}H610" stroke="#bbb"/>`); text(10, y + 5, v, 13);
    }
    for (const [color, points] of series) {
      const xy = points.map(([year, v]) => [pyRound(60 + (year - 2006) * 28), pyRound(top + height - (height * v) / most)]);
      out.push(`<path d="M${xy.map(([x, y]) => `${x} ${y}`).join(' L')}" fill="none" stroke="${color}" stroke-width="3"/>`);
      for (const [x, y] of xy) out.push(`<circle cx="${x}" cy="${y}" r="4" fill="${color}"/>`);
    }
    for (const year of [2006, 2010, 2015, 2020, 2025]) text(pyRound(60 + (year - 2006) * 28) - 16, top + height + 18, year, 13);
    if (o.units) text(50, top - 8, name);
  };
  text(10, 20, o.title ? 'Посещений в музеях Литвы больше, а доля посетителей почти прежняя' : 'Музеи', 16);
  if (o.panels) {
    panel(58, 110, 250, [['#1f6f8b', visits]], 'Посещений на 100 жителей');
    panel(228, 110, 100, [['#b3541e', people]], 'Доля жителей от 16 лет, были хотя бы раз за год, %');
  } else panel(58, 280, 250, [['#1f6f8b', visits], ['#b3541e', people]], 'Посещения на 100 жителей и доля людей, %');
  text(10, 385, o.source ? 'Источники. Евростат, ilc_scp03. Статистика Литвы, S3R321.' : '', 13);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 395" font-family="sans-serif">${out.join('')}</svg>\n`;
}

/** An uncompressed zip of { path: text }, so the student can take the project folder home. */
export function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = [];
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const le = (list) => { const b = []; for (const [v, n] of list) for (let i = 0; i < n; i++) b.push((v >>> (8 * i)) & 255); return new Uint8Array(b); };
  let at = 0;
  for (const [path, text] of Object.entries(files)) {
    const name = enc.encode(path), data = enc.encode(text);
    // version 2.0, UTF-8 names, stored, 1 January 2027
    const head = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [0x5E21, 2], [crc(data), 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]];
    const local = [le([[0x04034b50, 4], ...head]), name, data];
    dir.push(le([[0x02014b50, 4], [20, 2], ...head, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), name);
    for (const p of local) { parts.push(p); at += p.length; }
  }
  const size = dir.reduce((a, p) => a + p.length, 0), n = Object.keys(files).length;
  const all = [...parts, ...dir, le([[0x06054b50, 4], [0, 2], [0, 2], [n, 2], [n, 2], [size, 4], [at, 4], [0, 2]])];
  const out = new Uint8Array(all.reduce((a, p) => a + p.length, 0));
  let o = 0; for (const p of all) { out.set(p, o); o += p.length; }
  return out;
}
