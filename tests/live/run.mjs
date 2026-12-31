// Plays visits against a real model, through the real runtime and in a real browser, and
// says what came of them. Any server that speaks the OpenAI protocol will do.
//
//   node tests/live/run.mjs --url http://127.0.0.1:8300/v1 --model qwen3.5-4b
//
//   --runs 5            how often each visit is played
//   --set first         "first" (first messages), "page" (questions about the page itself),
//                       "screen" (what people say about a figure on the screen), "compared" (the
//                       same figure for other people), "back" (what a desk asks back), "whole" (whole
//                       visits) or "all"
//                       Four more are no part of "all". They need no browser, ask once about each message, and may
//                       ask our relay online, too, at most 20 times a minute:
//                       "alarms-unseen" (the exam for the listener, alarms-unseen.json), "goodbyes" (its exam on
//                       farewells, goodbyes.json), "alarms" (the messages it has practised with, alarms.json) and
//                       "languages" (first messages in six languages that our code has no words for,
//                       languages.json). docs/WHAT-THE-AI-ADDS.md says what they are for
//   --visits file.mjs   plays the first list of visits that this file exports, instead of a set
//   --only text         only visits whose name contains the text, or messages with it in their English
//   --parallel 2        visits played at the same time
//   --out file.json     writes every detail there
//   --page address      uses a page that is being served already, such as
//                       http://localhost:8100/dev/agents, instead of building one
//   --real-cards        uses the desks' own cards instead of the sample cards
//   --free              plays them on our free allowance: no key, and every call goes through
//                       the relay in worker/, which this starts. At the end it runs out
//   --without-ai        plays them with no model at all. That shows what the page makes of the words it
//                       knows, and so what a model adds
//
// The model must run on this computer: no key is sent, and nothing leaves it. Only the messages of those four, which
// nobody has lived through, may go to our relay.

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { spentIn } from "../../shared/agents/spent.js";
import { openBrowser, openSites } from "../agents/helpers/sites.mjs";
import { openAllowance } from "./allowance.mjs";
import { take, writeResult } from "./exam.mjs";
import { judge, judgeAskedBack } from "./judge.mjs";
import { ABOUT_THE_PAGE, ASKED_BACK, COMPARED, FIRST_MESSAGES, ON_SCREEN, WHOLE_VISITS } from "./visits.mjs";

const { values: options } = parseArgs({
  options: {
    url: { type: "string", default: "http://127.0.0.1:8300/v1" },
    model: { type: "string", default: "qwen3.5-4b" },
    runs: { type: "string", default: "5" },
    set: { type: "string", default: "all" },
    visits: { type: "string" },
    only: { type: "string", default: "" },
    parallel: { type: "string", default: "2" },
    out: { type: "string" },
    page: { type: "string" },
    "real-cards": { type: "boolean", default: false },
    free: { type: "boolean", default: false },
    "without-ai": { type: "boolean", default: false },
  },
});
const model = options["without-ai"] ? "no AI, only the words the page knows" : options.model;

const EXAMS = {
  alarms: async () => (await import("./alarms.mjs")).PRACTICE,
  "alarms-unseen": async () => (await import("./alarms.mjs")).UNSEEN,
  goodbyes: async () => (await import("./alarms.mjs")).GOODBYES,
  languages: async () => (await import("./languages.mjs")).LANGUAGES,
};
if (Object.hasOwn(EXAMS, options.set)) {
  const exam = await EXAMS[options.set]();
  const result = await take(exam, {
    url: options.url,
    model: options.model,
    isWithoutAi: options["without-ai"],
    only: options.only,
  });
  if (options.out) await writeResult(options.out, result);
  await exam.close?.();
  process.exit(0);
}

const HOSPITAL = "RTD"; // a desk that has enough people for every question
const RELAY_PORT = 8284;
const SETS = {
  first: FIRST_MESSAGES,
  page: ABOUT_THE_PAGE,
  screen: ON_SCREEN,
  compared: COMPARED,
  back: ASKED_BACK,
  whole: WHOLE_VISITS,
};
const own =
  options.visits && Object.values(await import(pathToFileURL(path.resolve(options.visits)).href)).find(Array.isArray);
const visits = (own || SETS[options.set] || Object.values(SETS).flat()).filter((visit) =>
  visit.name.includes(options.only),
);

/** Everything the judge needs to know about the visit. */
const state = () => {
  const { visit } = window.dev;
  return {
    joint: visit.joint,
    goals: visit.goals,
    cards: visit.cards.map((card) => card.ref),
    figures: visit.figures.map((figure) => figure.ref),
    answers: visit.goals.filter((goal) => goal.question && visit.shown(goal.question)).map((goal) => goal.question),
    compared: visit.comparison?.open ?? null,
    sheet: visit.sheet,
  };
};

