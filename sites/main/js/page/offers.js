// The guide has noticed something in what the visitor wrote and offers to ask a website that knows about
// it. The offer stands where the guide speaks: the exact words, held out to the one who would get them.
// One tap sends just these words, so nobody is asked a second time. They stay in sight until the answer.

import { el, fill, onResize } from "../../ui/dom.js";
import { CLERKS, giver, taker } from "../../ui/handover.js";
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
const PAGE = 2 / 3;
/** and the people this share of the place they had above the message box, */
const SHARE = 0.56;
/** on a phone nearly all of it, so that most offers take the place of the message box and nothing on the page moves, */
const PHONE = matchMedia("(max-width: 40rem)"),
  ON_PHONE = 0.9;
/** but, if they had as much, no less than this, in pixels. */
const CROWD = 88;
/**
 * The looks of an offer, from the highest to the lowest: with the slips, the same in a low window with smaller type,
 * without the slips, and in one row as high as the message box.
 */
const WHOLE = [[], ["flat"]],
  LOOKS = [...WHOLE, ["brief"], ["brief", "briefest"]],
  NAMES = [...new Set(LOOKS.flat())];

/**
 * agents   the agents of the visit, with what they offer
 * stage    the stage above the bar, where people should stay in sight
 * ask      (ids) => sends these offers. The promise settles when there is an answer, or none will come
 * write    () => opens the message box
 * read     (line) => says it to a screen reader, and returns a function that takes it back
 * keepRoom () => tells the page how high the bar is now
 */
export function offers({ agents, stage, ask, write, read, keepRoom }) {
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
  const short = el("span", { class: "in-short" }); // the question itself, where there is only room for one row
  const what = button(
    [
      el("span", { class: "in-full" }, t`What exactly?`),
      short,
      el("small", { class: "ears" }, SPACE, t`Hear the words and say yes or no.`),
    ],
    "btn small what",
    ({ detail }) => {
      isWhole = true;
      from = performance.now() + (detail ? UNDER : FRESH); // now the yes stands right under the finger. A key presses nothing the second time, because the focus has gone
      fit();
      element.parentElement.focus({ preventScroll: true });
    },
  );
  const yes = button("", "btn small yes", send);
  yes.dataset.careful = "";
  const no = button(t`No`, "btn small line", () => agents.decline(drawn));
  const other = button(t`Something else`, "words", () => {
    isLater = true;
    draw();
    write();
  });
  const element = el(
    "div",
    { class: "offer", role: "group", "aria-labelledby": title.id, hidden: true },
    el("div", {}, title, el("div", { class: "row" }, what, no, other)),
    el("div", { class: "slips" }, giver(), slips),
  );
  const reading = readOn(element, slips, "blockquote", "btn small");
  what.after(reading.place(yes));

  let isPlace = false,
    isTime = false;
  let isCounted = false; // the number is there. While it is still added up, the guide asks nothing
  let isLater = false; // she would rather write something now
  let isWhole = false; // she wants to see the slips, whatever they cover
  let isGoing = false; // they were sent, and nobody has answered yet
  let isWaiting = false; // it comes up when she has read on
  let timer = 0;
  let drawn = [],
    drawnIn = null; // the ids of the offers that can be read there, and in which language. No tap sends any other
  let from = Infinity; // they came up a moment before, and from then on a tap counts
  let heard = "",
    unsay = () => false; // those that a screen reader was told about, once in each language

  function draw() {
    const all = agents.offers ?? [],
      isReady = isTime && isCounted && !isLater && all.length > 0;
    isWaiting = isReady && element.hidden && isReading();
    const hidden = !(isPlace && (isGoing || (isReady && !isWaiting)));
    if ((hidden || isGoing) && element.contains(document.activeElement))
      element.parentElement.focus({ preventScroll: true });
    element.hidden = hidden;
    if (hidden && !unsay()) heard = ""; // it went before anybody heard of it: the number of this place is not there yet
    element.parentElement?.classList.toggle("handing", isGoing && !hidden);
    const ids = all.map(({ id }) => id),
      language = spokenNow();
    if (hidden || isGoing || (language === drawnIn && String(ids) === String(drawn))) return;
    [drawn, drawnIn] = [ids, language];
    isWhole = false;
    const { say, more, about, brief, to } = offerOf(all);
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
    fill(yes, all.length > 1 ? t`Ask both` : t`Ask`);
    fill(
      slips,
      all.map(({ site, ...offer }) => {
        const [name, whose, subject = whose] = to(site);
        return el(
          "li",
          { dataset: { kind: site.kind } },
          el("blockquote", { dir: "auto" }, el("b", {}, t`${name}:`, SPACE), wordsOf(offer)),
          taker({ who: CLERKS[site.kind], ...(site.kind === "partner" && { desk: null }) }),
          el(
            "p",
            {},
            el("b", {}, name),
            el("i", {}, COMMA),
            el("span", { class: "whole-words whose" }, whose),
            el("span", { class: "whole-words subject" }, subject),
          ),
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

  /** Whether the part of the page on what might help is in sight. A letter waits there that can ask, too, or what came back. */
  function isReading() {
    const { top, bottom } = document.getElementById("help").getBoundingClientRect();
    return top < 0.75 * innerHeight && bottom > 0.25 * innerHeight;
  }
  addEventListener(
    "scroll",
    () => {
      if (isWaiting && !isReading()) draw();
    },
    { passive: true },
  );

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
    // Below the people the page goes on, and when they get less room it moves up. Whoever reads there keeps their place.
    const below = document.querySelector("main > :not([hidden]) .part"),
      topOf = () => below?.getBoundingClientRect().top ?? Infinity;
    const at = scrollY,
      read = element.scrollTop,
      top = topOf(),
      had = wear(LOOKS.at(-1));
    const least = had && Math.max((PHONE.matches ? ON_PHONE : SHARE) * had.people, Math.min(CROWD, had.people));
    const isFine = (free) =>
      !free || (free.page >= PAGE * innerHeight && free.people >= least && free.controls >= had.controls);
    (isWhole ? WHOLE : LOOKS).find((look) => isFine(wear(look))); // if none is, it wears the lowest of them
    const by = at > 0 && top < innerHeight ? topOf() - top : at - scrollY; // at its foot the page was shorter for a moment
    if (by) scrollBy({ top: by, behavior: "instant" }); // by nothing it would still stop a page that glides somewhere
    if (element.scrollTop !== read) element.scrollTop = read; // the lowest look has nothing to scroll
    reading.look();
  }
  addEventListener("resize", fit);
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
    /** The visitor has asked by themselves. What comes back is there to be read before the guide offers anything else. */
    rest() {
      element.hidden = true;
      draw();
    },
    /** The page went to another place. `isKnown` says that its number has been counted before, so it is there at once. */
    moved(place, { isKnown }) {
      timer = clearTimeout(timer);
      isPlace = isPlaceFor(place);
      isCounted = isKnown;
      isLater = isWhole = false;
      draw();
    },
  };
}
