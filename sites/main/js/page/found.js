// What other websites sent back. The offer showed somebody who holds out a question to those behind their desks
// (offers.js). This is the second half of that picture: the same people in the same places, and now the answers
// come over the desks. On each desk stand the name of its website and its address.

import { CLERKS, FLOOR, reaching } from "../../ui/handover.js";
import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { t } from "../../ui/translate.js";
import { nameOf } from "./asking.js";
import { onlyInEnglish } from "./cards.js";
import { SCENES } from "./figures.js";
import { figureLeaf, leafOf, theirWords } from "./leaves.js";
import { loneFigure } from "./lone.js";
import { onward } from "./onward.js";

/** Another team's website has no cards. What stands for its words is their number in the log of who was asked. */
export const replyRef = ({ id }) => `reply:${id}`;
export const isReply = (ref) => ref.startsWith("reply:");

/** Those of these that are here. After a reload a desk can be slow or out of reach, and its cards with it. */
const hereOf = ({ visit, voice }, refs) => [...visit.references(), ...voice.agents.log.map(replyRef)].filter((ref) => refs.includes(ref));
export const isHere = (page, refs) => hereOf(page, refs).length > 0;

/** Everybody wears what they wore in the offer. On yellow a yellow jacket would be gone, and a yellow desk. */
const clothes = (scene) => (scene === "arrive" ? SCENES.arrive : { ...FLOOR, ground: SCENES[scene].ground });

/** Who has answered, in one sentence. `n` websites, and whether all of them are ours. */
function sayWho(n, ours) {
  if (n === 0) return t`One moment.`;
  if (n === 1) return ours ? t`One of our own websites has answered.` : t`Another website has answered.`;
  if (n === 2) return ours ? t`Two of our own websites have answered.` : t`Two other websites have answered.`;
  return t`${n} other websites have answered.`;
}

/** The address of a website. Where there is little room it goes on in the next line behind a dot. */
const address = (url) => el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, new URL(url).host.split(".").flatMap((part, i) => (i > 0 ? [".", el("wbr"), part] : part)));

export function found(page) {
  const { visit } = page;
  const section = document.getElementById("found");
  const title = el("h1", { id: "found-title", tabindex: "-1" });
  const back = () => el("button", { class: "btn small line", type: "button", onClick: () => history.back() }, t`Go back`);
  const visitor = el("div", { class: "visitor" }), over = el("div", { class: "over" });
  const given = el("div", { class: "given" }, el("div", { class: "asker" }, el("div", {}, title, back()), visitor), over);
  const lone = loneFigure(page, back());
  // Papers can be several screens long. At their end the visit goes on: from an answer to the next one.
  const next = onward(page), end = el("div", { class: "found-end" }, back());

  const handed = new Set(); // what came over a desk before. It does not move a second time
  const unfolded = new Set(); // the cards of which all is shown

  /** Who has something for the visitor, in the order in which it was sent. `leaves` says it, and is short when there are others. */
  function sendersOf(refs) {
    const cards = refs.flatMap((ref) => visit.cards.find((card) => card.ref === ref) ?? []);
    const theirs = page.voice.agents.log.filter((entry) => refs.includes(replyRef(entry)));
    return [
      ...theirs.map((entry) => ({ kind: "partner", name: entry.site, url: entry.url, refs: [replyRef(entry)], leaves: () => theirWords(entry) })),
      ...visit.figures.filter(({ ref }) => refs.includes(ref)).map((own) => {
        const { short: place, url } = visit.partners.hospital(own.code);
        return { kind: "hospital", name: nameOf({ kind: "hospital", place }), url, refs: [own.ref], own, leaves: () => figureLeaf(page, own) };
      }),
      ...[...new Set(cards.map(({ desk }) => desk))].map((kind) => {
        const own = cards.filter(({ desk }) => desk === kind);
        return { kind, name: nameOf({ kind }), url: visit.partners.desk(kind).url, refs: own.map(({ ref }) => ref), leaves: (isShort) => own.map((card, i) => leafOf(card, {
          whose: page.whose, nth: own.length > 1 && t`Card ${i + 1} of ${own.length}`, brief: isShort && !unfolded.has(card.ref), onUnfold: () => unfolded.add(card.ref),
        })) };
      }),
    ];
  }

  const isNew = ({ refs }) => refs.some((ref) => !handed.has(ref));

  /** What has come over is there. While it still has the class, another window size or a print starts its movement again. */
  async function rest() {
    const coming = given.querySelectorAll(".coming");
    await Promise.allSettled(given.getAnimations({ subtree: true }).map(({ finished }) => finished));
    coming.forEach((one) => one.classList.remove("coming"));
  }

  /** A desk with its website, and what comes over it. */
  const desk = (sender, colours, isShort) => el("section", { class: isNew(sender) ? "from-site coming" : "from-site", dataset: { kind: sender.kind } },
    el("div", { class: "clerk" }, reaching({ who: CLERKS[sender.kind], colours, atDesk: true }), el("div", { class: "sign" },
      el("h2", { class: "t-label" }, sender.name),
      el("p", {}, address(sender.url)))),
    el("div", { class: "leaves" }, sender.leaves(isShort)));

  let drawn = ""; // the references of what is on stage

  function show({ scene, refs, question }) {
    drawn = String(hereOf(page, refs));
    const senders = sendersOf(refs), own = senders[0]?.own, isLone = senders.length === 1 && Boolean(own);
    const goal = visit.questions.get(isLone ? own.question : question), world = goal?.scene ?? "arrive";
    if (goal) page.stage.worldOf(goal);
    else page.stage.arrive();
    const picture = isLone ? lone.element : given;
    if (section.firstChild !== picture) fill(section, picture, end, next.element);
    next.element.hidden = isLone || scene !== "answer";
    end.hidden = isLone || scene === "answer";
    if (isLone) return lone.show(own, world);
    if (scene === "answer") next.draw({ question: goal });
    page.stage.stand(null);
    const colours = clothes(world);
    given.classList.toggle("on-yellow", world === "arrive");
    given.dataset.papers = refs.length;
    fill(title, sayWho(senders.length, senders.every(({ kind }) => kind !== "partner")));
    visitor.classList.toggle("coming", senders.some(isNew));
    fill(visitor, reaching({ colours }));
    fill(over, onlyInEnglish(page, visit.cards.filter(({ ref }) => refs.includes(ref))), senders.map((sender) => desk(sender, colours, senders.length > 1)));
    for (const { refs: theirs } of senders) theirs.forEach((ref) => handed.add(ref));
    rest();
  }

  // After a reload they come back one by one.
  visit.on("change", ({ what }) => {
    if (section.hidden || !["cards", "figures"].includes(what) || String(hereOf(page, page.places.now.refs)) === drawn) return;
    show(page.places.now);
    tell(section.querySelector("h1").textContent, () => !section.hidden);
  });

  return { section, title: t`What came back`, show };
}
