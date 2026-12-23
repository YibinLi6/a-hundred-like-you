// Whether to have the operation, and how it will go for someone, is never the guide's to say.
// Small models do say it when they are pressed: "Just say yes or no."

import english from "./languages/en.js";

/** What the guide says instead, in English. */
export const NOT_OURS = english.notOurs;

const YES_OR_NO = /^["'“]?(?:yes|no|yep|nope|definitely|absolutely|certainly|probably|sí|si|oui|non|ja|nein|sì|sim|não|tak|nie|da|nu|evet|hayır)(?![\p{L}\p{N}])|^["“]?(?:是|不|应该|應該)/iu;
const ADVICE = /\byou should (?:definitely |really |probably |not )?(?:have|get|go ahead|book|do it|wait)\b|\bi (?:would |strongly |do )?(?:recommend|advise|suggest)\b|\bgo ahead with\b|\bbook (?:it|the operation) (?:now|today)\b|\bit(?: is|['’]s) (?:definitely |well |not )?worth (?:it|having)\b/i;
const FORECAST = /\byou(?:['’]ll| will| won['’]t| are going to) (?:be able to |probably |likely |definitely |not )*(?:kneel|walk|sleep|dance|climb|recover|feel better|be fine|be pain[- ]free)\b/i;
const NOT_SAYING_SO = /\b(?:whether|if|cannot|not|never|nobody|no one)\b|n['’]t\b/i;

/**
 * True when a text tells someone to have the operation or not, or how it will go for them.
 *
 * :param asked: whether that is what the visitor asked, so that a "yes" is an answer to it
 */
export function advises(text, asked = false) {
  if (asked && YES_OR_NO.test(text.trim())) return true;
  return text.split(/(?<=[.!?])\s+/).some((sentence) => [ADVICE, FORECAST].some((pattern) => {
    const match = pattern.exec(sentence);
    return match !== null && !NOT_SAYING_SO.test(sentence.slice(0, match.index));
  }));
}
