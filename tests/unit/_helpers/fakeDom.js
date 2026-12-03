// The smallest stand-in for the DOM that the interface kit's element builder needs, so that
// kit logic can be unit-tested in Node without a new dependency. Layout is the browser tests' job.

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.attributes = new Map();
    this.children = [];
    this.listeners = new Map();
    this.dataset = {};
    this.styles = new Map();
    this.style = { setProperty: (name, value) => this.styles.set(name, value) };
    this.ownText = '';
    this.value = '';
    this.disabled = false;
  }

  get textContent() {
    const inner = this.children.map((c) => (typeof c === 'string' ? c : c.textContent));
    return this.ownText + inner.join('');
  }

  set textContent(text) {
    this.ownText = String(text);
    this.children = [];
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name === 'value') this.value = String(value);
    if (name.startsWith('data-')) {
      this.dataset[name.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = String(value);
    }
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  append(...nodes) {
    this.children.push(...nodes);
  }

  addEventListener(type, listener) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  dispatch(type) {
    for (const listener of this.listeners.get(type) ?? []) listener({ type });
  }

  /** Every element of this subtree, this one first, for which the predicate holds. */
  all(predicate) {
    const inner = this.children.filter((c) => typeof c !== 'string');
    return [...(predicate(this) ? [this] : []), ...inner.flatMap((c) => c.all(predicate))];
  }
}

export const fakeDocument = { createElement: (tag) => new FakeElement(tag) };

export const byClass = (root, name) =>
  root.all((e) => (e.getAttribute('class') ?? '').split(' ').includes(name));
