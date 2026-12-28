// The guide at the foot of a page. What it says stands there like a subtitle. While the agents work,
// one plain line says who is doing what. Below it is the message box. Everything said so far is one
// tap away.
//
//   const guide = mountGuide(element, { agents, words, card, waysOn, onTurn });
//   await guide.send("What helps people kneel?");   the same as typing it
//   guide.say("Tap at least one picture.");         a line from the page itself
//   guide.hush();                                   takes the caption away
//   guide.step(button);                             the page's own way on, beside the message box. null takes it away
//   guide.box(false);                               hides the message box, for a page with its own
//
// It knows the Agents class of shared/agents and nothing else about the site.

import { callsForHelp } from "../agents/help.js";
import { cutAt, endsSentence } from "./cut.js";
import { calm, el, fill, fitToText, label, onResize } from "./dom.js";
import { tell } from "./ears.js";
import { countOnce } from "./once.js";
import { panel } from "./panel.js";
import { inTheirLanguage, inWords, nodesOf, spokenOf, whyOf } from "./parts.js";
import { langOf, moment, SPACE, t } from "./translate.js";

/** While another site answers. The request is in the visitor's own words, and stays as it is. A long one was on the card a moment ago. */
export const askingFor = (whom, request) => (request.length > 140 ? t`Asking ${whom}` : t`Asking ${whom}: ${request}`);

export const GUIDE_WORDS = {
  box: t`Ask the guide, in any language`,
  boxNarrow: t`Ask the guide`,
  send: t`Send`,
  stop: t`Please stop`,
  again: t`Try again`,
  all: t`Everything said so far`,
  more: t`more`,
  hide: t`Hide`,
  nothing: t`Nothing has been said yet.`,
  who: { visitor: t`You`, guide: t`The guide`, page: t`This page` },
  /** While the agents are still on their way. */
  loading: t`One moment. The guide is still loading`,
  /** What each agent or page action does, by its name, while it does it. */
  doing: { guide: t`The guide is reading what you wrote` },
  /** Once somebody has brought something, and the one who sent them says it in words. */
  writing: (who) => t`${who} is writing its answer`,
  asking: ({ name }, request) => askingFor(name.replace(/^The /, "the "), request),
  declined: t`You said no, so nothing was sent`,
  slow: t`This one takes a while. You can go on by tapping in the meantime.`,
};

/** What went wrong with an AI and may be over in a moment. The same words can go again. */
const PASSING = new Set([
  "relay-busy",
  "relay-no-answer",
  "relay-unavailable",
  "relay-unreachable",
  "provider",
  "offline",
  "limit",
  "time",
  "empty",
  "files",
  "unknown",
]);
/** After so many milliseconds somebody who waits hears what for, and later that it takes a while. */
const SOON = 200,
  SLOW = 9000;
/** In a narrower message box, with its button, there is no room for all of `box`. In pixels. */
const NARROW = 510;

/**
 * agents   the site's Agents
 * words    what to say instead of GUIDE_WORDS
 * card     (ref) => what a reference in a caption stands for: { title, href?, onClick? } or null
 * waysOn   (turn) => buttons that help on when the AI did not answer, or null
 * onTurn   (turn, text) => hears of every finished turn, with what agents.send returned. Where it sends the same words
 *          once more, it returns what comes of that, and it counts instead
 * head     an element of the site's own that always stands at the top of the bar
 * asks     another one, for a question of the guide's. As long as it is not hidden it stands in place of
 *          the message box, unless the guide is saying something or somebody is writing. When the bar has
 *          the class "handing" it stays while the guide works, and the site says where everything stands
 * ready    a promise that settles when the agents have loaded. What is sent before that waits for it
 * quiet    () => whether the page itself tells a screen reader just now that the guide is at work
 */
