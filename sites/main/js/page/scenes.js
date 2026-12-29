// The scenes that come after the first words or the first tap.

import { about } from "./about.js";
import { answer } from "./answer.js";
import { found } from "./found.js";
import { heard } from "./heard.js";
import { pain } from "./pain.js";

export const makeScenes = (page) => ({
  heard: heard(page),
  about: about(page),
  answer: answer(page),
  pain: pain(page),
  found: found(page),
});
