// The guarded words of an agent as pieces of a page. shared/guard has already put checked facts
// where the model wrote a reference and marked what the model made up. Here each part becomes text,
// a number, a link or a crossed-out piece, and never HTML.

import { el } from "./dom.js";
import { inLanguage, list, Sentence, t, together } from "./translate.js";

const bent = (text) => text.replace(/"([^"]+)"/g, "\u201C$1\u201D").replace(/(\p{L})'(?=\p{L})/gu, "$1\u2019");
/** Straight quotation marks in pairs become curly ones, and so do apostrophes inside words. */
export const curly = (text) => (text instanceof Sentence ? text.changed(bent) : bent(text));

/**
 * Agents often write a name and then its reference: "Being shown how to kneel" [E07]. Returns the
 * text without that name at its end, or null when it does not end with one of the names.
 */
function withoutName(text, names) {
  const [, start, between] = /^([\s\S]*?)([\s"“”'‘’«»:]*)$/.exec(text);
  const name = names.find((one) => one && start.toLowerCase().endsWith(one.toLowerCase()));
  if (!name) return null;
  const rest = start.slice(0, -name.length);
  return /["”’»]/.test(between) ? rest.replace(/["“‘«]$/, "") : rest;
}

/**
 * The nodes for a list of parts.
 *
 * `card(ref)` says what a reference on the page stands for: { title, names?, href?, onClick? } or null.
 * `names` are other ways an agent may have written the title. It is shown once, as the link.
 */
export function nodesOf(parts, { card = () => null } = {}) {
  const nodes = [];
  let last = null; // the words that nodes ends with, which can hold the name of a card
  for (const part of parts) {
    const { type, text, lang } = part, known = type === "card" && card(part.ref);
    const say = (words) => (lang ? inLanguage(lang, words) : words);
    if (type === "text") nodes.push(part.url ? el("a", { href: part.url, rel: "noreferrer" }, say(curly(text))) : say(curly(text)));
    if (type === "number") nodes.push(el("b", { class: "fact" }, part.value));
    if (type === "struck") nodes.push(el("s", {}, text));
    if (known) {
      const title = curly(known.title);
      const link = known.href || known.onClick ? el("a", { href: known.href ?? "#", onClick: known.onClick }, title) : el("b", {}, title);
      const before = last?.words ?? "", rest = withoutName(before, [String(title), ...(known.names ?? []).map(curly)]);
      if (rest !== null) nodes.splice(-1, 1, last.say(rest), link);
      else if (/[\p{L}\p{N}]\s*$/u.test(before)) nodes.push("(", link, ")");
      else nodes.push(link);
    }
    if (type !== "card" || known) last = type === "text" && typeof text === "string" && !part.url ? { words: curly(text), say } : null;
  }
  return nodes;
}

/** The words among such nodes one by one, each with the space behind it, so that a caption can end after any of them. */
export const inWords = (nodes) => nodes.flatMap((node) => {
  const cut = (text) => String(text).split(/(?<=\s)/);
  if (!(node instanceof Sentence)) return typeof node === "string" ? cut(node) : [node];
  return node.pieces.flatMap((piece) => {
    const words = piece.nodeType ? [piece] : cut(new Sentence(() => [piece]));
    return piece.pieces ? words.map((word) => inLanguage(piece.lang, word)) : words;
  });
});

/** Why something is crossed out or missing, as one line for the reader, or "". */
export function whyOf(parts) {
  const struck = [...new Set(parts.filter((part) => part.type === "struck").map((part) => part.why))];
  const unknown = parts.some((part) => part.type === "unknown");
  if (struck.length === 0 && !unknown) return "";
  return together(
    struck.length > 0 && t`Crossed out: ${list(struck.map((why) => t(why)))}.`,
    unknown && t`The guide named a source this page doesn't have, so it was left out.`,
  );
}

const legible = (parts, options) => nodesOf(parts.filter((part) => part.type !== "struck"), options);

/** The parts as plain text. */
export function textOf(parts, options) {
  return legible(parts, options)
    .map((node) => node.textContent ?? String(node)).join("")
    .replace(/\s+([.,;:?!])/g, "$1").replace(/\s{2,}/g, " ").trim();
}

/** The parts for a screen reader: words without a link in them. It has to know which are in another language. */
export function spokenOf(parts, options) {
  if (!parts.some(({ lang }) => lang)) return textOf(parts, options);
  return legible(parts, options).flatMap((node) => (node.nodeType ? [...node.childNodes] : node));
}
