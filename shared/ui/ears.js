// What a screen reader says by itself, wherever its user is just then. A page has one voice for that,
// because two of them say the same thing twice, or one waits until the other has finished.
//
//   tell("12 of 100 people could kneel.");
//   tell("Asking the desks.", () => isBusy);     only if that is still so when the line has its turn
//
// When the focus moves, a screen reader stops in the middle of what it was saying. So a line waits until
// the page has gone where it goes. Later it leaves the page again, or somebody who reads on line by line
// would come across it a second time.

import { el } from "./dom.js";

/** So long a line waits for the focus, in milliseconds, */
const SETTLED = 300;
/** and so long it stays there. Something long may have to be finished before a slow voice comes to it. */
const SAID = 30_000;

/** Nobody hears what is behind an open dialog. So the line goes into the one in front. */
const front = () => [...document.querySelectorAll("dialog:modal")].at(-1) ?? document.body;

const voiceIn = (part) => part.querySelector(":scope > .voice");
function giveVoice(part) {
  const voice = el("div", { class: "ears voice", role: "log" });
  part.insertBefore(voice, part.querySelector(":scope > #guide")); // whoever goes to the end of the page wants the buttons there
  part.addEventListener("close", () => voice.replaceChildren()); // a dialog that opens again has nothing old to say
}
if (globalThis.document) giveVoice(document.body); // a build script may read this file, too, and has no page

/** `still` is asked when the line has its turn. Returns a function that takes the line back, and tells whether it had its turn. */
export function tell(text, still = () => true) {
  let line = null,
    isOver = false;
  const wait = () => {
    setTimeout(say, SETTLED);
  };
  function say() {
    if (isOver || !still()) return;
    if (!voiceIn(front())) {
      giveVoice(front()); // it has to be there for a while before anything in it is heard
      return wait();
    }
    line = el("p", {}, text);
    voiceIn(front()).append(line);
    setTimeout(() => line.remove(), SAID);
  }
  wait();
  return () => {
    isOver = true;
    line?.remove();
    return line !== null;
  };
}
