"""Used by record.sh: python3 record.py CONTAINER REPO OUT. The key is only in the container."""
import datetime
import json
import pathlib
import re
import subprocess
import sys
import time

box, repo, out = sys.argv[1], pathlib.Path(sys.argv[2]).resolve(), pathlib.Path(sys.argv[3])
X = ["docker", "exec", "-u", "hermes", "-w", "/work", "-e", "HOME=/opt/data", "-e", "HERMES_HOME=/opt/data", box]
steps = json.loads((pathlib.Path(__file__).parent / "requests.json").read_text(encoding="utf-8"))
runs, talk = {}, None

# Hermes asks before it writes AGENTS.md, also with --yolo, and the command line leaves the question
# open. This answers that one question; any other question stays unanswered and the recording stops.
ALLOW = """
import asyncio, json, sys
from hermes_cli.gateway_client import connect_gateway

async def main(sid):
    async with connect_gateway() as c:
        snap = await c.rpc("session.resume", session_id=sid)
        asked, turn = list(snap.get("prompts", [])), snap.get("execution_generation", 0)
        while True:
            for p in asked:
                if p.get("kind", "approval") != "approval" or p.get("command") != "<write to AGENTS.md>":
                    sys.exit("another question: " + str(p.get("command") or p.get("question"))[:200])
                await c.rpc("approval.respond", session_id=sid, execution_generation=turn, prompt_id=p["prompt_id"], choice="once")
            asked, event = [], await c.events.get()
            if isinstance(event, Exception):
                raise event
            e = event.get("params", {})
            if e.get("session_id") != sid:
                continue
            turn = e.get("execution_generation", turn)
            if e.get("type") in ("approval.request", "clarify.request"):
                asked = [{"kind": e["type"].split(".")[0], **e.get("payload", {})}]
            elif e.get("type") == "message.complete":
                print(json.dumps({"type": "result", "session_id": sid, "text": e.get("payload", {}).get("text", "")}, ensure_ascii=False))
                return

asyncio.run(asyncio.wait_for(main(sys.argv[1]), 300))
"""


def hermes(*args, limit=900):
    return subprocess.run([*X, "hermes", *args], capture_output=True, text=True, encoding="utf-8", timeout=limit)


def allow_agents_md(sid):
    x = ["docker", "exec", "-i", *X[2:X.index("/work")], "/opt/hermes", *X[X.index("/work") + 1:]]
    return subprocess.run([*x, "/opt/hermes/.venv/bin/python", "-", sid], input=ALLOW, capture_output=True, text=True, encoding="utf-8", timeout=330)


def muzei_ready():
    r = subprocess.run([*X, "grep", "-c", "MCP server 'muzei'.*: registered", "/opt/data/logs/agent.log"], capture_output=True, text=True)
    return r.stdout.strip() not in ("", "0")


for s in steps:
    if s.get("run"):                                   # what the pair does with the mouse
        r = hermes(*s["run"])
        print(f"{s['id']}: {'ok' if r.returncode == 0 else r.stderr[-300:]}", flush=True)
        if s["id"] == "connect":                       # new sessions see the tools once the server has registered them
            end = time.time() + 180
            while not muzei_ready():
                if time.time() > end:
                    sys.exit("the MCP server muzei did not start in 3 minutes; the page file was not written")
                time.sleep(3)
        else:
            time.sleep(150 if s["id"] == "run" else 15)    # the scheduler ticks once a minute
        continue
    if s["new"]:
        talk = None
    t0 = time.time()
    r = hermes("chat", "-q", s["ask"], "--format", "stream-json", "--yolo", *(["--resume", talk] if talk else []))
    found = re.findall(r'"session_id"\s*:\s*"([^"]+)"', r.stdout)
    talk = found[-1] if found else talk
    said, err = r.stdout, r.stderr
    if s["id"] in ("agents", "rule") and r.returncode == 3 and "Input required" in err and talk:
        a = allow_agents_md(talk)
        said, err = said + "\n" + a.stdout, err + "\n" + a.stderr
        print(f"{s['id']}: the write to AGENTS.md is {'allowed' if a.returncode == 0 else 'NOT allowed, ' + a.stderr[-300:]}", flush=True)
    (out / f"{s['id']}.jsonl").write_text(said + "\n" + err[-2000:], encoding="utf-8")
    events = []
    for line in said.splitlines():
        try:
            events.append(json.loads(line))
        except ValueError:
            pass
    tools = []
    for e in events:
        name = e.get("tool") or e.get("tool_name") or (e.get("name") if "tool" in str(e.get("type")) else None)
        if name and "result" not in str(e.get("type")) and "complete" not in str(e.get("type")):
            tools.append(name)
    answer = next((str(e[k]) for e in reversed(events) for k in ("result", "final_response", "response", "text", "content") if isinstance(e.get(k), str) and e[k].strip()), "")
    runs[s["id"]] = {"date": datetime.date.today().isoformat(), "seconds": round(time.time() - t0), "tools": tools, "answer": answer.strip()}
    print(f"{s['id']}: {runs[s['id']]['seconds']} s, {len(tools)} tool calls, {len(answer)} characters", flush=True)

subprocess.run(["docker", "cp", f"{box}:/work/.", str(out / "work")], check=True)
hermes("sessions", "export", "/tmp/sessions.jsonl")
subprocess.run(["docker", "cp", f"{box}:/tmp/sessions.jsonl", str(out)], check=False)
asked = [s["id"] for s in steps if not s.get("run")]
empty = [i for i in asked if not runs.get(i, {}).get("answer")]
print(f"answers: {len(asked) - len(empty)} of {len(asked)}" + (f", empty: {', '.join(empty)}" if empty else ""))
if empty:
    sys.exit("the page file was not written; the raw output is in lab/.state/run")
(repo / "src/lecture4/hermes-runs.js").write_text("/** Answers of the lab's own Hermes to the worksheet, written by lab/record.sh. */\nexport const HERMES_RUNS = " + json.dumps(runs, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8", newline="\n")
