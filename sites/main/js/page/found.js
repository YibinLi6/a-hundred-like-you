// What other websites sent back. The offer showed somebody who holds out a question to those behind their desks
// (offers.js). This is the second half of that picture: the same people in the same places, and now the answers
// come over the desks. On each desk stand the name of its website and its address.

import { NEAR, reaching } from "../../ui/handover.js";
import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { t, together } from "../../ui/translate.js";
import { KNEELING } from "../fridge-plan.js";
import { monthsFor, NAME as SOW_CLOCK, plantsIn } from "../sow-clock.js";
import { answered, howLong, sayTook } from "./answered.js";
import { nameOf, pageOf, WHOSE, WRITTEN_BY } from "./asking.js";
import { bubble } from "./asks-back.js";
import { hereOf, replyRef } from "./brought.js";
import { clothes, deskOf } from "./desk.js";
import { AFTER, canFly, fly } from "./flight.js";
import { figureLeaf, leafOf, theirWords } from "./leaves.js";
import { loneFigure } from "./lone.js";
import { onward } from "./onward.js";
import { belowDesk } from "./still-stands.js";

/** Who has answered, in one sentence: `name` when it is one, and otherwise how many. Whose they are stands on each desk. */
const sayWho = (n, name) =>
  n === 0
    ? t`One moment.`
    : n === 1
      ? t`${name} has answered.`
      : n === 2
        ? t`Two other websites have answered.`
        : n === 3
          ? t`Three other websites have answered.`
          : t`${n} other websites have answered.`;

