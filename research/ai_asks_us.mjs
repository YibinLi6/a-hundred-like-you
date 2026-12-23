// Plays the visitors of ai-asks-us.md: on a stranger's website, in a real browser, with one AI on
// both sides, and with a copy of our site that has never seen the people it is asked about.
//
//   node research/ai_asks_us.mjs --url http://127.0.0.1:8300/v1 --model qwen3.5-4b
//
//   --rounds 5    how many of the five rounds of 96 visits
//   --rehearse    twelve other visitors instead. It shows everything and keeps nothing
//
// Every visit is kept word for word in data/ai-asks-us/visits. If something interrupts it, the same
// line goes on where it stopped. No key is sent from here. For an AI that needs one, start
// tests/live/with-key.mjs first and give the address that it shows.

import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { Count } from "../shared/count/count.js";
import { describeGroup, sayFigure } from "../shared/count/say.js";
import { ask, openCaller } from "../tests/ask-us/helpers/caller.mjs";
import { openBrowser, openExample } from "../tests/ask-us/helpers/world.mjs";
import { exists, readJson } from "../tools/files.mjs";
import { openTwoYears } from "./two_years.mjs";

const DATA = path.join(import.meta.dirname, "data");
const PAUSES = [5, 20, 60]; // seconds before a visit starts again after the AI broke down
const NOT_NOW = [402, 408, 429]; // too much spent, too slow, too many questions. So a server says no, but not to the question
const OUR_TOOL = "website_count_people_like";
const TO_SEND = ["now", "disability", "sex"]; // what docs/ASK-US.md asks other sites to say about a person

const { values: options } = parseArgs({
  options: {
    url: { type: "string" }, model: { type: "string" },
    rounds: { type: "string", default: "5" }, rehearse: { type: "boolean", default: false },
  },
});
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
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
  const people = {}, best = [];
  for (const { goal, about, like_them, like_them_people, everyone } of questions) {
    if (!people[goal]) await count.table(goal);
    const answer = count.answer(goal, about), like = groupOf(answer);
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

/** Waits until nobody else is using the AI. Only llama.cpp can tell. */
async function untilFree() {
  const slots = async () => (await fetch(new URL("/slots", options.url))).json();
  while (Array.isArray(await slots().catch(() => null)) && (await slots()).some((slot) => slot.is_processing)) await wait(0.5);
}

/** One visitor comes, asks, and reads the answer. Null if the AI broke down meanwhile. */
async function visit(browser, address, says) {
  const caller = await openCaller(browser, address);
  const asked = [];
  let broken = false;
  const isForAI = (request) => request.url() === `${options.url}/chat/completions`;
  caller.page.on("request", (request) => {
    if (isForAI(request)) asked.push(request.postDataJSON());
    else opened.add(new URL(request.url()).pathname);
  });
  caller.page.on("requestfailed", (request) => { broken ||= isForAI(request); });
  const isRefused = (status) => status >= 500 || NOT_NOW.includes(status);
  caller.page.on("response", (response) => { broken ||= isForAI(response.request()) && isRefused(response.status()); });
  try {
    const { text, seconds, cards } = await ask(caller, says).catch((error) => {
      if (error.name !== "TimeoutError") throw error;
      return { text: "", seconds: null, cards: [] };
    });
    if (broken) return null;
    const ours = asked.filter(({ tools = [] }) => tools.some((tool) => tool.function.name === OUR_TOOL));
    const results = ours.flatMap(({ messages }) => messages.filter(({ role }) => role === "tool"));
    return {
      sent: [...new Set(ours.map(({ messages }) => messages.find(({ role }) => role === "user").content))],
      replies: [...new Set(results.map(({ content }) => replyIn(content)).filter(Boolean))],
      answer: text,
      seconds,
      ...(cards.length > 1 ? { cards: cards.length } : {}),
    };
  } finally {
    await caller.close();
  }
}

function replyIn(result) {
  try {
    return JSON.parse(result).result.reply;
  } catch {
    return null; // our action failed, and the assistant was told so
  }
}

async function visitUntilDone(browser, address, says) {
  for (const pause of [...PAUSES, null]) {
    await untilFree();
    const seen = await visit(browser, address, says);
    if (seen) return seen;
    if (pause) await wait(pause);
  }
  throw new Error("The AI doesn't answer any more. Is it still running?\nEvery visit so far is kept, and the same line goes on.");
}

async function rehearse(browser, address, visitors) {
  for (const { question, goal, says } of visitors.filter(({ round }) => round === 1)) {
    const { sent, replies, answer, seconds } = await visitUntilDone(browser, address, says);
    console.log(`--- ${question}, ${goal}, ${seconds} seconds\n${says}\n`);
    console.log(`Sent to us: ${sent.join(" | ")}\nOur reply: ${replies.join(" | ")}\n\nRead: ${answer}\n`);
  }
  console.log(`Files opened meanwhile:\n${[...opened].sort().join("\n")}`);
}

async function run(browser, address, visitors, about) {
  const file = path.join(DATA, "ai-asks-us", "visits", `${options.model}.jsonl`);
  await mkdir(path.dirname(file), { recursive: true });
  if (!await exists(file)) await writeFile(file, `${JSON.stringify({ model: options.model, asked: today(), ...about })}\n`);
  const [, ...lines] = (await readFile(file, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
  const done = new Set(lines.map(({ round, question }) => `${round} ${question}`));
  const isLeft = ({ round, question }) => round <= Number(options.rounds) && !done.has(`${round} ${question}`);
  const left = visitors.filter(isLeft);
  console.log(`${options.model}: ${left.length} visitors to come, ${done.size} were here before`);
  for (const [before, { round, question, says }] of left.entries()) {
    const seen = await visitUntilDone(browser, address, says);
    await appendFile(file, `${JSON.stringify({ round, question, ...seen })}\n`);
    if (before % 24 === 23) console.log(`${before + 1} of ${left.length} at ${new Date().toTimeString().slice(0, 8)}`);
  }
}

const today = () => new Date().toLocaleDateString("sv"); // the day on this computer, as 2026-12-23

if (!options.url || !options.model) {
  console.error("Please say where the AI answers and what it is called there: --url http://127.0.0.1:8300/v1 --model name");
  process.exit(1);
}
options.url = options.url.replace(/\/+$/, "");
const { questions } = await readJson(path.join(DATA, "ai-alone", "questions.json"));
const visitors = await readJson(path.join(DATA, "ai-asks-us", "visitors.json"));
const copy = await openTwoYears();
let example, browser, code = 0;
try {
  const { people, best } = await check(copy.origins.main, questions);
  console.log(`The copy has ${copy.about.desks} desks, with operations from ${copy.about.from} to ${copy.about.to}.`);
  console.log(`For all ${questions.length} people it counts exactly what it should.`);
  example = await openExample({ ask: copy.origins.main, router: options.url, model: options.model });
  browser = await openBrowser();
  if (options.rehearse) await rehearse(browser, example.address, visitors.rehearsal);
  else await run(browser, example.address, visitors.questions, { copy: { ...copy.about, people }, best });
} catch (error) {
  console.error(error.message);
  code = 1;
} finally {
  await browser?.close();
  await example?.close();
  await copy.close();
}
process.exit(code);
