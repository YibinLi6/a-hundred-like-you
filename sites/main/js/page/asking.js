// What the page says about who gets to read what: when the guide offers to ask another website, on the
// card before something goes to one, and in the panel "Who was asked".

import { inWords } from "../../count/say.js";
import { el, list } from "../../ui/dom.js";
import { SAY } from "./wording.js";

/** Whose website it is, by its kind (see Partners.siteOf). An address alone tells nobody that. */
export const WHOSE = {
  evidence: "our own website about what research has found",
  recovery: "our own website about the first weeks at home",
  hospital: "our own website, not run by the hospital",
  partner: "somebody else's website. We don't run it and haven't checked it.",
};

/** The one who is asked, for the card: their name, whose website it is, and its address. */
export const askedOne = ({ name, short = name, kind, host }) => [short, WHOSE[kind], host];

const nameOf = ({ name, short = name }) => short;
const inSentence = (site) => nameOf(site).replace(/^The /, "the ");
/** The websites that these offers go to, each of them once. */
const sitesOf = (offers) => [...new Map(offers.map(({ site }) => [site.host, site])).values()];

/** So many characters of what they wrote are enough to know which sentence is meant. Of two sentences the first is. */
const ENOUGH = 48;
function reminder(quote) {
  if (quote.length <= ENOUGH) return quote;
  const [first] = quote.split(" … "), end = first.length <= ENOUGH ? first.length : first.lastIndexOf(" ", ENOUGH) + 1 || ENOUGH;
  return `${first.slice(0, end).replace(/[\s.,;:…]+$/, "")}…`;
}

/**
 * What the guide says when it offers to send these requests: { say, to(site) }. `say` holds its sentences,
 * and to(site) the name of a site and whose website it is.
 */
export function offerOf(offers) {
  const quotes = [...new Set(offers.map(({ quote }) => quote).filter(Boolean))].map((quote) => `“${reminder(quote)}”`);
  const sites = sitesOf(offers), [first] = sites;
  const whom = sites.length === 1 ? inSentence(first) : sites.some(({ kind }) => kind === "partner") ? "two other websites" : "two of our own websites";
  return { say: [quotes.length && `You wrote ${list(quotes)}.`, `Shall I ask ${whom}?`].filter(Boolean), to: (site) => [nameOf(site), WHOSE[site.kind]] };
}

/** What stands there while they are asked. */
export const whileAsking = (offers) => `Asking ${list(sitesOf(offers).map(inSentence))}`;

export const ASKED = {
  sites: { whose: ({ whose }) => WHOSE[whose] },
  ai: { reads: SAY.promise },
};

/** What there is to know about the desks before the list of them. `all` is how many there are. */
export function aboutDesks(regions, all) {
  const files = regions.filter(({ ok }) => ok).length;
  return [
    el("p", { class: "t-label" }, `For each question, your browser fetched ${inWords(files)} ${files === 1 ? "file" : "files"}, one for each region${files < regions.length ? " that answered" : ""}. Each is the sum of its desks' hidden tables.`),
    el("p", {}, `You can add up all ${all} yourself on `, el("a", { href: "check/" }, "Check our work"), "."),
    el("p", {}, `We built all ${all} desks ourselves, from public records. No hospital runs one yet, and `, el("a", { href: "kit/" }, "any can"), "."),
  ];
}
