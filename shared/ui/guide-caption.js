// What the guide says, at the foot of a page like a subtitle, and what stands around it: whom to call, the words that it
// answers, who is at work, the buttons that help on, and the page's own way on. guide.js has the rest of the bar.

import { callsForHelp } from "../agents/help.js";
import { cutAt, endsSentence } from "./cut.js";
import { el, fill } from "./dom.js";
import { tell } from "./ears.js";
import { inTheirLanguage, inWords, nodesOf, spokenOf, whyOf } from "./parts.js";
import { langOf, SPACE, t } from "./translate.js";

/** After so many milliseconds somebody who waits hears what for, and later that it takes a while. */
const SOON = 200,
  SLOW = 9000;

/**
 * Leaves out of a caption what has no room in it, at the end of a sentence where one is near. The rest is one tap away.
 *
 * :param extra: a button that may go first, or null
 * :param say: the word on the button for the rest, and openAll what it does
 */
function cut({ element, spoken, line, wrote, shown, extra, say, openAll }) {
  const style = getComputedStyle(line),
    most = parseFloat(style.lineHeight) * (Number(style.getPropertyValue("--caption-lines")) || 2) + 2;
  const isShared = spoken.offsetHeight > 0; // otherwise each part has a place of its own in the caption (ui.css)
  const high = () => (isShared ? spoken.offsetHeight - (line.offsetTop - spoken.offsetTop) : line.offsetHeight);
  if (high() <= most) return;
  if (extra && isShared) {
    extra.hidden = true;
    if (high() <= most) return;
  }
  const pieces = inWords(shown);
  const rest = el("button", { type: "button", onClick: openAll }, say.more);
  let fits = 0,
    tooMany = pieces.length;
  while (tooMany - fits > 1) {
    const some = Math.floor((fits + tooMany) / 2);
    fill(line, pieces.slice(0, some), "… ", rest);
    if (high() <= most) fits = some;
    else tooMany = some;
  }
  const put = (count) => fill(line, count < pieces.length ? [pieces.slice(0, count), rest] : shown);
  const words = pieces.map((piece) => piece.textContent ?? piece),
    longest = () =>
      cutAt(words, fits, (count) => {
        put(count);
        return element.offsetHeight <= document.documentElement.clientHeight / 3;
      });
  let end = longest();
  if (end < pieces.length && !wrote.hidden) {
    // the visitor knows their own words, so these give way before a sentence of the guide does
    wrote.hidden = true;
    const without = longest();
    if (without > end) end = without;
    else wrote.hidden = false;
  }
  if (end === pieces.length || endsSentence(words[end - 1])) return put(end);
  const kept = pieces.slice(0, end);
  const last = kept.at(-1),
    bare = (text) => text.replace(/[\s.,;:(，、；：（]+$/, "");
  if (last && !last.nodeType) kept.splice(-1, 1, last.changed?.(bare) ?? bare(last)); // words in another language are a sentence of their own
  fill(line, kept, "… ", rest);
}

/**
 * :param element: the bar
 * :param say: the words of the guide, as in guide.js
 * :param card: (ref) => what a reference stands for, as in guide.js
 * :param openAll: opens the list of everything said so far
 */
export function guideCaption(element, { say, card, openAll }) {
  const along = el("span", { class: "along" }); // runs along the edge for a moment whenever somebody starts on something
  const wrote = el("p", { class: "wrote", hidden: true }); // the words that all this answers, in one line
  const before = el("div", { class: "more-ways ways-first" });
  const doing = el("p", { class: "doing", hidden: true });
  const line = el("p", { class: "sub", dir: "auto", hidden: true });
  const why = el("p", { class: "why", hidden: true });
  const more = el("div", { class: "more-ways" });
  const all = el("button", { class: "words", type: "button", onClick: openAll }, say.all);
  const hide = el(
    "button",
    {
      class: "words",
      type: "button",
      onClick: () => {
        hush();
        call();
      },
    },
    say.hide,
  );
  const spoken = el("div", {}, wrote, before, doing, line, why, more);
  const calls = el("div", { class: "to-call", hidden: true });
  const caption = el(
    "div",
    { class: "caption", hidden: true },
    spoken,
    el("div", { class: "caption-ways" }, all, hide),
  );
  const step = el("div", { class: "guide-step", hidden: true });

  let slow = 0;
  /** While a question to the visitor is open, it is not us they are waiting for. */
  const isAsking = () => Boolean(document.querySelector("dialog[open]"));
  const isWaitedFor = () => !doing.hidden && !isAsking();

  // The button with the focus is about to go. The bar takes the focus, not the message box, because
  // on a phone that would bring up the keyboard.
  function keepFocus(...going) {
    if (going.some((part) => part.contains(document.activeElement))) element.focus({ preventScroll: true });
  }

  function working(text) {
    clearTimeout(slow);
    keepFocus(before, line, more);
    caption.hidden = false;
    caption.classList.remove("in-full");
    putStep();
    line.hidden = why.hidden = true;
    fill(before);
    fill(more);
    doing.hidden = false;
    fill(doing, text, !/[.?!。？]$/.test(text) && t`.`);
    element.prepend(along);
    waitLong();
  }

  function waitLong() {
    slow = setTimeout(() => {
      if (isAsking()) return waitLong();
      doing.append(el("span", {}, SPACE, say.slow));
      tell(say.slow, isWaitedFor);
    }, SLOW);
  }

  /**
   * Shows guarded parts as the caption. `ways` are the buttons that belong to it, and `first` those
   * that have to be seen before a word is read. A `whole` caption is not cut.
   */
  function show(parts, { first = [], ways = [], whole = false } = {}) {
    clearTimeout(slow);
    keepFocus(before, line, more);
    along.remove();
    caption.hidden = false;
    doing.hidden = true;
    line.hidden = false;
    fill(before, first);
    isWhole = whole;
    fill(more, ways);
    setWords(parts);
    caption.scrollTop = 0; // a browser remembers how far down somebody was in the words before
  }

  function setWords(parts) {
    said = parts;
    shown = nodesOf(inTheirLanguage(parts), { card, isScribbled: true });
    fill(why, whyOf(parts));
    fit();
  }

  /** Puts other parts in the place of these, and leaves the buttons beside them as they are. If these are gone nothing happens. */
  function reword(parts, others) {
    if (said !== parts || line.hidden || caption.hidden) return;
    keepFocus(line);
    if (others.length) setWords(others);
    else hush();
  }

  // A caption never covers more of the page than a few lines (--caption-lines), or a third of the window where
  // that keeps a sentence whole. What does not fit is one tap away. But where somebody is told to call for help,
  // every number stands there at once: on a button above, or the words are not cut.
  let said = [],
    shown = [],
    isWhole = false; // the parts that stand there, and what they look like

  function fit() {
    fill(line, shown);
    const help = callsForHelp(line.textContent),
      hasNumbers = Boolean(before.firstChild);
    caption.classList.toggle("in-full", isWhole || help);
    wrote.hidden = help || !wrote.firstChild; // nothing takes room from that, and nobody has to read once more what is wrong
    putStep();
    // On a phone only what brings somebody on is a button. An outlined way is one that the page has at its top as well. It
    // is words behind the sentence there, and shares its lines. The one below numbers to call is there only.
    const extra = hasNumbers ? null : more.querySelector(".line");
    caption.classList.toggle("in-words", !step.hidden || Boolean(extra && more.childElementCount === 1));
    if (extra) extra.hidden = false;
    why.hidden = true; // it has lines of its own
    if (!isWhole && (hasNumbers || !help)) cut({ element, spoken, line, wrote, shown, extra, say, openAll });
    why.hidden = !why.textContent;
  }

  /** The page's own way on. Beside words that tell somebody to call for help nothing else calls, and nothing takes their room. */
  function putStep() {
    const isLeftOut = !step.firstChild || !calls.hidden || (!caption.hidden && caption.classList.contains("in-full"));
    if (isLeftOut) keepFocus(step);
    step.hidden = isLeftOut;
  }

  function hush() {
    clearTimeout(slow);
    keepFocus(caption);
    along.remove();
    caption.hidden = true;
    putStep();
  }

  /** Whom to call stands above the caption, always in full, and stays when that goes. The visitor's next message takes it away, and so does call() without anything. */
  function call(...lines) {
    keepFocus(calls);
    fill(calls, lines);
    calls.hidden = !calls.firstChild;
    putStep();
  }

  /** What the visitor has written last stands above what the guide says to it. Nothing stands there when the guide or the page speaks first, or when the page shows these words itself. */
  function answering(text) {
    wrote.hidden = !text;
    fill(wrote, text && t`You: ${el("q", { dir: "auto", lang: langOf(text) }, text)}`);
  }

  return {
    parts: [calls, caption, step], // of the bar, from the top
    keepFocus,
    isWaitedFor,
    working,
    show,
    reword,
    hush,
    call,
    answering,
    /** Begins in a moment, unless something else stands there by then. */
    soon(begin) {
      clearTimeout(slow);
      slow = setTimeout(begin, SOON);
    },
    /** The page's own way on, or null. */
    putWayOn(button) {
      if (step.firstChild !== button) fill(step, button);
      putStep();
      this.fitAgain();
    },
    /** For another width. */
    fitAgain() {
      if (!line.hidden && shown.length) fit();
    },
    /** Says once more what stands there. */
    repeat() {
      if (!caption.hidden && !line.hidden) tell(spokenOf(inTheirLanguage(said), { card }));
    },
    get isWorking() {
      return !doing.hidden;
    },
    /** What the words that stand there look like. Each message brings its own. */
    get shown() {
      return shown;
    },
  };
}
