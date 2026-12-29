"""Plugin of lecture 4: one tool, check_report, which reads a report and the project's tables.

It only points at places a person must look at. A number found in a table can still be used in a
wrong sentence (174 visits are not 174% of people), and the answer of the tool says so.
"""
import html
import json
import pathlib
import re

ROOT = pathlib.Path("/work")
NUMBER = re.compile(r"\d+(?:[.,]\d+)?")
AGE = re.compile(r"\b\d+\s+лет\s+и\s+старше|\b(?:от|старше)\s+\d+\s+лет", re.I)   # who was asked, not a result
CAUSE = re.compile(r"потому что|из-за|благодаря|вследствие|в результате|привел[оаи]? к|объясняется", re.I)


def plain(path):
    text = path.read_text(encoding="utf-8")
    if path.suffix.lower() in (".html", ".htm"):
        text = html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"(?s)<(style|script|svg).*?</\1>", " ", text)))
    return text


def check(report, root=ROOT):
    root = pathlib.Path(root).resolve()
    path = (root / report).resolve()
    if root not in path.parents or not path.is_file():
        return {"error": f"Файла {report} нет в папке проекта."}
    known = set()
    for table in sorted((root / "data").rglob("*.csv")):
        for n in NUMBER.findall(table.read_text(encoding="utf-8")):
            v = float(n.replace(",", "."))
            known |= {v, round(v, 1), float(round(v))}
    if not known:
        return {"error": "В папке data нет таблиц, сверять числа не с чем."}
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", plain(path)) if s.strip()]
    lost, causes = [], []
    for s in sentences:
        clean = AGE.sub(" ", re.sub(r"https?://\S+|\b\w*[a-zA-Z]\w*\d\w*", " ", s))
        missing = [n for n in NUMBER.findall(clean) if float(n.replace(",", ".")) not in known and float(n.replace(",", ".")) > 12]
        if missing:
            lost.append({"чисел_нет_в_таблицах": missing, "предложение": s[:300]})
        if CAUSE.search(s):
            causes.append(s[:300])
    return {
        "числа_без_опоры": lost,
        "предложения_с_причиной": causes,
        "что_проверить_человеку": "Инструмент не понимает смысла. Для каждого числа посмотрите, что в таблице посчитано, людей или посещения.",
    }


def register(ctx):
    ctx.register_tool(
        name="check_report", toolset="proverka", emoji="🔎",
        description="Сверить числа отчёта с таблицами проекта и найти предложения с причинами.",
        schema={
            "name": "check_report",
            "description": "Сверить числа отчёта с таблицами в папке data и найти предложения, где названа причина. Вызывай, когда просят проверить отчёт. Файлы не меняет.",
            "parameters": {"type": "object", "properties": {"path": {"type": "string", "description": "Путь к отчёту внутри проекта, например output/otchet.html"}}, "required": ["path"]},
        },
        handler=lambda args, **_: json.dumps(check(args.get("path", "")), ensure_ascii=False),
    )
