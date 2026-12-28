// Reads the page's markup without a browser: just enough of a DOM to find the sentences in it.

const ENTITIES = { nbsp: "\u00A0", amp: "&", lt: "<", gt: ">", quot: '"' };
const decoded = (text) => text.replace(/&(\w+);/g, (_, name) => ENTITIES[name]);
/** Elements without an end. */
const EMPTY = new Set(["br", "hr", "img", "input", "link", "meta"]);

class Element {
  nodeType = 1;
  childNodes = [];

  constructor(localName, attributes) {
    this.localName = localName;
    this.attributes = attributes;
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  get textContent() {
    return this.childNodes.map((node) => node.data ?? node.textContent).join("");
  }

  /** The first element in it with this id, or this name. */
  find(what) {
    if (what === `#${this.getAttribute("id")}` || what === this.localName) return this;
    for (const node of this.childNodes) {
      const found = node.nodeType === 1 && node.find(what);
      if (found) return found;
    }
    return null;
  }
}

/** The document in a text of HTML that closes everything it opens. */
export function parsed(html) {
  const root = new Element("document", new Map()),
    open = [root];
  for (const [whole, name, attributes, end] of html.matchAll(
    /<!--[\s\S]*?-->|<![^>]*>|<([a-z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*>|<\/([a-z][\w-]*)>|[^<]+/g,
  )) {
    if (name) {
      const element = new Element(
        name,
        new Map(
          [...attributes.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(([, key, value = ""]) => [key, decoded(value)]),
        ),
      );
      open.at(-1).childNodes.push(element);
      if (!EMPTY.has(name)) open.push(element);
    } else if (end) {
      if (open.pop().localName !== end) throw new Error(`</${end}> closes something else`);
    } else if (!whole.startsWith("<")) open.at(-1).childNodes.push({ nodeType: 3, data: decoded(whole) });
  }
  if (open.length > 1) throw new Error(`<${open.at(-1).localName}> is never closed`);
  return root;
}
