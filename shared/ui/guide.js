// The guide at the foot of a page. What it says stands there like a subtitle. While the agents work,
// one plain line says who is doing what. Below it is the message box. Everything said so far is one
// tap away. The caption is in guide-caption.js, and the list in said-so-far.js.
//
//   const guide = mountGuide(element, { agents, words, card, waysOn, onTurn });
//   await guide.send("What helps people kneel?");   the same as typing it
//   guide.say("Tap at least one picture.");         a line from the page itself
//   guide.hush();                                   takes the caption away
//   guide.step(button);                             the page's own way on, beside the message box. null takes it away
//   guide.box(false);                               hides the message box, for a page with its own
//   guide.example(words);                           what the empty box says, with something else one could ask
//
// It knows the Agents class of shared/agents and nothing else about the site.

import { el, fill, fitToText, label, onResize } from "./dom.js";
import { tell } from "./ears.js";
import { guideCaption } from "./guide-caption.js";
import { countOnce } from "./once.js";
import { inTheirLanguage, spokenOf } from "./parts.js";
import { saidSoFar } from "./said-so-far.js";
import { t } from "./translate.js";

/** While another site answers. The request is in the visitor's own words, and stays as it is. A long one was on the card a moment ago. */
export const askingFor = (whom, request) => (request.length > 140 ? t`Asking ${whom}` : t`Asking ${whom}: ${request}`);

