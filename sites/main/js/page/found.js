// What another site sent back: a card or a hospital's figure, large, on the stage's own colour. The
// same person hands it over who took the request (shared/ui/request.js). A figure is one of a hundred
// too, so the hundred show it.

import { el, fill } from "../../ui/dom.js";
import { taker } from "../../ui/handover.js";
import { list as listed, t } from "../../ui/translate.js";
import { evidenceCard, onlyInEnglish, recoveryCard } from "./cards.js";
import { SCENES } from "./figures.js";
import { onward } from "./onward.js";
import { ownWords } from "./usual.js";
import { DESKS } from "./wording.js";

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
      const own = cards.length === 0 && figures.length === 1 ? figures[0] : null;
      const goal = visit.questions.get(own?.question ?? question);
      if (goal) page.stage.worldOf(goal);
      else page.stage.arrive();
      const colours = SCENES[goal?.scene ?? "arrive"];
      fill(sender, taker({ colours, desk: colours.accent }));
      fill(title, cards.length ? t`From ${listed([...new Set(cards.map(({ desk }) => DESKS[desk]))])}` : t`From the desk for your hospital`);
      next.element.hidden = own !== null || scene !== "answer";
      end.hidden = own !== null || scene === "answer";
      if (!next.element.hidden) next.draw({ question: visit.questions.get(question) });
      fill(list, figures.map(figure), onlyInEnglish(page, cards), cards.map((card) => (card.desk === "evidence" ? evidenceCard : recoveryCard)(card, { large: true, whose: page.whose })));
      if (!own?.figure) return page.stage.stand(null);
      list.firstChild.append(stand);
      page.stage.stand(stand);
      page.stage.show({ counted: Math.round(own.figure.of100) });
    },
  };
}
