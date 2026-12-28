// "Is this about you, or somebody else?" The page asks it wherever the visitor's own words name somebody, see whose.js.
// Where it is certain whom they mean, that one is chosen, and where it isn't nobody is. One tap puts it right, and nobody
// has to answer.

import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { named, THEM } from "./whose.js";

/** :param onTap: what the scene around it writes anew after a tap */
export function askForWhom(page, onTap = () => {}) {
  const question = t`Is this about you, or somebody else?`;
  const button = (isMine) =>
    el("button", {
      class: "whole-words",
      type: "button",
      onClick: () => {
        page.itIsFor(isMine ? null : named(page));
        draw();
        onTap();
      },
    });
  const [mine, theirs] = [true, false].map(button);
  const element = el("div", { class: "for-whom", hidden: true });
  const asks = [
    el("p", { class: "t-label" }, question),
    el("div", { class: "switch across", role: "group", "aria-label": question }, mine, theirs),
  ];

  /**
   * The buttons stay the same ones, so that whoever is at one of them still is when the scene is written anew.
   *
   * :param isAsked: false while another question comes first
   */
  function draw(isAsked = true) {
    const person = isAsked ? named(page) : null;
    element.hidden = !person;
    if (!person) {
      fill(element);
      return;
    }
    fill(mine, t`It's for me`);
    fill(theirs, person === THEM ? t`It's for somebody else` : t`It's for my ${t(person)}`);
    mine.setAttribute("aria-pressed", String(page.forMe));
    theirs.setAttribute("aria-pressed", String(Boolean(page.whose)));
    if (!element.firstChild) fill(element, asks);
  }
  return { element, draw };
}