const GUIDE_WORDS = {
  box: t`Ask the guide, for example “When can I drive again?”`,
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
 * ready    a promise that settles when the agents have loaded. What is sent before that waits for it, and can be stopped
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
  const all = saidSoFar({ agents, say, card, name: `${id}-all` }),
    caption = guideCaption(element, { say, card, openAll: all.open }),
    { working, show, hush, call, answering } = caption;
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
  let hint = say.box; // what stands in the empty box, and what it is called for whoever listens
  const name = el("label", { class: "ears", for: box.id }, hint);
  const form = el("form", { method: "dialog" }, name, box, button);
  element.classList.add("guide", "floor");
  element.tabIndex = -1; // see keepFocus in guide-caption.js
  asks?.classList.add("guide-asks");
  fill(element, head, ...caption.parts, form, asks);
  countOnce(element);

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

  const sayHint = () => label(box, "placeholder", form.clientWidth < NARROW ? say.boxNarrow : hint);

  // When the width changes, the words fall differently.
  let wide = 0;
  onResize([element, form], () => {
    keepRoom();
    sayHint();
    if (wide === element.clientWidth) return;
    wide = element.clientWidth;
    caption.fitAgain();
  });

  // --- What the agents do -------------------------------------------------------------------------

  let instead = ""; // what a button has asked for: nobody has written anything that the guide could be reading
  const atWork = new Map(); // who is at it just now, by the id of their step: what they are doing
  agents.on("step", ({ id, agent, action, state }) => {
    const text = (action ?? agent) === "guide" && instead ? instead : say.doing[action ?? agent];
    if (state === "working" && agents.busy && text) {
      atWork.set(id, text);
      working(text);
    } else if (state !== "working" && atWork.delete(id) && atWork.size > 0 && caption.isWorking) {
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
    toStop(busy);
  });
  /** The button stops what is under way, or sends the words. */
  function toStop(busy) {
    element.classList.toggle("busy", busy);
    fill(button, busy ? say.stop : say.send);
    button.toggleAttribute("data-careful", busy); // once.js
    if (!button.offsetHeight) caption.keepFocus(button); // with large letters it is there only when it is of use (ui.css)
  }
  agents.on("said", ({ who, parts }) => {
    // Whole, and only once it is complete. A notice in front of the page (urgent.js) says the same itself.
    if (who === "visitor") call();
    else tell(spokenOf(inTheirLanguage(parts), { card }), () => !document.querySelector(".urgent[open]"));
    all.update();
  });

  // --- The message box ----------------------------------------------------------------------------

  let loading = ready,
    held = null; // ends the wait of a message for the agents, and then it isn't sent
  ready?.finally(() => {
    loading = null;
  });
  const isBusy = () => agents.busy || held !== null;

  let isShown = !form.hidden; // whether the page wants the message box
  /** While a message waits, the button that stops it is there in any case. */
  const showForm = () => {
    form.hidden = !isShown && !held;
  };

  /** A message waits for the agents. Comes to false when it is stopped meanwhile, or when the next one takes its place. */
  function agentsAreHere() {
    working(say.loading);
    tell(say.loading, () => held !== null);
    return new Promise((go) => {
      const end = (isHere) => {
        if (held === stop) {
          held = null;
          toStop(false);
          showForm();
        }
        go(isHere);
      };
      const stop = () => end(false);
      held = stop;
      toStop(true);
      showForm();
      loading.then(
        () => end(true),
        () => end(true),
      );
    });
  }

  let allowed = false; // true while something is on its way that the visitor has read before

  /**
   * Sends the words to the guide. Returns what agents.send returned. `with` sends something else than
   * the words, and then `saying` tells who is at work on it. `byButton` says that a button has written them.
   */
  async function send(text, options) {
    answering(options?.saying || quiet() ? "" : text);
    held?.();
    if (!loading || (await agentsAreHere())) return sendNow(text, options);
    if (!isBusy()) hush();
    return { ok: false, stopped: true, parts: [], text: "" };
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
      tell(news, () => caption.isWaitedFor() && !isSaid);
    };
    // Without an AI the answer is mostly there at once. Where it isn't, nobody should wait without a word.
    if (!agents.busy && agents.mode !== "none") begin();
    else if (!agents.busy) caption.soon(begin);
    allowed = Boolean(saying);
    instead = saying;
    let ours = caption.shown; // what this message has put there, or has found there
    const turn = await sendWith(text, {
      byButton,
      onCaption: (parts) => {
        show(parts);
        ours = caption.shown;
      },
    });
    // This one was stopped, and the next one is on its way already. What stands there is about that, and so is the page.
    if (agents.busy) return turn.stopped ? turn : ((await onTurn(turn, text)) ?? turn);
    allowed = false;
    instead = "";
    // A stopped one takes that away again, and not what the page has said meanwhile, such as "The AI is off."
    if (turn.stopped && (caption.shown === ours || caption.isWorking)) hush();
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
    answering("");
    box.value = text;
    fitToText(box);
  }

  box.addEventListener("input", () => fitToText(box));
  box.addEventListener("keydown", (event) => {
    // While somebody writes Japanese, say, Enter may only choose a word. Safari marks that with 229.
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    // Whoever presses Enter once more wants an answer. Only the button stops the guide.
    if (!isBusy()) form.requestSubmit(button);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (held) return held();
    if (agents.busy) return agents.stop();
    const text = box.value.trim();
    if (!text) return box.focus();
    box.value = "";
    fitToText(box);
    send(text).then(({ stopped }) => {
      if (stopped && !isBusy()) putBack(text);
    });
  });

  return {
    element,
    send,
    show,
    /** Puts other parts in the place of these, and leaves the buttons beside them as they are. If these are gone nothing happens. */
    reword: caption.reword,
    working,
    hush,
    call,
    putBack,
    /** Says once more what stands there. For whoever listens, a notice was in front of it. */
    repeat: caption.repeat,
    /** A line from the page itself. It goes into the list too. */
    say(text, options) {
      agents.note(String(text));
      answering("");
      show([{ type: "text", text }], options);
    },
    box(visible) {
      isShown = visible;
      showForm();
    },
    example(words = say.box) {
      if (words === hint) return;
      fill(name, (hint = words));
      sayHint();
    },
    /** On a phone it stands between the words and the message box, and leaves the words two lines, so that the bar stays low. */
    step(button) {
      caption.putWayOn(button);
      keepRoom();
    },
    focus: () => box.focus(),
    /** The page learns at once how high the bar is now, not with the next picture. For whoever measures what is left of it. */
    keepRoom,
  };
}
