// What another site sent back: a card, a hospital's figure, or the words of another team's website, large, on
// the stage's own colour. The person who took the request (shared/ui/request.js) hands it over. A figure is
// one of a hundred too, so the hundred show it.

import { ASKED_WORDS } from "../../ui/asked.js";
import { el, fill } from "../../ui/dom.js";
import { NEIGHBOUR, taker } from "../../ui/handover.js";
import { list as listed, t } from "../../ui/translate.js";
import { evidenceCard, onlyInEnglish, recoveryCard } from "./cards.js";
import { SCENES } from "./figures.js";
import { onward } from "./onward.js";
import { ownWords } from "./usual.js";
import { DESKS } from "./wording.js";

/** Another team's website has no cards. What stands for its words is their number in the log of who was asked. */
export const replyRef = ({ id }) => `reply:${id}`;
export const isReply = (ref) => ref.startsWith("reply:");

/** The more they wrote, the smaller it is set, so that all of it is in sight. */
const sizeOf = ({ length }) => (length > 600 ? "t-lead" : length > 320 ? "t-sub" : length > 140 ? "t-head" : "t-say");
/** With dots where something was left out. "(50–70 days)" never breaks in the middle. */
const asSet = (text) => text.replaceAll("[…]", "…").split(/(\([^()]{1,24}\))/).map((some, i) => (i % 2 ? el("span", {}, some) : some));

/** What another team's website wrote. Below it stands the question, which explains it, and whose words they are. */
const theirWords = ({ site, url, what, reply: { text } }) => el("article", { class: "card rule large" },
  el("blockquote", { class: sizeOf(text), dir: "auto" }, el("q", {}, asSet(text))),
  text.includes("[…]") && el("p", {}, ASKED_WORDS.sites.left),
  el("p", {}, t`The guide asked: ${el("q", { dir: "auto" }, what)}`),
  el("p", {}, t`${el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, site)} is somebody else's website. We don't run it and haven't checked it.`));

export function found(page) {
  const { visit } = page;
  const section = document.getElementById("found");
  const title = el("h1", { class: "t-label", id: "found-title", tabindex: "-1" });
  const list = el("div", { class: "cards" });
  const back = () => el("button", { class: "btn", type: "button", onClick: () => history.back() }, t`Go back`);
  const sender = el("div", { class: "sender" });
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  // Cards are several screens long. At their end the visit goes on: from an answer to the next one.
  const next = onward(page), end = el("div", { class: "found-end" }, back());
  fill(section, el("div", { class: "found-head" }, sender, title, back()), list, end, next.element);

  /** The words come together, with what is usual there, so that the figure never stands alone. */
  function figure(own) {
    const counted = el("div"), compared = el("div");
    ownWords(page, own).then(({ sentence, usual, chance, facts }) => {
      fill(counted, el("h2", { class: "t-say" }, sentence), el("p", { class: "facts" }, facts));
      fill(compared, usual && el("div", { class: "beside", "aria-hidden": "true" }, usual), chance && el("p", { class: usual ? "chance" : null }, chance));
    });
    return el("article", { class: "card rule own-figure" }, counted, compared);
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
      const colours = SCENES[goal?.scene ?? "arrive"];
      fill(sender, taker(theirs.length ? { colours, who: NEIGHBOUR, desk: colours.ink } : { colours, desk: colours.accent }));
      const senders = new Set([...theirs.map(({ site }) => site), ...cards.map(({ desk }) => DESKS[desk])]);
      fill(title, senders.size ? t`From ${listed([...senders])}` : t`From the desk for your hospital`);
      next.element.hidden = own !== null || scene !== "answer";
      end.hidden = own !== null || scene === "answer";
      if (!next.element.hidden) next.draw({ question: visit.questions.get(question) });
      fill(list, theirs.map(theirWords), figures.map(figure), onlyInEnglish(page, cards), cards.map((card) => (card.desk === "evidence" ? evidenceCard : recoveryCard)(card, { large: true, whose: page.whose })));
      if (!own?.figure) return page.stage.stand(null);
      list.firstChild.append(stand);
      page.stage.stand(stand);
      page.stage.show({ counted: Math.round(own.figure.of100) });
    },
  };
}
