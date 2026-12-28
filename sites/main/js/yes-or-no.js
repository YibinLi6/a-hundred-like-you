// Whether somebody has said yes or no and nothing else, in the languages of our guide. Whoever is asked something may
// answer in words, and by voice nobody taps. Whatever is longer than that is for the guide to read.

import { fold } from "../agents/quotes.js";

const WHO = "i|we|he|she|they|it|there",
  HAVE = "tengo|tenho|mam|am"; // Spanish, Portuguese, Polish, Romanian
const YES = new RegExp(
  `^(?:yes|yeah|yep|yup|oui|ja|jawohl|si|sim|tak|da|evet|var)(?: (?:${WHO}|somebody|someone|do|does|have|has|will|are|is|please|${HAVE}|var))*$|^[是有会开对][的啊]?$`,
);
const NO = new RegExp(
  `^(?:no|nope|nah|non|nein|nee|nao|nie|nu|hayir|yok)(?: (?:${WHO}|dont|doesnt|havent|hasnt|wont|arent|isnt|${HAVE}|yok))*$|^(?:no one|nobody)(?: will)?$|^(?:不|不是|没|没有|没有人|不会|不开)[的啊]?$`,
);

/** "yes", "no", or null. */
export function yesOrNo(words) {
  const { text } = fold(words),
    isIt = !/[?？]/.test(words);
  return isIt && YES.test(text) ? "yes" : isIt && NO.test(text) ? "no" : null;
}
