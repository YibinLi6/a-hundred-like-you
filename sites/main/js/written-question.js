// Looks through what our go-between has written (go-between.js), before anybody sees it. It has read what strangers wrote
// on their website, so nothing of it is trusted. "For this you'd have to …" is a sentence of ours, and so is the question
// on the slip below it. Both can only be about something that a body does, and both about the same.

import { isPersonal } from "../agents/personal.js";
import { NUMBER_WORDS } from "../guard/number-words.js";
import { mayBeSaid } from "./their-words.js";

/** What a body does, in everyday words. Which of these something asks of it is not in our code: the go-between finds that out. */
const MOVES =
  "balance|bend|bowl|carry|climb|crawl|crouch|cycle|dance|drive|fly|get (?:down|in|into|off|on|onto|out|over|up)|go (?:down|up)|hike|jog|kick|kneel|lean|lie (?:down|flat|on)|lift|paddle|pedal|pick up|pull|push|put on|reach|ride|row|run|sail|sit|skate|ski|sleep|squat|stand|stay on|step|stoop|stretch|swim|twist|wade|walk";
const NEEDS = new RegExp(`^(?:${MOVES})\\b[a-z ]*$`),
  ASKS = /^(?:When|How|How soon|How long) can people [a-z ,'’]+$/;
/** So many characters have room in one line each. */
const MOST = { needs: 30, question: 90 };
/** What neither of them may say, whatever else it says: that is for the visitor and their doctors. */
const NOT_OURS = /\b(?:be|never|not|operations?|surgery)\b/;
const isNumber = (word) => NUMBER_WORDS.has(word) && word !== "on"; // "on" is ten in Turkish

/**
 * What it has written, as { needs, desk, question }. Null when it has found nothing to ask, and when anything is wrong.
 *
 * :param said: its words: see ../agents/hundred.hocon
 * :param joint: the visitor's own, "knee" or "hip"
 * :param name: the name of the website whose answer it has read
 */
export function questionIn(said, { joint, name }) {
  const after = (title) => new RegExp(`^${title}: *(.*?)[.?]*$`, "m").exec(said)?.[1] ?? "";
  const needs = after("NEEDS").replace(/^[A-Z]/, (letter) => letter.toLowerCase()),
    desk = after("ASK").toLowerCase(),
    asks = after("QUESTION");
  // Our code knows best whose joint it is, so the end of the question is always ours.
  const question = `${asks.replace(/ after (?!.* after ).*$/, "")} after a new ${joint}?`;
  const isFine = (sentence) =>
    !NOT_OURS.test(sentence) &&
    !sentence.toLowerCase().includes(name.toLowerCase()) &&
    !sentence
      .toLowerCase()
      .split(/[^a-z]+/)
      .some(isNumber) &&
    !isPersonal(sentence) &&
    mayBeSaid(sentence);
  const moves = needs.match(new RegExp(`\\b(?:${MOVES})\\b`, "g")) ?? [],
    isSame = moves.some((move) => new RegExp(`\\b${move.split(" ")[0].replace(/e$/, "")}`).test(asks)); // "drive" and "driving"
  return NEEDS.test(needs) &&
    needs.length <= MOST.needs &&
    ["recovery", "evidence"].includes(desk) &&
    ASKS.test(question.slice(0, -1)) &&
    question.length <= MOST.question &&
    isSame &&
    [`For this you'd have to ${needs}.`, question].every(isFine)
    ? { needs, desk, question }
    : null;
}
