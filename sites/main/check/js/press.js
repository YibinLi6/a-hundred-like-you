// The buttons of the experiments. Every press counts: also one that comes before the button works, and one
// during which its words change.

/** `soon`: it only waits, and looks switched off. `off`: it is. */
function set(button, { soon = false, off = false } = {}) {
  button.classList.toggle("soon", soon);
  if (soon) button.setAttribute("aria-disabled", "true");
  else button.removeAttribute("aria-disabled");
  button.disabled = off;
}

/** These buttons can't do anything until `works` is called. What is pressed meanwhile, js/early.js keeps. */
export function wait(...buttons) {
  for (const button of buttons) set(button, { soon: true });
}

/** These buttons work from now on. If one of them was pressed too early, that press happens now. */
export function works(...buttons) {
  for (const button of buttons) set(button);
  const pressed = buttons.find((button) => button.classList.contains("kept"));
  pressed?.classList.remove("kept");
  pressed?.click();
}

/** These buttons are of no use, because what they need can't be had. The page has to say why. */
export function fails(...buttons) {
  for (const button of buttons) {
    set(button, { off: true });
    button.classList.remove("kept");
  }
}

/**
 * Gives a button other words. The text in it stays the same piece of the page: Safari forgets a press if the
 * text on which it began is taken away while the button is down, even if the same words come back.
 */
export function relabel(button, words) {
  if (button.firstChild.data !== words) button.firstChild.data = words;
}
