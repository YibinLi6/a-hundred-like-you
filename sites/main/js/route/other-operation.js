// "What are my odds of kneeling after a shoulder replacement?" asks about an operation that we have no figure for, and the
// one for a new knee would be taken for it. What counts as an operation on another part of the body stands in
// shared/agents/topics/, for each language.
//
// Whoever had such an operation earlier still asks about their knee or hip: "I had a shoulder replacement in 2020, can I
// kneel after this one?" "Since my back operation I can't bend." So a sentence counts only when it asks, names no knee and
// no hip, and has none of these words of somebody's own past. The words are folded.

import { fold } from "../../agents/quotes.js";
import { isElsewhere } from "../../agents/topics.js";

const MORE = /\b(?:ivf|fiv|in[ -]vitro|heart bypass|pacemaker)\b|试管婴儿|試管嬰兒/;
const EARLIER = new RegExp(
  [
    String.raw`\b(?:(?:19|20)\d\d`,
    String.raw`had|having had|since|ago|already|earlier|previous|last (?:year|month|summer|winter|spring|autumn)|my (?!odds|chances?|risks?|figures?|numbers?)`,
    String.raw`hatten?|gehabt|wurden?|worden|seit|vor|schon|meine[mnrs]?(?! (?:chancen?|aussicht\w*|risik\w*))`,
    String.raw`tuve|tenido|operaron|operad[oa]|desde|hace|ya|mi(?! (?:probabilidad|riesgo))`,
    String.raw`eue?|depuis|il y a|deja|operee?|ma|mon(?! risque)`,
    String.raw`avut[oa]|fa|gia|operat[oa]|mia|mio(?! rischio)`,
    String.raw`tive|fiz|fui|ja|minha|meu(?! risco)`,
    String.raw`mial[ae]m|przesz[le]\w*|temu|juz|moj(?:a|ej)`,
    String.raw`am avut|am fost|de cand|acum|deja|mea`,
    String.raw`oldum|olmustum|gecirdim|gecirmistim|beri|once|ameliyatim\w*)\b`,
    String.raw`[过過](?!程)|以前|之前|去年|年前|已[经經]|我的(?!机会|機會|几率|概率|可能)`,
  ].join("|"),
);

// German and Turkish kneel with the word for a knee.
const KNEELS = /\b(?:hin|nieder)?knie(?:n|t|e ich)\b|\bdiz\w* (?:ustu\w* )?cok\w*/g;

/** Whether somebody asks about an operation on another part of the body, and not about one that they had before this one. */
export function asksOnAnotherOperation({ finder }, words) {
  if (finder.jointIn(fold(words).text.replace(KNEELS, " "))) return false;
  const isOn = (sentence) => isElsewhere(sentence) || MORE.test(fold(sentence).text);
  return isOn(words) && finder.asking(words).some(isOn) && !EARLIER.test(fold(words).text);
}
