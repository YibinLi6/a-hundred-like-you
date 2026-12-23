// "How sure is this?": the range in words, what the figures can't say, and the wider groups behind the
// number. The wording is the one we use wherever a number is shown (docs/PRODUCT.md).

import { describeGroup } from "../../count/groups.js";
import { sayFigure, sayPeople } from "../../count/say.js";
import { calm, el, fill, number } from "../../ui/dom.js";
import { NARROW } from "./narrow.js";
import { aboutAge, aboutTrying, sayAge } from "./notes.js";
import { forWhom } from "./wording.js";

const FIRST = [
  "It is what happened to other people, not a forecast for you.",
  "About one in four who had the operation are counted. The others did not answer both times, or could not be matched to their hospital record. Those who did badly may have answered less, or more. We can't tell.",
  "It is about six months after the operation. Many people go on improving after that.",
];

const more = ({ id, joint }, goals) => [
  goals > 1 && "People who could do one of these things could often do the others, too. So the figures don't multiply.",
  "Younger people, people from poorer areas and people who are not white answered less often.",
  "Nobody here was left without surgery, so this can't say what waiting would do.",
  `We count operations, so someone with two new ${joint}s can be in here twice.`,
  `It was the first time that joint was replaced.${joint === "knee" ? " The records don't say whether a knee was full or partial." : ""}`,
  id === "knee-kneel" && "They were asked about kneeling down and getting up again. Nobody asked on what ground or for how long, so it isn't a question about gardening.",
].filter(Boolean);

export function limits(page) {
  const range = el("p", { class: "t-head" });
  const first = el("ul", { class: "ruled" });
  const rest = el("ul", { class: "ruled" });
  const groups = el("ul", { class: "groups" });
  const wider = el("div");
  const WIDER = "The same question for wider groups";
  const fold = () => fill(wider, NARROW.matches ? el("details", {}, el("summary", { class: "words" }, WIDER), groups) : [el("h3", { class: "t-label" }, WIDER), groups]);
  NARROW.addEventListener("change", fold);
  fold();
  const element = el("section", { class: "part pair", id: "limits" },
    el("div", {}, el("h2", { class: "t-title", tabindex: "-1" }, "How sure is this?")),
    el("div", {}, range, el("p", {}, "This is about chance only, not about who answered."), first,
      el("details", {}, el("summary", { class: "words" }, "More about the limits"), rest),
      wider,
      el("p", { class: "t-lead" }, "Don't take our word for it. ", el("a", { href: "check/" }, "Check our work"), ".")));

  /** One more tap on a group shows it on the stage. */
  function choose(question, group) {
    page.visit.choose(question.id, group);
    scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" });
    document.getElementById("answer-title").focus({ preventScroll: true });
  }

  function row(question, answer, chosen, group) {
    const step = group === "everyone" ? answer.everyone : answer.steps[group];
    const who = group === "everyone" ? `${sayPeople(step)}: everyone who answered` : `${number(step.people)} ${describeGroup(question, step)}`;
    return el("li", {}, el("button", { type: "button", "aria-pressed": String(group === chosen), onClick: () => choose(question, group) }, el("span", {}, who), " ", el("b", {}, sayFigure(step))));
  }

  return {
    element,
    draw({ question, answer, chosen, counted, said }) {
      fill(range, said.range);
      const about = !aboutTrying(question) && !aboutAge(question) && said.note; // about the figure itself
      fill(first, [about, ...FIRST, sayAge(question, counted.match)].filter(Boolean).map((text) => el("li", {}, forWhom(text, page.whose))));
      fill(rest, more(question, page.goals.length).map((text) => el("li", {}, text)));
      const narrowest = answer.chosen;
      wider.hidden = narrowest === "everyone";
      if (!wider.hidden) fill(groups, [...Array(narrowest + 1).keys()].reverse().concat("everyone").map((group) => row(question, answer, chosen, group)));
    },
  };
}
