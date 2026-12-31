// "Why 12 and not 30?": the figure on the stage, counted again for other people. Here is what the answer needs of that from
// the beginning: its place right below the hundred, the quiet link to it in the first look, and the group that a tap on
// one of its rows has put on the stage. The rows themselves (compared.js) are fetched while the regions are added up.

import { CLOSE, sayNumber } from "../../count/sentences.js";
import { ofHundred } from "../../kit/lib/answer.js";
import { calm, el, fill, isShown, onResize } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { t } from "../../ui/translate.js";
import { OWN_WAYS } from "./to-figure.js";
import { HER } from "./whose.js";
import { forWhom, fromMe } from "./wording.js";

/** Whether the figure of people like the visitor is another one than everyone's. If their range, as they read it, has everyone's in it, nobody can tell. */
export function isAnother({ answer: { steps, everyone }, step }) {
  const { share, low, high } = steps[step],
    theirs = ofHundred(everyone.share);
  return (
    Math.abs(ofHundred(share) - theirs) > CLOSE && (theirs < Math.floor(low * 100) || theirs > Math.ceil(high * 100))
  );
}

/** Whether the visitor started at the bottom and everyone's figure is higher. Then one reason is certain: nobody started lower, and others did higher. */
function isFromTheBottom(shown) {
  const {
      answer: { steps, everyone },
      step,
    } = shown,
    mine = steps[step];
  return mine?.match.now === "0" && mine.share < everyone.share && isAnother(shown);
}

/** What this part begins with: why, or how it was at each age for whoever has told us nothing about themselves. */
export function firstTitle(page, shown) {
  const {
      answer: { steps, everyone },
      step,
    } = shown,
    mine = steps[step];
  if (!mine) return fromMe(t`What was it at my age?`, page.whose);
  return isAnother(shown)
    ? t`Why ${sayNumber(mine.share)} and not ${sayNumber(everyone.share)}?`
    : t`How was it for others?`;
}

/** The same on the link to it. While other people stand on the stage, two numbers that are not theirs would look like a mistake. */
const linkTitle = (page, shown, staged) =>
  staged && shown.answer.steps[shown.step] && isAnother(shown)
    ? forWhom(t`Why ${sayNumber(shown.answer.steps[shown.step].share)} for you?`, page.whose)
    : firstTitle(page, shown);

/**
 * Rows can come late, or be others all at once, and then everything below them moves. Whoever is there by then, with the
 * Tab key say, keeps their place in the window.
 */
export function keepingPlace(part, write) {
  const { activeElement: at } = document,
    isFurther =
      part.nextElementSibling &&
      at.closest(".part") !== part &&
      Boolean(part.compareDocumentPosition(at) & Node.DOCUMENT_POSITION_FOLLOWING);
  const mark = isFurther ? at : part.getBoundingClientRect().bottom <= 0 ? part.nextElementSibling : null,
    topOf = () => mark?.getBoundingClientRect().top ?? 0,
    top = topOf();
  write();
  if (topOf() !== top) scrollBy({ top: topOf() - top, behavior: "instant" });
}

/** The lines of text in an element, as { top, bottom } in the window. The top fifth of a line is empty, above its tallest letters. */
function linesIn(element) {
  const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT),
    range = new Range(),
    lines = [];
  while (texts.nextNode()) {
    range.selectNodeContents(texts.currentNode);
    for (const { top, bottom, height } of range.getClientRects()) lines.push({ top: top + height / 5, bottom });
  }
  return lines;
}

/** The shortest way for the page, forward or back, on which `edge` cuts none of these lines in two. 0 when there is none. In whole pixels, as a page scrolls. */
function toWholeLine(lines, edge, { forward, back }) {
  const AIR = 8,
    isCut = (by) => lines.some(({ top, bottom }) => top - by < edge && bottom - by + AIR > edge);
  return (
    [0, ...lines.flatMap(({ top, bottom }) => [Math.ceil(bottom + AIR - edge), Math.floor(top - edge)])]
      .sort((one, other) => Math.abs(one) - Math.abs(other))
      .find((by) => by <= forward && by >= -back && !isCut(by)) ?? 0
  );
}

/** After so long at a title without its rows somebody who listens is told that they are on their way, in milliseconds. With the wait in tell() it is a second. */
const SILENT = 700;
const FAILED = t`These figures can't be loaded right now. Check your connection.`;

