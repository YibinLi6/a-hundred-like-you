// A hidden table as a cloth: one square for each published number, in the colours the main site
// uses for the same numbers. It is drawn while the sites are built, from the file the desk publishes.

import { html } from "./html.mjs";

/** The whole range of a number, 0 to 65,535, in eight steps of the same size. */
export const STEPS = ["#16224E", "#1F5FA8", "#4E8FD0", "#D7301F", "#E4572E", "#F9C22E", "#FFE9B0", "#FFF6E0"];
export const stepOf = (number) => Math.floor((number * STEPS.length) / 65_536);

/** The numbers in a table file: two bytes each, the small one first. */
export function numbersIn(file) {
  return Array.from({ length: file.length / 2 }, (_, i) => file.readUInt16LE(i * 2));
}

/**
 * Draws a table as SVG.
 *
 * :param numbers: the published numbers, or what several tables add up to
 * :param columns: how many squares go in a row
 */
export function cloth(numbers, columns) {
  const rows = Math.ceil(numbers.length / columns);
  const threads = STEPS.map((colour, step) => {
    const squares = Array.from(numbers, (number, i) =>
      stepOf(number) === step ? `M${i % columns} ${Math.floor(i / columns)}h1v1h-1z` : "",
    ).join("");
    return squares && html`<path fill="${colour}" d="${squares}" />`;
  });
  return html`<svg class="cloth" viewBox="0 0 ${columns} ${rows}" aria-hidden="true">${threads}</svg>`;
}
