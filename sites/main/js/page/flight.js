// The way of a letter. In the guide's bar somebody small holds it out. When the answer is there, the page shows the
// same people large (found.js): then the one who holds it grows into place, the letter goes over to the one behind the
// desk, and only then something comes back. For eyes only: nobody has to wait for it, and nothing of it can be reached.

import { calm } from "../../ui/dom.js";

/** So long the letter is on its way, and the one who sent it grows, in milliseconds. */
const FLIES = 460,
  GROWS = 380;
/** What comes back waits for the letter so long, in milliseconds. */
export const AFTER = 330;
/** So far back somebody stands who is about to reach for an answer. See `take` in scenes.css. */
const BACK = "translateX(-1.75rem)";
/** What a letter looks like wherever it is. */
const LOOKS = ["font", "letterSpacing", "lineHeight", "color", "backgroundColor", "padding", "boxSizing", "textWrap"];

let held = null;

/** Remembers where the letters are held out: `letters` is [{ kind, slip }], by the kind of website, and `giver` the picture of the one who does. */
export function hold(letters, giver) {
  held = calm()
    ? null
    : {
        window: [innerWidth, innerHeight],
        giver: giver.getBoundingClientRect(),
        letters: letters.map(({ kind, slip }) => {
          const { left, top, width, height } = slip.getBoundingClientRect(),
            copy = slip.cloneNode(true),
            style = getComputedStyle(slip);
          for (const name of LOOKS) copy.style[name] = style[name];
          Object.assign(copy.style, {
            position: "fixed",
            left: `${left}px`,
            top: `${top}px`,
            width: `${width}px`,
            height: `${height}px`,
            margin: 0,
            overflow: "clip",
            zIndex: 9,
            pointerEvents: "none",
            transformOrigin: "100% 40%",
          });
          [...slip.children].forEach((part, i) => {
            if (!part.getClientRects().length) copy.children[i].style.display = "none";
          }); // what is not to be seen there stays so
          copy.setAttribute("aria-hidden", "true");
          return { kind, copy, width, right: left + width, middle: top + 0.4 * height };
        }),
      };
}

/** Whether letters are held out that can go to these kinds of websites, in the window as it is. */
export const canFly = (kinds) =>
  held !== null &&
  !calm() &&
  String(held.window) === String([innerWidth, innerHeight]) &&
  held.letters.some(({ kind, width }) => width > 0 && kinds.includes(kind));

/** Where a picture will be when nothing moves it any more. */
function placeOf(picture) {
  const { left, top, right, bottom, height } = picture.getBoundingClientRect(),
    { m41, m42 } = new DOMMatrix(getComputedStyle(picture).transform);
  return { left: left - m41, right: right - m41, top: top - m42, bottom: bottom - m42, height };
}

/** The letters go to `clerks`, { kind: picture }, and `sender` is the large picture of the one who held them. */
export function fly({ sender, clerks }) {
  const { giver, letters } = held;
  held = null;
  if (sender.offsetHeight && giver.height) {
    const to = placeOf(sender);
    sender.animate(
      {
        transform: [
          `translate(${giver.right - to.right}px, ${giver.bottom - to.bottom}px) scale(${giver.height / to.height})`,
          BACK,
        ],
        transformOrigin: ["100% 100%", "100% 100%"],
      },
      { duration: GROWS, easing: "cubic-bezier(.4, 0, .2, 1)" },
    );
  }
  for (const { kind, copy, right, middle } of letters) {
    const clerk = clerks[kind];
    if (!clerk?.offsetHeight) continue;
    const to = placeOf(clerk),
      x = to.left + 10 - right,
      y = to.top + 0.42 * to.height - middle;
    document.body.append(copy);
    const away = () => copy.remove();
    copy
      .animate(
        [
          { transform: "none", easing: "cubic-bezier(.45, 0, .7, .6)" },
          {
            transform: `translate(${0.45 * x}px, ${0.62 * y - 26}px) rotate(-3deg) scale(.8)`,
            offset: 0.5,
            easing: "cubic-bezier(.3, .4, .3, 1)",
          },
          { transform: `translate(${x}px, ${y}px) rotate(2deg) scale(.24)`, opacity: 1, offset: 0.9 },
          { transform: `translate(${x + 14}px, ${y}px) rotate(2deg) scale(.2)`, opacity: 0 },
        ],
        { duration: FLIES, fill: "forwards" },
      )
      .finished.then(away, away);
  }
}
