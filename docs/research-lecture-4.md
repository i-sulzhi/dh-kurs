# Research sheet: lecture 4 (working with an agent in a sandbox)

Checked on 2026-12-28. The lecture states nothing about products that is not in a row below.

| Row | Fact | Source |
|---|---|---|
| T1 | Eurostat ilc_scp03, Lithuania, total, 16 years or over, AC523H (cultural sites: museums, galleries, monuments, archaeological sites): at least once in 12 months 2006 30.6, 2015 31.2, 2022 29.7; not once 69.4, 68.8, 70.3 (per cent) | `data-sources/museums-lithuania/eurostat_ilc_scp03_LT.json`; https://ec.europa.eu/eurostat/databrowser/view/ilc_scp03/default/table |
| T2 | State Data Agency of Lithuania, S3R321, museum visits per 100 residents, 2006 to 2025: 2006 88, 2022 174, 2023 published as 199.446633743459, 2025 208 | `data-sources/museums-lithuania/lsd_S3R321.xml`; https://osp.stat.gov.lt/ |
| T3 | Qwen3-1.7B, 1.7 billion parameters; our runs: `tools/wsl/lecture4_runs.py`, five per combination of three rules, first step forced to be a tool call | https://arxiv.org/abs/2505.09388 |
| T4 | AGENTS.md is an open format; Claude Code reads it when the folder has no CLAUDE.md | https://agents.md/ ; https://code.claude.com/docs/en/memory |
| T5 | A skill is a folder with SKILL.md: `name`, `description`, then instructions; agents see names and descriptions first and open the text when it is needed | https://agentskills.io/ |
| T6 | Claude Code: `/help`, `/init`, `/plan`, `/clear`, `/skills`, `/mcp`, `/plugin`; project skills in `.claude/skills`; custom commands are merged into skills; a plugin holds skills, agents, hooks and MCP servers, and what it runs it runs as the user; the Code tab of the desktop app needs a paid plan; Manual mode asks before most edits, commands and network use | https://code.claude.com/docs/en/skills ; /commands ; /plugins ; /desktop-quickstart ; /permission-modes |
| T7 | Codex is a section of the ChatGPT desktop app (macOS, Windows, Linux guide); repository skills in `.agents/skills`; plugins hold skills and connections and share one directory with ChatGPT | https://developers.openai.com/codex/skills ; /codex/app ; /codex/plugins |
| T8 | MCP is an open standard for connecting tools and data | https://modelcontextprotocol.io/ |

## What is real in the sandbox

- The agent of the sandbox is a program with fixed tasks (`src/lecture4/lab.js`), and the page says so.
- The data are T1 and T2, unchanged. The two Python programs are real; the page repeats them in
  JavaScript, and `test/lecture-4.mjs` runs the Python and compares the files byte for byte.
- The two planted mistakes of the report (visits called people, an invented reason) are written by us.
- The answers in 4.8 are recorded from a real model.
