// What the guide says instead of advice or a promise. shared/guard/advice.js tells them apart.

import english from "./languages/en.js";

export { advises, learnToRead } from "../guard/advice.js";

/** In English. The other languages have it as notOurs, too. */
export const NOT_OURS = english.notOurs;
