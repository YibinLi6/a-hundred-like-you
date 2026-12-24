// "Is this about you, or somebody else?" The page asks it where the visitor's own words leave it open, see whose.js.
// One tap says it. Without one the page speaks to the visitor, so nobody has to answer.

import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { mayBeFor, THEM } from "./whose.js";

/** :param onTap: what the scene around it writes anew after a tap */
export function askForWhom(page, onTap = () => {}) {
  const question = t`Is this about you, or somebody else?`;
  const button = (isMine) => el("button", { type: "button", onClick: () => { page.itIsFor(isMine ? null : mayBeFor(page)); draw(); onTap(); } });
  const [mine, theirs] = [true, false].map(button);
  const element = el("div", { class: "for-whom", hidden: true }, el("p", { class: "t-label" }, question),
    el("div", { class: "switch across", role: "group", "aria-label": question }, mine, theirs));

  /** The buttons stay the same ones, so that whoever is at one of them still is when the scene is written anew. */
  function draw() {
    const person = mayBeFor(page);
    element.hidden = !person;
    if (!person) return;
    fill(mine, t`It's for me`);
    fill(theirs, person === THEM ? t`It's for somebody else` : t`It's for my ${t(person)}`);
    mine.setAttribute("aria-pressed", String(page.forMe));
    theirs.setAttribute("aria-pressed", String(Boolean(page.whose)));
  }
  return { element, draw };
}
