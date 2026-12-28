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


def hermes(*args, limit=900):
    return subprocess.run([*X, "hermes", *args], capture_output=True, text=True, encoding="utf-8", timeout=limit)


for s in steps:
    if s.get("run"):                                   # what the pair does with the mouse
        r = hermes(*s["run"])
        print(f"{s['id']}: {'ok' if r.returncode == 0 else r.stderr[-300:]}", flush=True)
        time.sleep(150 if s["id"] == "run" else 15)    # the scheduler ticks once a minute; new tools take seconds
        continue
    if s["new"]:
        talk = None
    t0 = time.time()
    r = hermes("chat", "-q", s["ask"], "--format", "stream-json", "--yolo", *(["--resume", talk] if talk else []))
    (out / f"{s['id']}.jsonl").write_text(r.stdout + "\n" + r.stderr[-2000:], encoding="utf-8")
    found = re.findall(r'"session_id"\s*:\s*"([^"]+)"', r.stdout)
    talk = found[-1] if found else talk
    events = []
    for line in r.stdout.splitlines():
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
