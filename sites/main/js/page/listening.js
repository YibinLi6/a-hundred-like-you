// While an AI reads: the visitor's own words are the poster now, and the crowd listens.

import { el, fill } from "../../ui/dom.js";

const LOOKS = [[70, "t-poster"], [150, "t-title"], [260, "t-say"], [Infinity, "t-head"]];

export function listening(page) {
  const section = document.getElementById("listening");
  const title = el("h1", { id: "listening-title", tabindex: "-1", dir: "auto" });
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  fill(section, el("div", { class: "first" }, title, stand));
  return {
    section,
    title: "Listening",
    show() {
      const words = page.hearing;
      title.className = LOOKS.find(([most]) => words.length <= most)[1];
      fill(title, el("q", {}, words));
      page.stage.arrive();
      page.stage.stand(stand);
    },
  };
}
