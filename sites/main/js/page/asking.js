// What the page says about who gets to read what: when the guide offers to ask another website, on the
// card before something goes to one, and in the panel "Who did what".

import { inWords, placeName } from "../../count/sentences.js";
import { el } from "../../ui/dom.js";
import { askingFor } from "../../ui/guide.js";
import { beside, capital, ENGLISH, list, ours, spokenNow, t, together } from "../../ui/translate.js";
import { DESKS, SAY, short, tipsFor, whatGoes } from "./wording.js";

/** Whose website it is, by its kind (see Partners.siteOf). An address alone tells nobody that. */
export const WHOSE = {
  evidence: t`our own website about what research has found`,
  recovery: t`our own website about the first weeks at home`,
  hospital: t`our own website, not run by the hospital`,
  partner: t`somebody else's website. We don't run it and haven't checked it.`,
};

/** Who wrote the cards of our two desks. */
const BY_AN_AI = t`An AI wrote its cards from the pages they name. No doctor has read them.`;
export const WRITTEN_BY = { evidence: BY_AN_AI, recovery: BY_AN_AI };

/** What ours know about, where the question says whose they are. */
const SUBJECT = { evidence: t`what research has found`, recovery: t`the first weeks at home` };

/** Of three slips side by side each has to be short, and has to say whose website it is: two are ours, and one is not. */
const THIRD = {
  recovery: t`ours, about the first weeks at home`,
  evidence: t`ours, about what research has found`,
  partner: t`another team's website, which we haven't checked`,
};

/** A website in the middle of a sentence. The one of a hospital has its `place`. */
const inSentence = ({ kind, name, place }) => DESKS[kind] ?? (place ? t`the desk for ${placeName(place)}` : name);
export const nameOf = (site) => (site.kind === "partner" ? site.name : capital(inSentence(site)));

/** The one who is asked, for the card: their name, whose website it is, and its address. */
export const askedOne = (site) => [nameOf(site), WHOSE[site.kind], site.host];
/** For whoever is to say yes: that they may not be able to read the answer. A hospital's desk sends numbers, and the page has the words for them. */
export const inWhichLanguage = (sites) =>
  sites.every(({ kind, languages = ["en"] }) => kind === "hospital" || languages.includes(spokenNow().code))
    ? null
    : t`The answer may be in English.`;

/** Where to read on at a website of ours: on its page in the language that this page is in, if all of it can be read in that. */
export function pageOf({ url, languages = [] }) {
  const { code } = spokenNow();
  return code !== ENGLISH.code && languages.includes(code) ? new URL(code, url).href : url;
}

/** Who would be asked when it is only one, for the phone's button. What it is about says more than that it is another one. */
const ASK_ONE = {
  evidence: t`Ask our research website`,
  recovery: t`Ask our recovery website`,
  partner: t`Ask another team's website`,
};

/** The websites that these offers go to, each of them once. */
const sitesOf = (offers) => [...new Map(offers.map(({ site }) => [site.host, site])).values()];

/** So many characters of what they wrote are enough to know which sentence is meant. Of two sentences the first is. */
const ENOUGH = 48;
function reminder(quote) {
  if (quote.length <= ENOUGH) return quote.replaceAll(" … ", "\u00A0… "); // no line begins with the dots
  const [first] = quote.split(" … "),
    end = first.length <= ENOUGH ? first.length : first.lastIndexOf(" ", ENOUGH) + 1 || ENOUGH;
  return `${first.slice(0, end).replace(/[\s.,;:…]+$/, "")}…`;
}

/**
 * What the guide says when it offers to send these requests: { say, more, about, brief, to(site) }. `say` holds its
 * sentences, and `more` what is good to know before a yes: what goes out, to whom besides, and in which language they
 * may answer. Where there is only room for two short lines, `about` is what one gets, or else what they are about, or null,
 * and `brief` who would be asked. to(site) has the name of a site and what to know about it. A low
 * window leaves out what has the class "spare": there the slips say it. `isHers` is for the example, where somebody else
 * has written.
 */
export function offerOf(offers, { isHers = false } = {}) {
  // In the order in which they wrote them.
  const inOrder = [...offers].sort((one, other) => one.at - other.at);
  const quotes = [...new Set(inOrder.map(({ quote }) => quote).filter(Boolean))].map(
    (quote) => t`“${reminder(quote)}”`,
  );
  const sites = sitesOf(offers),
    isOne = sites.length === 1,
    areOurs = sites.every(({ kind }) => kind !== "partner");
  const goal = offers.find((offer) => offer.goal)?.goal,
    gets = offers.find((offer) => offer.gets)?.gets,
    about = gets ?? quotes[0] ?? (goal ? (tipsFor(goal) ?? capital(short(goal))) : null),
    isThree = sites.length > 2,
    others = isThree ? t`three other websites` : t`two other websites`,
    whom = isOne ? inSentence(sites[0]) : areOurs ? t`our two other websites` : others,
    ask = t`Shall I ask ${whom}?`;
  return {
    say: [quotes.length && (isHers ? t`She wrote ${list(quotes)}.` : t`You wrote ${list(quotes)}.`), ask].filter(
      Boolean,
    ),
    more: [
      isOne && areOurs && el("span", { class: "spare" }, t`It's one of our own websites.`),
      whatGoes(offers),
      inWhichLanguage(sites),
    ].filter(Boolean),
    about,
    brief: isOne
      ? ASK_ONE[sites[0].kind]
      : areOurs
        ? t`Ask our two other websites`
        : isThree
          ? t`Ask three other websites`
          : t`Ask two other websites`,
    to: (site) => [
      nameOf(site),
      (!isOne && areOurs && SUBJECT[site.kind]) || (isThree && THIRD[site.kind]) || WHOSE[site.kind],
    ],
  };
}

