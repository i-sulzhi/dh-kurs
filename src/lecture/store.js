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
    const mem = new Map();
    return {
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
      this.s.setItem(`${ROOT}.people`, JSON.stringify(list));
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
    this.s.setItem(this.key(k), JSON.stringify(v));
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
    this.s.setItem(`${ROOT}.people`, JSON.stringify(list));
    this.person = null;
  }
}
