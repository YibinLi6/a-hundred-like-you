// What another site sent back: a card or a hospital's figure, large, on the stage's own colour. The
// same person hands it over who took the request (shared/ui/request.js). A figure is one of a hundred
// too, so the hundred show it.

import { sayOwn } from "../../count/say.js";
import { el, fill, list as listed } from "../../ui/dom.js";
import { taker } from "../../ui/handover.js";
import { evidenceCard, recoveryCard } from "./cards.js";
import { SCENES } from "./figures.js";

const DESKS = { evidence: "the evidence desk", recovery: "the recovery desk" };

export function found(page) {
  const { visit } = page;
  const section = document.getElementById("found");
  const title = el("h1", { class: "t-label", id: "found-title", tabindex: "-1" });
  const list = el("div", { class: "cards" });
  const back = el("button", { class: "btn", type: "button", onClick: () => history.back() }, "Go back");
  const sender = el("div", { class: "sender" });
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  fill(section, el("div", { class: "found-head" }, sender, title, back), list);

  function figure(own) {
    const { sentence, before, from } = sayOwn(visit.questions.get(own.question), own);
    return el("article", { class: "card rule own-figure" }, el("h2", { class: "t-say" }, sentence),
      el("div", {}, (before || from) && el("p", {}, [before, from].filter(Boolean).join(" ")), el("p", {}, "The hospital does not run this desk and has not checked it.")));
  }

  return {
    section,
    title: "What came back",
    show({ refs, question }) {
      const cards = visit.cards.filter(({ ref }) => refs.includes(ref));
      const figures = visit.figures.filter(({ ref }) => refs.includes(ref));
      const own = cards.length === 0 && figures.length === 1 ? figures[0] : null;
      const goal = visit.questions.get(own?.question ?? question);
      if (goal) page.stage.worldOf(goal);
      else page.stage.arrive();
      const colours = SCENES[goal?.scene ?? "arrive"];
      fill(sender, taker({ colours, desk: colours.accent }));
      title.textContent = `From ${cards.length ? listed([...new Set(cards.map(({ desk }) => DESKS[desk]))]) : "the desk for your hospital"}`;
      fill(list, figures.map(figure), cards.map((card) => (card.desk === "evidence" ? evidenceCard(card, { large: true }) : recoveryCard(card, { large: true }))));
      if (!own?.figure) return page.stage.stand(null);
      list.firstChild.append(stand);
      page.stage.stand(stand);
      page.stage.show({ counted: Math.round(own.figure.of100) });
    },
  };
}