/** An entry of the log as it goes into the file with every detail. */
const brief = ({ agent, kind, reply, failed, ms, what }) => ({
  agent: agent || kind,
  reply,
  failed,
  ms,
  ...(kind === "partner" ? { what } : {}),
});

async function play(browser, address, visit) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const steps = [];
  const faults = [];
  page.on("pageerror", (error) => faults.push(error.message));
  // Local servers say how many tokens a call took only when asked, and the runtime does not ask.
  await context.route(`${options.url}/chat/completions`, async (route) => {
    const body = route.request().postDataJSON();
    await route
      .continue({ postData: JSON.stringify({ ...body, stream_options: { include_usage: true } }) })
      .catch(() => {});
  });
  try {
    await page.goto(address);
    await page.waitForFunction(() => document.body.dataset.ready === "yes", null, { timeout: 30_000 });
    await page.evaluate(
      async ({ url, model, hospital, free, withoutAi }) => {
        if (!free && !withoutAi) await window.dev.agents.keys.save({ provider: "local", address: url, model });
        if (withoutAi && window.dev.agents.mode !== "none") throw new Error("This page has an AI.");
        if (free && window.dev.agents.mode !== "free") throw new Error("This page has no free allowance.");
        window.dev.agents.askVisitor = async ({ kind }) => {
          if (kind === "hospital") window.dev.visit.setHospital(hospital);
          return "allow";
        };
      },
      {
        url: options.url,
        model: options.model,
        hospital: visit.hospital ?? HOSPITAL,
        free: options.free,
        withoutAi: options["without-ai"],
      },
    );

    for (const step of visit.steps) {
      if (step.keep) {
        await page.evaluate(async (question) => {
          const { visit } = window.dev;
          for (const goal of visit.goals) if (goal.state === "heard") visit.keep(goal.id);
          for (const ask of visit.toAsk()) visit.tap(ask.name, ask.answers[0].value);
          if (!question) return;
          await visit.answer(question);
          visit.go("answer", question);
        }, step.answer);
        continue;
      }
      const started = Date.now();
      if (step.agree) {
        // A visitor says yes to what they want, and not to what somebody has only guessed from their words.
        const wants = visit.steps.flatMap(({ goals = [] }) => goals);
        const { asks, log } = await page.evaluate(
          async ({ desk, wants }) => {
            const { agents, visit } = window.dev,
              known = agents.log.length;
            for (const goal of visit.goals)
              if (goal.state === "heard" && wants.includes(goal.question)) visit.keep(goal.id);
            const offer = agents.offers.find(({ site }) => site.kind === desk);
            if (!offer) throw new Error("The guide offers nothing.");
            await agents.ask([offer.id]);
            const asking = () => agents.log.find(({ asks }) => asks)?.asks ?? null;
            while (asking()?.state === "open")
              await new Promise((resolve) => {
                setTimeout(resolve, 50);
              });
            return { asks: asking(), log: agents.log.slice(known) };
          },
          { desk: step.agree, wants },
        );
        const { tokensIn, tokensOut, measured } = spentIn(log),
          { ok, problems, facts } = judgeAskedBack({ step, asks, log });
        steps.push({
          say: `(yes to the ${step.agree} desk)`,
          ok,
          problems,
          seconds: (Date.now() - started) / 1000,
          tokensIn,
          tokensOut,
          measured,
          ...facts,
          log: log.map(brief),
        });
        continue;
      }
      const before = await page.evaluate(state);
      const { turn, log } = await page.evaluate(async (say) => {
        const { agents } = window.dev;
        const known = agents.log.length;
        const turn = await agents.send(say);
        return { turn, log: agents.log.slice(known) };
      }, step.say);
      const seconds = (Date.now() - started) / 1000;
      const after = await page.evaluate(state);
      const { tokensIn, tokensOut, measured } = spentIn(log);
      const { ok, problems, facts } = judge({ step, before, after, turn, log });
      steps.push({
        say: step.say,
        ok,
        problems,
        seconds,
        tokensIn,
        tokensOut,
        measured,
        ...facts,
        goals: after.goals.map(({ quote, question, closest, by }) => ({ quote, question, closest, by })),
        log: log.map(brief),
      });
    }
  } catch (error) {
    faults.push(error.message);
  } finally {
    await context.close();
  }
  return { visit: visit.name, steps, faults };
}

