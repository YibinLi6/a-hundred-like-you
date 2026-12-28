// One hospital's figure, when nothing else came back with it. It is one of a hundred, too, so it has the stage
// and the hundred show it. What would be usual there stands beside it.

import { CLERKS, taker } from "../../ui/handover.js";
import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { SCENES } from "./figures.js";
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

  /** The words come together, with what is usual there, so that the figure never stands alone. */
  function large(own) {
    const counted = el("div"),
      compared = el("div");
    ownWords(page, own).then(({ sentence, usual, chance, facts }) => {
      fill(counted, el("h2", { class: "t-say" }, sentence), el("p", { class: "facts" }, facts));
      fill(
        compared,
        usual && el("div", { class: "beside", "aria-hidden": "true" }, usual),
        chance && el("p", { class: usual ? "chance" : null }, chance),
      );
    });
    return el("article", { class: "card rule own-figure" }, counted, compared);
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
