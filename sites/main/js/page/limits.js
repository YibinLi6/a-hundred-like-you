// "How sure is this?": the range in words, what the figures can't say, and the wider groups behind the
// number. The wording is the one we use wherever a number is shown (docs/PRODUCT.md).

import { groupOf, PERIOD, sayFigure, sayPeople } from "../../count/sentences.js";
import { calm, el, fill, onResize } from "../../ui/dom.js";
import { t, together } from "../../ui/translate.js";
import { NARROW } from "./narrow.js";
import { facts } from "./facts.js";
import { aboutAge, aboutTrying } from "./notes.js";
import { scale } from "./scale.js";
import { OWN_WAYS } from "./to-figure.js";
import { forWhom } from "./wording.js";

export const FORECAST = t`It is what happened to other people, not a forecast for you.`;
const WHO = t`About one in four who had the operation ${PERIOD} are counted. The others did not answer both times, or could not be matched to their hospital record. Nobody knows how they did.`;
const WHEN = t`It is about six months after the operation. The records say nothing about later.`;

/** `reachable` is how many goals the visitor has that one can reach. Nobody wants to reach what is only a worry, such as another operation. */
const more = ({ id, joint }, reachable) =>
  [
    reachable > 1 && t`Many who reached one of your goals reached the others, too. These figures don't say how many.`,
    t`In a study of 2009/10, younger people, people from poorer areas and people who are not white answered less often.`, // research/who_answers.py names it
    t`Everybody here had the operation. So this can't say what happens if you wait.`,
    joint === "knee"
      ? t`We count operations, so someone with two new knees can be in here twice.`
      : t`We count operations, so someone with two new hips can be in here twice.`,
    together(
      t`It was the first time that joint was replaced.`,
      joint === "knee" && t`The records don't say whether a knee was full or partial.`,
    ),
    id === "knee-kneel" &&
      t`They were asked about kneeling down and getting up again. Nobody asked on what ground or for how long, so it isn't a question about gardening.`,
  ].filter(Boolean);

/** How far the people who are missing could move the figure for everyone. research/who_answers.py works it out for each goal. */
function sayMissing(known, { id }) {
  const worse = known[`${id}-if-worse`]?.value;
  return (
    worse !== undefined &&
    t`People who needed help with the form did worse than others who started out alike. If the missing people did worse by as much, the number for everyone would be ${worse} of 100, not ${known[`${id}-everyone`].value}.`
  );
}

/** For the goals whose figure has gone down each year, and whose range is wider for that. research/ranges.py finds them. */
function sayFalling(known, { id }) {
  const [first, second, third] = ["year-1", "year-2", "year-3"].map((what) => known[`${id}-${what}`]?.value);
  return (
    first !== undefined &&
    t`For everyone it went down a little each year: ${first} of 100, then ${second}, then ${third}. So the range is wider here.`
  );
}

