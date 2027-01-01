// The one thing that is more important than any page of ours: a sign that needs help now. The numbers to
// call come first and are the largest thing there is. On a phone a tap on one dials it, here and in the bar.
//
// Our code finds such signs in the visitor's words before any AI has them (shared/agents/urgent.js). An agent
// listens for them, too (shared/agents/listener.js), and what it hears comes here by itself, whatever the page is at.

import { el, fill, isShown } from "./dom.js";
import { panel } from "./panel.js";
import { t } from "./translate.js";

const NUMBER = /(?<!\d)(999|111|116[ \u00a0]123)(?!\d)/;
const dial = (number, words = number, look = null) =>
  el("a", { class: look, href: `tel:${number.replace(/\s/g, "")}` }, words);
/** A text in which every number dials, unless it stands `above`. */
const withNumbers = (text, above = []) =>
  text.split(NUMBER).map((part, i) => (i % 2 && !above.includes(part) ? dial(part) : part));

/** All numbers of a notice, the one to call first in front. */
const numbersOf = ({ call, also, lines }) => [
  ...new Set([
    ...also.map((one) => one.call),
    call,
    ...lines
      .at(-1)
      .text.split(NUMBER)
      .filter((_, i) => i % 2),
  ]),
];

/** Someone who writes of wanting to die needs people to talk to, not an alarm: who answers, and where. */
const helplines = ({ call, also }) =>
  el(
    "div",
    { class: "helplines" },
    [...also, { name: t`If something bad could happen now`, call }].map(({ name, call: number }) =>
      dial(number, [el("b", {}, number), NAMES[name] ?? name]),
    ),
  );
/** The Samaritans have the same name everywhere. */
const NAMES = { "NHS 111, mental health option": t`NHS 111, mental health option` };

/** What the notice says, in the visitor's language first and then in English. */
const sentences = ({ lines, alone }, above) =>
  lines.map(({ lang, text }, line) =>
    el("p", { class: alone || line ? "t-lead" : "t-head", id: `urgent-${line}`, lang }, withNumbers(text, above)),
  );

/**
 * `agents` and `guide` are those of the page: whatever the listener hears stands in the guide's bar, too, for whoever closes
 * the notice.
 *
 * goOn()   is called when the visitor wants an answer to their words all the same. After the notice about wanting to die it
 *          is not: that one only closes, and what they wrote stands where they typed it. No AI reads it unless they send it again
 * where()  the box they typed in, as { putBack(words), focus() }. It is the guide's, unless the page has another one
 * also()   resolves to what else stands in the notice our code has found, or to null. The notice does not wait for it. It is
 *          help(notice), which returns { title, says, goOn }: an element for each place, or null
 */
export function urgentNotice({ agents, guide, goOn, where = () => guide, also = async () => null }) {
  const sheet = panel({
    name: "urgent",
    title: "",
    close: "",
    onClose: () => {
      if (sheet.element.classList.contains("alone")) where().focus();
    },
  });
  const putBack = () => where().putBack(agents.transcript.findLast(({ who }) => who === "visitor").text);
  const onward = ({ alone }, look) =>
    el(
      "button",
      {
        class: look,
        type: "button",
        onClick: () => {
          sheet.close();
          if (!alone) goOn();
        },
      },
      alone ? t`Go on with this page` : t`It is not happening now. Go on`,
    );

  function open({ isAlone = false, isHeard = false, lang = null, dir = null }, title, numbers, says, way) {
    sheet.element.classList.toggle("alone", isAlone);
    sheet.element.classList.toggle("heard", isHeard);
    for (const [name, value] of Object.entries({ lang, dir })) {
      if (value) sheet.element.setAttribute(name, value);
      else sheet.element.removeAttribute(name);
    }
    fill(sheet.title, title);
    fill(sheet.body, numbers, says, el("div", {}, way));
    sheet.element.setAttribute(
      "aria-describedby",
      [numbers, ...says].flatMap((part) => (part && part.id) || []).join(" "),
    ); // a screen reader says all of it at once
    sheet.open();
  }

  /** What the listener has heard is said in the visitor's own language, even where the page has none of it, and then in English. */
  function tell({ word, lang, dir, title, goOn: go, numbers = [], lines, below = [] }) {
    const isAlone = word === "TALK",
      say = (all, more = () => ({})) =>
        all.map(({ lang: one, dir: way, text }, place) =>
          el("p", { lang: one, dir: way, ...more(place) }, withNumbers(text)),
        );
    const button = (look) =>
      go &&
      el(
        "button",
        {
          class: look,
          type: "button",
          onClick: () => {
            sheet.close();
            if (isAlone) return;
            guide.call();
            // The scene may have changed behind the notice. Then nothing is left of what had the focus, and it is still on this button.
            const at = document.activeElement;
            if (at === document.body || !isShown(at))
              [...document.querySelectorAll("main h1")].find(isShown)?.focus({ preventScroll: true });
            guide.repeat();
          },
        },
        go,
      );
    guide.call(
      el(
        "div",
        { class: isAlone ? "alone" : word.toLowerCase(), lang, dir },
        say(lines),
        !isAlone && button("btn small line"),
      ),
    );
    if (isAlone) {
      guide.hush(); // no answer is to be read behind it
      putBack();
    }
    if (!title) return;
    const tiles = el(
      "div",
      { class: "helplines", id: "urgent-numbers" },
      numbers.map(({ call, says }) => dial(call, [el("b", { dir: "ltr" }, call), el("span", {}, says)])),
    );
    open(
      { isAlone, isHeard: !isAlone, lang, dir },
      title,
      tiles,
      say(below, (place) => ({ class: "t-lead", id: `urgent-${place}` })),
      button("btn line"),
    );
  }
  agents.on("heard", tell);

  return {
    /** For the guide's bar, when the notice was closed without an answer: the numbers before the words, the way on after them. */
    bar: (notice) => ({
      first: numbersOf(notice).map((number) => dial(number, t`Call ${number.replace(" ", "\u00a0")}`, "btn small")),
      ways: [!notice.alone && onward(notice, "btn small line")],
    }),
    /** Shows what shared/agents/urgent.js found. */
    open(notice) {
      const { call, alone } = notice;
      if (alone) putBack();
      open(
        { isAlone: alone },
        alone ? t`Please talk to someone now` : t`Call ${dial(call)} now`,
        alone && helplines(notice),
        sentences(notice, alone ? numbersOf(notice) : [call]),
        onward(notice, "btn line"),
      );
      const button = sheet.body.querySelector("button");
      also().then((help) => {
        if (!help || !button.isConnected) return; // another notice may have taken its place
        const { title, says, goOn: go } = help(notice);
        if (title) sheet.title.append(title);
        if (says) button.parentElement.before(says);
        if (go) button.append(go);
      });
    },
    /** Ends once no notice stands in front of the page. Nothing else comes in front of one. */
    closed: () =>
      new Promise((go) => {
        if (sheet.element.open) sheet.element.addEventListener("close", go, { once: true });
        else go();
      }),
  };
}
