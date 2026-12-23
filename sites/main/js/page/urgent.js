// The one thing that is more important than this page: a sign that needs help now.

import { el, fill } from "../../ui/dom.js";
import { panel } from "../../ui/panel.js";

const dial = (number) => `tel:${number.replace(/\s/g, "")}`;

/** `goOn()` is called when the visitor wants an answer to their words all the same. */
export function urgentNotice({ goOn }) {
  const sheet = panel({ name: "urgent", title: "", close: "" });
  const onward = ({ alone }, look) => el("button", { class: look, type: "button", onClick: () => {
    sheet.close();
    goOn();
  } }, alone ? "Go on with this page" : "It is not happening now. Go on");
  return {
    /** For the caption, when the notice was closed without an answer. */
    button: (notice) => onward(notice, "btn small line"),
    /** Shows what shared/agents/urgent.js found. */
    open(notice) {
      const { call, alone, also, lines } = notice;
      // The words come in the visitor's language first, then in English.
      const [own, english] = lines.map(({ lang, text }, i) => el("p", { class: alone || i ? "t-lead" : "t-head", lang }, text));
      sheet.element.classList.toggle("alone", alone);
      fill(sheet.title, alone ? "Please talk to someone now" : `Call ${call} now`);
      // Someone who writes of wanting to die needs people to talk to, not an alarm.
      fill(sheet.body, own, alone
        ? [el("div", { class: "helplines" }, [...also, { name: "If something could happen now", call }].map(({ name, call: number }) => el("a", { href: dial(number) }, el("b", {}, number), name))), english, el("div", {}, onward(notice, "btn line"))]
        : [english, el("div", { class: "row" }, el("a", { class: "btn", href: dial(call) }, `Call ${call}`), onward(notice, "btn line"))]);
      sheet.open();
    },
  };
}
