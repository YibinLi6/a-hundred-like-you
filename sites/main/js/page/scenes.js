// The scenes that come after the first words or the first tap.

import { about } from "./about.js";
import { answer } from "./answer.js";
import { found } from "./found.js";
import { heard } from "./heard.js";
import { pain } from "./pain.js";

// Their bold words have a file of their own. It comes with them, or the first ones would change their face before the
// reader's eyes. And it is asked for at the same moment in every visit, whatever somebody taps about themselves.
document.fonts.load("700 1em Atkinson").catch(() => {});

export const makeScenes = (page) => ({
  heard: heard(page),
  about: about(page),
  answer: answer(page),
  pain: pain(page),
  found: found(page),
});
