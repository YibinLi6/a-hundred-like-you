// The two desks know good questions for the appointment, too. As long as nobody has asked them about these goals, that
// waits below the visitor's own questions, on the screen only.

import { el, fill } from "../../ui/dom.js";
import { FLOOR } from "../../ui/handover.js";
import { t } from "../../ui/translate.js";
import { nameOf } from "./asking.js";
import { letters } from "./letters.js";

/** Returns { draw }, which puts their letters below the questions on the `paper`. `section` is the scene that it is in. */
export function askTheDesks(page, { section, paper }) {
  const { visit, voice } = page;
  const theirs = el("h2", { tabindex: "-1" }),
    whose = el("p");
  const letter = letters({
    agents: voice.agents,
    ask: voice.askHere,
    onAsk: () => theirs.focus({ preventScroll: true }),
    onAnswer: takeIn,
  });
  const desks = el("section", { class: "other-sites floor" }, theirs, whose, letter.element);

  function draw() {
    if (!letter.isAsking) {
      const goals = page.goals.map(({ question }) => question);
      const open = ["evidence", "recovery"].map((desk) => voice.agents.letterTo(desk, goals)).filter(Boolean);
      if (open.length === 0) return;
      const isOne = open.length === 1;
      fill(
        theirs,
        isOne
          ? t`${nameOf(open[0].site)} may know more questions worth asking.`
          : t`Two other websites may know more questions worth asking.`,
      );
      fill(
        whose,
        isOne
          ? t`It's one of our own websites. The questions it sends will be added here.`
          : t`Both are ours. The questions they send will be added here.`,
      );
      letter.draw(open, FLOOR);
    }
    paper.querySelector(".asks").after(desks);
  }

  /** They have answered, or nobody will. Where their letters were stand the questions now. */
  function takeIn() {
    if (section.hidden) return;
    visit.draftSheet();
    if (desks.isConnected) return;
    const title = paper.querySelector(".asks h2");
    title.tabIndex = -1;
    title.focus();
  }

  return { draw };
}
