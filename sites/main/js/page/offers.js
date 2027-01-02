// The guide has noticed something in what the visitor wrote and offers to ask a website that knows about
// it. The offer stands where the guide speaks: the exact words, held out to the one who would get them.
// One tap sends just these words, so nobody is asked a second time. They stay in sight until the answer.
//
// Beside the number the offer stands there whole. Whoever goes on down the page has seen it, so then it folds to one
// quiet line, as high as the message box, and nothing on the page moves.
//
// On a phone the way to the next number stands below the people. Until that button has been in sight nothing is offered.

import { calm, el, fill, isShown, onResize } from "../../ui/dom.js";
import { clerkOf, giver } from "../../ui/handover.js";
import { readOn, UNDER } from "../../ui/read-on.js";
import { COMMA, SPACE, spokenNow, t } from "../../ui/translate.js";
import { offerOf } from "./asking.js";
import { hold } from "./flight.js";
import { wordsOf } from "./letters.js";

/** So long the first number stands on the stage before the guide offers anything, in milliseconds. */
const FIRST = 3000;
/** A tap so soon after an offer has come up was meant for what stood there before, in milliseconds. */
const FRESH = 700;
/** Where an offer may stand: beside a number. The sheet for the appointment has letters of its own (sheet.js). */
const isPlaceFor = ({ scene, view }) => scene === "answer" && (!view || view === "pain");
/** An offer that comes by itself leaves the page this share of the window, */
const PAGE = 0.68;
/** and the people this share of the place they had above the message box, */
const SHARE = 0.56;
/** or this one beside the slips in smaller type: whoever sees at once what would go out, and to whom, needs one tap less, */
const BESIDE = 0.4;
/** and in its highest look no more than this share of it, unless somebody has opened it, */
const TALL = 0.25;
/** on a phone nearly all of it, so that most offers take the place of the message box and nothing on the page moves, */
const PHONE = matchMedia("(max-width: 40rem)"),
  ON_PHONE = 0.9;
/** but, if they had as much, no less than this, in pixels. */
const CROWD = 88;
/** In such a window the bar is a part of the page (ui.css). */
const LOW = matchMedia("(max-height: 26rem)");
/** Whoever has moved the page by this share of the window reads something else. */
const GONE_ON = 0.12;
/** So long the bar takes to sink when the offer folds, in milliseconds. */
const SINKING = 240;
/**
 * The looks of an offer, from the highest to the lowest: with the slips, the same in a low window with smaller type,
 * without the slips, and in one row as high as the message box.
 */
const FLAT = ["flat"],
  WHOLE = [[], FLAT],
  LOWEST = ["brief", "briefest"],
  LOOKS = [...WHOLE, ["brief"], LOWEST];
/** Folded: the question with quiet buttons beside it where that is no higher than the lowest look, and otherwise that one. */
const LINE = ["brief", "slim"],
  ROW = [...LOWEST, "slim"],
  NAMES = [...new Set([...LOOKS, LINE].flat())];

/**
 * agents   the agents of the visit, with what they offer
 * stage    the stage above the bar, where people should stay in sight
 * ask      (ids) => sends these offers. The promise settles when there is an answer, or none will come
 * write    () => opens the message box
 * read     (line) => says it to a screen reader, and returns a function that takes it back
 * keepRoom () => tells the page how high the bar is now
 * isHers   () => whether it is the woman of the example who wrote
 *
 * The agents emit "offering" when isFor() can have changed though the offers are the same. "offers" draws the cards anew.
 */
