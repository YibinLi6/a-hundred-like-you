// "How sure is this?": the range in words, what the figures can't say, and the wider groups behind the
// number. The wording is the one we use wherever a number is shown (docs/PRODUCT.md).

import { groupOf, sayFigure, sayPeople } from "../../count/sentences.js";
import { calm, el, fill } from "../../ui/dom.js";
import { t, together } from "../../ui/translate.js";
import { ages } from "./ages.js";
import { NARROW } from "./narrow.js";
import { facts } from "./facts.js";
import { aboutAge, aboutTrying } from "./notes.js";
import { forWhom } from "./wording.js";

const FORECAST = t`It is what happened to other people, not a forecast for you.`;
const WHO = t`About one in four who had the operation are counted. The others did not answer both times, or could not be matched to their hospital record. Nobody knows how they did.`;
const WHEN = t`It is about six months after the operation. The records say nothing about later.`;

const more = ({ id, joint }, goals) => [
  goals > 1 && t`People who could do one of these things could often do the others, too. So the figures don't multiply.`,
  t`In a study of 2009/10, younger people, people from poorer areas and people who are not white answered less often.`, // research/who_answers.py names it
  t`Nobody here was left without surgery, so this can't say what waiting would do.`,
  joint === "knee" ? t`We count operations, so someone with two new knees can be in here twice.` : t`We count operations, so someone with two new hips can be in here twice.`,
  together(t`It was the first time that joint was replaced.`, joint === "knee" && t`The records don't say whether a knee was full or partial.`),
  id === "knee-kneel" && t`They were asked about kneeling down and getting up again. Nobody asked on what ground or for how long, so it isn't a question about gardening.`,
].filter(Boolean);

/** How far the people who are missing could move the figure for everyone. research/who_answers.py works it out for each goal. */
function sayMissing(known, { id }) {
  const worse = known[`${id}-if-worse`]?.value;
  return worse !== undefined && t`People who needed help with the form did worse than others who started out alike. If the missing people had done that much worse, it would be ${worse} of 100 for everyone, and not ${known[`${id}-everyone`].value}.`;
}

/** For the goals whose figure has gone down each year. There the range held less often. research/ranges.py finds them. */
function sayFalling(known, { id }) {
  const [first, second, third, held] = ["year-1", "year-2", "year-3", "range-held"].map((what) => known[`${id}-${what}`]?.value);
  return held && t`This has gone down a little each year. Of everyone it was ${first} of 100, then ${second}, then ${third}. So here the range held for only ${held} of 100 people.`;
}

export function limits(page) {
  const range = el("p", { class: "t-head" });
  const falling = el("p", { hidden: true }), missing = el("li", { hidden: true });
  const first = el("ul", { class: "ruled" });
  const atEachAge = ages(page);
  const rest = el("ul", { class: "ruled" });
  const groups = el("ul", { class: "groups" });
  const wider = el("div");
  const WIDER = t`The same question for wider groups`;
  const fold = () => fill(wider, NARROW.matches ? el("details", {}, el("summary", { class: "words" }, WIDER), groups) : [el("h3", { class: "t-label" }, WIDER), groups]);
  NARROW.addEventListener("change", fold);
  fold();
  const element = el("section", { class: "part pair", id: "limits" },
    el("div", {}, el("h2", { class: "t-title", tabindex: "-1" }, t`How sure is this?`)),
    el("div", {}, range,
      el("p", {}, t`We tried such ranges on a later year, and they held for 96 of 100 people. They can't say anything about people who did not answer.`), falling, first,
      atEachAge.element,
      el("details", {}, el("summary", { class: "words" }, t`More about the limits`), rest),
      wider,
      el("p", { class: "t-lead" }, t`Don't take our word for it. ${el("a", { href: "check/" }, t`Check our work`)}.`)));

  /** One more tap on a group shows it on the stage. */
  function choose(question, group) {
    page.visit.choose(question.id, group);
    scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" });
    document.getElementById("answer-title").focus({ preventScroll: true });
  }

  function row(question, answer, chosen, group) {
    const step = group === "everyone" ? answer.everyone : answer.steps[group];
    const who = group === "everyone" ? t`${sayPeople(step)}: everyone who answered` : t`${step.people} ${groupOf(question, step)}`;
    return el("li", {}, el("button", { type: "button", "aria-pressed": String(group === chosen), onClick: () => choose(question, group) }, el("span", {}, who), " ", el("b", {}, sayFigure(step))));
  }

  let drawn = null;
  /** Shows what needs a number of its own as soon as the numbers are there, unless another question is on stage by then. */
  async function showNumbers(question) {
    drawn = question;
    for (const place of [falling, missing]) place.hidden = true;
    const known = await facts();
    if (question !== drawn) return;
    for (const [place, words] of [[falling, sayFalling(known, question)], [missing, sayMissing(known, question)]]) {
      if (!words) continue;
      fill(place, words);
      place.hidden = false;
    }
  }

  return {
    element,
    draw({ question, answer, chosen, counted, said }) {
      fill(range, said.range);
      showNumbers(question).catch(() => {}); // without them there is nothing to say
      const about = !aboutTrying(question) && !aboutAge(question) && said.note; // about the figure itself
      fill(first, [about, FORECAST, WHO, missing, WHEN].filter(Boolean).map((line) => (line === missing ? missing : el("li", {}, forWhom(line, page.whose)))));
      atEachAge.draw({ question, counted });
      fill(rest, more(question, page.goals.length).map((text) => el("li", {}, text)));
      const narrowest = answer.chosen;
      wider.hidden = narrowest === "everyone";
      if (!wider.hidden) fill(groups, [...Array(narrowest + 1).keys()].reverse().concat("everyone").map((group) => row(question, answer, chosen, group)));
    },
  };
}
