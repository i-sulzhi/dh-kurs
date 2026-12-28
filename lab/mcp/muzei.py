#!/usr/bin/env python3
"""Teaching MCP server of lecture 4: two published tables about museums in Lithuania, over stdio.

The tables are saved copies (data-sources/museums-lithuania), so the lesson gives the same numbers
every time and works when a statistics site is down. Standard library only.
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
TABLES = {
    "evrostat_muzei": "Доля жителей Литвы от 16 лет по ответам на вопрос о музеях и памятниках, Евростат, ilc_scp03",
    "posetiteli": "Число посещений музеев на 100 жителей Литвы, Государственное агентство данных Литвы, S3R321",
}
ID = {"type": "object", "properties": {"id": {"type": "string", "enum": list(TABLES)}}, "required": ["id"]}
TOOLS = [
    {"name": "list_tables", "description": "Показать, какие таблицы о музеях Литвы есть у источника.", "inputSchema": {"type": "object", "properties": {}}},
    {"name": "get_table", "description": "Получить таблицу целиком в виде CSV. Возвращает текст без изменений.", "inputSchema": ID},
    {"name": "get_definition", "description": "Узнать, что именно посчитано в таблице, кто её издал и где она опубликована.", "inputSchema": ID},
]


def call(name, args):
    if name == "list_tables":
        return "\n".join(f"{k}: {v}" for k, v in TABLES.items())
    if args.get("id") not in TABLES:
        raise ValueError("Такой таблицы нет. Есть " + ", ".join(TABLES))
    suffix = {"get_table": ".csv", "get_definition": ".md"}.get(name)
    if not suffix:
        raise ValueError(f"Нет инструмента {name}")
    return (HERE / (args["id"] + suffix)).read_text(encoding="utf-8")


def answer(method, params):
    if method == "initialize":
        return {"protocolVersion": params.get("protocolVersion", "2025-06-18"), "capabilities": {"tools": {}}, "serverInfo": {"name": "muzei", "version": "1.0.0"}}
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": TOOLS}
    if method == "tools/call":
        try:
            text, bad = call(params["name"], params.get("arguments") or {}), False
        except (ValueError, KeyError) as e:
            text, bad = str(e), True
        return {"content": [{"type": "text", "text": text}], "isError": bad}
    return None


def main():
    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8", newline="\n")
    for line in sys.stdin:
        if not line.strip():
            continue
        m = json.loads(line)
        if "id" not in m:
            continue
        r = answer(m.get("method"), m.get("params") or {})
        body = {"result": r} if r is not None else {"error": {"code": -32601, "message": "Method not found"}}
        print(json.dumps({"jsonrpc": "2.0", "id": m["id"], **body}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
