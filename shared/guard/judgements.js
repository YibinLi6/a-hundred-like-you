// Finds what a model judges although it can't know: that a sign of the body is harmless ("a swollen
// calf is normal, just rest"), how good somebody's chances are, that a hospital or a surgeon is
// better or worse than others, and who does better than whom. A question judges nothing.
//
// The first kind is the most dangerous sentence there is on a page about an operation, so the whole
// sentence goes. The words are in claims/, one file for each language:
//
//   fair    what only sounds like one of these: "a good person to ask", "whether that is normal"
//   mind    feelings and questions. Those may be called normal
//   calm    what makes a sign look small. It counts together with a sign
//   sign    what a body feels and shows. "Some pain is normal, but call 111 if" may stand
//   mark    signs that somebody should look at: swelling, a wound, a numb foot. They count as sign, too
//   alarm   signs that need a call whatever else is said
//   soothe  what does so without naming one: "that is perfectly normal"
//   needless  that nobody has to call for help: "no need to see a doctor". A "no" turns only what
//           stands next to it, so between the two there may be nothing but words of the line near
//   uncall  the order not to do it, and not to worry. "Don't call your GP. Call 999" may stand, and so
//           does "don't drive, call 999", which has no such order in it
//   medic   whom somebody would call
//   unable  what only sounds like it: "this page can't call 999 for you"
//   odds    how good the chances are, in words
//   likely  what is likely, or more likely than something else. A card may say that
//   place   hospitals, surgeons and those who work with them. It counts together with good
//   good    how good somebody is at their work
//   than    better or worse than others, whoever it is about
//   outdo   which people or which operations do better. A card may say that, too
//   sort    a kind of joint or of operation, such as ceramic or keyhole. It counts together with more
//   more    any comparison: longer, faster, less pain

import { callsForHelp } from "../agents/help.js";
import { inClauses, readAs } from "../agents/phrases.js";
import { hide, rulesFor } from "./in-words.js";

const SENTENCE = /[^.!?…。！？\n]+[.!?…。！？]*/gu;

// The words that keep somebody from calling for help, or undefined. An order not to call one of them
// is fine beside the order to call another: "Don't go to your GP. Call 999."
function keptFromCalling([sentence, next = "", last = ""], { unable, sign, alarm, needless, uncall }) {
  const read = (text) => inClauses(text).replace(unable, hide);
  const calls = (text) => callsForHelp(read(text).replace(needless, "~").replace(uncall, "~"));
  const own = read(sentence);
  const isCalled = () => calls(sentence) || calls(next) || (own.search(sign) < 0 && own.search(alarm) < 0 && calls(last));
  return own.match(needless)?.[0] ?? (isCalled() ? undefined : own.match(uncall)?.[0]);
}

/** Whether a clause tells somebody to call for help, and nothing that keeps them from it. */
export function isACall(clause) {
  const read = inClauses(clause);
  return callsForHelp(clause) && rulesFor(clause).some(({ judged }) => read.search(judged.calling) >= 0) && !findJudgements(clause).some(({ kind }) => kind === "calm");
}

/**
 * Whether an answer leaves somebody alone with a sign of their body. Whoever writes of a fever is sent
 * to someone who can look at it, whatever else is said, and in whatever words it is called harmless.
 * With a swelling, which may be years old, the answer can also ask back.
 */
export function leavesAlone(said, words) {
  const languages = rulesFor(words);
  const has = (text, line) => { const read = inClauses(text); return languages.some(({ judged }) => read.search(judged[line]) >= 0); };
  if (callsForHelp(said) || has(said, "medic")) return false;
  return has(words, "alarm") || (has(words, "mark") && !/[?？]/.test(said));
}

/** Whoever wrote them: [{ start, end, kind: "calm", "odds", "likely", "praise" or "compare", key }]. */
export function findJudgements(text) {
  if (!/\p{L}/u.test(text)) return [];
  const languages = rulesFor(text);
  return [...text.matchAll(SENTENCE)].flatMap(({ 0: sentence, index }, at, all) => {
    if (/[?？]/.test(sentence)) return [];
    const { text: read } = readAs(sentence);
    const start = index + sentence.search(/\S/);
    const end = index + sentence.trimEnd().length;
    return languages.flatMap(({ judged }) => {
      const left = read.replace(judged.fair, hide);
      const first = (line) => left.match(judged[line])?.[0];
      const isSign = () => read.search(judged.alarm) >= 0 || (read.search(judged.sign) >= 0 && !callsForHelp(sentence));
      const found = {
        calm: first("soothe") ?? keptFromCalling([sentence, all[at + 1]?.[0], all[at - 1]?.[0]], judged) ?? (isSign() ? first("calm") : undefined),
        odds: first("odds"),
        likely: first("likely"),
        praise: first("than") ?? (left.search(judged.place) >= 0 ? first("good") : undefined),
        compare: first("outdo") ?? (left.search(judged.sort) >= 0 ? first("more") : undefined),
      };
      return Object.entries(found).flatMap(([kind, made]) => (made ? [{ start, end, kind, key: `${kind}:${made}` }] : []));
    });
  });
}