export function limits(page) {
  const range = el("p", { class: "t-head" }),
    line = scale(),
    forecast = el("p", { class: "forecast" });
  const falling = el("p", { hidden: true }),
    missing = el("li", { hidden: true }),
    uncounted = el("li", { tabindex: "-1" });
  const inStudies = el("div", { class: "in-studies", tabindex: "-1", hidden: true });
  const first = el("ul", { class: "points" });
  const rest = el("ul", { class: "points" });
  const groups = el("ul", { class: "groups" });
  const wider = el("div");
  const WIDER = t`The same question for wider groups`;
  const fold = () =>
    fill(
      wider,
      NARROW.matches
        ? el("details", {}, el("summary", { class: "words" }, WIDER), groups)
        : [el("h3", { class: "t-label" }, WIDER), groups],
    );
  NARROW.addEventListener("change", fold);
  fold();
  const element = el(
    "section",
    { class: "part pair", id: "limits" },
    el("div", {}, el("h2", { class: "t-title", tabindex: "-1" }, t`How sure is this?`), range, line.element, forecast),
    el(
      "div",
      {},
      el(
        "p",
        {},
        t`For each question we made the range so wide that it was right for at least 95 of 100 people in both years on which we could try it. We had seen those years by then, so the next one will be the real test. The range can't cover people who did not answer.`,
      ),
      falling,
      inStudies,
      first,
      el("details", {}, el("summary", { class: "words" }, t`More about the limits`), rest),
      wider,
      el(
        "p",
        { class: "t-lead to-check" },
        t`Don't take our word for it. ${el("a", { href: "check/" }, t`Check our work`)}.`,
      ),
    ),
  );

  /** One more tap on a group shows it on the stage. */
  function choose(question, group) {
    page.visit.choose(question.id, group);
    scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" });
    document.getElementById("answer-title").focus({ preventScroll: true });
  }

  function row(question, answer, chosen, group) {
    const step = group === "everyone" ? answer.everyone : answer.steps[group];
    const who =
      group === "everyone"
        ? t`${sayPeople(step)}: everyone who answered`
        : t`${step.people} ${groupOf(question, step)}`;
    return el(
      "li",
      {},
      el(
        "button",
        { type: "button", "aria-pressed": String(group === chosen), onClick: () => choose(question, group) },
        el("span", {}, who),
        " ",
        el("b", {}, sayFigure(step)),
      ),
    );
  }

  /** It is one thing more, so it comes after the answer. Where it can't be loaded, nothing else is missing. */
  let naming = null,
    nameAgain = null;
  function nameIt() {
    nameAgain?.();
    naming ??= import("./in-studies.js")
      .then(async (late) => {
        nameAgain = await late.inStudies(page, inStudies);
      })
      .catch(() => {
        naming = null;
      });
  }

  let drawn = null;
  /** Shows what needs a number of its own as soon as the numbers are there, unless another question is on stage by then. */
  async function showNumbers(question) {
    drawn = question;
    for (const place of [falling, missing]) place.hidden = true;
    const known = await facts();
    if (question !== drawn) return;
    for (const [place, words] of [
      [falling, sayFalling(known, question)],
      [missing, sayMissing(known, question)],
    ]) {
      if (!words) continue;
      fill(place, words);
      place.hidden = false;
    }
  }

  // What comes late pushes down whoever is not counted. So the page goes there once more, until the visitor moves on by themselves.
  let led = null,
    isWatched = false;
  const moveOn = () => {
    led = null;
  };
  for (const own of OWN_WAYS) addEventListener(own, moveOn, { passive: true, capture: true });
  function toThem() {
    const { top: bar } = document.getElementById("guide").getBoundingClientRect(),
      { bottom, height } = uncounted.getBoundingClientRect(),
      start = element.getBoundingClientRect().top - parseFloat(getComputedStyle(element).scrollMarginTop),
      isNear = bottom - start < bar;
    (isNear ? element : uncounted).scrollIntoView({
      behavior: calm() ? "instant" : "smooth",
      block: isNear || height > bar ? "start" : "center", // of very large letters the first ones count
    });
  }

  return {
    element,
    /** To what is said of those who are not counted. Where it can't be seen together with the title, it stands in the middle. */
    toUncounted() {
      if (!isWatched) onResize(element.parentElement, () => led?.());
      isWatched = true;
      led = toThem;
      toThem();
      uncounted.focus({ preventScroll: true });
    },
    draw({ question, answer, chosen, counted: { low, high }, said }) {
      moveOn();
      fill(range, said.range);
      line.show([Math.floor(low * 100), Math.ceil(high * 100)]);
      fill(forecast, forWhom(FORECAST, page.whose));
      showNumbers(question).catch(() => {}); // without them there is nothing to say
      nameIt();
      const about = !aboutTrying(question) && !aboutAge(question) && said.note; // about the figure itself
      const point = (words, place = el("li")) => fill(place, forWhom(words, page.whose));
      fill(first, about && point(about), point(WHO, uncounted), missing, point(WHEN));
      const reachable = page.goals.filter((goal) => page.visit.questions.get(goal.question).kind !== "worry");
      fill(
        rest,
        more(question, reachable.length).map((text) => el("li", {}, text)),
      );
      const narrowest = answer.chosen;
      wider.hidden = narrowest === "everyone";
      if (!wider.hidden)
        fill(
          groups,
          [...Array(narrowest + 1).keys()]
            .reverse()
            .concat("everyone")
            .map((group) => row(question, answer, chosen, group)),
        );
    },
  };
}
