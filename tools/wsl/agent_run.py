"""A real agent run for lecture 2, section 2.7. Writes src/lecture2/agent-data.js.

    wsl -d Ubuntu -- bash -lc ". ~/lm-venv/bin/activate && cd /mnt/c/code/dh-kurs && python tools/wsl/agent_run.py"

The model (Qwen3-1.7B, local, on the processor) gets a task and three tools that call the open
APIs of Wikidata and Wikimedia Commons. The loop is the whole agent: the model writes either a
tool call or an answer; a tool call is run here and its result is appended to the conversation;
then the model continues. Every step is saved as it happened: the model's reasoning, the call,
the exact result it was shown, and the time. Nothing is edited afterwards.
"""
import json
import os
import re
import time
import urllib.parse
import urllib.request

import torch


def pick_device():
    if os.environ.get("LM_DTYPE") == "bf16":  # the PC: half the memory of float32 on the processor
        return "cpu", torch.bfloat16
    """CUDA (a GTX/RTX card), Apple MPS (an M-series Mac) or the processor; same results up to rounding."""
    if torch.cuda.is_available():
        return "cuda", torch.float16
    if torch.backends.mps.is_available():
        return "mps", torch.float16
    return "cpu", torch.float32


DEVICE, DTYPE = pick_device()
from transformers import AutoModelForCausalLM, AutoTokenizer
from huggingface_hub import HfApi

# ONE_CALL=1: the system prompt asks for one tool call per step (the second recorded run).
ONE_CALL = os.environ.get("ONE_CALL") == "1"
OUT = "src/lecture2/agent-one-data.js" if ONE_CALL else "src/lecture2/agent-data.js"
# THINK=0: no reasoning before each step (the processor of the PC is slow, about 2 tokens a second).
THINK = os.environ.get("THINK", "1") == "1"
SYSTEM = "Вызывай инструменты по одному. Дождись результата вызова, прежде чем решать, что делать дальше. Не придумывай id, бери их из результатов."
MODEL = "Qwen/Qwen3-1.7B"
UA = "dh-kurs-lecture/1.0 (teaching example; https://github.com/i-sulzhi/dh-kurs)"
MAX_STEPS = 8
SEED = 1912

TASK = ("Найди в Викиданных Пажайслисский монастырь. Где он находится и когда основан? "
        "Какая фотография стоит в его карточке, кто и когда её сделал и под какой лицензией? "
        "Ответь коротко и для каждого факта назови, откуда он взят.")


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def label(qid, cache={}):
    if qid not in cache:
        e = get(f"https://www.wikidata.org/wiki/Special:EntityData/{qid}.json")["entities"][qid]
        cache[qid] = e["labels"].get("ru", e["labels"].get("en", {})).get("value", qid)
    return cache[qid]


def wikidata_search(query):
    """Search Wikidata items by name."""
    q = urllib.parse.urlencode({"action": "wbsearchentities", "search": query, "language": "ru",
                                "uselang": "ru", "limit": 5, "format": "json"})
    d = get(f"https://www.wikidata.org/w/api.php?{q}")
    return [{"id": x["id"], "label": x.get("label"), "description": x.get("description")} for x in d.get("search", [])]


PROPS = {"P31": "это", "P17": "страна", "P131": "административная единица", "P625": "координаты",
         "P571": "дата основания", "P18": "изображение", "P140": "религия", "P373": "категория на Викискладе"}


def wikidata_item(id):
    """Main facts of one Wikidata item."""
    e = get(f"https://www.wikidata.org/wiki/Special:EntityData/{id}.json")["entities"][id]
    out = {"id": id, "label": e["labels"].get("ru", {}).get("value"),
           "description": e["descriptions"].get("ru", e["descriptions"].get("en", {})).get("value")}
    for p, name in PROPS.items():
        vals = []
        for c in e["claims"].get(p, []):
            v = c["mainsnak"].get("datavalue", {}).get("value")
            if isinstance(v, dict) and "id" in v:
                vals.append(label(v["id"]))
            elif isinstance(v, dict) and "latitude" in v:
                vals.append(f"{v['latitude']:.4f}, {v['longitude']:.4f}")
            elif isinstance(v, dict) and "time" in v:
                vals.append(v["time"].lstrip("+")[:4])
            elif v is not None:
                vals.append(v)
        if vals:
            out[name] = vals if len(vals) > 1 else vals[0]
    return out


