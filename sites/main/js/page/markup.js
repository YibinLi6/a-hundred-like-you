// The first words of the page stand in index.html, in English. When the page turns into another language,
// they become sentences like all the others, with the elements among them in the gaps:
//
//   <h1><span>Before</span> you say yes,<br> meet ...</h1>        "{1} you say yes,{2} meet ..."

import { fill, label, shows } from "../../ui/dom.js";
import { moment, t } from "../../ui/translate.js";

const ELEMENT = 1, TEXT = 3;
const isText = ({ nodeType }) => nodeType === TEXT, isElement = ({ nodeType }) => nodeType === ELEMENT;

/** A number of ours in the text, as the English write it: "121,124", "about 4,600", "24 of 100" or "April 2022". */
function fact(text) {
  if (/^\p{Lu}\p{L}+ \d{4}$/u.test(text)) return moment(new Date(`1 ${text}`), { month: "long", year: "numeric" });
  const [number] = /\d[\d,]*/.exec(text);
  return t(text.replace(number, "{1}"), Number(number.replaceAll(",", "")));
}

/**
 * Every sentence in an element, as { element, says }, or { element, name, says } for one that only a screen
 * reader says. Names in a language of their own stay as they are, and so does what a script has drawn.
 */
export function* sentencesIn(element) {
  if (element.hasAttribute("lang")) return;
  if (element.hasAttribute("data-fact")) return yield { element, says: fact(element.textContent) };
  const spoken = element.getAttribute("aria-label");
  if (spoken) yield { element, name: "aria-label", says: t(spoken) };
  const nodes = [...element.childNodes].filter((node) => isText(node) || isElement(node)), gaps = nodes.filter(isElement);
  if (nodes.some((node) => isText(node) && /\p{L}/u.test(node.data) && !shows(node))) {
    let gap = 0;
    const english = nodes.map((node) => (isText(node) ? node.data.replace(/[ \n]+/g, " ") : `{${++gap}}`)).join("").trim();
    yield { element, says: t(english, ...gaps) };
  }
  for (const inside of gaps) yield* sentencesIn(inside);
}

/** From now on what stands in these elements turns with the page. */
export function adopt(...elements) {
  for (const { element, name, says } of elements.flatMap((one) => [...sentencesIn(one)])) {
    if (name) label(element, name, says);
    else fill(element, says);
  }
}
