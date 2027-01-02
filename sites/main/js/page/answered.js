// Who has answered, side by side above what they sent: the name of each website, which leads to its papers, how many
// cards came, and the words that went there. When the guide's offer has named CiteGuard, another team's website, it stands there, too:
// first it is looking, and then what it has found.

import { calm, el } from "../../ui/dom.js";
import { canSay, decimal, langOf, SPACE, t, together } from "../../ui/translate.js";
import { QUESTIONS } from "../../agents/asks-back.js";
import { studiesBehind } from "../../agents/studies.js";
import { sayStudies, THESE } from "./studies-words.js";

/**
 * The requests that have brought these cards, oldest first. As a rule it is one. A yes to what a desk asks back sends one more.
 * Some of the cards may have come before, for another question. That request isn't among them.
 */
export function broughtBy(log, refs) {
  const has = ({ reply }, ref) => reply.shown.includes(ref),
    all = log.filter((entry) => entry.kind === "partner" && refs.some((ref) => entry.reply?.shown?.includes(ref)));
  const one = all.findLast((entry) => refs.every((ref) => has(entry, ref)));
  if (one) return [one];
  const these = [];
  for (let i = all.length - 1; i >= 0; i -= 1)
    if (refs.some((ref) => has(all[i], ref) && !these.some((entry) => has(entry, ref)))) these.unshift(all[i]);
  return these;
}

/** How long the website that sent these cards took for it, the way of the words there and back included. Null when nobody knows. */
export function howLong(log, refs) {
  return sayTook(broughtBy(log, refs).find(({ ms }) => ms));
}

/** The same of one request, as the log keeps it. */
export function sayTook({ ms, byCode } = {}) {
  if (!ms) return null;
  const seconds = decimal(Math.max(ms / 1000, 0.1), 1);
  return byCode ? t`It answered in ${seconds} seconds.` : t`Its agent answered in ${seconds} seconds.`;
}

/** The words that went there, and that nothing else did. */
export const onlyThis = (words) => [
  t`We sent only this:`,
  words.map((one) => [SPACE, el("q", { lang: langOf(one), dir: "auto" }, one)]),
];

/** So that whoever listens is there, too. */
function goTo(part, title) {
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  part.scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "nearest" });
}