/** `draw` draws the whole answer anew, and `toPart` goes to one of its parts. */
export function compare(page, { draw, toPart }) {
  const { visit } = page;
  const title = el("h2", { class: "t-title", tabindex: "-1" }),
    body = el("div", { class: "compared" });
  const line = el("button", { class: "unfold", type: "button", onClick: goThere }); // what a phone shows of the rows at first
  const reason = el("p", { class: "reason", hidden: true }, t`Everyone includes people who started out better.`); // a phone says it beside that line
  const element = el("section", { class: "part", id: "compare" }, title, reason, line, body);
  const link = el("button", { class: "words", type: "button", onClick: goThere });
  const atAnyAge = el("button", { class: "words", type: "button", onClick: toAges });
  const opened = new Set(); // the questions whose rows somebody has opened there
  let question = null; // the one that is on the stage
  let staged = null; // the other people who are on the stage: { step, said }
  let rows = null,
    coming = null;
  let agesOf = null; // the question whose ages somebody wanted when they couldn't be loaded
  let led = null; // while the guide leads the visitor through the rows: what ends that

  /**
   * Whether there is anything to compare. Whoever has told nothing about themselves gets the four ages, and the file with
   * those can't leave a region out. So while one is missing they get this part only once the guide has counted by something else.
   */
  function hasRows({ id }) {
    const { answer, step } = visit.shown(id),
      { question: asked, by, match } = visit.comparison?.open ?? {};
    return (
      Boolean(answer.steps[step]) ||
      answer.regions.leftOut.length === 0 ||
      (asked === id && Boolean(match || (by !== "why" && by !== "age")))
    );
  }

  /**
   * On a phone the rows wait behind one line (answer.css), or the whole answer would be ten screens long. They open for
   * whoever goes there, and when the guide has counted again. Then they stay open for this question.
   */
  function fold() {
    if (visit.comparison?.open?.question === question.id) opened.add(question.id);
    element.classList.toggle("folded", !opened.has(question.id));
  }

  function goThere() {
    opened.add(question.id);
    fold();
    toPart("compare");
  }

  /** The same as a tap on "age" below the rows, which may still be on their way. The title says it at once. */
  async function toAges() {
    fill(title, fromMe(t`What was it at my age?`, page.whose));
    goThere();
    await countAges(); // the rows say themselves that they can't be loaded
  }

  /** Returns whether that could be loaded. */
  async function countAges() {
    const { id } = question;
    const comparison = await visit.compared().catch(() => null);
    agesOf = comparison ? null : id;
    if (question.id === id) comparison?.show({ question: id, by: "age" });
    return comparison !== null;
  }

  /**
   * Puts a group of other people on the stage, or takes them off again. What the visitor said about themselves stays as it is.
   * When the guide does that, whoever is about to write to it again keeps the cursor. And if the scene comes just now, they come with it.
   */
  function stage(group, { byGuide = false } = {}) {
    const heading = document.getElementById("answer-title"),
      isAtHeading = document.activeElement === heading;
    staged = group;
    draw({ isBack: byGuide && document.documentElement.classList.contains("turning") });
    scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" });
    if (byGuide && !isAtHeading) return;
    heading.blur(); // or nobody hears that it says something else now
    heading.focus({ preventScroll: true });
  }

  /** Fetches what draws the rows. After a failure the next call tries again. */
  const load = () =>
    (coming ??= Promise.all([import("./compared.js"), visit.compared()]).then(([{ compared }]) =>
      compared(page, { part: element, title, body, stage }),
    ));

  /** The guide has counted again. If it was for somebody it can name, they stand on the stage, and otherwise the page goes to the rows. */
  async function bring() {
    const { figure } = page.voice,
      { id } = question;
    if (!rows) await show();
    if (!element.offsetParent || question.id !== id || !figure.isStill()) return;
    const group = rows?.named(question);
    if (group) stage(group, { byGuide: true });
    else {
      if (staged) stage(null, { byGuide: true });
      await show();
      if (figure.isStill()) lead();
    }
    figure.led();
  }

  async function show() {
    body.setAttribute("aria-busy", "true");
    let isThere = true;
    try {
      rows = await load();
      await rows.draw(question, staged);
    } catch {
      isThere = false;
      coming = rows = null;
      body.removeAttribute("aria-busy");
      keepingPlace(element, () => {
        body.classList.remove("to-come");
        fill(
          body,
          el("p", {}, FAILED, " ", el("button", { class: "words", type: "button", onClick: again }, t`Try again`)),
        );
      });
    }
    if (!isLate || body.hasAttribute("aria-busy")) return;
    isLate = false;
    tell(isThere ? t`The numbers are here now.` : FAILED, isAtTitle);
  }

  // Whoever is there before the rows hears that they are on their way, and then how that ended.
  let isLate = false,
    silence = 0,
    takeBack = () => {};
  const isAtTitle = () => document.activeElement === title;
  title.addEventListener("focus", () => {
    clearTimeout(silence);
    takeBack(); // or two quick choices say it twice
    silence = setTimeout(() => {
      takeBack = tell(t`One moment.`, () => (isLate = isAtTitle() && body.hasAttribute("aria-busy")));
    }, SILENT);
  });

  /** The button is gone then, so the title gets the focus. */
  async function again() {
    title.focus({ preventScroll: true });
    body.setAttribute("aria-busy", "true");
    if (agesOf !== question.id || !(await countAges())) show();
  }

  /**
   * The guide has counted again, and what it says about that stands over the foot of the window and grows. So the page goes
   * to where the title and all rows can be seen above its words. In a low window the last rows count more than the title: the
   * people like the visitor are the last ones. The words behind the rows end with a whole line above the bar, as long as
   * the title stays in sight. Then it goes on as the words grow, and back only from a line that is cut.
   */
  function follow({ isFirst = false } = {}) {
    if (!led || led.signal.aborted) return;
    const bar = guide.getBoundingClientRect(),
      air = parseFloat(getComputedStyle(document.documentElement).fontSize),
      foot = (bar.height ? Math.min(bar.top, innerHeight) : innerHeight) - air;
    const start = element.getBoundingClientRect().top - parseFloat(getComputedStyle(element).scrollMarginTop);
    const end = (body.querySelector(".sets") ?? title).getBoundingClientRect().bottom - foot,
      own = body.querySelector('.set[aria-pressed="true"]');
    const goal = Math.max(start, Math.min(end, own ? own.getBoundingClientRect().top : end)),
      least = Math.ceil(isFirst ? goal : Math.max(0, goal));
    const behind = [...body.querySelectorAll(":scope > .sets ~ *")].filter(isShown),
      room = { forward: title.getBoundingClientRect().top - least - 1, back: least - end };
    const by = least + toWholeLine(behind.flatMap(linesIn), least + foot + air, room);
    if (isFirst || Math.abs(by) > 1) scrollBy({ top: by, behavior: calm() ? "instant" : "smooth" });
  }
  const guide = document.getElementById("guide");
  onResize(guide, follow);

  /** From now on the page follows the guide's words, until the visitor moves on by themselves. */
  function lead() {
    led?.abort();
    const mine = (led = new AbortController());
    for (const own of OWN_WAYS) addEventListener(own, () => mine.abort(), { passive: true, signal: mine.signal });
    follow({ isFirst: true });
  }

  visit.on("change", ({ what, byGuide }) => {
    if (what !== "comparison" || !question || !visit.shown(question.id)) return;
    element.hidden = !hasRows(question);
    fold();
    if (!element.offsetParent) return;
    if (byGuide && page.voice.figure.isStill()) bring();
    else show();
  });

  return {
    element,
    /** The quiet link to this part, or null when there is nothing in it. */
    linkFor: (one) => {
      fill(link, el("span", {}, linkTitle(page, visit.shown(one.id), staged)));
      return hasRows(one) && link;
    },
    /** The quiet link to the four ages, or null when they can't be counted. */
    atAnyAge: (one) => {
      fill(atAnyAge, page.whose === HER ? t`At her age?` : page.whose ? t`At their age?` : t`At your age?`);
      return visit.hasAges(one.id) && atAnyAge;
    },
    /**
     * Fetches the rows in good time, so that they are there when the answer is. The ages come for everybody. Only who has told
     * nothing about themselves, or has hardly anybody like them, sees them at once, and the request would tell that.
     */
    prepare({ id }) {
      visit.count.ages(id).catch(() => {});
      load().catch(() => {
        coming = null;
      });
    },
    draw(all) {
      question = all.question;
      element.hidden = !hasRows(question);
      fold();
      const { answer, step } = visit.shown(question.id),
        facts = Object.keys(answer.steps[step]?.match ?? {}).length;
      reason.hidden = !isFromTheBottom(visit.shown(question.id));
      fill(
        line,
        !facts
          ? t`See it at four ages`
          : facts > 1 && !reason.hidden
            ? t`See what else changes it`
            : forWhom(t`See what each thing about you changes`, page.whose),
      );
      body.style.setProperty("--rows", facts > 1 ? facts + 2 : facts ? 2 : 4.75); // everyone, each fact, and people like the visitor. Or the ages, with two lines more below them
      if (!rows) fill(title, firstTitle(page, visit.shown(question.id)));
      if (!element.hidden) show();
    },
    /** The other people who are on the stage, or null for people like the visitor and everyone. */
    get onStage() {
      return staged;
    },
    /** The way back from them to whom the visitor has chosen on the switch, or nothing. */
    get back() {
      if (!staged) return null;
      const isEveryone = visit.shown(question.id).group === "everyone";
      return el(
        "button",
        { class: "words way-back", type: "button", onClick: () => stage(null) },
        el("span", {}, isEveryone ? t`Back to everyone` : forWhom(t`Back to people like you`, page.whose)),
      );
    },
    leave() {
      staged = null;
      led?.abort();
    },
  };
}
