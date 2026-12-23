// "How sure is this?": the range in words, and what the figures can't say. The wording is the one
// we use wherever a number is shown (docs/PRODUCT.md).

import { el, fill } from "../../ui/dom.js";

const FIRST = [
  "It is what happened to other people, not a forecast for you.",
  "Only people who answered both times are counted. Those who did badly may have answered less, or more. We can't tell.",
  "It is about six months after the operation. Many people go on improving after that.",
];

const more = ({ id, joint }, goals) => [
  goals > 1 && "People who could do one of these things could often do the others, too. So the figures don't multiply.",
  "About three in ten of those operated on in 2022/23 are counted here, and two in ten in 2023/24. The others did not answer both times, or could not be matched to their hospital record.",
  "Younger people, people from poorer areas and people who are not white answered less often.",
  "Nobody here was left without surgery, so this can't say what waiting would do.",
  `Each operation counts once, so someone with two new ${joint}s can be in here twice.`,
  `It was the first time that joint was replaced.${joint === "knee" ? " The records don't say whether a knee was full or partial." : ""}`,
  id === "knee-kneel" && "They were asked about kneeling down and getting up again. Nobody asked on what ground or for how long, so it isn't a question about gardening.",
].filter(Boolean);

export function limits(page) {
  const range = el("p", { class: "t-head" });
  const first = el("ul", { class: "ruled" });
  const rest = el("ul", { class: "ruled" });
  const element = el("section", { class: "part pair", id: "limits" },
    el("div", {}, el("h2", { class: "t-title", tabindex: "-1" }, "How sure is this?")),
    el("div", {}, range, first,
      el("details", {}, el("summary", { class: "words" }, "More about the limits"), rest),
      el("p", { class: "t-lead" }, "Don't take our word for it. ", el("a", { href: "check/" }, "Check our work"), ".")));
  return {
    element,
    draw({ question, said }) {
      fill(range, said.range);
      fill(first, [said.note, ...FIRST].filter(Boolean).map((text) => el("li", {}, text)));
      fill(rest, more(question, page.goals.length).map((text) => el("li", {}, text)));
    },
  };
}
