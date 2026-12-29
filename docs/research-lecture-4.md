# Research sheet: lecture 4 (working with an agent in Hermes)

Checked on 2026-12-28. The lecture states nothing about products that is not in a row below.

| Row | Fact | Source |
|---|---|---|
| T1 | Eurostat ilc_scp03, Lithuania, total, 16 years or over, AC523H (cultural sites: museums, galleries, monuments, archaeological sites): at least once in 12 months 2006 30.6, 2015 31.2, 2022 29.7; not once 69.4, 68.8, 70.3 (per cent) | `data-sources/museums-lithuania/eurostat_ilc_scp03_LT.json`; https://ec.europa.eu/eurostat/databrowser/view/ilc_scp03/default/table |
| T2 | State Data Agency of Lithuania, S3R321, museum visits per 100 residents, 2006 to 2025: 2006 88, 2022 174, 2023 published as 199.446633743459, 2025 208 | `data-sources/museums-lithuania/lsd_S3R321.xml`; https://osp.stat.gov.lt/ |
| T3 | Hermes Agent by Nous Research, MIT licence; a harness with a desktop app (macOS, Windows, Linux), a webapp, a terminal; reads AGENTS.md; skills in SKILL.md, called as `/name`; memory across sessions (off in our lab); changes to connectors and plugins apply to new sessions. Our lab: version 0.23.1, DeepSeek V4.1 Flash (served under the name `deepseek-v4-flash`), interface checked on 2026-12-28 | https://hermes-agent.nousresearch.com/docs/ ; `lab/` |
| T4 | AGENTS.md is an open format; Claude Code reads it when the folder has no CLAUDE.md | https://agents.md/ ; https://code.claude.com/docs/en/memory |
| T5 | A skill is a folder with SKILL.md: `name`, `description`, then instructions; agents see names and descriptions first and open the text when it is needed | https://agentskills.io/ |
| T6 | Claude Code: `/help`, `/init`, `/plan`, `/clear`, `/skills`, `/mcp`, `/plugin`; project skills in `.claude/skills`; custom commands are merged into skills; a plugin holds skills, agents, hooks and MCP servers, and what it runs it runs as the user; the Code tab of the desktop app needs a paid plan; Manual mode asks before most edits, commands and network use | https://code.claude.com/docs/en/skills ; /commands ; /plugins ; /desktop-quickstart ; /permission-modes |
| T7 | Codex is a section of the ChatGPT desktop app (macOS, Windows, Linux guide); repository skills in `.agents/skills`; plugins hold skills and connections and share one directory with ChatGPT | https://developers.openai.com/codex/skills ; /codex/app ; /codex/plugins |
| T8 | MCP is an open standard for connecting tools and data | https://modelcontextprotocol.io/ |
| T9 | A subagent (`delegate_task`) starts a fresh conversation, only its final summary enters the parent's context; a scheduled job (`cronjob_manage`) runs in a fresh session | https://hermes-agent.nousresearch.com/docs/user-guide/features/delegation ; https://hermes-agent.nousresearch.com/docs/user-guide/features/cron |
| T10 | bb drives other agents (Claude Code, Codex and others) through the CLI already signed in; the Windows installer is alpha | https://github.com/get-bb/bb |
| T11 | DeepSeek API prices on 2026-12-28, Flash, per million tokens, off-peak / peak: input 0.15 / 0.30 USD (cached 0.003 / 0.006), output 0.60 / 1.20 USD | https://api-docs.deepseek.com/quick_start/pricing |
| T12 | DeepSeek privacy policy of 10 February 2026: the company keeps the data on servers in China; data of the end users of an API customer are partly outside this policy (checked 2026-12-29) | https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html |
| T13 | In Hermes 0.23.1 a subagent gets the project's AGENTS.md when the workspace is known; a scheduled job does not load it unless the job has a `workdir` (documentation, checked 2026-12-29; not tried in our lab) | the two pages of T9 |
| T14 | Museum visits (T2) include visitors from abroad; Eurostat asked residents of 16 and over (T1). The share of guests is not published there | `data-sources/museums-lithuania/SOURCE.md` |

## What is real on the page

- The practice is a live Hermes, one container per pair (`lab/`). The worksheet (`src/lecture4/requests.js`)
  is also what `lab/record.sh` sends, so recorded answers belong to the same requests.
- The MCP server `lab/mcp/muzei.py` serves T1 and T2 unchanged; the page has the same tables.
- The screenshots are the lab's own Hermes 0.23.1.
- The teaching sandbox for those who missed the class (`lab.js`) is a program with fixed answers, and
  the page says so. Its two planted mistakes (visits called people, an invented reason) are ours.
- The program shown in 4.4 is ours and real; `test/lecture-4.mjs` runs it and compares the files.
