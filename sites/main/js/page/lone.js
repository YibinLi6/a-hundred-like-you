// One hospital's figure, when nothing else came back with it. It is one of a hundred, too, so it has the stage
// and the hundred show it. What would be usual there stands beside it, and is smaller.

import { CLERKS, taker } from "../../ui/handover.js";
import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { SCENES } from "./figures.js";
import { headline } from "./headline.js";
import { ownWords } from "./usual.js";

/** `back` is the button that leads back to where the visitor was. */
export function loneFigure(page, back) {
  const sender = el("div", { class: "sender" }),
    place = el("div", { class: "cards" }),
    stand = el("div", { class: "stand", dataset: { stand: "" } });
  const element = el(
    "div",
    { class: "lone" },
    el(
      "div",
      { class: "found-head" },
      sender,
      el("h1", { class: "t-label", tabindex: "-1" }, t`From the desk for your hospital`),
      back,
    ),
    place,
  );

  /**
   * The figure is the largest thing on the screen, as in the answer for people like the visitor. All words come
   * together, with what is usual there, so that it never stands alone.
   */
  function large(own) {
    const result = own.figure ? headline("lone-title", "h2") : null,
      words = result?.element ?? el("h2", { class: "t-say" }),
      besides = el("div", { class: "besides" });
    ownWords(page, own, { isApart: true }).then(({ said, usual, chance, facts }) => {
      const more = [said.before, said.blurred].filter((one) => String(one ?? ""));
      if (result) result.write({ share: own.figure.of100, of: said.among, what: said.what, more });
      else fill(words, said.sentence);
      if (usual) usual.className = "range";
      fill(besides, usual, el("p", { class: usual ? "chance" : null }, chance), el("p", { class: "facts" }, facts));
    });
    return el("article", { class: "card rule own-figure" }, words, besides);
  }

  return {
    element,
    /** `world` is the scene of the crowd whose colours it has. */
    show(own, world) {
      fill(sender, taker({ who: CLERKS.hospital, colours: SCENES[world], desk: SCENES[world].accent }));
      fill(place, large(own));
      if (!own.figure) return page.stage.stand(null);
      place.firstChild.append(stand);
      page.stage.stand(stand);
      page.stage.show({ counted: Math.round(own.figure.of100) });
    },
  };
}
