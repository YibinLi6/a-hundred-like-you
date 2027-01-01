// What the page hears in the first messages of languages.json: Punjabi, Urdu, Arabic, Bengali, Gujarati and Tamil, for which
// our own code has no words. They go through whole turns of the main page's guide, in Node: the runtime, the agents and the
// visit are the real ones, and a visitor's page asks for the same. ../visit/helpers/understanding.mjs says what is right.

import { answered, askEach, messagesIn, sayHowLong } from "./exam.mjs"; // before the next ones: they put a web of their own in the place of the real one
import { compare, hearing, sums as sumsOf } from "../visit/helpers/understanding.mjs";
import { close } from "../agents/helpers/web.mjs";

// Nobody has labelled these messages for the other things that compare() looks at.
const NOT_LABELLED = { about: "unclear", life: [], life_maybe: [], urgent: false, urgent_what: "" };

const askWith = (withAi) => (messages, options) =>
  askEach(
    messages,
    async (message) => {
      const heard = await hearing(message.text, { withAi });
      // Without an AI, or when it gives out, the page goes on by code. That is no answer of the AI.
      return withAi && heard.error
        ? { failed: heard.error }
        : { heard, found: compare({ ...message, ...NOT_LABELLED }, heard) };
    },
    options,
  );

/**
 * The page with the AI of its free allowance. `url` stands in the place of our relay, unless it is our relay.
 *
 * :param options: as in askEach()
 * :return: the messages, each with `seconds`, what the page `heard` and what compare() `found`. When no model answered it
 *   has `failed` instead
 */
export const askLanguages = askWith(true);
/** The same page without an AI. */
export const askCode = askWith(false);

export function sums(rows) {
  const { goals, whole, messages } = sumsOf(
    answered(rows).map((row) => ({ said: { ...row, ...NOT_LABELLED }, found: row.found })),
  );
  return { messages, ...goals, whole, no_answer: rows.length - messages };
}

/** What came of it, in a few lines. */
export function sumUp(rows) {
  const line = (name, some) => {
    const { said, right, asked, missed, invented } = sums(some);
    return `${name}: heard ${right} of ${said} wishes and worries, asked about ${asked}, missed ${missed}, made up ${invented}`;
  };
  return [
    ...Object.entries(Object.groupBy(rows, ({ language }) => language)).map(([language, some]) => line(language, some)),
    line("all", rows),
    sayHowLong(rows),
  ].join("\n");
}

const list = (some) => some.join(", ") || "nothing";
const line = ({ id, language, english, failed, found }) =>
  failed
    ? `no   ${id} ${language} ${failed}: ${english}`
    : `${found.missed.length || found.invented.length ? "no " : "yes"}  ${id} ${language} heard ${list(found.right)}; missed ${list(found.missed)}; made up ${list(found.invented)}: ${english}`;

const brief = ({ id, language, heard, found, failed, seconds }) =>
  failed
    ? { id, language, failed, seconds }
    : {
        id,
        language,
        joint: heard.joint,
        goals: heard.goals,
        unasked: heard.unasked,
        questions: heard.questions,
        right: found.right,
        asked: found.asked,
        missed: found.missed,
        invented: found.invented,
        seconds,
      };

export const LANGUAGES = {
  file: "tests/live/languages.json",
  ...messagesIn("languages.json"),
  ask: askLanguages,
  askCode,
  line,
  brief,
  sums,
  sumUp,
  close,
};
