// How well our go-between reads what another team's website has answered: does it see what the body has to do for it, and does
// it ask the one of our two desks that knows about that? Somebody else writes the answers, so that nobody who words its
// instructions has seen them. So this prints totals, and nothing of the answers unless it is told to.
//
//   node tests/live/between.mjs answers.json            the totals
//   node tests/live/between.mjs answers.json --show     what it missed, too, word for word
//   node tests/live/between.mjs                         the same for between.json. Its instructions were worded with those
//                                                       answers in sight, so how well it does there says little
//
//   --runs 3        how often it reads each answer
//   --url, --model  another server that speaks the OpenAI protocol, and its model. Without them it asks our relay online, as
//                   our page does, at most 20 times a minute
//
// The file is a list of answers, each as { joint, wants, website, says, desk, needs } or { joint, wants, website, says, nothing }:
//
//   joint     the visitor's: "knee" or "hip"
//   wants     what they want to do again, in their own words, or ""
//   website   the name of the website that has answered
//   says      its answer
//   desk      the desk that should be asked: "recovery" or "evidence"
//   needs     words of which the question has to hold one, or how they begin: "driv" for drive and driving
//   nothing   true where there is nothing to ask

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { agentIn } from "../../shared/agents/build/network.mjs";
import { plainText } from "../../shared/guard/plain-text.js";
import { isStarted } from "../../tools/files.mjs";
import { originsOf } from "../../tools/origins.mjs";
import { LlmClient } from "../../vendor/skills/agentify-website/runtime/llm.js";
import { load, read } from "../agents/helpers/source.mjs";
import { answered, askEach, mannersFor, sayHowLong } from "./exam.mjs";

const { GoBetween } = await load("sites/main/js/go-between.js");
const NETWORK = read("sites/main/agents/hundred.hocon");

const silent = { start: () => ({}), update() {}, end() {}, fail() {} },
  nobody = () => {};

/** One answer of a website goes to our go-between, with everything around it as it is on the page. Comes to what the page has of it then. */
async function hear({ joint, wants, website, says }) {
  let failed, said;
  const entry = { id: 1, whose: "partner", to: "https://website.example", site: website, reply: { text: says } };
  const aside = async ({ agent, words, within, signal, through }) => {
    const client = through(new LlmClient({ baseUrl: "", publisherFunded: true, trace: silent })); // askEach() knows where it goes
    const messages = [
      { role: "system", content: agentIn(NETWORK, agent).instructions.trim() },
      { role: "user", content: words },
    ];
    try {
      const { content } = await client.chat({
        messages,
        signal: AbortSignal.any([signal, AbortSignal.timeout(within)]),
      });
      return (said = plainText(content).trim());
    } catch (error) {
      failed = error.message;
      return null;
    }
  };
  await new GoBetween({
    visit: { joint, finder: { english: true }, on: nobody },
    offers: { wish: wants || null, isAnswered: () => false },
    agents: { log: [entry], heard: null, on: nobody, emit: nobody, aside },
  }).notice(entry);
  return { failed, said, next: entry.next };
}

/** What a visitor would get, and whether it is right. Each of these has a line of its own in the totals. */
const OUTCOMES = {
  asked: "asks the right desk about what the body has to do",
  quiet: "has nothing to ask where there is nothing",
  missed: "had nothing to ask where there was something",
  invented: "asked where there was nothing",
  "other desk": "asked the other desk",
  "other move": "asked about something else",
  refused: "wrote a question that our code did not let through",
};
const RIGHT = ["asked", "quiet"];
export const isRight = ({ outcome }) => RIGHT.includes(outcome);

const has = (question, words) => new RegExp(`\\b(?:${words.join("|")})`, "i").test(question);
function outcomeOf({ desk, needs, nothing }, { state, isRefused, desk: asked, question }) {
  if (isRefused) return "refused";
  if (state !== "open") return nothing ? "quiet" : "missed";
  return nothing ? "invented" : !has(question, needs) ? "other move" : desk !== asked ? "other desk" : "asked";
}

/**
 * Has each answer read `runs` times. The other options are as in askEach(). Comes to one row for each time: the answer, with
 * `said`, `next` and `outcome`, or with `failed` when no AI has answered.
 */
export async function askBetween(answers, { runs = 3, ...options }) {
  const all = answers.flatMap((answer, n) => Array.from({ length: runs }, () => ({ ...answer, n: n + 1 })));
  return askEach(
    all,
    async (answer) => {
      const heard = await hear(answer);
      return heard.failed ? { failed: heard.failed } : { ...heard, outcome: outcomeOf(answer, heard.next) };
    },
    options,
  );
}

/** The totals, in which no word of an answer stands. */
export function sumUp(rows) {
  const there = answered(rows),
    byAnswer = Object.values(Object.groupBy(rows, ({ n }) => n)),
    right = there.filter(isRight).length;
  const always = byAnswer.filter((some) => some.every(isRight)).length;
  return [
    `${byAnswer.length} answers of websites, read ${rows.length} times. Right ${right} times, and every time for ${always} of ${byAnswer.length}.`,
    ...Object.entries(OUTCOMES).map(
      ([name, what]) => `  ${String(there.filter(({ outcome }) => outcome === name).length).padStart(3)}  ${what}`,
    ),
    sayHowLong(rows),
  ].join("\n");
}

/** What it missed, word for word. */
export const sayMisses = (rows) =>
  rows
    .filter((row) => !isRight(row))
    .map(
      ({ n, joint, wants, website, says, desk, needs, nothing, failed, outcome, said }) =>
        `${n}. ${failed ? `No answer: ${failed}` : `It ${OUTCOMES[outcome]}.`}\n   ${joint}, "${wants}", ${website}: ${says}\n   right: ${nothing ? "nothing" : `${desk}, ${needs.join(" or ")}`}\n   it wrote: ${said?.replace(/\s*\n\s*/g, " / ") ?? ""}`,
    )
    .join("\n\n");

/** The answers in a file. Whoever hears that something is wrong there hears no word of them. */
export function answersIn(text) {
  const isList = (words) => Array.isArray(words) && words.length > 0;
  let all;
  try {
    all = JSON.parse(text);
  } catch {
    throw new Error("The file is not JSON."); // the error itself quotes it
  }
  all.forEach(({ joint, website, says, desk, needs, nothing }, i) => {
    const isWhole = ["knee", "hip"].includes(joint) && website && says;
    if (!isWhole || !(nothing || (["recovery", "evidence"].includes(desk) && isList(needs))))
      throw new Error(`Answer ${i + 1} is not complete.`);
  });
  return all;
}

if (isStarted(import.meta)) {
  const {
    values: { show, runs, url, model },
    positionals: [file = new URL("between.json", import.meta.url)],
  } = parseArgs({
    allowPositionals: true,
    options: {
      show: { type: "boolean", default: false },
      runs: { type: "string", default: "3" },
      url: { type: "string", default: originsOf("prod").relay },
      model: { type: "string", default: "@cf/google/gemma-4-26b-a4b-it" },
    },
  });
  const rows = await askBetween(answersIn(readFileSync(file, "utf8")), {
    runs: Number(runs),
    url,
    model,
    ...mannersFor(url),
  });
  if (show) console.log(`${sayMisses(rows)}\n`);
  console.log(sumUp(rows));
}
