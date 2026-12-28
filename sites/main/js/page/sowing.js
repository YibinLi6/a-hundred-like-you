// One more thing next to the advice on kneeling: what can be sown once the knee may kneel again. The visitor
// chooses the month of the operation. The card beside it says how long people wait before they try kneeling.
// What can be sown then is on the list of Sow Clock, a website of another team. One tap asks for it (sow-clock.js),
// with an AI and without one, and the plants stand in a bed below. For the months that the list knows nothing
// about, the page says so and asks nobody.

import { Reading } from "../../agents/urgent/reading.js";
import { calm, el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { capital, t, together } from "../../ui/translate.js";
import { operationMonth } from "../errands.js";
import { learnLife } from "../life.js";
import { kneelingFrom } from "../months.js";
import { isBeforeFrost, NAME, PLANTS, sownIn } from "../sow-clock.js";
import { NARROW } from "./narrow.js";
import { isInTime, NAMES, nameOf, sayDays, sayReady, sowingQuestion, sumOf } from "./sowing-words.js";
import { addStyles } from "./styles.js";
import { forWhom } from "./wording.js";

/** March, until we know better: three months after it there is a lot to sow. */
const EXAMPLE = 3;

/** Of these the picture shows what grows in the soil. */
const ROOTS = new Set(["carrot", "radish"]);

/** Whether a text is about a garden, by the words that Sow Clock's entry in neighbours.json has for it. */
export const isAboutGarden = (text, { itsWords }) =>
  Object.values(itsWords).some((garden) => new Reading([text], { garden }).mentions("garden"));

export function sowing(page) {
  const { visit, sowClock } = page;
  const element = el("article", { class: "rule sowing", hidden: true });
  const rest = el("div", { class: "then", tabindex: "-1" }); // whatever goes with the chosen month
  const bed = el("section", { class: "bed", hidden: true });
  let goal = null;
  let clock = null; // Sow Clock, as neighbours.json tells of it
  let advice = null; // the card on kneeling
  let told = EXAMPLE,
    chosen = null; // the month in what they wrote, and the one they chose here
  let isOpen = false; // in a single column it is folded up like the cards around it
  addStyles("css/sowing.css").catch(() => {}); // without them it can still be read

  /** People kneel to pray, too. What they wrote decides whether this is about a garden. */
  function isInGarden(clock) {
    const inTheirWords = visit.goals.some(({ question, quote }) => question === goal && quote);
    return !inTheirWords || isAboutGarden(visit.text, clock);
  }

  const link = () => el("a", { href: clock.page, target: "_blank", rel: "noopener noreferrer" }, NAME);
  const month = () => chosen ?? told,
    then = () => kneelingFrom(advice, month());
  const when = () =>
    t`After an operation in ${nameOf(month())}, people can try kneeling in ${nameOf(then())} at the earliest.`;
  const THEIRS = t`It is a website of another team in this challenge. We don't run it and haven't checked it.`;

  async function ask() {
    const now = then(),
      asking = sowClock.ask();
    rest.focus({ preventScroll: true }); // the button is gone
    tell(t`Asking Sow Clock.`, () => sowClock.isAsked);
    await asking;
    if (now !== then()) return; // they have chosen another month meanwhile
    if (bed.hidden) return tell(rest.lastChild.textContent, () => bed.hidden);
    bed.firstChild.focus({ preventScroll: true });
    bed.scrollIntoView({ block: "nearest", behavior: calm() ? "instant" : "smooth" });
  }
  const button = (words) => el("button", { class: "btn", type: "button", onClick: ask }, words);

  function draw() {
    const { plants, isAsked, isSilent } = sowClock,
      now = then(),
      found = plants ? sownIn(plants, now) : [];
    const hasNothing = !isInTime(advice, month()) || (plants && found.length === 0);
    fill(
      rest,
      el("p", {}, when()),
      hasNothing
        ? el(
            "p",
            {},
            together(
              t`${link()} has nothing on its list for ${nameOf(now)}. The list is about what goes in around the last spring frost.`,
              THEIRS,
            ),
          )
        : isAsked
          ? el("p", { class: "asking" }, t`Asking Sow Clock.`)
          : !plants && [
              isSilent &&
                el("p", { class: "silent" }, t`${link()} didn't answer just now. Its page may open all the same.`),
              button(isSilent ? t`Ask once more` : t`Ask Sow Clock`),
              !isSilent &&
                el(
                  "p",
                  {},
                  together(
                    t`${link()} has a list of what can be sown when.`,
                    THEIRS,
                    t`Nothing about you goes there, only the request for its list.`,
                  ),
                ),
            ],
    );
    bed.hidden = element.hidden || found.length === 0 || (NARROW.matches && !isOpen);
    if (!bed.hidden) drawBed(found, now);
  }

  /** What stands in the bed: a picture of each plant, and in the soil below it what it is called and when it is ready. */
  function drawBed(found, now) {
    const isLikeThis = bed.dataset.of === `${now}`;
    bed.dataset.of = `${now}`;
    if (isLikeThis && bed.firstChild) return; // nothing grows twice
    bed.classList.toggle(
      "deep",
      found.some(({ id }) => ROOTS.has(id)),
    );
    fill(
      bed,
      el(
        "h3",
        { class: "t-sub", tabindex: "-1" },
        isBeforeFrost(now)
          ? t`To sow in ${nameOf(now)}, before the last frost`
          : t`To sow in ${nameOf(now)}, after the last frost`,
      ),
      el(
        "p",
        {},
        t`This is from the list of ${link()}, another team's website, with the days until the first harvest. The quickest comes first.`,
      ),
      el(
        "ul",
        {},
        found.map(({ id, days, ready }, i) =>
          el(
            "li",
            { style: { "--turn": i } },
            el("img", { src: `plants/${id}.svg`, alt: "", width: 120, height: 160 }),
            el(
              "div",
              {},
              el("b", { class: "t-label" }, capital(PLANTS[id])),
              el("span", {}, sayDays(days)),
              el("span", {}, sayReady(ready)),
            ),
          ),
        ),
      ),
      el("p", { class: "sum" }, sumOf(found, now)),
    );
  }

  /** The question with the months in it. */
  function form() {
    const months = el(
      "select",
      {
        "aria-label": t`Month of the operation`,
        onChange: () => {
          const now = (chosen = Number(months.value));
          draw();
          tell(bed.hidden ? when() : together(when(), bed.firstChild.textContent), () => chosen === now);
        },
      },
      NAMES.map((name, i) => el("option", { value: i + 1, selected: i + 1 === month() }, name)),
    );
    const [planned, question] = sowingQuestion(months, page.whose);
    return el(
      "div",
      {},
      el("p", { class: "t-label" }, planned),
      el(NARROW.matches ? "p" : "h3", { class: "t-label" }, question),
      rest,
    );
  }

  function show() {
    element.hidden = !clock || !advice;
    bed.hidden = true;
    if (element.hidden) return;
    element.classList.toggle("folds", NARROW.matches);
    fill(
      element,
      el("p", { class: "when" }, t`And then`),
      NARROW.matches
        ? el(
            "details",
            {
              open: isOpen,
              onToggle: (event) => {
                isOpen = event.target.open;
                draw();
              },
            },
            el("summary", {}, el("h3", { class: "t-label" }, forWhom(t`What could you sow then?`, page.whose))),
            form(),
          )
        : form(),
    );
    draw();
  }

  sowClock.onChange(() => {
    if (!element.hidden) draw();
  });
  NARROW.addEventListener("change", show);
  return {
    /** The plants, for below the cards. It is hidden until the list is here. */
    bed,
    /** Stands beside these cards of the recovery desk. Where none of them says when, it is hidden. */
    beside(cards) {
      advice = cards.find((card) => kneelingFrom(card, EXAMPLE) !== null) ?? null;
      show();
      return element;
    },
    async draw({ question }) {
      goal = question.id;
      const [all] = await Promise.all([
        page.partners().then(
          (partners) => partners.neighbours(),
          () => [],
        ),
        learnLife(visit.finder, visit.text),
      ]);
      if (goal !== question.id) return; // they are at another goal by now
      clock = all.find((one) => one.name === NAME && one.goals.includes(goal) && isInGarden(one)) ?? null;
      told = operationMonth(visit, { neighbours: all }) ?? EXAMPLE;
      show();
    },
  };
}
