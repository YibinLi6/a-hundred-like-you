// Every press counts: also one that comes before the page is ready, and one during which the words in the
// button change.
//
// This file is there before all others. What the experiments need can take a second or two, and until then
// their buttons have the class "soon". A press on one of them shows that it counts, and happens as soon as
// the button works. Of several the last one counts.

let early = null;

document.addEventListener("click", (event) => {
  const button = event.target.closest(".soon");
  if (!button) return;
  event.stopPropagation();
  keep(button);
}, { capture: true });

function keep(button) {
  early?.classList.remove("kept");
  early = button;
  early?.classList.add("kept");
}

/** `soon`: it only waits, and looks switched off. `off`: it is. */
function set(button, { soon = false, off = false } = {}) {
  button.classList.toggle("soon", soon);
  if (soon) button.setAttribute("aria-disabled", "true");
  else button.removeAttribute("aria-disabled");
  button.disabled = off;
}

/** These buttons can't do anything until `works` is called. */
export function wait(...buttons) {
  for (const button of buttons) set(button, { soon: true });
}

/** These buttons work from now on. If one of them was pressed too early, that press happens now. */
export function works(...buttons) {
  for (const button of buttons) set(button);
  if (!buttons.includes(early)) return;
  const pressed = early;
  keep(null);
  pressed.click();
}

/** These buttons are of no use, because what they need can't be had. The page has to say why. */
export function fails(...buttons) {
  for (const button of buttons) set(button, { off: true });
  if (buttons.includes(early)) keep(null);
}

/**
 * Gives a button other words. The text in it stays the same piece of the page: Safari forgets a press if the
 * text on which it began is taken away while the button is down, even if the same words come back.
 */
export function relabel(button, words) {
  if (button.firstChild.data !== words) button.firstChild.data = words;
}
