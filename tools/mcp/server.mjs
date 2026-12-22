/**
 * A teaching MCP server for lecture 3, section 3.6: two tools over the open API of Wikidata, one
 * resource and one prompt, spoken over stdio as the specification of 2026-07-28 asks (stateless:
 * every request carries its protocol version, every result a resultType).
 *
 *   node tools/mcp/server.mjs      (started by tools/mcp/record.mjs)
 */
import { createInterface } from 'node:readline';

const VERSION = '2026-07-28';
const UA = 'dh-kurs-lecture/1.0 (teaching example)';
const get = async (url) => (await fetch(url, { headers: { 'User-Agent': UA } })).json();
const str = (description) => ({ type: 'string', description });

const TOOLS = [
  { name: 'find_monument', description: 'Найти памятник в Викиданных по названию. Возвращает номер записи, название и описание.',
    inputSchema: { type: 'object', properties: { query: str('название памятника') }, required: ['query'] } },
  { name: 'get_monument', description: 'Открыть запись памятника по её номеру. Возвращает страну и год основания.',
    inputSchema: { type: 'object', properties: { id: str('номер записи, например Q209643') }, required: ['id'] } },
];
const RESOURCES = [{ uri: 'catalog://rules', name: 'Правила описания', mimeType: 'text/plain' }];
const RULES = 'У каждого факта указывают номер записи, из которой он взят. Год основания и год начала строительства пишут отдельно.';
const PROMPTS = [{ name: 'describe_monument', description: 'Составить описание памятника по правилам каталога', arguments: [{ name: 'title', required: true }] }];

const entity = async (id) => (await get(`https://www.wikidata.org/wiki/Special:EntityData/${id}.json`)).entities[id];
const label = (e) => (e.labels.ru || e.labels.en).value;
const run = {
  async find_monument({ query }) {
    const u = new URLSearchParams({ action: 'wbsearchentities', search: query, language: 'ru', uselang: 'ru', limit: '3', format: 'json' });
    return (await get(`https://www.wikidata.org/w/api.php?${u}`)).search.map((x) => ({ id: x.id, label: x.label, description: x.description }));
  },
  async get_monument({ id }) {
    const e = await entity(id), claim = (p) => e.claims[p]?.[0].mainsnak.datavalue?.value;
    const country = claim('P17');
    return { id, label: label(e), country: country ? label(await entity(country.id)) : null, inception: claim('P571')?.time.slice(1, 5) ?? null };
  },
};

// How long and for whom a client may keep the answer; the specification asks for both.
const CACHE = { ttlMs: 3600000, cacheScope: 'public' };

const methods = {
  'server/discover': () => ({ supportedVersions: [VERSION], capabilities: { tools: {}, resources: {}, prompts: {} }, ...CACHE }),
  'tools/list': () => ({ tools: TOOLS, ...CACHE }),
  'resources/list': () => ({ resources: RESOURCES, ...CACHE }),
  'resources/read': () => ({ contents: [{ uri: RESOURCES[0].uri, mimeType: 'text/plain', text: RULES }], ...CACHE }),
  'prompts/list': () => ({ prompts: PROMPTS, ...CACHE }),
  'tools/call': async ({ name, arguments: args }) => {
    try {
      return { content: [{ type: 'text', text: JSON.stringify(await run[name](args)) }], isError: false };
    } catch (e) {
      return { content: [{ type: 'text', text: String(e.message) }], isError: true };
    }
  },
};

for await (const line of createInterface({ input: process.stdin })) {
  const { id, method, params = {} } = JSON.parse(line);
  const f = methods[method];
  const body = f
    ? { result: { resultType: 'complete', ...(await f(params)), _meta: { 'io.modelcontextprotocol/serverInfo': { name: 'monuments', version: '1.0.0' } } } }
    : { error: { code: -32601, message: `Method not found: ${method}` } };
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, ...body })}\n`);
}
