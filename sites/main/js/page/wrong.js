// "What went well, what went wrong": both sides next to each other, because one alone misleads. It is
// about everyone with the new joint, not about people like the visitor, and it says so.

import { NEW_JOINT } from "../../count/sentences.js";
import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { facts, forEveryone } from "./facts.js";
import { colours, hundred, line } from "./figures.js";
import { forWhom, smooth, wentWrong } from "./wording.js";

/** How tall people are in the lines, and how far from one to the next, in pixels. */
const SIZE = 56,
  PITCH = 16;

export function wrong(page) {
  const { visit } = page;
  const whom = el("p", { class: "t-lead" });
  const well = el("div", { class: "well", style: colours("cheer") });
  const ill = el("div", { class: "ill", style: colours("hands") });
  const crowd = el("div", { class: "crowd" }); // the hundred, as large as there is room
  const risk = el("p", { class: "t-head" });
  const element = el(
    "section",
    { class: "part", id: "wrong", hidden: true },
    el("h2", { class: "t-title", tabindex: "-1" }, t`What went well, what went wrong`),
    whom,
    el("div", { class: "both" }, well, ill),
    el(
      "p",
      { class: "t-lead" },
      t`People said this themselves, about six months after the operation. Those who died or did not answer are not in it.`,
    ),
    risk,
  );
  let shown = null; // the joint, and what stands there about it
  let whose = null; // for whom it was written
  let opened = null; // { id, from }: the line whose answer is on stage, and the answer it was opened from

  /** One thing that went wrong, as a line. A tap opens all there is about it. */
  function row({ id, count }, from) {
    const open = (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      opened = { id, from: page.places.now.question };
      page.places.go({ scene: "answer", question: id, everyone: true });
    };
    return el(
      "li",
      {},
      el("a", { href: `#${id}`, onClick: open }, wentWrong(id)),
      " ",
      line(visit.questions.get(id), { from, count, doing: true, pitch: PITCH, size: SIZE }),
      " ",
      el("b", {}, count),
    );
  }

  /** Whoever comes back from a line finds it where they left it. The page has gone to its top before. */
  function comeBack(id) {
    const link = element.querySelector(`[href="#${id}"]`);
    link.scrollIntoView({ block: "center", behavior: "instant" });
    link.focus({ preventScroll: true });
  }

  function draw() {
    const { joint, better, little, not, wrong: lines } = shown;
    let from = 0; // so that every line has other people
    fill(whom, forWhom(t`This is everyone who had ${NEW_JOINT[joint]}, not only people like you.`, whose));
    fill(
      well,
      el(
        "h3",
        { class: "t-head" },
        joint === "knee"
          ? t`${better} of 100 said their knee was much better than before.`
          : t`${better} of 100 said their hip was much better than before.`,
      ),
      el("p", {}, t`${little} more said a little better. ${not} said the same or worse.`),
      crowd,
    );
    fill(
      ill,
      el("h3", { class: "t-head" }, t`What went wrong for some`),
      el("p", {}, t`Of 100 people. One person can be in more than one line.`),
      el(
        "ul",
        { role: "list", "aria-label": t`Of 100 people` },
        lines.map((one) => {
          from += one.count;
          return row(one, from - one.count);
        }),
      ),
    );
    fill(
      risk,
      whose ? smooth(t`Ask the surgeon for your ${t(whose)}'s own risk.`) : t`Ask your surgeon for your own risk.`,
    );
    element.hidden = false;
    gather();
  }

  function gather() {
    const { clientWidth: width, clientHeight: height } = crowd;
    if (shown && width && height)
      fill(
        crowd,
        hundred(visit.questions.get(`${shown.joint}-better`), {
          counted: shown.better,
          partly: shown.little,
          width,
          height,
        }),
      );
  }
  new ResizeObserver(gather).observe(crowd);

  async function show(joint) {
    if (shown?.joint === joint && whose === page.whose) return;
    shown = { joint, ...forEveryone(await facts(), joint) };
    whose = page.whose;
    draw();
  }
  return {
    element,
    draw({ question }) {
      show(question.joint).catch(() => {}); // without its numbers there is nothing to say
      if (!opened || opened.id === question.id) return;
      if (opened.from === question.id) setTimeout(comeBack, 0, opened.id);
      opened = null;
    },
    /** The way back to the line that led to the answer to this question, or null. */
    wayBack: ({ id }) =>
      opened?.id === id
        ? el("button", { class: "btn", type: "button", onClick: () => history.back() }, t`Go back`)
        : null,
  };
}
