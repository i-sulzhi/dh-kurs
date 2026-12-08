/**
 * Who is working, and their saved state, in this browser only (a shared lab computer).
 *
 * Each person gets a key prefix; the next student types another name and starts clean, a
 * returning one clicks their name. Nothing leaves the browser: the teacher sees work only in
 * the report the student sends (decision R3). The same design as the "who are you" screen of the R trainer.
 */

const ROOT = 'dh-kurs';

function storage() {
  try {
    const s = globalThis.localStorage;
    s.setItem(`${ROOT}.probe`, '1');
    s.removeItem(`${ROOT}.probe`);
    return s;
  } catch {
    // Storage is closed (private window, site settings, a sandboxed frame): keep answers in
    // memory for this page only, and say so (Store.persistent), so nobody loses work unaware.
    const mem = new Map();
    return {
      memoryOnly: true,
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, String(v)),
      removeItem: (k) => mem.delete(k),
      key: (i) => [...mem.keys()][i] ?? null,
      get length() { return mem.size; },
    };
  }
}

export const cleanName = (s) => String(s).replace(/\s+/g, ' ').trim().slice(0, 60);

export class Store {
  constructor(backend = storage()) {
    this.s = backend;
    this.person = null;
    /** false when answers will not survive closing or reloading the page */
    this.persistent = !backend.memoryOnly;
    /** called once if saving fails later (e.g. storage full) */
    this.onLost = null;
  }

  write(k, v) {
    try { this.s.setItem(k, v); } catch {
      if (this.persistent) { this.persistent = false; if (this.onLost) this.onLost(); }
    }
  }

  people() {
    try { return JSON.parse(this.s.getItem(`${ROOT}.people`) || '[]'); } catch { return []; }
  }

  /** Add or pick a person by name; returns the person. */
  use(name) {
    const clean = cleanName(name);
    if (!clean) throw new Error('empty name');
    const list = this.people();
    let p = list.find((x) => x.name.toLowerCase() === clean.toLowerCase());
    if (!p) {
      p = { id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: clean };
      list.push(p);
      this.write(`${ROOT}.people`, JSON.stringify(list));
    }
    this.person = p;
    return p;
  }

  key(k) {
    if (!this.person) throw new Error('no person chosen');
    return `${ROOT}.${this.person.id}.${k}`;
  }

  get(k, dflt = null) {
    try {
      const v = this.s.getItem(this.key(k));
      return v === null ? dflt : JSON.parse(v);
    } catch { return dflt; }
  }

  set(k, v) {
    this.write(this.key(k), JSON.stringify(v));
  }

  /** Everything saved for this person whose key starts with `sub`, as {key: value}. */
  dump(sub = '') {
    const base = this.key('');
    const out = {};
    for (let i = 0; i < this.s.length; i++) {
      const k = this.s.key(i);
      if (!k || !k.startsWith(base + sub)) continue;
      try { out[k.slice(base.length)] = JSON.parse(this.s.getItem(k)); } catch { /* skip a damaged entry */ }
    }
    return out;
  }

  /** Put back what dump() gave (read from a report): only keys starting with `sub`. Returns the count. */
  load(state, sub = '') {
    let n = 0;
    for (const [k, v] of Object.entries(state || {})) {
      if (!k.startsWith(sub) || !/^[\w.-]{1,80}$/.test(k)) continue;
      this.set(k, v);
      n++;
    }
    return n;
  }

  /** "Удалить мои данные": the person and everything saved under them. */
  forget() {
    if (!this.person) return;
    const prefix = `${ROOT}.${this.person.id}.`;
    const keys = [];
    for (let i = 0; i < this.s.length; i++) {
      const k = this.s.key(i);
      if (k && k.startsWith(prefix)) keys.push(k);
    }
    for (const k of keys) this.s.removeItem(k);
    const list = this.people().filter((x) => x.id !== this.person.id);
    this.write(`${ROOT}.people`, JSON.stringify(list));
    this.person = null;
  }
}
