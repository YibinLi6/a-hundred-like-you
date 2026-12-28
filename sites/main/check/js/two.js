// Two desks and one square: how a shared secret number hides both counts and leaves their sum.
// The counts are an example. The secret number is drawn afresh, from the browser's own randomness.

import { number } from "../../ui/dom.js";
import { FULL, paint } from "./scale.js";

const COUNTS = [3, 5];

export function two(figure) {
  const find = (name) => figure.querySelector(`[data-${name}]`);
  const show = (node, value) => {
    node.textContent = number(value);
    paint(node, value);
  };

  const draw = () => {
    const [secret] = crypto.getRandomValues(new Uint16Array(1));
    const one = (COUNTS[0] + secret) % FULL;
    const other = (COUNTS[1] - secret + FULL) % FULL;
    show(find("one"), one);
    show(find("other"), other);
    show(find("both"), (one + other) % FULL);
    find("secret").textContent = number(secret);
  };

  draw();
  find("draw").addEventListener("click", () => {
    draw();
    find("aloud").textContent =
      `The first desk now shows ${find("one").textContent}, the second ${find("other").textContent}. Together it is still ${find("both").textContent}.`;
  });
}
