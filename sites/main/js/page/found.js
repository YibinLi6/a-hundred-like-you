// What other websites sent back. The offer showed somebody who holds out a question to those behind their desks
// (offers.js). This is the second half of that picture: the same people in the same places, and now the answers
// come over the desks. On each desk stand the name of its website and its address. A hospital's figure is one of
// a hundred, too. When it comes alone, the hundred show it.

import { CLERKS, FLOOR, reaching, taker } from "../../ui/handover.js";
import { el, fill } from "../../ui/dom.js";
import { list as listed, t } from "../../ui/translate.js";
import { nameOf } from "./asking.js";
import { onlyInEnglish } from "./cards.js";
import { SCENES } from "./figures.js";
import { figureLeaf, leafOf, theirWords } from "./leaves.js";
import { onward } from "./onward.js";
import { ownWords } from "./usual.js";

/** Another team's website has no cards. What stands for its words is their number in the log of who was asked. */
export const replyRef = ({ id }) => `reply:${id}`;
export const isReply = (ref) => ref.startsWith("reply:");

/** Everybody wears what they wore in the offer. In the first scene a yellow jacket would be gone. */
const clothes = (scene) => (scene === "arrive" ? SCENES.arrive : { ...FLOOR, ground: SCENES[scene].ground });

export function found(page) {
  const { visit } = page;
  const section = document.getElementById("found");
  const title = el("h1", { id: "found-title", tabindex: "-1" });
  const back = () => el("button", { class: "btn small line", type: "button", onClick: () => history.back() }, t`Go back`);
  const visitor = el("div", { class: "visitor" });
  const over = el("div", { class: "over" }); // the desks, and what comes over them
  const given = el("div", { class: "given" }, el("div", { class: "asker" }, el("div", {}, title, back()), visitor), over);
  // A figure alone keeps the stage, with the hundred on it.
  const sender = el("div", { class: "sender" }), figure = el("div", { class: "cards" }), stand = el("div", { class: "stand", dataset: { stand: "" } });
  const lone = el("div", { class: "lone" }, el("div", { class: "found-head" }, sender, el("p", { class: "t-label" }, t`From the desk for your hospital`), back()), figure);
  // Papers can be several screens long. At their end the visit goes on: from an answer to the next one.
  const next = onward(page), end = el("div", { class: "found-end" }, back());
  fill(section, given, lone, end, next.element);

  const handed = new Set(); // what came over a desk before. It does not move a second time
  const unfolded = new Set(); // the cards of which all is shown

  /** The words come together, with what is usual there, so that the figure never stands alone. */
  function largeFigure(own) {
    const counted = el("div"), compared = el("div");
    ownWords(page, own).then(({ sentence, usual, chance, facts }) => {
      fill(counted, el("h2", { class: "t-say" }, sentence), el("p", { class: "facts" }, facts));
      fill(compared, usual && el("div", { class: "beside", "aria-hidden": "true" }, usual), chance && el("p", { class: usual ? "chance" : null }, chance));
    });
    return el("article", { class: "card rule own-figure" }, counted, compared);
  }

  /** A desk with its website, and what comes over it. */
  function desk({ name, url, who, isTheirs = false, leaves }, colours) {
    const { host } = new URL(url);
    return el("section", { class: isTheirs ? "from-site not-ours" : "from-site" },
      el("div", { class: "clerk" }, reaching({ who, colours, atDesk: true }), el("div", { class: "sign" }, el("h2", { class: "t-label" }, name), el("p", {}, el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, host)))),
      el("div", { class: "leaves" }, leaves));
  }

  /** Who has something for the visitor, in the order in which it was sent. */
  function sendersOf({ cards, figures, theirs }) {
    const kinds = [...new Set(cards.map(({ desk }) => desk))], brief = kinds.length + theirs.length + figures.length > 1;
    return [
      ...theirs.map((entry) => ({ name: entry.site, url: entry.url, who: CLERKS.partner, isTheirs: true, leaves: theirWords(entry) })),
      ...figures.map((own) => {
        const { short, url } = visit.partners.hospital(own.code);
        return { name: nameOf({ kind: "hospital", place: short }), url, who: CLERKS.hospital, leaves: figureLeaf(page, own) };
      }),
      ...kinds.map((kind) => {
        const own = cards.filter(({ desk }) => desk === kind);
        return { ...visit.partners.desk(kind), name: nameOf({ kind }), who: CLERKS[kind],
          leaves: [onlyInEnglish(page, own), own.map((card, i) => leafOf(card, { whose: page.whose, nth: own.length > 1 && t`Card ${i + 1} of ${own.length}`, brief: brief && !unfolded.has(card.ref), onUnfold: () => unfolded.add(card.ref) }))] };
      }),
    ];
  }

  return {
    section,
    title: t`What came back`,
    show({ scene, refs, question }) {
      const cards = refs.flatMap((ref) => visit.cards.find((card) => card.ref === ref) ?? []); // in the order they were sent
      const figures = visit.figures.filter(({ ref }) => refs.includes(ref));
      const theirs = page.voice.agents.log.filter((entry) => refs.includes(replyRef(entry)));
      const own = cards.length + theirs.length === 0 && figures.length === 1 ? figures[0] : null;
      const goal = visit.questions.get(own?.question ?? question);
      if (goal) page.stage.worldOf(goal);
      else page.stage.arrive();
      const world = goal?.scene ?? "arrive";
      given.hidden = own !== null;
      lone.hidden = own === null;
      next.element.hidden = own !== null || scene !== "answer";
      end.hidden = own !== null || scene === "answer";
      if (!next.element.hidden) next.draw({ question: visit.questions.get(question) });
      if (own) {
        fill(sender, taker({ who: CLERKS.hospital, colours: SCENES[world], desk: SCENES[world].accent }));
        fill(figure, largeFigure(own));
        if (!own.figure) return page.stage.stand(null);
        figure.firstChild.append(stand);
        page.stage.stand(stand);
        page.stage.show({ counted: Math.round(own.figure.of100) });
        return;
      }
      page.stage.stand(null);
      const senders = sendersOf({ cards, figures, theirs });
      const [one, two] = theirs.length ? [t`Another website has answered.`, t`Two other websites have answered.`] : [t`One of our own websites has answered.`, t`Two of our own websites have answered.`];
      fill(title, senders.length === 1 ? one : two);
      fill(visitor, reaching({ colours: clothes(world) }));
      over.dataset.papers = refs.length;
      over.classList.toggle("coming", refs.some((ref) => !handed.has(ref)));
      refs.forEach((ref) => handed.add(ref));
      fill(over, senders.map((one) => desk(one, clothes(world))));
    },
  };
}
