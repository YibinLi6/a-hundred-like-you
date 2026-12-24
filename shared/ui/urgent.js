// The one thing that is more important than any page of ours: a sign that needs help now. The numbers to
// call come first and are the largest thing there is. On a phone a tap on one dials it, here and in the bar.

import { el, fill } from "./dom.js";
import { panel } from "./panel.js";
import { t } from "./translate.js";

const NUMBER = /(?<!\d)(999|111|116 123)(?!\d)/;
const dial = (number, words = number, look = null) => el("a", { class: look, href: `tel:${number.replace(/\s/g, "")}` }, words);

/** All numbers of a notice, the one to call first in front. */
const numbersOf = ({ call, also, lines }) => [...new Set([...also.map((one) => one.call), call, ...lines.at(-1).text.split(NUMBER).filter((_, i) => i % 2)])];

/** Someone who writes of wanting to die needs people to talk to, not an alarm: who answers, and where. */
const helplines = ({ call, also }) => el("div", { class: "helplines" },
  [...also, { name: t`If something could happen now`, call }].map(({ name, call: number }) => dial(number, [el("b", {}, number), NAMES[name] ?? name])));
/** The Samaritans have the same name everywhere. */
const NAMES = { "NHS 111, mental health option": t`NHS 111, mental health option` };

/** What the notice says, in the visitor's language first and then in English. The numbers in it dial, too, unless they stand `above`. */
const sentences = ({ lines, alone }, above) => lines.map(({ lang, text }, line) => el("p", { class: alone || line ? "t-lead" : "t-head", id: `urgent-${line}`, lang },
  text.split(NUMBER).map((part, i) => (i % 2 && !above.includes(part) ? dial(part) : part))));

/** `goOn()` is called when the visitor wants an answer to their words all the same. */
export function urgentNotice({ goOn }) {
  const sheet = panel({ name: "urgent", title: "", close: "" });
  const onward = ({ alone }, look) => el("button", { class: look, type: "button", onClick: () => {
    sheet.close();
    goOn();
  } }, alone ? t`Go on with this page` : t`It is not happening now. Go on`);
  return {
    /** For the guide's bar, when the notice was closed without an answer: the numbers before the words, the way on after them. */
    bar: (notice) => ({ first: numbersOf(notice).map((number) => dial(number, t`Call ${number.replace(" ", "\u00a0")}`, "btn small")), ways: [onward(notice, "btn small line")] }),
    /** Shows what shared/agents/urgent.js found. */
    open(notice) {
      const { call, alone } = notice;
      sheet.element.classList.toggle("alone", alone);
      fill(sheet.title, alone ? t`Please talk to someone now` : t`Call ${dial(call)} now`);
      const says = sentences(notice, alone ? numbersOf(notice) : [call]);
      fill(sheet.body, alone && helplines(notice), says, el("div", {}, onward(notice, "btn line")));
      sheet.element.setAttribute("aria-describedby", says.map(({ id }) => id).join(" ")); // a screen reader says all of it at once
      sheet.open();
    },
  };
}
