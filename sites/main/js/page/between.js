// What our page makes of another team's answer. It stands right below that, and it is ours: no paper of theirs, and no
// quote marks.
//
// Our go-between has worked out what the visitor's body has to do for it, and has written a question for the desk that
// can tell when people do that again (../go-between.js). The guide reads it to them on its own dark ground and holds out
// the slip, as in its offers. One tap sends the words on the slip, and the desk's card comes into the same place.
// Without such a question the page says there what it can say by itself.

import { joined } from "../../agents/caption.js";
import { el, fill, label } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { ENGLISH, spokenNow, t, together } from "../../ui/translate.js";
import { KNEELING } from "../fridge-plan.js";
import { named, sentencesIn } from "../sentences.js";
import { monthsFor, NAME as SOW_CLOCK, namesOf, plantsIn } from "../sow-clock.js";
import { onlyThis, sayTook } from "./answered.js";
import { nameOf, pageOf, WHOSE, whileAsking, WRITTEN_BY } from "./asking.js";
import { deskOf } from "./desk.js";
import { leafOf } from "./leaves.js";
import { OUT_OF_REACH } from "./letters.js";

const READY = { knee: t`Will your knee be ready by then?`, hip: t`Will your hip be ready by then?` };
/** The same for somebody who asks for their mum. */
const THEIRS = { knee: t`Will the new knee be ready by then?`, hip: t`Will the new hip be ready by then?` };
const KNOWS_NOTHING = {
  knee: (name) => t`${name} knows nothing of knees.`,
  hip: (name) => t`${name} knows nothing of hips.`,
};
const SHALL_I = { recovery: t`Shall I ask our recovery desk?`, evidence: t`Shall I ask our evidence desk?` };
/** One of these goes in, and all others go in: "basil goes in", "beans go in". */
const AS_ONE = new Set(["basil", "sweet-corn", "lettuce", "spinach", "kale"]);

