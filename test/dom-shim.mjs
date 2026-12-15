/**
 * A minimal DOM for building the stages headlessly: enough to catch a stage that throws while
 * it is built or redrawn (a wrong child, a missing node). Not a layout engine.
 */

class ClassList {
  constructor(node) { this.node = node; }
  get set() { return new Set((this.node.getAttribute('class') || '').split(/\s+/).filter(Boolean)); }
  write(s) { this.node.setAttribute('class', [...s].join(' ')); }
  add(...c) { const s = this.set; c.forEach((x) => s.add(x)); this.write(s); }
  remove(...c) { const s = this.set; c.forEach((x) => s.delete(x)); this.write(s); }
  toggle(c, on) { const s = this.set; const want = on === undefined ? !s.has(c) : !!on; if (want) s.add(c); else s.delete(c); this.write(s); return want; }
  contains(c) { return this.set.has(c); }
}

class Node {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.parentNode = null;
    this.style = new Proxy({}, { set: (o, k, v) => { o[k] = v; return true; } });
    this.classList = new ClassList(this);
    this.dataset = new Proxy({}, {
      get: (o, k) => this.attrs[`data-${String(k).replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`],
      set: (o, k, v) => { this.attrs[`data-${String(k).replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`] = String(v); return true; },
    });
  }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', v); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  append(...kids) {
    for (const k of kids) {
      if (k === null || k === undefined) throw new Error(`append(${k}) on <${this.tagName}>`);
      const n = typeof k === 'string' ? Object.assign(new Node('#text'), { text: k }) : k;
      if (!(n instanceof Node)) throw new Error(`append of a non-node on <${this.tagName}>`);
      n.parentNode = this; this.children.push(n);
    }
  }
  appendChild(k) { this.append(k); return k; }
  replaceChildren(...kids) { this.children = []; this.append(...kids); }
  cloneNode() { const c = new Node(this.tagName); c.attrs = { ...this.attrs }; c.children = this.children.slice(); return c; }
  get textContent() { return this.tagName === '#text' ? this.text : this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children = []; if (v !== '') this.append(String(v)); }
  get innerText() { return this.textContent; }
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  dispatch(t, e = {}) { for (const f of this.listeners[t] || []) f({ key: 'Enter', preventDefault() {}, target: this, ...e }); }
  click() { this.dispatch('click'); }
  get value() { return this.attrs.value; }
  set value(v) { this.attrs.value = String(v); }
  get disabled() { return 'disabled' in this.attrs; }
  set disabled(v) { if (v) this.attrs.disabled = ''; else delete this.attrs.disabled; }
  all() { return this.children.filter((c) => c.tagName !== '#text').flatMap((c) => [c, ...c.all()]); }
  matches(sel) {
    const m = sel.match(/^([a-z]*)((?:\.[\w-]+)*)(?:\[([\w-]+)(?:="([^"]*)")?\])?$/);
    if (!m) throw new Error(`selector not supported: ${sel}`);
    const [, tag, cls, attr, val] = m;
    if (tag && this.tagName !== tag) return false;
    if (cls && !cls.split('.').filter(Boolean).every((c) => this.classList.contains(c))) return false;
    if (attr && (val === undefined ? !(attr in this.attrs) : this.attrs[attr] !== val)) return false;
    return true;
  }
  querySelectorAll(sel) { return this.all().filter((n) => n.matches(sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

export function installDom() {
  globalThis.document = {
    createElement: (t) => new Node(t),
    createElementNS: (ns, t) => new Node(t),
    createTextNode: (s) => Object.assign(new Node('#text'), { text: s }),
  };
  globalThis.setTimeout ||= (f) => f();
  return Node;
}

/** Every node of a tree, for checks on the text that was drawn. */
export const textOf = (n) => n.textContent;
