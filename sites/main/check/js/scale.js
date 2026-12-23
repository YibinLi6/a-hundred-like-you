// The colours of the squares: the whole range from 0 to 65,535 in eight steps of the same size.
// The lowest step is the quiet one. Counts of people are tiny on this scale, so they all fall in it.

/** The arithmetic goes round at this number, as in the kit: after 65,535 comes 0. */
export const FULL = 65_536;

const STEPS = ["#16224E", "#1F5FA8", "#4E8FD0", "#D7301F", "#E4572E", "#F9C22E", "#FFE9B0", "#FFF6E0"];
/** The words on them, light or dark, so that they can be read. */
const WORDS = ["#FFE9B0", "#FFFFFF", "#0F1838", "#FFFFFF", "#0F1838", "#0F1838", "#0F1838", "#0F1838"];
const stepOf = (value) => Math.floor((value * STEPS.length) / FULL);

export const colourOf = (value) => STEPS[stepOf(value)];

/** Gives an element the colour of a number, and words that can be read on it. */
export function paint(node, value) {
  node.style.background = colourOf(value);
  node.style.color = WORDS[stepOf(value)];
}
