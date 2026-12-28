// The page for the appointment, for as long as nobody needs it: a title. The rest is in sheet.js. It comes as soon as
// the visitor has a goal, so that it is there when they are.

import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { later } from "./later.js";
import { fromMe } from "./wording.js";

export function appointment(page) {
  const { visit, stage } = page,
    section = document.getElementById("sheet"),
    title = () => fromMe(t`For my appointment`, page.whose);
  const heading = el("h1", { class: "t-title", tabindex: "-1" }),
    words = el("div", { style: { padding: "2rem var(--side)" } }, heading);
  section.append(words);
  const rest = later({
    section,
    words,
    load: () =>
      import("./sheet.js").then(({ sheet, drawAhead }) => {
        drawAhead(page);
        return () => sheet(page);
      }),
  });
  visit.on("change", () => {
    if (visit.goals.length) rest.come().catch(() => {});
  }); // when they get here it is tried again
  return {
    section,
    get title() {
      return title();
    },
    show() {
      if (!rest.isHere) {
        fill(heading, title());
        stage.arrive();
        stage.stand(null);
      }
      rest.show();
    },
  };
}