def commons_file(name):
    """Description, date, author and licence of a file on Wikimedia Commons."""
    name = name.replace("File:", "").replace("Файл:", "")
    q = urllib.parse.urlencode({"action": "query", "titles": f"File:{name}", "prop": "imageinfo",
                                "iiprop": "extmetadata", "format": "json"})
    pages = get(f"https://commons.wikimedia.org/w/api.php?{q}")["query"]["pages"]
    p = next(iter(pages.values()))
    if "imageinfo" not in p:
        return {"error": "файл не найден"}
    m = p["imageinfo"][0]["extmetadata"]
    clean = lambda k: re.sub(r"<[^>]+>", "", m.get(k, {}).get("value", "")).strip()[:300]
    return {"file": name, "description": clean("ImageDescription"), "date": clean("DateTimeOriginal"),
            "author": clean("Artist"), "source": clean("Credit"), "license": clean("LicenseShortName")}


TOOLS = {"wikidata_search": wikidata_search, "wikidata_item": wikidata_item, "commons_file": commons_file}
SCHEMAS = [
    {"type": "function", "function": {"name": "wikidata_search", "description": "Найти объекты Викиданных по названию. Возвращает id, название и описание.",
     "parameters": {"type": "object", "properties": {"query": {"type": "string", "description": "название"}}, "required": ["query"]}}},
    {"type": "function", "function": {"name": "wikidata_item", "description": "Главные факты объекта Викиданных по его id (например Q42): что это, страна, место, координаты, дата основания, изображение (имя файла на Викискладе).",
     "parameters": {"type": "object", "properties": {"id": {"type": "string"}}, "required": ["id"]}}},
    {"type": "function", "function": {"name": "commons_file", "description": "Описание, дата, автор и лицензия файла на Викискладе по имени файла.",
     "parameters": {"type": "object", "properties": {"name": {"type": "string"}}, "required": ["name"]}}},
]


def main():
    tok = AutoTokenizer.from_pretrained(MODEL)
    model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=DTYPE).to(DEVICE)
    model.eval()
    rev = HfApi().model_info(MODEL).sha
    torch.manual_seed(SEED)
    messages = ([{"role": "system", "content": SYSTEM}] if ONE_CALL else []) + [{"role": "user", "content": TASK}]
    steps = []
    t_start = time.time()
    for _ in range(MAX_STEPS):
        text = tok.apply_chat_template(messages, tools=SCHEMAS, tokenize=False, add_generation_prompt=True, enable_thinking=THINK)
        ids = tok(text, return_tensors="pt").input_ids.to(DEVICE)
        t0 = time.time()
        out = model.generate(ids, attention_mask=torch.ones_like(ids), do_sample=True, temperature=0.6, top_p=0.95, top_k=20,
                             max_new_tokens=1500 if THINK else 400, pad_token_id=tok.eos_token_id)
        raw = tok.decode(out[0][ids.shape[1]:], skip_special_tokens=True)
        gen_s = round(time.time() - t0, 1)
        thinking, rest = "", raw
        if "</think>" in raw:
            thinking, rest = raw.split("</think>", 1)
            thinking = thinking.replace("<think>", "").strip()
        calls = re.findall(r"<tool_call>\s*(\{.*?\})\s*</tool_call>", rest, re.S)
        visible = re.sub(r"<tool_call>.*?</tool_call>", "", rest, flags=re.S).strip()
        step = {"thinking": thinking, "text": visible, "tokens": int(out.shape[1] - ids.shape[1]), "seconds": gen_s, "calls": []}
        messages.append({"role": "assistant", "content": rest.strip()})
        print(f"--- step {len(steps) + 1} ({gen_s}s)\nTHINK: {thinking[:500]}\nTEXT: {visible[:500]}")
        if not calls:
            steps.append(step)
            break
        for c in calls:
            try:
                call = json.loads(c)
                fn, args = call["name"], call.get("arguments", {})
                result = TOOLS[fn](**args)
            except Exception as ex:  # the model sees the error, as a real agent would
                fn, args, result = locals().get("fn", "?"), locals().get("args", {}), {"error": str(ex)[:200]}
            print("CALL", fn, args, "->", json.dumps(result, ensure_ascii=False)[:400])
            step["calls"].append({"name": fn, "arguments": args, "result": result})
            messages.append({"role": "tool", "content": json.dumps(result, ensure_ascii=False)})
        steps.append(step)
    data = {"model": MODEL, "revision": rev, "task": TASK, "tools": [s["function"] for s in SCHEMAS],
            "steps": steps, "seconds": round(time.time() - t_start), "date": time.strftime("%Y-%m-%d"),
            "finished": not steps[-1]["calls"], "device": DEVICE, "thinking": THINK, "system": SYSTEM if ONE_CALL else None}
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generated by tools/wsl/agent_run.py; do not edit by hand.\n")
        f.write("export const AGENT = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n")


if __name__ == "__main__":
    main()