/** What stands there while they are asked. */
export const whileAsking = (offers) => t`Asking ${list(sitesOf(offers).map(inSentence))}`;
/** And while the guide asks one of them on its own. The request is in the visitor's words, and stays as it is. */
export const asking = (site, request) => askingFor(inSentence(site), request);

/** The list keeps the names in English, and in full: "The desk for answers from people operated on at ...". */
function fullName(name) {
  const [, hospital] = /^The desk for answers from people operated on at (.+)$/.exec(name) ?? [];
  return hospital ? t`The desk for answers from people operated on at ${placeName(hospital)}` : ours(name);
}

/** What our recovery desk wants to know. It asks about the one who is to have the operation, whoever sits here. */
const WANTED = {
  home: t`The recovery desk wanted to know whether somebody will be at home in the first days.`,
  stairs: t`The recovery desk wanted to know whether there are stairs at home.`,
  job: t`The recovery desk wanted to know whether there is a job to go back to.`,
  driving: t`The recovery desk wanted to know whether there is a car to drive again.`,
};

/** What became of a question that a desk has asked back, and who decided it: our guide, or the page when no AI did. See ../asked-back.js. */
export function sayAskedBack({ asks }) {
  if (!asks) return null;
  const { question, state } = asks;
  return together(
    WANTED[question],
    whatBecameOf(asks),
    state === "no" && !asks.card && beside(t`You said no, so nothing was sent`, t`.`),
  );
}

/** Whether a question that a desk has asked back went on to the visitor, and who decided it. Null while it is open. */
function whatBecameOf({ state, by, because, why }) {
  const isGuide = by === "guide";
  return (
    {
      open: () => null,
      kept: () =>
        isGuide
          ? t`Your guide kept it back: you had written “${because}”.`
          : t`This page kept it back: you had written “${because}”.`,
      dropped: () =>
        why === "enough"
          ? t`This page kept it back: one question is enough.`
          : why === "stopped"
            ? t`This page kept it back: you had stopped.`
            : t`This page kept it back: there was no good place for it.`,
    }[state] ?? (() => (isGuide ? t`Your guide passed it on.` : t`This page passed it on.`))
  )();
}

/** The same in the story, right after the question itself: the guide passes on what the visitor hadn't said. */
export function whoPassedOn(asks) {
  const isPassedOn = !["open", "kept", "dropped"].includes(asks.state);
  return isPassedOn && asks.by === "guide" ? t`You hadn't said, so your guide passed it on.` : whatBecameOf(asks);
}

/** Who has written a question that came from the answer of another team's website: see ../go-between.js. */
const sayWhoWrote = ({ after }) =>
  after ? t`Our go-between read the answer of ${after}, and wrote this question. You sent it.` : null;

export const ASKED = {
  sites: {
    name: ({ site }) => fullName(site),
    whose: ({ whose }) => WHOSE[whose],
    more: (entry) => sayAskedBack(entry) ?? sayWhoWrote(entry),
  },
  ai: { reads: SAY.promise },
};

/** Where the hospitals' websites have addresses of their own: whether every table came from there. */
const fromWebsites = ({ isFromEach }) =>
  isFromEach
    ? t`For each question, your browser fetched a hidden table from each of these websites, and added them up.`
    : together(
        t`For each question, your browser added up the hidden tables of these hospitals.`,
        t`Where that was faster, they came from a second copy that we keep for each region.`,
      );

/**
 * What there is to know about the desks before the list of them.
 *
 * :param all: how many there are
 * :param own: what fromWebsites takes, or false where the tables of a region come in one file
 */
export function aboutDesks(regions, all, own = false, why = null) {
  const files = regions.filter(({ ok, reason }) => ok || reason === "apart").length,
    some = inWords(files); // one that doesn't fit the others has come, too
  const fetched =
    files < regions.length
      ? files === 1
        ? t`For each question, your browser fetched one file, one for each region that answered.`
        : t`For each question, your browser fetched ${some} files, one for each region that answered.`
      : files === 1
        ? t`For each question, your browser fetched one file, one for each region.`
        : t`For each question, your browser fetched ${some} files, one for each region.`;
  return [
    // First of all whose websites these are: the line on top of the answer names so many, and no hospital is among us.
    el(
      "p",
      { class: "t-label" },
      t`There is one website for each hospital. We built and run all ${all}, from public records. No hospital takes part yet. ${el("a", { href: "kit/" }, t`Any hospital can try it`)}.`,
    ),
    // Why so many: the part of the answer that shows it.
    why && el("p", {}, el("button", { class: "words", type: "button", onClick: why }, t`Why ${all} hospitals?`)),
    el(
      "p",
      {},
      own
        ? fromWebsites(own)
        : together(fetched, t`Each holds the hidden tables of all its hospitals, and your browser added them up.`),
    ),
    el("p", {}, t`You can add up all ${all} yourself on ${el("a", { href: "check/" }, t`Check our work`)}.`),
  ];
}
