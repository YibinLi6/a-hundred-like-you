// One more page, for the fridge: what to do in the months around the operation. Several websites fill it in
// together, one of them of another team. What it needs is loaded when somebody opens it.

import { el } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { later } from "./later.js";
import { addStyles } from "./styles.js";

export function fridge(page) {
  const { stage } = page;
  const words = el(
    "div",
    { class: "fridge-words" },
    el("h1", { class: "t-title", tabindex: "-1" }, t`And one for the fridge.`),
  );
  const kitchen = el("div", { class: "kitchen", style: { "padding-inline": "var(--side)" } }, words);
  const section = el("section", { class: "scene fridge", id: "fridge", hidden: true }, kitchen);
  document.getElementById("sheet").after(section);
  const rest = later({
    section,
    words,
    load: () =>
      Promise.all([import("./fridge-page.js"), addStyles("css/fridge.css")]).then(
        ([{ fridgePage }]) =>
          () =>
            fridgePage(page, { section, kitchen, words }),
      ),
  });

  return {
    section,
    title: t`For my fridge`,
    show() {
      stage.arrive();
      stage.stand(null);
      rest.show();
    },
    leave: rest.leave,
  };
}
