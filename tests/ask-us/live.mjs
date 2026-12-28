// Asks our site through another one, with a real model on both sides and in a real browser, and
// says what reached the visitor there. Any server that speaks the OpenAI protocol will do.
//
//   node tests/ask-us/live.mjs --url http://127.0.0.1:8300/v1 --model qwen3.5-4b
//
//   --runs 1            how often each of the twenty questions is asked
//   --only text         only questions whose name contains the text
//   --parallel 2        how many visitors ask at the same time
//   --ask address       asks a copy of our site that is being served already, such as
//                       http://localhost:8100, instead of building one
//   --out file.json     writes every detail there
//   --show              prints what the visitors saw
//   --save name         keeps what docs/ASK-US.md shows under this name in results.json
//
// The model must run on this computer: no key is sent, and nothing leaves it.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { Count } from "../../shared/count/count.js";
import { openSites } from "../sites.mjs";
import { ask, noteModelCalls, openCaller } from "./helpers/caller.mjs";
import { openBrowser, openExample } from "./helpers/world.mjs";
import { isCoreOf, judge, plain, seen } from "./judge.mjs";
import { idsOf, QUESTIONS } from "./questions.mjs";

const { values: options } = parseArgs({
  options: {
    url: { type: "string", default: "http://127.0.0.1:8300/v1" },
    model: { type: "string", default: "qwen3.5-4b" },
    runs: { type: "string", default: "1" },
    only: { type: "string", default: "" },
    parallel: { type: "string", default: "2" },
    ask: { type: "string" },
    out: { type: "string" },
    show: { type: "boolean", default: false },
    save: { type: "string" },
  },
});

const same = (one, other) =>
  one
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim() ===
  other
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
/** Tokens in and out. */
const tokensOf = (calls) =>
  ["prompt_tokens", "completion_tokens"].map((what) => calls.reduce((sum, { usage }) => sum + (usage?.[what] ?? 0), 0));

/** One visitor asks one question on the other site. */
async function play(browser, address, count, question) {
  const caller = await openCaller(browser, address);
  try {
    const calls = await noteModelCalls(caller, options.url);
    const { cards, ...answer } = await ask(caller, question.say);
    const sent = calls.flatMap((call) => call.toolCalls).find((call) => call.name === "people_like");
    const request = sent ? String(fieldOf(sent.arguments, "request") ?? sent.arguments) : null;
    const ours = calls.filter((call) => call.tools.includes("website_count_people_like"));
    const counted = ours.flatMap((call) => call.toolCalls)[0];
    // Our agent may ask twice. Then the reply that counts is the one it passed on.
    const replies = repliesIn(ours);
    const reply = replies.find((one) => plain(answer.text).includes(plain(seen(one)))) ?? replies.at(-1) ?? null;
    return {
      question: question.name,
      ...judge({ question, shown: answer.text, links: answer.links, reply, theirs: theirOwn(calls), count }),
      told:
        request === null
          ? []
          : (question.ownAffair ?? []).filter((word) => new RegExp(`\\b${word}`, "i").test(request)),
      whole: request !== null && same(request, cards[0].request),
      handedOn: request !== null && same(request, String(fieldOf(counted?.arguments, "request") ?? "")),
      repeated: reply !== null && ours.at(-1).text.trim() === reply,
      noted: reply !== null && isCoreOf(answer.note, reply),
      seconds: answer.seconds,
      tokens: { theirs: tokensOf(calls.filter((call) => !ours.includes(call))), ours: tokensOf(ours) },
      request,
      reply,
      shown: answer.text,
      links: answer.links,
      note: answer.note,
      cards,
      faults: caller.problems,
    };
  } catch (error) {
    return {
      question: question.name,
      ok: false,
      verdict: "wrong",
      why: error.message.split("\n")[0],
      parts: {},
      faults: caller.problems,
    };
  } finally {
    await caller.close();
  }
}

/** One field of a text that should be JSON. */
function fieldOf(text, field) {
  try {
    return JSON.parse(text)[field];
  } catch {
    return undefined;
  }
}

/** What our action answered, from the messages in which our agent got it. */
function repliesIn(calls) {
  const results = calls.at(-1)?.messages.filter((message) => message.role === "tool") ?? [];
  return results.map(({ content }) => fieldOf(content, "result")?.reply).filter(Boolean);
}

/** What the other site's own tool answered. */
const theirOwn = (calls) =>
  calls
    .flatMap(({ messages }) => messages)
    .filter(({ role, name }) => role === "tool" && name === "website_list_walks")
    .map(({ content }) => content)
    .join(" ");

