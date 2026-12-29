# The Hermes lab of lecture 4

One ready Hermes in the browser per student, served from the teacher's computer. The students need
only a browser and a card with an address, a login and a password. The model is DeepSeek V4.1 Flash
(DeepSeek serves it under the older name `deepseek-v4-flash`) with the teacher's key.

## What is inside

| File | What |
|---|---|
| `Dockerfile`, `start.sh` | the image `dh-lab`, Hermes 0.23.1, Russian interface |
| `config.yaml`, `managed-config.yaml`, `soul.md` | tools, subagents (3, one level), schedule; memory off |
| `mcp/muzei.py` | MCP server with the two museum tables; off at the start, students switch it on in 4.3 |
| `plugin/proverka/` | plugin with the tool `check_report`; off at the start, switched on in 4.7 |
| `upakovat.sh` | the command `upakovat`, zips the project with its skills into `zabrat/` |
| `serve.sh` | starts and stops the containers, one per student; `record.sh`, `record.py` record the worksheet |
| `requests.json` | made by `node tools/lecture4_requests.mjs` from the worksheet of the page |

## Before the class

All commands run in WSL (Ubuntu) on Windows, or in a terminal on the Mac.

1. A few days before: `lab/serve.sh build` (downloads the Hermes image, about 5 GB).
2. Create a separate DeepSeek key for the day and put a small balance on the account. Students have a
   terminal, so a curious student can read the key: delete it after the class.
3. An hour before: `lab/serve.sh start 15`. It asks for the key, does not show it and does not save
   it. Then `lab/serve.sh check` must print READY.
   Rehearsal on this computer only: `DH_LAB_LOCAL=9130 lab/serve.sh start 2`. Open the address from the
   card, `http://127.0.0.1:9130/p1/`, not `localhost`: a sign-in left there by another Hermes gets in the way.
4. Print the cards from `lab/.state/pairs.txt` (git-ignored). Every start gives a new address.
5. Keep the computer awake and plugged in. On Windows keep a WSL window open: when the last one
   closes, WSL stops and takes the containers with it.

An idle container takes about 500 MB of memory, so 15 students need about 8 GB for Docker.

## In the class

- The address answers with "Откройте адрес со своей карточки" at the root; students need `/p1/`, `/p2/`.
- If time is short, show the schedule and the plugin (4.7) from the teacher's screen.
- No network: the page shows the recorded answers (after `record.sh`) and has a teaching sandbox at the end.

## After the class

Students save their zip in step 4.8. Then `lab/serve.sh stop` deletes all containers with their folders.
Delete the DeepSeek key.

## Recording

`lab/record.sh` sends every request of the worksheet to a fresh Hermes and writes
`src/lecture4/hermes-runs.js`. Read the answers before committing; the raw output stays in
`lab/.state/run/`. Then `node build.mjs` and `node test/run-all.mjs`.

## Checked on 2026-12-28 and 2026-12-29, and not checked

Checked on 2026-12-28 with an offline stand-in for the model: sign-in, MCP server, plugin, three
subagents, a scheduled job, the zip, recording, two containers behind one address with separate passwords.
Checked on 2026-12-29 with the real DeepSeek model: the worksheet of all eight sections in a live
Hermes; the errors found are fixed.
Not checked: `record.sh` for the page (the recorded answers are still empty), the cost of a class,
the public tunnel of this kit, 15 students at once, a build from the original base image (the tests used the local image `trendy-lab`).