export function offers({ agents, stage, ask, write, read, keepRoom, isHers }) {
  const title = el("p", { class: "sub", id: "offer-title" });
  const slips = el("ul");
  const button = (name, look, act) =>
    el(
      "button",
      {
        class: look,
        type: "button",
        onClick: (event) => {
          if (performance.now() > from) act(event);
        },
      },
      name,
    );
  const short = el("span", { class: "in-short" }); // what it is about and who would be asked, where there is only room for one row
  let isPressed = false; // a finger or a mouse is on it. The click of a screen reader can look like theirs
  const what = button(
    [
      el("span", { class: "in-full" }, t`What exactly?`),
      short,
      el("small", { class: "ears" }, SPACE, t`Hear the words and say yes or no.`),
    ],
    "btn small what",
    () => {
      const isByHand = isPressed;
      isPressed = false;
      keepFirst();
      isWhole = true;
      isSlim = false;
      from = performance.now() + (isByHand ? UNDER : FRESH); // now the yes stands right under the finger. A key presses nothing the second time, because the focus has gone
      fit();
      opened = scrollY;
      (isByHand ? element.parentElement : element).focus({ preventScroll: true }); // whoever has opened it with a key or a screen reader is at its buttons
    },
  );
  what.addEventListener("pointerdown", () => {
    isPressed = true;
  });
  const yes = button("", "btn small yes", send);
  yes.dataset.careful = "";
  const no = button(t`No`, "btn small line", () => agents.decline(drawn));
  const other = button(t`Something else`, "words", () => {
    isLater = true;
    draw();
    agents.emit("offering", {}); // the page has a way of its own to the same
    write();
  });
  const element = el(
    "div",
    { class: "offer", role: "group", "aria-labelledby": title.id, tabindex: "-1", hidden: true },
    el("div", {}, title, el("div", { class: "row" }, what, no, other)),
    el("div", { class: "slips" }, giver(), slips),
  );
  const reading = readOn(element, slips, "blockquote", "btn small");
  what.after(reading.place(yes));

  let isPlace = false,
    isTime = false;
  let isCounted = false; // the number is there. While it is still added up, the guide asks nothing
  let isNextFirst = false; // another number comes next, and she has not had the button to it in sight
  let isLater = false; // she would rather write something now
  let isWhole = false; // she wants to see the slips, whatever they cover
  let isSlim = false; // she has read on, and it has folded
  let opened = 0; // how far down the page she was when she opened it. By itself it does that beside the number, at the top
  let kept = null; // the first look of the scene, while it keeps the height that it had before the bar changed
  let isGoing = false; // they were sent, and nobody has answered yet
  let isWaiting = false; // the page itself shows a letter just now, or what came back, and that is enough
  let timer = 0;
  let drawn = [],
    drawnIn = null; // the ids of the offers that can be read there, and in which language. No tap sends any other
  let from = Infinity; // they came up a moment before, and from then on a tap counts
  let heard = "",
    unsay = () => false; // those that a screen reader was told about, once in each language

  function draw() {
    const all = agents.offers ?? [],
      isDue = isTime && isCounted && !isLater && all.length > 0;
    if (isDue && isNextFirst) isNextFirst = !isNextReached();
    const isReady = isDue && !isNextFirst;
    isWaiting = isReady && isReading() && !isInUse();
    const hidden = !(isPlace && (isGoing || (isReady && !isWaiting)));
    if ((hidden || isGoing) && element.contains(document.activeElement))
      element.parentElement.focus({ preventScroll: true });
    element.hidden = hidden;
    if (hidden && !unsay()) heard = ""; // it went before anybody heard of it: the number of this place is not there yet
    element.parentElement?.classList.toggle("handing", isGoing && !hidden);
    if (hidden && !isWaiting) freeFirst();
    const ids = all.map(({ id }) => id),
      language = spokenNow();
    if (hidden || isGoing || (language === drawnIn && String(ids) === String(drawn))) return;
    [drawn, drawnIn] = [ids, language];
    if (isWhole) opened = 0;
    isWhole = false;
    const { say, more, about, brief, to } = offerOf(all, { isHers: isHers() });
    const after = (sentence, i) => [i > 0 && SPACE, sentence];
    fill(
      title,
      [
        ...say.map((sentence) => el("span", { class: "whole-words" }, sentence)),
        more.length > 0 && el("span", { class: "whole-words more" }, more.map(after)),
      ]
        .filter(Boolean)
        .map(after),
    );
    fill(short, about && [el("span", { class: "about" }, about), SPACE], brief);
    fill(yes, all.length > 2 ? t`Ask all three` : all.length > 1 ? t`Ask both` : t`Ask`);
    fill(
      slips,
      all.map(({ site, ...offer }) => {
        const [name, knows] = to(site);
        return el(
          "li",
          { dataset: { kind: site.kind } },
          el("blockquote", { dir: "auto" }, el("b", {}, t`${name}:`, SPACE), wordsOf(offer)),
          clerkOf(site.kind),
          el("p", {}, el("b", {}, name), el("i", {}, COMMA), el("span", { class: "whole-words" }, knows)),
        );
      }),
    );
    if (from < Infinity || element.offsetHeight) comesUp();
  }

  // The guide's bar keeps its height, and with it the hundred theirs, until there is an answer.
  async function send() {
    const bar = element.parentElement;
    bar.style.setProperty("--kept", `${bar.getBoundingClientRect().height}px`); // to the fraction of a pixel, or everything moves by one
    isGoing = true;
    const answered = ask(drawn);
    draw();
    hold(
      [...slips.children].map((one) => ({ kind: one.dataset.kind, slip: one.querySelector("blockquote") })),
      element.querySelector(".giver"),
    ); // it is seen until the answer comes
    await answered;
    isGoing = false;
    draw();
  }

  function comesUp() {
    from = performance.now() + FRESH;
    isSlim ||= hasGoneOn(); // it can come late
    fit();
    const now = [drawnIn.code, ...drawn].join();
    if (now === heard) return; // the visitor was somewhere else on the page for a while
    heard = now;
    unsay();
    // Whoever listens is somewhere else, too, and has to hear where they can say yes or no. A slip can have
    // words in two languages, so what is read out is made of the same elements.
    const words = [title, ...slips.querySelectorAll("blockquote")].flatMap((part) => [
      ...part.cloneNode(true).childNodes,
      " ",
    ]);
    unsay = read([words, t`To say yes or no, use the link “${t`Skip to the guide`}” at the top of the page.`]);
  }

  /** Whether the part of the page on what might help is in sight. A letter waits there that can ask, too, or what came back is there to be read. */
  function isReading() {
    const { top, bottom } = document.getElementById("help").getBoundingClientRect();
    return top < 0.75 * innerHeight && bottom > 0.25 * innerHeight;
  }
  /** Whether all of the button to the next number has come up above the bar. */
  function isNextReached() {
    const { bottom, height } = document.querySelector("#answer .next").getBoundingClientRect();
    return height > 0 && bottom <= element.parentElement.getBoundingClientRect().top;
  }
  const hasGoneOn = () => Math.abs(scrollY - opened) > GONE_ON * innerHeight;
  /** Whoever is at one of its buttons with the keys keeps it. */
  const isInUse = () => element.contains(document.activeElement);

  function follow() {
    if (isNextFirst && isCounted && isNextReached()) {
      isNextFirst = false;
      isSlim = true;
      draw();
    }
    if ((isWaiting || !element.hidden) && isReading() !== isWaiting) draw();
    if (!isSlim && !isGoing && hasGoneOn() && !isInUse()) foldUp();
  }
  addEventListener("scroll", follow, { passive: true });
  // Nobody sees it when the first look takes its new place out of sight. So whoever goes back up finds it whole.
  addEventListener("scrollend", () => {
    if (isSlim && kept?.getBoundingClientRect().bottom < 0) freeFirst();
  });
  element.addEventListener("focusout", () => requestAnimationFrame(follow));

  /** The first look is as high as the bar leaves room for. From now on it stays as it is, whatever the bar does, and nothing below it moves. */
  function keepFirst() {
    if (kept || !element.offsetHeight) return;
    kept = document.querySelector("main > :not([hidden]) .first");
    if (!kept) return;
    kept.style.setProperty("--bar", getComputedStyle(kept).getPropertyValue("--bar")); // in a low window that is less than the bar's height (ui.css)
    stage.keep(true);
  }
  function letGo() {
    if (!kept) return;
    kept.style.removeProperty("--bar");
    kept = null;
    stage.keep(false);
  }
  function freeFirst() {
    if (!kept) return;
    stay(() => {
      letGo();
      keepRoom();
    });
  }

  function foldUp() {
    if (!element.offsetHeight) return; // nobody has seen it yet
    const bar = element.parentElement,
      was = bar.offsetHeight;
    keepFirst();
    isWhole = false;
    isSlim = true;
    from = performance.now() + FRESH;
    fit();
    const by = was - bar.offsetHeight;
    if (by > 0 && !calm())
      bar.animate({ height: [`${by}px`, 0] }, { duration: SINKING, easing: "ease-out", pseudoElement: "::before" });
  }

  /** Below the people the page goes on, and when `change` gives them another room it moves. Whoever reads there keeps their place. */
  function stay(change) {
    const below = [...document.querySelectorAll("main > :not([hidden]) .part")].find(isShown),
      topOf = () => below?.getBoundingClientRect().top ?? Infinity;
    const at = scrollY,
      top = topOf();
    change();
    const by = at > 0 && top < innerHeight ? topOf() - top : at - scrollY; // at its foot the page was shorter for a moment
    if (by) scrollBy({ top: by, behavior: "instant" }); // by nothing it would still stop a page that glides somewhere
  }

  /** Whether it wears the highest look, with the slips and the large type. */
  const wearsWhole = () => !NAMES.some((name) => element.classList.contains(name));

  function wear(look) {
    for (const name of NAMES) element.classList.toggle(name, look.includes(name));
    keepRoom();
    return stage.free;
  }

  /**
   * The hundred are the answer, so the offer takes the highest look that leaves them enough, and the switch and the
   * next step in sight if they were. Where the slips would cover too much there is no "Ask" either: both come with one more tap.
   */
  function fit() {
    if (!element.offsetHeight || isGoing) return;
    const read = element.scrollTop;
    stay(() => {
      const had = wear(LOWEST);
      if (isSlim) {
        const low = element.offsetHeight;
        wear(LINE);
        if (element.offsetHeight > low) wear(ROW);
        return;
      }
      const least = (share) =>
        had && Math.max((PHONE.matches ? ON_PHONE : share) * had.people, Math.min(CROWD, had.people));
      const isFine = (free, share) =>
        !free ||
        (free.page >= PAGE * innerHeight &&
          free.people >= least(share) &&
          free.controls >= had.controls &&
          (isWhole || !wearsWhole() || PHONE.matches || element.offsetHeight <= TALL * innerHeight));
      (isWhole ? WHOLE : LOOKS).find((look) => isFine(wear(look), look === FLAT ? BESIDE : SHARE)); // if none is, it wears the lowest of them
    });
    if (element.scrollTop !== read) element.scrollTop = read; // the lowest look has nothing to scroll
    reading.look();
  }
  let wide = innerWidth; // a phone's window grows and shrinks while somebody scrolls, and that changes nothing here
  addEventListener("resize", () => {
    if (wide !== innerWidth) {
      freeFirst();
      isNextFirst = false;
      draw();
    }
    wide = innerWidth;
    fit();
  });
  let soon = 0; // one look for everything that changes in a frame
  stage.onFit = () => {
    soon ||= requestAnimationFrame(() => {
      soon = 0;
      fit();
    });
  };

  function stands() {
    isCounted = true;
    draw();
    fit(); // these words may leave people another place
    if (!isTime)
      timer ||= setTimeout(() => {
        isTime = true;
        draw();
      }, FIRST);
  }

  // The bar shows it as soon as nothing else is said or written there. Then it has a size.
  onResize(element, () => {
    if (!element.offsetHeight) from = Infinity;
    else if (from === Infinity) comesUp();
  });
  for (const event of ["offers", "change"]) agents.on(event, draw);

  return {
    element,
    /** A number stands on the stage. */
    stands,
    stay,
    /** Whether one is for this desk. It may come up only in a moment. Before the desks are known there is none. */
    isFor: (kind) => !isLater && (agents.offers ?? []).some(({ site }) => site.kind === kind),
    /**
     * The page went to another place. `isKnown` says that its number has been counted before, so it is there at once, and
     * `hasNew` that the next step is a number that has not.
     */
    moved(place, { isKnown, hasNew }) {
      timer = clearTimeout(timer);
      isPlace = isPlaceFor(place);
      isCounted = isKnown;
      isNextFirst = hasNew && PHONE.matches && !LOW.matches;
      isLater = isWhole = isSlim = false;
      opened = 0;
      letGo();
      draw();
    },
  };
}