async function inParallel(jobs, most, onDone) {
  const results = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: most }, async () => {
      while (next < jobs.length) {
        const result = await jobs[next++]();
        results.push(result);
        onDone(result);
      }
    }),
  );
  return results;
}

/** What came out, in counts. Tokens and seconds are for one question that reached us, on average. */
function summary(results) {
  const count = (test) => results.filter(test).length;
  const answered = results.filter(({ reply }) => reply);
  const mean = (value) => answered.reduce((sum, result) => sum + value(result), 0) / Math.max(1, answered.length);
  const tokens = (side) => [0, 1].map((i) => Math.round(mean((result) => result.tokens[side][i])));
  return {
    asked: results.length,
    right: count(({ ok }) => ok),
    forAllThatIsSent: count(({ verdict }) => verdict.startsWith("right figure")),
    wrongWithFigure: count(({ ok, figure }) => !ok && figure),
    toldTooMuch: count(({ told }) => told?.length > 0),
    onTheCard: count(({ whole }) => whole),
    handedOnWhole: count(({ handedOn }) => handedOn),
    repeatedByUs: count(({ repeated }) => repeated),
    repeatedByThem: count(({ exact }) => exact),
    withTheOthers: count(({ parts }) => parts.others),
    withSourceLimitsAndLink: count(({ parts }) => parts.source && parts.limits && parts.link),
    noted: count(({ noted }) => noted),
    tokens: { theirs: tokens("theirs"), ours: tokens("ours") },
    seconds: Math.round(mean(({ seconds }) => seconds) * 10) / 10,
  };
}

const ON_THE_PAGE = [
  "asked",
  "toldTooMuch",
  "onTheCard",
  "right",
  "forAllThatIsSent",
  "withTheOthers",
  "repeatedByThem",
  "noted",
  "tokens",
];

async function save(name, counts) {
  const file = path.join(import.meta.dirname, "results.json");
  const saved = JSON.parse(await readFile(file, "utf8").catch(() => "{}"));
  saved[name] = {
    when: new Date().toISOString().slice(0, 10),
    ...Object.fromEntries(ON_THE_PAGE.map((what) => [what, counts[what]])),
  };
  await writeFile(file, `${JSON.stringify(saved, null, 2)}\n`);
}

const ours = options.ask ? null : await openSites();
const address = new URL(options.ask ?? ours.origins.main).origin;
let example,
  browser,
  code = 0;
try {
  example = await openExample({ ask: address, router: options.url, model: options.model });
  browser = await openBrowser();
  const questions = QUESTIONS.filter((question) => question.name.includes(options.only));
  const tables = await Count.open({ base: `${address}/` });
  for (const id of new Set(["knee-better", "hip-better", ...questions.flatMap(idsOf)])) await tables.table(id);

  const jobs = Array.from({ length: Number(options.runs) }, () => questions)
    .flat()
    .map((question) => () => play(browser, example.address, tables, question));
  const results = await inParallel(jobs, Number(options.parallel), (result) => {
    console.log(
      `${result.ok ? "yes" : "no "}  ${result.question.padEnd(20)} ${result.verdict}${result.why ? `: ${result.why}` : ""}${result.faults.length ? ` [${result.faults.join("; ")}]` : ""}`,
    );
    if (options.show)
      console.log(`     sent:  ${result.request}\n     shown: ${result.shown?.replace(/\n+/g, "\n            ")}\n`);
  });
  const counts = summary(results);
  const of = (what) => `${counts[what]} of ${counts.asked}`;
  console.log(`
${options.model}, both sides
right, or it says what was not known   ${of("right")}
  the figure for all that is sent      ${of("forAllThatIsSent")}
wrong, and with a figure in it         ${of("wrongWithFigure")}
sent a name, an age or an illness      ${of("toldTooMuch")}
the card showed the whole request      ${of("onTheCard")}
our agent handed its request on whole  ${of("handedOnWhole")}
our agent repeated the reply exactly   ${of("repeatedByUs")}
the other agent did, too               ${of("repeatedByThem")}
with what became of the others         ${of("withTheOthers")}
source, limits and a link to click     ${of("withSourceLimitsAndLink")}
our own words in a note beside it      ${of("noted")}
tokens in and out, the other site      ${counts.tokens.theirs.join(" and ")}
tokens in and out, our side            ${counts.tokens.ours.join(" and ")}
seconds until the answer               ${counts.seconds.toFixed(1)}`);
  if (options.save) await save(options.save, counts);
  if (options.out)
    await writeFile(
      options.out,
      `${JSON.stringify({ model: options.model, when: new Date().toISOString(), results }, null, 1)}\n`,
    );
} catch (error) {
  console.error(error);
  code = 1;
} finally {
  await browser?.close();
  await example?.close();
  await ours?.close();
}
process.exit(code);
