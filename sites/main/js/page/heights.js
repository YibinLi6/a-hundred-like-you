// On a phone people get what the words leave of the window. The guide's bar grows and shrinks with what it
// says, so the stylesheet does that sum (answer.css). What it can't know is how high the words are.

import { onResize } from "../../ui/dom.js";

/** How the words above the people make room on a low phone, one step after the other: from not at all to "lowest" (answer.css). */
const STEPS = [[], ["low"], ["low", "lower"], ["low", "lower", "lowest"]];
/** So high should a hundred people be there with the switch below them in sight: this share of the window's width, and no more pixels than this. */
const SHARE = 0.45,
  ENOUGH = 208;
/** How high the guide's bar is with nothing but its message box, in rem. */
const BOX = 4.75;
/** Where the people stand below the words, and the switch below the people. */
const ONE_COLUMN = matchMedia("(max-width: 40rem), (max-width: 48rem) and (min-height: 30.01rem)");

/**
 * Tells the stylesheet how far down people begin, how high the next step is, and what stands between the two.
 * `words` are the parts above the people and the next step. `beside` is the one with the switch, in the view that has one,
 * and `answers` are the buttons of a question that stands there instead.
 */
export function heights({ look, stand, next, beside = null, answers = null, words }) {
  const root = document.documentElement; // as high as the window is at least, whatever the bars of a phone's browser do
  const also = document.createElement("div"); // where the last steps put what became of the others, and who is like the visitor. Who listens has it in the heading
  also.className = "also";
  also.setAttribute("aria-hidden", "true");
  if (beside) stand.after(also);

  function tell() {
    const people = stand.getBoundingClientRect(),
      last = next.getBoundingClientRect();
    look.style.setProperty("--above", `${people.top + scrollY}px`);
    look.style.setProperty("--between", `${beside ? beside.offsetHeight : last.top - people.bottom}px`);
    look.style.setProperty("--last", `${last.height}px`);
    if (!answers) return;
    const { top, bottom } = look.getBoundingClientRect(),
      end = answers.getBoundingClientRect().bottom; // both before anything moves
    look.style.setProperty("--top", `${top + scrollY}px`);
    look.style.setProperty("--after", `${bottom - end}px`);
  }

  /**
   * Takes as many steps as it needs until the people and the switch have their room. `measure` writes the words of
   * both sides of the switch, those to be shown last, and returns { title } for each: how high it makes the heading.
   */
  function makeRoom(measure) {
    let needs;
    for (const step of ONE_COLUMN.matches ? STEPS : [[]]) {
      for (const name of STEPS.at(-1)) look.classList.toggle(name, step.includes(name));
      needs = measure();
      const above =
        stand.getBoundingClientRect().top + scrollY + Math.max(...needs.map(({ title }) => title)) - needs.at(-1).title;
      const box = BOX * parseFloat(getComputedStyle(root).fontSize);
      if (root.clientHeight - box - above - beside.offsetHeight >= Math.min(SHARE * innerWidth, ENOUGH)) break;
    }
    const waits = look.classList.contains("lowest")
      ? ".who, .others, .still"
      : look.classList.contains("lower")
        ? ".others, .still"
        : "none";
    also.replaceChildren(...[...look.querySelectorAll(`.result :is(${waits})`)].map((part) => part.cloneNode(true)));
    return needs;
  }

  onResize([document.querySelector(".top"), next, ...words], tell); // a frame too late for new words: whoever writes them calls tell()
  return { tell, makeRoom };
}
