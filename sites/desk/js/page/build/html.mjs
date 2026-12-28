// Writes HTML while the sites are built. Everything put into a template goes in as text, so the
// name of a hospital or the title of a study can never become markup.
//
//   html`<h1>${name}</h1>${rows.map((row) => html`<li>${row}</li>`)}`

import { Sentence, t } from "../../../../../shared/ui/translate.js";

class Html {
  constructor(code) {
    this.code = code;
  }
}

const escape = (text) => String(text).replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** Templates go in as they are, sentences in the language of the page, lists one after the other, and null, undefined and false not at all. */
function piece(value) {
  if (value instanceof Html) return value.code;
  if (value instanceof Sentence) return piece(value.pieces);
  if (value?.lang) return `<span lang="${value.lang}">${piece(value.pieces)}</span>`; // a sentence that nobody has translated
  if (Array.isArray(value)) return value.map(piece).join("");
  return value === null || value === undefined || value === false ? "" : escape(value);
}

/** Lets markup in as it is. Only for what our own code drew. */
export const markup = (text) => new Html(text);

/** An attribute has room for a text only. A sentence that nobody has translated can't say there which language it is in. */
const isAttribute = (before) => before.endsWith('="');

export const html = (strings, ...values) =>
  new Html(
    String.raw(
      { raw: strings },
      ...values.map((value, i) =>
        value instanceof Sentence && isAttribute(strings[i]) ? escape(value) : piece(value),
      ),
    ),
  );

/**
 * What stands between <t> and </t> is a sentence of the page, as in t`...`. A place or an element in it is a gap:
 *
 *   <t>We read the pages on {{day}}. <a href="notes">Our notes</a> say where.</t>        "We read the pages on {1}. {2} say where."
 */
const SAID = /<t>(.*?)<\/t>/gs,
  IN_A_GAP = /\{\{\w+\}\}|<(\w+)([^>]*)>(.*?)<\/\1>/gs;

function sentenceIn(text) {
  const gaps = [];
  const english = text.replace(
    IN_A_GAP,
    (all, name, attributes, words) =>
      `{${gaps.push(markup(name ? `<${name}${attributes}>${piece(sentenceIn(words))}</${name}>` : all))}}`,
  );
  return t(english.replaceAll("&nbsp;", "\u00a0"), ...gaps);
}

/** The title of a page is as an attribute. */
const said = (_, text, at, page) =>
  /(?:="|<title>)$/.test(page.slice(0, at)) ? escape(sentenceIn(text)) : piece(sentenceIn(text));

/** Says the sentences of a page, and puts values where it says {{name}}. A place without a value, or a value without a place, is a mistake. */
export function fill(page, values) {
  const used = new Set();
  const text = page.replace(SAID, said).replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in values)) throw new Error(`The page asks for {{${name}}}, and nothing fills it.`);
    used.add(name);
    return piece(values[name]);
  });
  const forgotten = Object.keys(values).filter((name) => !used.has(name));
  if (forgotten.length > 0) throw new Error(`The page has no place for ${forgotten.join(", ")}.`);
  return text;
}