export function mountGuide(
  element,
  {
    agents,
    words = {},
    card = () => null,
    waysOn = () => null,
    onTurn = () => {},
    head = null,
    asks = null,
    ready = null,
    quiet = () => false,
  },
) {
  const say = {
    ...GUIDE_WORDS,
    ...words,
    who: { ...GUIDE_WORDS.who, ...words.who },
    doing: { ...GUIDE_WORDS.doing, ...words.doing },
  };
  const id = element.id || "guide";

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
  const box = el("textarea", {
    id: `${id}-box`,
    rows: 1,
    maxlength: 2000,
    dir: "auto",
    autocomplete: "off",
    enterkeyhint: "send",
    placeholder: say.box,
    dataset: { agentCheck: "input" },
  });
  const button = el("button", { class: "btn", type: "submit", dataset: { agentCheck: "send" } }, say.send);
  const form = el("form", { method: "dialog" }, el("label", { class: "ears", for: box.id }, say.box), box, button);
  element.classList.add("guide", "floor");
  element.tabIndex = -1; // see keepFocus
  asks?.classList.add("guide-asks");
  fill(element, head, calls, caption, step, form, asks);
  countOnce(element);

  // --- What stands there --------------------------------------------------------------------------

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
    shown = nodesOf(inTheirLanguage(parts), { card });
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
    if (!isWhole && (hasNumbers || !help)) cut(extra);
    why.hidden = !why.textContent;
  }

  /** The page's own way on. Beside words that tell somebody to call for help nothing else calls, and nothing takes their room. */
  function putStep() {
    const isLeftOut = !step.firstChild || !calls.hidden || (!caption.hidden && caption.classList.contains("in-full"));
    if (isLeftOut) keepFocus(step);
    step.hidden = isLeftOut;
  }

  function cut(extra) {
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

  /** The page keeps this much room free at its foot. */
  function keepRoom() {
    document.documentElement.style.setProperty("--bar", `${element.offsetHeight}px`);
    keepInSight();
  }

  /** Whoever goes by keys sees where they are, also when the bar grows. And Firefox takes what is behind the bar for seen. */
  function keepInSight() {
    const at = document.activeElement;
    if (at.tabIndex < 0 || !at.matches(":focus-visible") || element.contains(at) || at.closest("dialog")) return;
    const { top, bottom } = at.getBoundingClientRect();
    if (top < innerHeight && bottom > element.getBoundingClientRect().top) at.scrollIntoView({ block: "nearest" });
  }
  document.addEventListener("focusin", () => requestAnimationFrame(keepInSight));

  // When the width changes, the words fall differently.
  let wide = 0;
  onResize([element, form], () => {
    keepRoom();
    label(box, "placeholder", form.clientWidth < NARROW ? say.boxNarrow : say.box);
    if (wide === element.clientWidth) return;
    wide = element.clientWidth;
    if (!line.hidden && shown.length) fit();
  });

  // --- What the agents do -------------------------------------------------------------------------

  const atWork = new Map(); // who is at it just now, by the id of their step: what they are doing
  agents.on("step", ({ id, agent, action, state }) => {
    const text = say.doing[action ?? agent];
    if (state === "working" && agents.busy && text) {
      atWork.set(id, text);
      working(text);
    } else if (state !== "working" && atWork.delete(id) && atWork.size > 0 && !doing.hidden) {
      // What they brought may be on the page by now, so nobody is still looking for it.
      working(atWork.size === 1 ? say.writing(say.who.guide) : [...atWork.values()].at(-1));
    }
  });
  // This stands ready behind the question whether it may go out.
  agents.on("ask-partner", ({ site, request }) => {
    if (!allowed) working(say.asking(site, request));
  });
  agents.on("partner-reply", ({ declined }) => {
    if (declined) working(say.declined);
  });
  agents.on("change", ({ busy }) => {
    if (busy === undefined) return;
    atWork.clear();
    element.classList.toggle("busy", busy);
    fill(button, busy ? say.stop : say.send);
    button.toggleAttribute("data-careful", busy); // once.js
    if (!button.offsetHeight) keepFocus(button); // with large letters it is there only when it is of use (ui.css)
  });
  agents.on("said", ({ who, parts }) => {
    // Whole, and only once it is complete. A notice in front of the page (urgent.js) says the same itself.
    if (who === "visitor") call();
    else tell(spokenOf(inTheirLanguage(parts), { card }), () => !document.querySelector(".urgent[open]"));
    if (everything.element.open) drawAll();
  });

  // --- The message box ----------------------------------------------------------------------------

  let loading = ready,
    held = null; // the message that waits for the agents
  ready?.finally(() => {
    loading = held = null;
  });

  let allowed = false; // true while something is on its way that the visitor has read before

  /**
   * Sends the words to the guide. Returns what agents.send returned. `with` sends something else than
   * the words, and then `saying` tells who is at work on it. `byButton` says that a button has written them.
   */
  function send(text, options) {
    showWrote(options?.saying || quiet() ? "" : text);
    if (!loading) return sendNow(text, options);
    working(say.loading);
    tell(say.loading, () => Boolean(held));
    held ??= loading.then(() => sendNow(text, options));
    return held;
  }

  /** What the visitor has written last stands above what the guide says to it. Nothing stands there when the guide or the page speaks first, or when the page shows these words itself. */
  function showWrote(text) {
    wrote.hidden = !text;
    fill(wrote, text && t`You: ${el("q", { dir: "auto", lang: langOf(text) }, text)}`);
  }

  async function sendNow(
    text,
    { with: sendWith = (words, options) => agents.send(words, options), saying = "", byButton = false } = {},
  ) {
    const news = saying || say.doing.guide;
    const begin = () => {
      working(news);
      // A screen reader says once that somebody is at work. With every step of theirs the answer would have to wait.
      const isSaid = quiet(); // the page says it itself, and has perhaps gone on to the answer when this line has its turn
      tell(news, () => isWaitedFor() && !isSaid);
    };
    // Without an AI the answer is mostly there at once. Where it isn't, nobody should wait without a word.
    if (!agents.busy && agents.mode !== "none") begin();
    else if (!agents.busy) slow = setTimeout(begin, SOON);
    allowed = Boolean(saying);
    let ours = shown; // what this message has put there, or has found there
    const turn = await sendWith(text, {
      byButton,
      onCaption: (parts) => {
        show(parts);
        ours = shown;
      },
    });
    allowed = false;
    // A stopped one takes that away again, and not what the page has said meanwhile, such as "The AI is off."
    if (turn.stopped && (shown === ours || !doing.hidden)) hush();
    else if (turn.error) {
      const again =
        PASSING.has(turn.error.code) &&
        el(
          "button",
          { class: "btn small", type: "button", onClick: () => send(text, { with: sendWith, saying, byButton }) },
          say.again,
        );
      show(turn.parts, { ways: [again, waysOn(turn)] });
      if (!again && !turn.ok && !turn.byWords) putBack(text);
    }
    return (await onTurn(turn, text)) ?? turn;
  }

  /** Nothing came of these words, so they stand in the box again, to be changed and sent once more. */
  function putBack(text) {
    if (box.value) return;
    showWrote("");
    box.value = text;
    fitToText(box);
  }

  box.addEventListener("input", () => fitToText(box));
  box.addEventListener("keydown", (event) => {
    // While somebody writes Japanese, say, Enter may only choose a word. Safari marks that with 229.
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    // Whoever presses Enter once more wants an answer. Only the button stops the guide.
    if (!agents.busy) form.requestSubmit(button);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (agents.busy) return agents.stop();
    const text = box.value.trim();
    if (!text) return box.focus();
    if (held) return;
    box.value = "";
    fitToText(box);
    send(text).then(({ stopped }) => {
      if (stopped) putBack(text);
    });
  });

  // --- Everything said so far ---------------------------------------------------------------------

  const everything = panel({ name: `${id}-all`, title: say.all });

  function drawAll() {
    const time = (at) => moment(new Date(at), { hour: "2-digit", minute: "2-digit" });
    fill(
      everything.body,
      agents.transcript.length === 0
        ? el("p", { class: "t-lead" }, say.nothing)
        : el(
            "ol",
            { class: "talk" },
            agents.transcript.map(({ who, at, text, parts }) =>
              el(
                "li",
                { class: `by-${who}` },
                el("p", { class: "talk-who" }, say.who[who], " ", el("time", { datetime: at }, time(at))),
                el(
                  "div",
                  {},
                  el(
                    "p",
                    { dir: "auto", lang: text && langOf(text) },
                    text ?? nodesOf(inTheirLanguage(parts), { card }),
                  ),
                  parts && whyOf(parts) && el("p", { class: "why" }, whyOf(parts)),
                ),
              ),
            ),
          ),
    );
  }

  function openAll() {
    drawAll();
    everything.open();
    everything.element.scrollTo({ top: everything.element.scrollHeight, behavior: calm() ? "instant" : "smooth" });
  }

  // A link in the list leads to something on the page below it.
  everything.body.addEventListener("click", (event) => {
    if (event.target.closest("a")) everything.close();
  });

  return {
    element,
    send,
    show,
    reword,
    working,
    hush,
    call,
    putBack,
    /** Says once more what stands there. For whoever listens, a notice was in front of it. */
    repeat() {
      if (!caption.hidden && !line.hidden) tell(spokenOf(inTheirLanguage(said), { card }));
    },
    /** A line from the page itself. It goes into the list too. */
    say(text, options) {
      agents.note(String(text));
      showWrote("");
      show([{ type: "text", text }], options);
    },
    box(visible) {
      form.hidden = !visible;
    },
    /** On a phone it stands between the words and the message box, and leaves the words two lines, so that the bar stays low. */
    step(button) {
      if (step.firstChild !== button) fill(step, button);
      putStep();
      if (!line.hidden && shown.length) fit();
      keepRoom();
    },
    focus: () => box.focus(),
    /** The page learns at once how high the bar is now, not with the next picture. For whoever measures what is left of it. */
    keepRoom,
  };
}
