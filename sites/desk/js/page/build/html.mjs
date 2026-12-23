// Writes HTML while the sites are built. Everything put into a template goes in as text, so the
// name of a hospital or the title of a study can never become markup.
//
//   html`<h1>${name}</h1>${rows.map((row) => html`<li>${row}</li>`)}`

class Html {
  constructor(text) {
    this.text = text;
  }
}

const escape = (text) => String(text).replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** Templates go in as they are, lists one after the other, and null, undefined and false not at all. */
function piece(value) {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(piece).join("");
  return value === null || value === undefined || value === false ? "" : escape(value);
}

/** Lets markup in as it is. Only for what our own code drew. */
export const markup = (text) => new Html(text);

export const html = (strings, ...values) => new Html(String.raw({ raw: strings }, ...values.map(piece)));

/** Puts values where a page says {{name}}. A place without a value, or a value without a place, is a mistake. */
export function fill(page, values) {
  const used = new Set();
  const text = page.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in values)) throw new Error(`The page asks for {{${name}}}, and nothing fills it.`);
    used.add(name);
    return piece(values[name]);
  });
  const forgotten = Object.keys(values).filter((name) => !used.has(name));
  if (forgotten.length > 0) throw new Error(`The page has no place for ${forgotten.join(", ")}.`);
  return text;
}
