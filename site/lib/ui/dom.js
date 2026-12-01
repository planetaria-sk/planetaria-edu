/**
 * Minimal element builder for the interface kit. Text is always set with `textContent`, so a
 * string from a locale file can never be interpreted as markup.
 */

/**
 * @param {string} tag
 * @param {Record<string, string | undefined>} [attrs] Attributes; `text` sets the text content.
 * @param {(Node | string)[]} [children]
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined) continue;
    if (name === 'text') node.textContent = value;
    else node.setAttribute(name, value);
  }
  for (const child of children) node.append(child);
  return node;
}
