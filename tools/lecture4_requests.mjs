/** Writes lab/requests.json from the worksheet, for lab/record.py: node tools/lecture4_requests.mjs */
import { writeFileSync } from 'node:fs';
import { ALL_STEPS, NEW_TALK } from '../src/lecture4/requests.js';

const BY_MOUSE = { connect: ['config', 'set', 'mcp_servers.muzei.enabled', 'true'], plugin: ['plugins', 'enable', 'proverka'], run: ['cron', 'run', 'proverka-dannyh'] };
export const requests = () => ALL_STEPS.filter((s) => s.ask || BY_MOUSE[s.id]).map((s) => (s.ask ? { id: s.id, ask: s.ask, new: NEW_TALK.includes(s.id) } : { id: s.id, run: BY_MOUSE[s.id] }));
export const text = () => `${JSON.stringify(requests(), null, 1)}\n`;
if (process.argv[1]?.endsWith('lecture4_requests.mjs')) writeFileSync('lab/requests.json', text());
