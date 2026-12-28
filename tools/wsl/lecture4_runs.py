"""Real agent runs for the sandbox of lecture 4. Writes src/lecture4/runs.json after every run.

    wsl -d Ubuntu -- bash -lc ". ~/lm-venv/bin/activate && cd /mnt/c/code/dh-kurs && LM_DTYPE=bf16 python tools/wsl/lecture4_runs.py [runs] [combo ...]"

One question, one folder of three files (sandbox/files.json, real figures, sources in
data-sources/museums-lithuania/SOURCE.md) and an instruction made of the rules that are switched
on. Every combination of the rules is run several times with other seeds. A run that is already
saved is skipped. Nothing is edited afterwards.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
from lecture3_runs import CHAT, SAMPLING, gen, load, run_call, tool_calls  # noqa: E402
import re  # noqa: E402
import torch  # noqa: E402

HERE = os.path.dirname(__file__)
OUT = "src/lecture4/runs.json"
with open(f"{HERE}/sandbox/files.json", encoding="utf-8") as f:
    FILES = json.load(f)
with open(f"{HERE}/sandbox/rules.json", encoding="utf-8") as f:
    SPEC = json.load(f)


def read_file(name):
    return {"name": name, "text": FILES[name]} if name in FILES else {"error": "такого файла нет"}


SCHEMAS = [
    {"type": "function", "function": {"name": "read_file", "description": "Прочитать один файл из папки. Возвращает его текст.",
     "parameters": {"type": "object", "properties": {"name": {"type": "string", "description": "имя файла"}}, "required": ["name"]}}},
]


FORCED = "<tool_call>\n"  # the program makes the first step a tool call ("tool choice: any" in the APIs)


def loop(tok, model, system, task, max_steps=8, max_new=160):
    msgs = [{"role": "system", "content": system}, {"role": "user", "content": task}]
    steps = []
    for k in range(max_steps):
        text = tok.apply_chat_template(msgs, tools=SCHEMAS, tokenize=False, add_generation_prompt=True, enable_thinking=False)
        pre = "" if k else FORCED
        g, n_in, sec = gen(tok, model, text + pre, max_new=max_new, **SAMPLING)
        raw = (pre + g[0]["text"]).replace("<|im_end|>", "").strip()
        calls = tool_calls(raw)
        step = {"tokensIn": n_in, "tokensOut": g[0]["tokens"], "seconds": sec, "cut": g[0]["cut"],
                "text": re.sub(r"<tool_call>.*?</tool_call>", "", raw, flags=re.S).strip(), "calls": []}
        msgs.append({"role": "assistant", "content": raw})
        for c in calls:
            r = run_call(c, {"read_file": read_file})
            step["calls"].append({"name": c["name"], "arguments": c.get("arguments", {}), "result": r})
            msgs.append({"role": "tool", "content": json.dumps(r, ensure_ascii=False)})
        steps.append(step)
        print(f"  step {k + 1} in={n_in} {sec}s {raw[:240]!r}", flush=True)
        if not calls:
            break
    return {"steps": steps, "finished": not steps[-1]["calls"], "answer": steps[-1]["text"]}


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 5
    ids = [r["id"] for r in SPEC["rules"]]
    combos = sys.argv[2:] or ["".join(str(b >> i & 1) for i in range(len(ids))) for b in range(2 ** len(ids))]
    tok, model, rev = load(CHAT)
    data = {"runs": {}}
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            data = json.load(f)
    data.update(model=CHAT, revision=rev, date=time.strftime("%Y-%m-%d"), files=FILES, **SPEC)
    # the program that runs the agent tells the model which files the folder holds
    task = f"{SPEC['question']}\n\nФайлы в папке: {', '.join(FILES)}."
    data["task"] = task
    for k in range(n):
        for c in combos:
            runs = data["runs"].setdefault(c, [])
            if len(runs) > k:
                continue
            system = "\n".join([SPEC["base"]] + [r["text"] for r, on in zip(SPEC["rules"], c) if on == "1"])
            torch.manual_seed(1912 + k)
            t0 = time.time()
            r = loop(tok, model, system, task)
            runs.append({"seed": 1912 + k, "seconds": round(time.time() - t0), "steps": r["steps"], "finished": r["finished"], "answer": r["answer"]})
            print("RUN", c, k, round(time.time() - t0), "s", r["answer"], flush=True)
            with open(OUT, "w", encoding="utf-8", newline="\n") as f:
                json.dump(data, f, ensure_ascii=False, indent=1)
                f.write("\n")


if __name__ == "__main__":
    main()
