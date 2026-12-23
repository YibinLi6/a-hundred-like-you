// What the page says about who gets to read what: on the card before something goes to another
// website, and in the panel "Who was asked".

import { inWords } from "../../count/say.js";
import { el } from "../../ui/dom.js";

/** Whose website it is, by its kind (see Partners.siteOf). An address alone tells nobody that. */
export const WHOSE = {
  evidence: "our own website about what research has found",
  recovery: "our own website about the first weeks at home",
  hospital: "our own website, not run by the hospital",
  partner: "somebody else's website. We don't run it and haven't checked it.",
};

/** The one who is asked, for the card: their name, whose website it is, and its address. */
export const askedOne = ({ name, short = name, kind, host }) => [short, WHOSE[kind], host];

export const ASKED = {
  sites: { whose: ({ whose }) => WHOSE[whose] },
  ai: { reads: "The AI reads what you type and the goals on your list. Your answers about yourself never leave this page." },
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