export function found(page) {
  const {
    visit,
    voice: { agents },
  } = page;
  const section = document.getElementById("found");
  const title = el("h1", { id: "found-title", tabindex: "-1" });
  const back = () =>
    el("button", { class: "btn small line", type: "button", onClick: () => history.back() }, t`Go back`);
  // Papers can be several windows long. So the way on is there twice: beside the way back, and large at their end.
  const next = onward(page),
    on = el("button", { class: "btn small", type: "button" }),
    end = el("div", { class: "found-end" }, back());
  const visitor = el("div", { class: "visitor" }),
    over = el("div", { class: "over" });
  const given = el(
    "div",
    { class: "given" },
    el("div", { class: "asker" }, el("div", {}, title, el("div", { class: "found-ways" }, back(), on)), visitor),
    over,
  );
  const lone = loneFigure(page, back());
  const asksBack = bubble(page),
    band = answered(page);

  /**
   * Sow Clock's answer stands beside the knee, and nobody sees what the one has to do with the other. This piece says it,
   * and it is ours: no paper of theirs and no quote marks. It is there only when they want what Sow Clock is for.
   */
  function putTogether({ what }) {
    // When the plants that they named go in, here. Without one that we know there is no saying it.
    const [from, to] = monthsFor(plantsIn([what]));
    const when = to
      ? t`In England, that's April or May.`
      : from === 4
        ? t`In England, that's April.`
        : from && t`In England, that's May.`;
    const piece = el(
      "article",
      { class: "leaf together", hidden: true },
      el("h2", {}, t`Put the two together`),
      el(
        "p",
        {},
        together(
          t`Sow Clock knows when to sow.`,
          when,
          t`Our recovery desk knows when people can try to kneel: after ${KNEELING} months, if the doctor agrees.`,
          t`Your plan shows whether the two fit.`,
        ),
      ),
      el(
        "button",
        { class: "btn", type: "button", onClick: () => page.places.go({ scene: "sheet", view: "fridge" }) },
        t`Make my plan for the fridge`,
      ),
    );
    page
      .partners()
      .then((partners) => partners.neighbours())
      .then((all) => {
        const goals = all.find(({ name }) => name === SOW_CLOCK)?.goals ?? [];
        piece.hidden = !page.goals.some(({ question }) => goals.includes(question));
      })
      .catch(() => {}); // without the list of neighbours there is no saying what Sow Clock is for
    return piece;
  }

  const handed = new Set(); // what came over a desk before. It does not move a second time
  const unfolded = new Set(); // the cards of which all is shown

  /** Who has something for the visitor, in the order in which it was sent. `leaves` says it, and is short when there are others. */
  function sendersOf(refs) {
    const cards = refs.flatMap((ref) => visit.cards.find((card) => card.ref === ref) ?? []);
    const theirs = agents.log.filter((entry) => refs.includes(replyRef(entry))),
      hasEvidence = cards.some(({ desk }) => desk === "evidence");
    const all = [
      ...theirs.map((entry) => ({
        kind: "partner",
        name: entry.site,
        url: entry.url,
        entry,
        refs: [replyRef(entry)],
        took: sayTook(entry),
        leaves: () => theirWords(entry),
      })),
      ...visit.figures
        .filter(({ ref }) => refs.includes(ref))
        .map((own) => {
          const { short: place, url } = visit.partners.hospital(own.code);
          return {
            kind: "hospital",
            name: nameOf({ kind: "hospital", place }),
            url,
            refs: [own.ref],
            own,
            leaves: () => figureLeaf(page, own),
          };
        }),
      ...[...new Set(cards.map(({ desk }) => desk))].map((kind) => {
        const own = cards.filter(({ desk }) => desk === kind),
          theirs = own.map(({ ref }) => ref);
        return {
          kind,
          name: nameOf({ kind }),
          url: pageOf(visit.partners.desk(kind)),
          refs: theirs,
          took: howLong(agents.log, theirs),
          says: kind === "recovery" && isAsking(theirs) && asksBack.element,
          leaves: (isShort) => {
            const leaves = own.map((card) => {
              const leaf = leafOf(page, card, {
                among: own,
                isOfferedBelow: hasEvidence,
                brief: isShort && !unfolded.has(card.ref),
                onUnfold: () => unfolded.add(card.ref),
              });
              leaf.classList.toggle("coming", !handed.has(card.ref) && !isNew({ refs: theirs }));
              return leaf;
            });
            // Below the last of the evidence desk's cards: another team's tool can check the studies that the cards name,
            // a study behind a card of the recovery desk, too.
            return kind === "evidence" ? [...leaves, belowDesk(page, cards)] : leaves;
          },
        };
      }),
    ];
    // Three came with one yes, and stand in the order of its letters: our two desks, then the other team's website.
    const rank = ({ kind }) => ["hospital", "recovery", "evidence", "partner"].indexOf(kind);
    return all.length > 2 ? all.sort((one, other) => rank(one) - rank(other)) : all;
  }

  /** Whether the desk that asks something back has sent one of these. */
  const isAsking = (refs) => Boolean(agents.askedBack.entry?.reply.shown.some((ref) => refs.includes(ref)));
  /** With one more card nobody comes in again, only that card. */
  const isNew = ({ refs }) => !refs.some((ref) => handed.has(ref));

  /** What has come over is there. While it still has the class, another window size or a print starts its movement again. */
  async function rest() {
    const coming = given.querySelectorAll(".coming");
    await Promise.allSettled(given.getAnimations({ subtree: true }).map(({ finished }) => finished));
    coming.forEach((one) => one.classList.remove("coming"));
  }

  let drawn = "", // the references of what is on stage
    senders = [];

  /** Who has answered, and what went there. What another team wrote itself quotes the question, so alone it needs no such line. */
  function sayAnswered() {
    const cards = visit.cards.filter(({ ref }) => senders.some(({ refs }) => refs.includes(ref))),
      { hasAnswered } = band.checked(cards);
    const who = sayWho(senders.length + (hasAnswered ? 1 : 0), senders[0]?.name);
    if (title.textContent !== String(who)) fill(title, who); // it can have the focus, and is read out again when it changes
    band.element.hidden = senders.every(({ kind }) => kind === "partner");
    if (!band.element.hidden) band.draw(senders, cards, over);
  }
  const isHere = () => !section.hidden && section.contains(given) && !band.element.hidden;

  function show({ scene, refs, question }) {
    drawn = String(hereOf(page, refs));
    senders = sendersOf(refs);
    const own = senders[0]?.own,
      isLone = senders.length === 1 && Boolean(own);
    const goal = visit.questions.get(isLone ? own.question : question),
      world = goal?.scene ?? "arrive";
    if (goal) page.stage.worldOf(goal);
    else page.stage.arrive();
    const picture = isLone ? lone.element : given;
    if (section.firstChild !== picture) fill(section, picture, end, next.element);
    next.element.hidden = isLone || scene !== "answer";
    on.hidden = next.element.hidden;
    end.hidden = isLone || scene === "answer";
    if (isLone) return lone.show(own, world);
    if (scene === "answer") next.draw({ question: goal }, on);
    page.stage.stand(null);
    const colours = clothes(world);
    if (isAsking(refs)) asksBack.draw();
    given.classList.toggle("on-yellow", world === "arrive");
    for (const [colour, worlds] of Object.entries(NEAR)) given.classList.toggle(`on-${colour}`, worlds.includes(world));
    given.dataset.papers = refs.length;
    const isNewTo = senders.filter(isNew).map(({ kind }) => kind),
      flies = canFly(isNewTo);
    visitor.classList.toggle("coming", isNewTo.length > 0);
    visitor.toggleAttribute("data-moves", flies); // see turning.js
    given.style.setProperty("--after", `${flies ? AFTER : 0}ms`);
    fill(visitor, reaching({ colours }));
    // Three stand side by side, each in a column of its own, and what we put together goes under Sow Clock's answer.
    const isSowClock = (sender) => sender.kind === "partner" && sender.name === SOW_CLOCK,
      isThree = senders.length > 2;
    over.classList.toggle("three", isThree);
    fill(
      over,
      band.element,
      senders.flatMap((sender) => {
        const piece = isSowClock(sender) && putTogether(sender.entry);
        const desk = deskOf(
          { ...sender, whose: WHOSE[sender.kind], by: WRITTEN_BY[sender.kind] },
          {
            colours,
            title: "h2",
            isNew: isNew(sender),
            says: sender.says,
            went: isThree && band.went(sender, sender.entry),
          },
          sender.leaves(senders.length > 1),
          isThree && piece,
        );
        return !isThree && piece ? [desk, piece] : [desk];
      }),
    );
    sayAnswered();
    if (flies) {
      const clerks = Object.fromEntries(
        [...over.children]
          .filter((one) => one.matches(".coming"))
          .map((one) => [one.dataset.kind, one.querySelector(".clerk img")]),
      );
      requestAnimationFrame(() => fly({ sender: visitor.firstChild, clerks })); // by then the window shows the top of the scene
    }
    for (const { refs: theirs } of senders) theirs.forEach((ref) => handed.add(ref));
    rest();
  }

  // The card for an answer goes on top of the others. Neither the window nor whoever has tapped moves from where they are.
  agents.on("asks-back", ({ entry }) => {
    const { refs = [] } = page.places?.now ?? {},
      { card, state } = entry.asks;
    if (section.hidden) return;
    if (state === "dropped" && section.contains(asksBack.element)) return show(page.places.now); // they have stopped it
    if (!isAsking(refs)) return;
    const isAt = asksBack.element.contains(document.activeElement);
    if (card && !refs.includes(card)) page.show([card, ...refs], { replace: true, stays: true });
    else asksBack.draw();
    if (isAt) asksBack.element.focus({ preventScroll: true });
  });

  // CiteGuard answers when the papers are there already. Nothing moves then. What it found is said below the cards,
  // where the visitor has tapped, and whoever listens hears it there (still-stands.js).
  page.citeGuard.onChange(() => {
    if (isHere()) sayAnswered();
  });

  // After a reload they come back one by one.
  visit.on("change", ({ what }) => {
    if (section.hidden || !["cards", "figures"].includes(what) || String(hereOf(page, page.places.now.refs)) === drawn)
      return;
    show(page.places.now);
    tell(section.querySelector("h1").textContent, () => !section.hidden);
  });

  return { section, title: t`What came back`, show };
}
