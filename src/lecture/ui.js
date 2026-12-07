/** Small DOM helpers shared by the lecture page and its figures. */

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) node.append(c);
  return node;
}

export const jpeg = (b64) => `data:image/jpeg;base64,${b64}`;

/** Paragraphs from an array of strings. */
export const paras = (list, cls) => (list || []).map((s) => el('p', { class: cls, text: s }));

/** replaceChildren that skips null, undefined and false, and flattens arrays. */
export function fill(node, ...children) {
  node.replaceChildren(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