export function answered(page) {
  const { visit, citeGuard, voice } = page;
  const element = el("ul", { class: "answered" });
  const isNamed = new Map(); // whether a card had its name here when these cards came. Whatever is learnt later moves nothing
  let found = null, // what CiteGuard has found, for whoever listens
    standing = []; // the references of the cards that stand there

  const column = (kind, name, onClick, ...content) =>
    el(
      "li",
      { dataset: { kind } },
      el("button", { class: "words", type: "button", onClick }, name),
      content.map((one) => one && el("p", {}, one)),
    );

  /** What a yes to the question that this desk asks back will send, or null. Its place is kept, so that no paper moves then. */
  function maybeLater(refs) {
    const { asks, reply } = voice.agents.askedBack.entry ?? {};
    return asks && reply?.shown?.some((ref) => refs.includes(ref)) ? QUESTIONS[asks.question].yes.says : null;
  }

  /**
   * What the first card says of a desk whose cards begin further down. So its answer is in sight, too. One with a study that
   * has been withdrawn, or without a title in the visitor's language, has no name here. When CiteGuard finds that out later,
   * the name's place stays empty.
   */
  function named(card, isOnly) {
    const isGone = visit.withdrawnBehind([card]).length > 0;
    if (!isNamed.has(card.ref)) isNamed.set(card.ref, !isGone && canSay(card.title));
    if (!isNamed.get(card.ref)) return null;
    return el(
      "span",
      { class: isGone ? "first-card later" : "first-card", "aria-hidden": isGone && "true" },
      !isOnly && [t`The first:`, SPACE],
      el("q", {}, t(card.title)),
      el("br"),
    );
  }

  /** What went to one who has answered, as one line: how many cards came for it, and the words. `first` is the first card. */
  function sentTo({ kind, refs }, first) {
    const requests = broughtBy(voice.agents.log, refs),
      words = [...new Set(requests.map(({ what }) => what))],
      later = maybeLater(refs);
    // All that came, also when the page shows only one of them. A hospital's desk sends figures instead.
    const sent = kind === "hospital" ? 0 : new Set(requests.flatMap(({ reply }) => reply.shown)).size;
    return (
      words.length > 0 && [
        sent > 0 && [el("b", {}, sent === 1 ? t`It sent 1 card.` : t`It sent ${sent} cards.`), SPACE],
        first && named(first, sent === 1),
        onlyThis(words),
        later &&
          !words.includes(later) && [
            SPACE,
            el("q", { class: "later", lang: langOf(later), "aria-hidden": "true" }, later),
          ],
      ]
    );
  }

  /** `first` is the first card of a desk whose cards begin further down. */
  function ofDesk(sender, first, deskNow) {
    return column(
      sender.kind,
      sender.name,
      () => goTo(deskNow(), deskNow().querySelector("h2")),
      sentTo(sender, first),
    );
  }

  /** What CiteGuard has to do with these cards: { studies, open, isAtIt, isSilent, hasAnswered }. */
  function checked(cards) {
    const studies = studiesBehind(cards),
      open = studies.filter(({ url }) => !visit.saidOf(url));
    const isAtIt = Boolean(citeGuard.now?.studies.some(({ url }) => studies.some((one) => one.url === url)));
    return {
      studies,
      open,
      isAtIt,
      isSilent: !isAtIt && open.length === studies.length && citeGuard.isSilentOn(open),
      hasAnswered: open.length < studies.length, // also while it looks up some more
    };
  }

  function ofCiteGuard(cards, over) {
    const { studies, isAtIt, isSilent, hasAnswered } = checked(cards);
    found = null;
    if (!isAtIt && !isSilent && !hasAnswered) return null;
    const gone = visit.withdrawnBehind(cards),
      isOne = citeGuard.sentOf(studies) === 1; // of several, only one may have gone out
    const says =
      gone.length === 1
        ? t`One study has been withdrawn. Its card says so.`
        : gone.length > 1
          ? t`${gone.length} studies have been withdrawn. Their cards say so.`
          : hasAnswered
            ? sayStudies(visit, cards, THESE).says
            : isAtIt
              ? t`CiteGuard is looking.`
              : t`CiteGuard can't be reached right now.`;
    const more = isSilent
      ? studies.length === 1
        ? t`That says nothing about the study.`
        : t`That says nothing about the studies.`
      : hasAnswered
        ? isOne
          ? t`We sent only its number.`
          : t`We sent only their numbers.`
        : isOne
          ? t`We sent only the number of the study.`
          : t`We sent only the numbers of the studies.`;
    found = isSilent ? together(says, more) : says;
    return column(
      "partner",
      t`CiteGuard, another team's website`,
      () => {
        // a study that has been withdrawn comes first, on whichever card it is
        const at = [".withdrawn", ".studies"]
          .flatMap((kind) => [...over.querySelectorAll(kind)])
          .find((one) => one.offsetHeight > 0);
        if (at) goTo(at, at);
      },
      [el("b", {}, says), SPACE, el("span", {}, more)],
    );
  }

  return {
    element,
    /** The same of one of them alone, for where it stands in that one's own column. `entry` is the log's, of another team's website. */
    went: (sender, entry) => (entry ? onlyThis([entry.what]) : sentTo(sender)),
    /** Whether CiteGuard is looking up a study behind these cards, and whether it has said something about one. Then it is one of those who have answered. */
    checked,
    /** What it has found, for whoever listens. Null when there is nothing to say of it. */
    get found() {
      return found;
    },
    /**
     * `senders` as in found.js, `cards` those of our desks among what they sent, and `over` the element with their desks, in the
     * same order. CiteGuard's number changes twice for each study. So what says the same stays, and so does each button.
     */
    draw(senders, cards, over) {
      const deskAt = (i) => () => over.querySelectorAll(":scope > .from-site")[i],
        first = ({ refs: [first] }) => cards.find(({ ref }) => ref === first);
      const refs = cards.map(({ ref }) => ref);
      if (!standing.every((ref) => refs.includes(ref))) isNamed.clear(); // others have come, and not only one more
      standing = refs;
      const columns = [
        ...senders.map((sender, i) => ofDesk(sender, i > 0 && first(sender), deskAt(i))),
        ofCiteGuard(cards, over),
      ].filter(Boolean);
      columns.forEach((column, i) => {
        const known = element.children[i],
          [name, ...rest] = column.children;
        if (!known) element.append(column);
        else if (known.dataset.kind !== column.dataset.kind || !known.firstChild.isEqualNode(name))
          known.replaceWith(column);
        else if (!known.isEqualNode(column)) {
          while (known.children.length > 1) known.lastChild.remove(); // the button never leaves the page, or it would lose the focus
          known.append(...rest);
        }
      });
      while (element.children.length > columns.length) element.lastChild.remove();
    },
  };
}