export function between(page) {
  const { visit, voice } = page,
    { agents } = voice;
  const places = new Map(); // the number of a website's answer in the log > where this stands below it: { entry, colours, element, button }
  const unfolded = new Set(); // the cards of which all is shown

  /** The go-between's question, and the slip with it. */
  function question(place) {
    const { entry } = place,
      { needs, desk, question: words, state, isSilent } = entry.next,
      { joint } = visit;
    place.button = el(
      "button",
      {
        class: "btn small",
        type: "button",
        dataset: { careful: "" },
        disabled: agents.busy,
        onClick: () => agents.goBetween.send(entry, voice.askHere),
      },
      isSilent ? t`Try again` : t`Ask`,
    );
    return el(
      "article",
      { class: "leaf together floor" },
      el("h2", {}, titleOf(joint)),
      el(
        "p",
        {},
        together(whatItTakes(needs), KNOWS_NOTHING[joint](entry.site), isSilent ? OUT_OF_REACH[desk] : SHALL_I[desk]),
      ),
      el("blockquote", {}, el("q", {}, words)),
      el(
        "div",
        { class: "row" },
        state === "sent"
          ? el("p", {}, whileAsking([{ site: { kind: desk } }]), t`.`)
          : [place.button, el("p", {}, t`We send only this question.`)],
      ),
    );
  }
  const titleOf = (joint) => (page.whose ? THEIRS : READY)[joint];
  const whatItTakes = (needs) =>
    page.whose ? t`For this your ${t(page.whose)} would have to ${needs}.` : t`For this you'd have to ${needs}.`;

  /** What the desk has sent, as it always looks, and when that goes together with what they want to do. */
  function answer({ entry, colours }) {
    const { desk: kind, question: words, refs } = entry.next,
      site = visit.partners?.desk(kind),
      card = visit.cards.find(({ ref }) => ref === refs[0]);
    if (!site || (refs.length > 0 && !card)) return null; // after a reload it can come back later than the others
    const { nothingThere, mayKnow } = sentencesIn(visit.finder.language);
    return [
      deskOf(
        {
          kind,
          name: nameOf({ kind }),
          url: pageOf(site),
          whose: WHOSE[kind],
          by: WRITTEN_BY[kind],
          took: sayTook(agents.log.findLast(({ kind: call, what }) => call === "partner" && what === words)),
        },
        { colours, title: "h2", went: onlyThis([words]) },
        card
          ? leafOf(page, card, { brief: !unfolded.has(card.ref), onUnfold: () => unfolded.add(card.ref) })
          : el(
              "article",
              { class: "leaf" },
              el("p", {}, joined([nothingThere(named(site, visit.finder.language).short), mayKnow])),
            ),
      ),
      ifPlanned(entry, el("div", { class: "to-plan" }, whenItGoesIn(entry), toPlan())),
    ];
  }

  /** "In England, sunflowers go in in May.", for plants of which we know that. */
  function whenItGoesIn({ site, what }) {
    const plants = site === SOW_CLOCK ? [...plantsIn([what])] : [],
      [from, to] = monthsFor(plants);
    if (!from) return null;
    const names = namesOf(plants.map((id) => ({ id }))),
      isOne = plants.length === 1 && AS_ONE.has(plants[0]);
    const when = to
      ? t`In England, ${names} go in in April or May.`
      : from === 4
        ? isOne
          ? t`In England, ${names} goes in in April.`
          : t`In England, ${names} go in in April.`
        : isOne
          ? t`In England, ${names} goes in in May.`
          : t`In England, ${names} go in in May.`;
    return el("p", {}, together(when, t`Your plan shows whether the two fit.`));
  }

  /**
   * What the page can say by itself. Sow Clock's answer stands beside the knee, and nobody sees what the one has to do with
   * the other. Without a plant that we know there is no saying when it goes in, here.
   */
  function byItself(entry) {
    if (entry.site !== SOW_CLOCK) return null;
    const [from, to] = monthsFor(plantsIn([entry.what]));
    const when = to
      ? t`In England, that's April or May.`
      : from === 4
        ? t`In England, that's April.`
        : from && t`In England, that's May.`;
    return ifPlanned(
      entry,
      el(
        "article",
        { class: "leaf together" },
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
        toPlan(),
      ),
    );
  }

  const toPlan = () =>
    el(
      "button",
      { class: "btn", type: "button", onClick: () => page.places.go({ scene: "sheet", view: "fridge" }) },
      t`Make my plan for the fridge`,
    );

  /** The same part, in sight as soon as it is sure that they want what this website is for. Only then is it in their plan. */
  function ifPlanned({ site }, part) {
    part.hidden = true;
    page
      .partners()
      .then((partners) => partners.neighbours())
      .then((all) => {
        const goals = all.find(({ name }) => name === site)?.goals ?? [];
        part.hidden = !page.goals.some(({ question: id }) => goals.includes(id));
      })
      .catch(() => {}); // without the list of neighbours there is no saying what it is for
    return part;
  }

  function draw(place) {
    const { entry, element } = place,
      { state } = entry.next ?? {};
    const isAsked = ["open", "sent"].includes(state) && spokenNow() === ENGLISH, // its words are English ones
      isAt = element.contains(document.activeElement);
    fill(
      element,
      isAsked ? question(place) : state === "answered" ? answer(place) : state !== "reading" && byItself(entry),
    );
    tellOf(place, isAsked);
    if (isAt) element.focus({ preventScroll: true });
  }

  /** Whoever listens hears once that there is a question, and once that there is an answer. Where they have tapped, they stay. */
  function tellOf({ entry, element }, isAsked) {
    const { next } = entry;
    const says = isAsked
      ? next.state === "sent"
        ? whileAsking([{ site: { kind: next.desk } }])
        : next.isSilent
          ? OUT_OF_REACH[next.desk]
          : together(titleOf(visit.joint), whatItTakes(next.needs), SHALL_I[next.desk])
      : next?.state === "answered" && t`${nameOf({ kind: next.desk })} has answered.`;
    label(element, "aria-label", says || "");
    const { state, told } = next ?? {};
    if (!says || told === state) return;
    next.told = state;
    if (state !== "sent") tell(says, () => element.offsetHeight > 0 && entry.next.state === state);
  }

  agents.on("go-between", ({ entry }) => {
    const place = places.get(entry.id);
    if (place?.element.isConnected) draw(place);
  });
  agents.on("change", ({ busy }) => {
    if (busy !== undefined) for (const { button } of places.values()) if (button) button.disabled = busy; // while the guide asks something else
  });
  visit.on("change", ({ what }) => {
    if (what !== "cards") return;
    for (const place of places.values()) if (place.element.isConnected && !place.element.firstChild) draw(place); // after a reload
  });

  return {
    /** What stands below this answer of another team's website, an entry of the log, in `colours` from desk.js. */
    below(entry, colours) {
      const place = { entry, colours, element: el("div", { class: "between", role: "group", tabindex: "-1" }) };
      places.set(entry.id, place);
      draw(place);
      return place.element;
    },
  };
}
