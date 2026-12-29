// Plays the visitors of ai-asks-us.md: on a stranger's website, in a real browser, with one AI on
// both sides, and with a copy of our site that has never seen the people it is asked about.
//
//   node research/ai_asks_us.mjs --url http://127.0.0.1:8300/v1 --model qwen3.5-4b
//
//   --rounds 5      how many of the five rounds of 96 visits
//   --people 4      about how many of the four people of each goal somebody asks
//   --at-once 1     how many visitors are there at the same time
//   --minutes 4     lets nobody in after so many minutes, and gives up ten minutes later if somebody is still there.
//                   The same line goes on later
//   --rehearse 12   so many of twelve other visitors instead. It shows everything and keeps nothing. With 0 it only
//                   looks whether the copy counts what it should, and opens no browser
//   --port 8340     the first of twelve ports in a row for the copy of our site. Its addresses are a part of
//                   what the AI reads. So they have to be the same if a visit is to go on where it stopped
//
// Every visit is kept word for word in data/ai-asks-us/visits. If something interrupts it, the same
// line goes on where it stopped, also in the middle of a visit (ai_replies.mjs). No key is sent from here.
// For an AI that needs one, start tests/live/with-key.mjs first and give the address that it shows.

import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { Count } from "../shared/count/count.js";
import { describeGroup, sayFigure } from "../shared/count/say.js";
import { ask, openCaller } from "../tests/ask-us/helpers/caller.mjs";
import { openBrowser, openExample } from "../tests/ask-us/helpers/world.mjs";
import { exists, readJson } from "../tools/files.mjs";
import { connect, openReplies } from "./ai_replies.mjs";
import { openTwoYears } from "./two_years.mjs";

const DATA = path.join(import.meta.dirname, "data");
const PAUSES = [5, 20, 60]; // seconds before a visit starts again after the AI broke down
const LAST_VISITS = 10; // minutes that they get after "--minutes"
const TO_CLOSE = 20; // seconds. On a busy computer Chrome has once not come to its end at all
const OUR_TOOL = "website_count_people_like";
const YES = "Yes, please."; // says a visitor whose assistant has not asked us yet, but perhaps wants to
const TO_SEND = ["now", "disability", "sex"]; // what docs/ASK-US.md asks other sites to say about a person

const { values: options } = parseArgs({
  options: {
    url: { type: "string" },
    model: { type: "string" },
    rounds: { type: "string", default: "5" },
    people: { type: "string", default: "4" },
    "at-once": { type: "string", default: "1" },
    minutes: { type: "string", default: "Infinity" },
    rehearse: { type: "string" },
    port: { type: "string", default: "8340" },
  },
});
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
/** Waits until all of these are closed, but not for ever. */
const closed = (...closing) => Promise.race([Promise.allSettled(closing), wait(TO_CLOSE)]);
/** Every file that a visitor's browser has opened after the walking group's page was there. */
const opened = new Set();

/**
 * Makes sure that the copy knows nobody from 2024/25. For each of the 96 people it has to count exactly
 * what ai_questions.py had counted from the files of the two years before, from exactly as many people.
 *
 * :return: for ai_asks_us.py: { people, best }. `people` says how many answered each question in the copy, and
 *   `best` how our reply about each of the 96 begins if everything arrives that we ask other sites to send
 */
async function check(address, questions) {
  const count = await Count.open({ base: `${address}/` });
  const people = {},
    best = [];
  for (const { goal, about, like_them, like_them_people, everyone } of questions) {
    if (!people[goal]) await count.table(goal);
    const answer = count.answer(goal, about),
      like = groupOf(answer);
    people[goal] = answer.everyone.people;
    const sent = groupOf(count.answer(goal, only(TO_SEND, about)));
    const question = count.catalogue.questions.find(({ id }) => id === goal);
    const them = describeGroup(question, sent);
    best.push(`About six months after a new ${question.joint}, ${sayFigure(sent)} ${them} ${question.can}`);
    const counted = [figure(like), like.people, figure(answer.everyone)].join(", ");
    const wanted = [like_them, like_them_people, everyone].join(", ");
    if (counted !== wanted) {
      throw new Error(`Nobody is asked, because the copy holds other people than those of the two years before.
${goal}, ${JSON.stringify(about)}: the copy counts ${counted}, and it should be ${wanted}.`);
    }
  }
  return { people, best };
}

