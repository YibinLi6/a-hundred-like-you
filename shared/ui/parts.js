// The guarded words of an agent as pieces of a page. shared/guard has already put checked facts
// where the model wrote a reference and marked what the model made up. Here each part becomes text,
// a number, a link or a piece that is crossed out or scribbled over, and never HTML.

import { piecesOf } from "./cut.js";
import { el } from "./dom.js";
import { inLanguage, langOf, list, Sentence, spokenNow, t, together } from "./translate.js";

const bent = (text) =>
  text.replace(/"([^"]+)"/g, (_, words) => String(t`“${words}”`)).replace(/(\p{L})'(?=\p{L})/gu, "$1\u2019");
/** Straight quotation marks in pairs become those of the page's language, and apostrophes inside words curly ones. */
export const curly = (text) => (text instanceof Sentence ? text.changed(bent) : bent(text));

/** One of the page's own sentences in the language of the page, and any other text as it is. */
const said = (text) => (Object.hasOwn(spokenNow().sentences, text) ? t(text) : text);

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

const IS_CHARACTER = /[\p{L}\p{N}]/u;

/**
 * The nodes for a list of parts.
 *
 * `card(ref)` says what a reference on the page stands for: { title, names?, href?, onClick? } or null.
 * `names` are other ways an agent may have written the title. It is shown once, as the link.
 * With `isScribbled` nobody can read what the model made up, by eye or by ear (ui.css). Otherwise it is only crossed out.
 * With `isQuoted` a title that is itself a part of a sentence stands in quotation marks: “Climb stairs” shows how it went.
 * What is left out between two characters doesn't join them: "8", a card that isn't here and "5" are no 85.
 */
export function nodesOf(parts, { card = () => null, isScribbled = false, isQuoted = false } = {}) {
  const nodes = [];
  let last = null; // the words that nodes ends with, which can hold the name of a card
  let end = ""; // what the last part ends with, and whether something was left out since then
  let isGap = false;
  for (const part of parts) {
    const { type, text, lang } = part,
      known = type === "card" && card(part.ref);
    if (type === "unknown" || (type === "card" && !known)) {
      isGap = true;
      continue;
    }
    const written = String(known ? known.title : (text ?? part.value ?? ""));
    const before = last,
      areTwo = isGap && IS_CHARACTER.test(end) && IS_CHARACTER.test(written.charAt(0));
    if (areTwo && !(known && before)) nodes.push(" "); // after words, a card stands in brackets
    [end, isGap] = [written.slice(-1), false];
    last = null;
    if (type === "text") {
      const words = curly(lang ? text : said(text)),
        say = (some) => (lang ? inLanguage(lang, some) : some);
      nodes.push(part.url ? el("a", { href: part.url, rel: "noreferrer" }, say(words)) : say(words));
      if (typeof words === "string" && !part.url) last = { words, say };
    }
    if (type === "number") nodes.push(el("b", { class: "fact" }, part.value));
    if (type === "struck") nodes.push(el("s", isScribbled ? { class: "scribbled", "aria-hidden": "true" } : {}, text));
    if (!known) continue;
    const title = curly(known.title);
    const link =
      known.href || known.onClick
        ? el("a", { href: known.href ?? "#", onClick: known.onClick }, title)
        : el("b", {}, title);
    const words = before?.words ?? "",
      rest = withoutName(words, [String(title), ...(known.names ?? []).map(curly)]);
    if (rest !== null) nodes.splice(-1, 1, ...(rest ? [before.say(rest)] : []), link);
    else if (/[\p{L}\p{N})）]\s*$/u.test(words)) nodes.push("(", link, ")");
    else nodes.push(isQuoted ? t`“${link}”` : link);
  }
  return nodes;
}

/** The words among such nodes one by one, as piecesOf() cuts them, so that a caption can end after any of them. */
export const inWords = (nodes) =>
  nodes.flatMap((node) => {
    const cut = (text) => piecesOf(String(text));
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

const legible = (parts, options) =>
  nodesOf(
    parts.map((part) => (part.type === "struck" ? { type: "unknown" } : part)),
    options,
  );

/** The parts as plain text. */
export function textOf(parts, options) {
  return legible(parts, options)
    .map((node) => node.textContent ?? String(node))
    .join("")
    .replace(/\s+([.,;:?!])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * The same parts, and what an agent wrote in another language than the page's says which one. Otherwise a screen
 * reader reads German with an English voice. The page's own sentences know their language already.
 */
export function inTheirLanguage(parts) {
  const isTheirs = ({ type, text, lang }) =>
    type === "text" && !lang && typeof text === "string" && said(text) === text;
  const lang = langOf(
    parts
      .filter(isTheirs)
      .map(({ text }) => text)
      .join(" "),
  );
  return lang ? parts.map((part) => (isTheirs(part) ? { ...part, lang } : part)) : parts;
}

/** The parts for a screen reader: words without a link in them. It has to know which are in another language. */
export function spokenOf(parts, options) {
  if (!parts.some(({ lang }) => lang)) return textOf(parts, options);
  return legible(parts, options).flatMap((node) => (node.nodeType ? [...node.childNodes] : node));
}
