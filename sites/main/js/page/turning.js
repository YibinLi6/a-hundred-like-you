// How one scene takes the place of another, as a page is turned: the old words go, the ground changes, and the new
// words come once they can be read on it, the title first. Only eyes notice. From the first moment the new words
// are in the page, the title has the focus, and nothing of the old scene can be reached any more.

import { calm } from "../../ui/dom.js";

/** So long the old words take to go, in milliseconds. By then they can still be read on what the ground has become. */
const GOES = 100;
/** When the new title comes: where the ground changes, and where it stays. The rest comes a beat later. */
const ON_NEW = 210,
  ON_SAME = 90,
  BEAT = 90;
/** So long after each other the parts of a new question come. */
const STEP = 25;
/** So long words take to be there. */
const COMES = 130;
/** After so long the ground is the new one, and nothing of all this is left. See motion.css. */
const OVER = 420;

let timer = 0,
  old = null;

/** Nothing is on its way any more. */
function over() {
  clearTimeout(timer);
  document.documentElement.classList.remove("turning");
  if (!old) return;
  old.classList.remove("went");
  old.inert = false;
  for (const name of ["top", "height"]) old.style.removeProperty(name);
  old = null;
}

/** The old scene stays to be seen where it is until its words have gone. It is about to be hidden. */
export function leave(section, { isSlow = false } = {}) {
  over();
  if (calm()) return;
  document.documentElement.classList.add("turning");
  timer = setTimeout(over, OVER);
  if (isSlow || !section) return;
  const { top, height } = section.getBoundingClientRect(),
    from = section.offsetParent.getBoundingClientRect().top + scrollY;
  Object.assign(section.style, { top: `${top - from}px`, height: `${height}px` });
  section.classList.add("went");
  section.inert = true;
  old = section;
  section.animate({ opacity: [1, 0] }, { duration: GOES, fill: "forwards" }).finished.then(
    (away) => {
      section.classList.remove("went");
      away.cancel();
    },
    () => {},
  );
}

const show = (one, delay) =>
  one.animate([{ opacity: 0, offset: 0 }], { duration: COMES, delay, easing: "ease-out", fill: "backwards" });

/** The words of the new scene come: the title, then what stands beside it and below. `changes`: the ground does, too. */
export function come(section, { changes }) {
  const title = section.querySelector("h1");
  if (calm() || !title) return;
  const from = changes ? ON_NEW : ON_SAME,
    rest = [];
  for (let at = title; at !== section; at = at.parentElement)
    rest.push(...[...at.parentElement.children].filter((one) => one !== at && !one.matches("[data-moves]"))); // whoever moves into place is there from the start
  show(title, from);
  for (const one of rest) if (one.getBoundingClientRect().top < innerHeight) show(one, from + BEAT);
}

/** Something new stands in a scene that stays, such as the next question: only these parts of it come, one a little after the other. */
export function next(parts) {
  if (calm()) return;
  parts.forEach((one, i) => show(one, i === 0 ? 0 : 50 + i * STEP));
}
