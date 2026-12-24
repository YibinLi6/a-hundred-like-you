// The guarded words of an agent as pieces of a page. shared/guard has already put checked facts
// where the model wrote a reference and marked what the model made up. Here each part becomes text,
// a number, a link or a crossed-out piece, and never HTML.

import { el } from "./dom.js";
import { list, Sentence, spokenNow, t, together } from "./translate.js";

const bent = (text) => text.replace(/"([^"]+)"/g, (_, words) => String(t`“${words}”`)).replace(/(\p{L})'(?=\p{L})/gu, "$1\u2019");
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

/**
 * The nodes for a list of parts.
 *
 * `card(ref)` says what a reference on the page stands for: { title, names?, href?, onClick? } or null.
 * `names` are other ways an agent may have written the title. It is shown once, as the link.
 */
export function nodesOf(parts, { card = () => null } = {}) {
  const nodes = [];
  for (const part of parts) {
    if (part.type === "text") nodes.push(part.url ? el("a", { href: part.url, rel: "noreferrer" }, curly(part.text)) : curly(said(part.text)));
    if (part.type === "number") nodes.push(el("b", { class: "fact" }, part.value));
    if (part.type === "struck") nodes.push(el("s", {}, part.text));
    const known = part.type === "card" && card(part.ref);
    if (!known) continue;
    const title = curly(known.title);
    const link = known.href || known.onClick ? el("a", { href: known.href ?? "#", onClick: known.onClick }, title) : el("b", {}, title);
    const before = typeof nodes.at(-1) === "string" ? nodes.pop() : "";
    const rest = withoutName(before, [String(title), ...(known.names ?? []).map(curly)]);
    if (rest !== null) nodes.push(rest, link);
    else if (/[\p{L}\p{N}]\s*$/u.test(before)) nodes.push(before, "(", link, ")");
    else nodes.push(before, link);
  }
  return nodes;
}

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

/** The parts as plain text, for a screen reader. */
export function textOf(parts, options) {
  return nodesOf(parts.filter((part) => part.type !== "struck"), options)
    .map((node) => node.textContent ?? String(node)).join("")
    .replace(/\s+([.,;:?!])/g, "$1").replace(/\s{2,}/g, " ").trim();
}