const only = (traits, about) => Object.fromEntries(Object.entries(about).filter(([trait]) => traits.includes(trait)));
const groupOf = ({ steps, chosen, everyone }) => steps[chosen] ?? everyone;
const figure = (step) => Number.parseInt(sayFigure(step), 10);

/**
 * One visitor comes, asks, and reads the answer. If the assistant has not asked us by then, the visitor says yes once,
 * and what comes of that is in `then`. If the AI broke down meanwhile, there is only `broken`, which says how.
 *
 * :raises: an Error if the AI's server says no and would say so again, for example because enough has been spent
 */
async function visit(browser, address, visitor, replies) {
  const caller = await openCaller(browser, address),
    ai = `${options.url}/chat/completions`;
  caller.page.on("request", (request) => {
    if (request.url() !== ai) opened.add(new URL(request.url()).pathname);
  });
  const calls = await connect(caller.page, ai, nameOf(visitor), replies);
  const say = async (words) => {
    const before = calls.asked.length;
    const heard = await ask(caller, words).catch((error) => {
      if (error.name !== "TimeoutError") throw error;
      return { text: "", seconds: null, cards: [] };
    });
    if (calls.no) {
      if (!(await answersAnything())) throw new Error(`The AI's server says no. ${calls.no}`);
      calls.ended.push(calls.no); // it only takes no more of this conversation, and that is what the visitor gets, too
      calls.no = null;
    }
    return whatHappened(heard, calls.asked.slice(before));
  };
  try {
    const first = await say(visitor.says);
    const then = calls.broken || first.sent.length > 0 || first.seconds === null ? null : await say(YES);
    if (calls.broken) return { broken: calls.broken };
    return { ...first, ...(then ? { then } : {}), ...(calls.ended.length ? { ended: calls.ended } : {}) };
  } finally {
    await closed(caller.close());
  }
}

/** Whether the AI's server still takes a plain question. If not, then no visitor will get an answer from it any more. */
async function answersAnything() {
  const question = {
    model: options.model,
    messages: [{ role: "user", content: "Say yes." }],
    max_completion_tokens: 1000,
  };
  const headers = { "Content-Type": "application/json" };
  return (await fetch(`${options.url}/chat/completions`, { method: "POST", headers, body: JSON.stringify(question) }))
    .ok;
}

const nameOf = ({ round, question }) => `${round} ${question}`;

/** What was sent to us and what we replied, from all that the page has sent to the AI after one message. */
function whatHappened({ text, seconds, cards }, asked) {
  const ours = asked.filter(({ tools = [] }) => tools.some((tool) => tool.function.name === OUR_TOOL));
  const results = ours.flatMap(({ messages }) => messages.filter(({ role }) => role === "tool"));
  return {
    sent: [...new Set(ours.map(({ messages }) => messages.find(({ role }) => role === "user").content))],
    replies: [...new Set(results.map(({ content }) => replyIn(content)).filter(Boolean))],
    answer: text,
    seconds,
    ...(cards.length > 1 ? { cards: cards.length } : {}),
  };
}

function replyIn(result) {
  try {
    return JSON.parse(result).result.reply;
  } catch {
    return null; // our action failed, and the assistant was told so
  }
}

/** Starts a visit again as long as the AI breaks down in it, and gives up if it gets no further several times. */
async function visitUntilDone(browser, address, visitor, replies) {
  let pauses = [...PAUSES],
    furthest = 0;
  for (;;) {
    const seen = await visit(browser, address, visitor, replies);
    if (!seen.broken) return seen;
    const got = replies.of(nameOf(visitor)).length;
    if (got > furthest) [pauses, furthest] = [[...PAUSES], got];
    if (!pauses.length) throw new Error(`The AI doesn't answer any more. Is it still running? ${seen.broken}`);
    await wait(pauses.shift());
  }
}

async function rehearse(browser, address, visitors) {
  const kept = await openReplies();
  for (const visitor of visitors.filter(({ round }) => round === 1).slice(0, Number(options.rehearse))) {
    const { then, ended, ...first } = await visitUntilDone(browser, address, visitor, kept);
    console.log(`--- ${visitor.question}, ${visitor.goal}${ended ? `, not complete: ${ended.join(", ")}` : ""}`);
    for (const [said, { sent, replies, answer, seconds }] of [[visitor.says, first], ...(then ? [[YES, then]] : [])]) {
      console.log(`Says: ${said}\nSent to us: ${sent.join(" | ")}\nOur reply: ${replies.join(" | ")}`);
      console.log(`Reads after ${seconds} seconds: ${answer}\n`);
    }
  }
  console.log(`Files opened meanwhile:\n${[...opened].sort().join("\n")}`);
}