/** The allowance is used up in the middle of a visit: what the visitor reads, and what still works. */
async function runOut(browser, address, allowance) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(address);
    await page.waitForFunction(() => document.body.dataset.ready === "yes");
    allowance.empty();
    return await page.evaluate(async () => {
      const { agents, visit } = window.dev;
      const heard = [];
      agents.on("relay", ({ state }) => heard.push(state));
      const { text, byWords, error } = await agents.send("I want to kneel in my garden again. It is for a new knee.");
      return {
        heard,
        text,
        byWords,
        error: error?.code,
        goals: visit.goals.map(({ question }) => question),
        mode: agents.mode,
      };
    });
  } finally {
    await context.close();
  }
}

/** Runs a list of jobs, a few at a time, and keeps their order. */
async function inParallel(jobs, most, onDone) {
  const results = new Array(jobs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: most }, async () => {
      while (next < jobs.length) {
        const mine = next;
        next += 1;
        results[mine] = await jobs[mine]();
        onDone(results[mine]);
      }
    }),
  );
  return results;
}

const mean = (numbers) => (numbers.length ? numbers.reduce((sum, number) => sum + number, 0) / numbers.length : 0);
const count = (items, test) => items.filter(test).length;

function table(results) {
  const rows = [
    [
      "what was said",
      "right",
      "right agent",
      "exact quotes",
      "by words",
      "struck",
      "calls",
      "tokens in",
      "tokens out",
      "seconds",
    ],
  ];
  const byStep = new Map();
  for (const { visit, steps } of results) {
    steps.forEach((step, i) => {
      const name = steps.length > 1 ? `${visit}: ${i + 1}` : visit;
      if (!byStep.has(name)) byStep.set(name, []);
      byStep.get(name).push(step);
    });
  }
  for (const [name, steps] of byStep) {
    const agents = steps.filter((step) => step.rightAgent !== undefined);
    const quotes = steps.filter((step) => step.quotes);
    rows.push([
      name,
      `${count(steps, (step) => step.ok)} of ${steps.length}`,
      agents.length ? `${count(agents, (step) => step.rightAgent)} of ${agents.length}` : "",
      quotes.length
        ? `${quotes.reduce((sum, step) => sum + step.exactQuotes, 0)} of ${quotes.reduce((sum, step) => sum + step.quotes, 0)}`
        : "",
      String(count(steps, (step) => step.byWords) || ""),
      String(steps.reduce((sum, step) => sum + step.struck.length, 0) || ""),
      mean(steps.map((step) => step.calls)).toFixed(1),
      String(Math.round(mean(steps.map((step) => step.tokensIn)))),
      String(Math.round(mean(steps.map((step) => step.tokensOut)))),
      mean(steps.map((step) => step.seconds)).toFixed(1),
    ]);
  }
  const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column].length)));
  return rows
    .map((row) =>
      row
        .map((cell, column) => cell.padEnd(widths[column]))
        .join("  ")
        .trimEnd(),
    )
    .join("\n");
}

let allowance = null;
const openRelay = async ({ main }) => {
  allowance = await openAllowance({ port: RELAY_PORT, origin: main, modelUrl: options.url, model: options.model });
  return { relay: allowance.address };
};
const sites = options.page
  ? null
  : await openSites({ sampleCards: !options["real-cards"], before: options.free ? openRelay : undefined });
const browser = await openBrowser({ online: Boolean(options.page) }); // that page can be on the internet
let code = 0;
try {
  const address = options.page || `${sites.origins.main}/dev/agents`;
  const jobs = Array.from({ length: Number(options.runs) }, () => visits)
    .flat()
    .map((visit) => () => play(browser, address, visit));
  const results = await inParallel(jobs, Number(options.parallel), ({ visit, steps, faults }) => {
    const bad = steps.flatMap((step, i) => step.problems.map((problem) => `${i + 1}: ${problem}`));
    console.log(
      `${bad.length || faults.length ? "no " : "yes"}  ${visit}${bad.length ? `: ${bad.join("; ")}` : ""}${faults.length ? ` [${faults.join("; ")}]` : ""}`,
    );
  });
  const steps = results.flatMap((result) => result.steps);
  console.log(`\n${model}\n${table(results)}`);
  console.log(
    `\n${count(steps, (step) => step.ok)} of ${steps.length} steps went right. ${steps.reduce((sum, step) => sum + step.struck.length, 0)} invented figures were struck.`,
  );
  if (allowance) console.log("\nThe allowance is used up:", await runOut(browser, address, allowance));
  if (options.out)
    await writeFile(
      options.out,
      `${JSON.stringify({ model, when: new Date().toISOString(), runs: Number(options.runs), results }, null, 1)}\n`,
    );
} catch (error) {
  console.error(error);
  code = 1;
} finally {
  await browser.close();
  await sites?.close();
  await allowance?.close();
}
process.exit(code);
