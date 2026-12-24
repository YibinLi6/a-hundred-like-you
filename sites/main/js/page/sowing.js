// A question that no website answers alone: what somebody could sow once a new knee may kneel again. Our
// recovery desk knows when that is, and Sow Clock, a website of another team, what can be sown then. The
// visitor chooses the month of the operation, and the guide gets the sentence as if they had typed it.
//
// Nothing of Sow Clock's is loaded before they say yes. Without an AI nobody can ask it for them, so a link
// to it stands here instead.

import { Reading } from "../../agents/urgent/reading.js";
import { el, fill } from "../../ui/dom.js";
import { moment, t, together } from "../../ui/translate.js";
import { monthAfter } from "../months.js";
import { NARROW } from "./narrow.js";
import { forWhom, fromMe } from "./wording.js";

/** The month that stands there first is so many months away. */
const SOON = 2;

const NAMES = Array.from({ length: 12 }, (_, i) => moment(new Date(Date.UTC(2026, i, 15)), { month: "long", timeZone: "UTC" }));

/** What the guide is asked, with a name of a month or the list of them in it. `whose` is as in whose.js. */
export const sowingQuestion = (month, whose = null) => [
  fromMe(t`My operation is in ${month}.`, whose),
  whose ? t`What could my ${whose} sow once kneeling is allowed again?` : t`What could I sow once I may kneel again?`,
];

/** Stands next to the advice on kneeling. Where it doesn't fit the goal it is hidden. */
export function sowing(page) {
  const { visit, voice } = page, { agents } = voice;
  const element = el("article", { class: "rule sowing", hidden: true });
  let goal = null;
  let clock = null; // Sow Clock, as neighbours.json tells of it
  let month = monthAfter(new Date().getMonth() + 1, SOON);
  let isOpen = false; // in a single column it is folded up like the cards around it

  /** People kneel to pray, too. What they wrote decides whether this is about a garden. */
  function isInGarden({ itsWords }) {
    const inTheirWords = visit.goals.some(({ question, quote }) => question === goal && quote);
    return !inTheirWords || Object.values(itsWords).some((garden) => new Reading([visit.text], { garden }).mentions("garden"));
  }

  const link = () => el("a", { href: clock.page, target: "_blank", rel: "noopener noreferrer" }, clock.name);

  function toAsk() {
    const months = el("select", { "aria-label": t`Month of the operation`, onChange: () => { month = Number(months.value); } },
      NAMES.map((name, i) => el("option", { value: i + 1, selected: i + 1 === month }, name)));
    const send = (event) => {
      event.preventDefault();
      page.say(String(together(...sowingQuestion(NAMES[month - 1], page.whose))));
    };
    return el("form", { onSubmit: send },
      sowingQuestion(months, page.whose).map((one) => el("p", { class: "t-label" }, one)),
      el("button", { class: "btn", type: "submit" }, t`Ask the guide`),
      el("p", {}, t`It asks the recovery desk first, and then ${link()}, a website of another team in this challenge.`));
  }

  const toRead = () => el("p", {}, t`${link()} says what can be sown around the last spring frost, and how many days it takes until the first harvest. It is a website of another team in this challenge. We don't run it and haven't checked it.`);

  function show() {
    element.hidden = !clock;
    if (!clock) return;
    const isToAsk = agents.mode !== "none", more = isToAsk ? toAsk() : toRead();
    const title = el("h3", { class: "t-label" }, forWhom(t`What could you sow then?`, page.whose));
    element.classList.toggle("folds", NARROW.matches);
    fill(element, el("p", { class: "when" }, t`And then`), NARROW.matches
      ? el("details", { open: isOpen, onToggle: (event) => { isOpen = event.target.open; } }, el("summary", {}, title), more)
      : [!isToAsk && title, more]); // the question is a title by itself
  }

  async function draw({ question }) {
    goal = question.id;
    const [all] = await Promise.all([page.partners().then((partners) => partners.neighbours(), () => []), voice.ready]);
    if (goal !== question.id) return; // they are at another goal by now
    clock = all.find((one) => one.name === "Sow Clock" && one.goals.includes(goal) && isInGarden(one)) ?? null;
    show();
  }

  agents.on("change", ({ mode }) => { if (mode) show(); });
  NARROW.addEventListener("change", show);
  return { element, draw };
}
