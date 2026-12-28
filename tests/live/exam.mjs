// What the exams in this folder share: they give a model one message after the other, without a browser, at a pace that
// our relay takes, and write down what was heard. alarms.mjs and languages.mjs say what is asked, and what is right.

import { readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { originsOf } from "../../tools/origins.mjs";

const online = globalThis.fetch; // languages.mjs puts a web of its own in the place of it, so this file comes first there

/** Between two calls to our relay, in milliseconds. It takes 30 a minute from one address, and somebody else may be there, too. */
export const PAUSE = 3_000;

/** The messages of an exam, and `about`, which says who wrote them and what they are good for. */
export const messagesIn = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));

/** Our relay answers only our own websites, and not too often. Any other server gets the calls as fast as it answers. */
export function mannersFor(url) {
  const { main, relay } = originsOf("prod");
  return url === relay ? { origin: main, pause: PAUSE } : {};
}

/**
 * Goes through the messages, one after the other. Until it is done, every call for an AI goes to `url`.
 *
 * :param hear: gets a message and comes to what was heard in it. `failed` in there says why no model has answered
 * :param url: a server that speaks the OpenAI protocol, or our relay. Not needed where nobody asks an AI
 * :param origin: the website it is asked for
 * :param pause: milliseconds for each call, from the beginning of one message to that of the next
 * :param onAnswer: called with each row as soon as it is there
 * :return: the messages, each with what was heard and with `seconds`
 */
export async function askEach(messages, hear, { url, model, origin = null, pause = 0, onAnswer = () => {} } = {}) {
  const before = globalThis.fetch,
    rows = [];
  let calls = 0;
  globalThis.fetch = (address, options = {}) => {
    if (!String(address).endsWith("/chat/completions")) return before(address, options);
    calls += 1;
    return online(`${url}/chat/completions`, {
      ...options,
      headers: { ...options.headers, ...(origin && { Origin: origin }) },
      body: JSON.stringify({ ...JSON.parse(options.body), model }),
    });
  };
  try {
    for (const message of messages) {
      const started = performance.now();
      calls = 0;
      const heard = await hear(message).catch((error) => ({ failed: error.message })),
        took = performance.now() - started;
      const row = { ...message, ...heard, seconds: Math.round(took) / 1000 };
      rows.push(row);
      onAnswer(row);
      if (message !== messages.at(-1))
        await new Promise((go) => {
          setTimeout(go, Math.max(0, pause * calls - took));
        });
    }
  } finally {
    globalThis.fetch = before;
  }
  return rows;
}

export const answered = (rows) => rows.filter(({ failed }) => !failed);

/** How long the answers took, and how many never came. */
export function sayHowLong(rows) {
  const seconds = answered(rows)
      .map((row) => row.seconds)
      .sort((one, other) => one - other),
    at = (part) => (seconds[Math.floor(seconds.length * part)] ?? 0).toFixed(1);
  return `seconds: ${at(0.5)} in the middle, nine in ten under ${at(0.9)}. No answer: ${rows.length - seconds.length} of ${rows.length}`;
}

/**
 * Takes an exam: with the AI, and with our own code alone, which costs nothing.
 *
 * :param exam: { file, messages, ask, askCode, line, brief, sums, sumUp }. ask() and askCode() come to the rows, line()
 *   says one of them in the terminal, and brief() is what a file keeps of it. The rest of the message stands in `file`
 * :param only: only messages with this text in their language or their English
 * :return: what resultText() writes
 */
export async function take(exam, { url, model, isWithoutAi = false, only = "", say = console.log }) {
  const messages = exam.messages.filter(({ language, what = "", english }) =>
    `${language} ${what} ${english}`.includes(only),
  );
  const part = async (name, ask, options) => {
    const rows = await ask(messages, { ...options, onAnswer: (row) => say(exam.line(row)) });
    say(`\n${name}\n${exam.sumUp(rows)}\n`);
    return { when: new Date().toISOString(), sums: exam.sums(rows), rows: rows.map(exam.brief) };
  };
  const code_alone = await part("our code alone, no AI", exam.askCode);
  return {
    messages: exam.file,
    ...(!isWithoutAi && { with_ai: { model, ...(await part(model, exam.ask, { url, model, ...mannersFor(url) })) } }),
    code_alone,
  };
}

/** A result as a file, with one line for each message. */
export function resultText(result) {
  const parts = Object.entries(result).map(([name, part]) => {
    if (!part.rows) return `${JSON.stringify(name)}: ${JSON.stringify(part)}`;
    const { rows, ...rest } = part;
    return `${JSON.stringify(name)}: {\n${Object.entries(rest)
      .map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},\n`)
      .join("")}  "rows": [\n${rows.map((row) => `    ${JSON.stringify(row)}`).join(",\n")}\n  ]\n}`;
  });
  return `{\n${parts.join(",\n")}\n}\n`;
}
export const writeResult = (file, result) => writeFile(file, resultText(result));
