// The numbers of those who help: 999 and 111, those of other countries, and Samaritans.

const NUMBERS = /(?<!\d)(?:999|111|112|911|116 ?123)(?!\d)/;

/** True when a text tells somebody to call for help, in any language. */
export const callsForHelp = (text) => NUMBERS.test(text);
