// A row of buttons of which exactly one is pressed.

import { el } from "../../ui/dom.js";

/**
 * :param label: what the choice is about, for people who can't see it
 * :param options: a list of { value, name }
 * :param pick: called with the value of the button that was pressed
 */
export function switchOf({ label, options, chosen, pick }) {
  const buttons = options.map(({ value, name }) =>
    el("button", { type: "button", "aria-pressed": String(value === chosen), onclick: () => press(value) }, name),
  );
  function press(value) {
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(options[i].value === value)));
    pick(value);
  }
  return el("div", { class: "switch across", role: "group", "aria-label": label }, buttons);
}