/** The visitors of so many rounds who ask about the first so many people of each goal. */
function chosenFrom(visitors, questions) {
  const seen = {},
    asked = new Set();
  questions.forEach(({ goal }, i) => {
    seen[goal] = (seen[goal] ?? 0) + 1;
    if (seen[goal] <= Number(options.people)) asked.add(i + 1);
  });
  return visitors.filter(({ round, question }) => round <= Number(options.rounds) && asked.has(question));
}

async function run(browser, address, visitors, about) {
  const file = path.join(DATA, "ai-asks-us", "visits", `${options.model}.jsonl`);
  await mkdir(path.dirname(file), { recursive: true });
  if (!(await exists(file)))
    await writeFile(file, `${JSON.stringify({ model: options.model, asked: today(), ...about })}\n`);
  const [, ...lines] = (await readFile(file, "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  const done = new Set(lines.map(nameOf));
  const left = visitors.filter((visitor) => !done.has(nameOf(visitor)));
  console.log(`${options.model}: ${left.length} visitors to come, ${done.size} were here before`);
  const replies = await openReplies(file.replace(/jsonl$/, "log"), done); // git doesn't keep files with this ending
  const minutes = Number(options.minutes),
    end = performance.now() + minutes * 60_000,
    waiting = left.values();
  let came = 0,
    trouble = null;
  const letIn = async () => {
    // one visitor after the other, until nobody is waiting any more
    while (!trouble && performance.now() < end) {
      const { value: visitor, done: nobody } = waiting.next();
      if (nobody) return;
      try {
        const { round, question } = visitor,
          seen = await visitUntilDone(browser, address, visitor, replies);
        await appendFile(file, `${JSON.stringify({ round, question, ...seen })}\n`, { flush: true });
        replies.over(nameOf(visitor));
        came += 1;
        if (came % 24 === 0) console.log(`${came} of ${left.length} at ${new Date().toTimeString().slice(0, 8)}`);
      } catch (error) {
        trouble ??= error; // the others still finish their visits
      }
    }
  };
  const everybody = Promise.all(Array.from({ length: Number(options["at-once"]) }, letIn));
  // If Chrome freezes, the last visitors would wait for ever, and with them whoever needs this computer next.
  await (Number.isFinite(minutes)
    ? Promise.race([
        everybody,
        wait((minutes + LAST_VISITS) * 60).then(() => {
          throw new Error(
            `The last visitors were still waiting ${LAST_VISITS} minutes later. Perhaps the browser is stuck.`,
          );
        }),
      ])
    : everybody);
  await replies.close();
  if (trouble) throw trouble;
  if (came < left.length) console.log(`${came} of ${left.length} came. The same line goes on.`);
}

const today = () => new Date().toLocaleDateString("sv"); // the day on this computer, as 2026-12-23

if (!options.url || !options.model) {
  console.error(
    "Please say where the AI answers and what it is called there: --url http://127.0.0.1:8300/v1 --model name",
  );
  process.exit(1);
}
options.url = options.url.replace(/\/+$/, "");
const { questions } = await readJson(path.join(DATA, "ai-alone", "questions.json"));
const visitors = await readJson(path.join(DATA, "ai-asks-us", "visitors.json"));
const copy = await openTwoYears({ port: Number(options.port) });
let example,
  browser,
  code = 0;
try {
  const { people, best } = await check(copy.origins.main, questions);
  console.log(`The copy has ${copy.about.desks} desks, with operations from ${copy.about.from} to ${copy.about.to}.`);
  console.log(`For all ${questions.length} people it counts exactly what it should.`);
  if (options.rehearse !== "0") {
    example = await openExample({ ask: copy.origins.main, router: options.url, model: options.model });
    browser = await openBrowser();
    if (options.rehearse) await rehearse(browser, example.address, visitors.rehearsal);
    else
      await run(browser, example.address, chosenFrom(visitors.questions, questions), {
        copy: { ...copy.about, people },
        best,
      });
  }
} catch (error) {
  console.error(`${error.message}\nEvery visit so far is kept, and the same line goes on later.`);
  code = 1;
} finally {
  await closed(browser?.close(), example?.close(), copy.close());
}
process.exit(code); // and whatever is left of Chrome ends with it
