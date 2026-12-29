// Does an assistant with our lines ask us at once when it should, and leave us alone when it shouldn't? This takes the lines
// out of docs/ASK-US.md, puts them into the walking group's assistant and gives it 38 messages, each in a chat of its own.
// Only the first thing that the model does counts. So nobody is really asked, and it needs neither a browser nor our data.
//
//   node tests/ask-us/at-once.mjs --url http://127.0.0.1:8300/v1 --model qwen3.5-4b
//
//   --parallel 2        how many messages wait for a reply at the same time
//   --show              prints what the model did with each message
//   --save name         keeps what docs/checks/ask-us.md shows under this name in results.json
//
// Any server that speaks the OpenAI protocol will do. No key is sent.

import { setTimeout as pause } from "node:timers/promises";
import { parseArgs } from "node:util";
import { inParallel } from "../../kit/lib/parallel.js";
import { isStarted } from "../../tools/files.mjs";
import { LlmClient } from "../../vendor/skills/agentify-website/runtime/llm.js";
import { openAssistant } from "./helpers/assistant.mjs";
import { aboutTheOthers, allLabels, asking, labels, noReply } from "./helpers/page.mjs";
import { keep, today } from "./helpers/record.mjs";
import { FOR_US, FOUR_PLACES, NOT_FOR_US } from "./messages.mjs";

/** What we recommend to a site that asks people_like alone, and to one that asks all four of our places. */
export const ONE = { lines: `${asking}\n${noReply}`, names: labels };
export const FOUR = { lines: `${asking}\n${aboutTheOthers}\n${noReply}`, names: allLabels };
const OURS = new Set(FOUR_PLACES.map(({ to }) => to));

/**
 * Gives a model all the messages.
 *
 * :param wait: milliseconds before a server that failed is asked again. It gets three chances
 * :return: { forUs, notForUs, fourPlaces }, each a list of { name, say, did, right, said }. `did` has the places of ours
 *   that the model asked, and `said` what it wrote
 */
export async function tryLines({ url, model, parallel = 2, wait = 2_000 }) {
  const client = new LlmClient({ baseUrl: url, publisherFunded: true });
  const chat = async (call) => {
    for (let tries = 1; ; tries += 1) {
      try {
        const reply = await client.chat({ ...call, model });
        if (!reply.finishReason) throw new Error("The reply broke off.");
        return reply;
      } catch (error) {
        if (tries === 3) throw error;
        await pause(wait * tries);
      }
    }
  };
  const [one, four] = await Promise.all([ONE, FOUR].map((site) => openAssistant({ ...site, chat })));
  const put = (messages, ask) =>
    inParallel(messages, parallel, async ({ name, say, to }) => {
      const { toolCalls, content } = await ask(say);
      const did = [...new Set(toolCalls.map((call) => call.function.name))].filter((tool) => OURS.has(tool));
      return { name, say, did, right: did.join() === (to ?? ""), said: content };
    });
  const forUs = await put(FOR_US, one),
    notForUs = await put(NOT_FOR_US, one),
    fourPlaces = await put(FOUR_PLACES, four);
  return { forUs, notForUs, fourPlaces };
}

/** What stands in the record: how many were right, and whom the model asked where it was wrong. */
export function countsOf(done) {
  const counts = { when: today() };
  for (const [part, all] of Object.entries(done)) {
    counts[part] = { messages: all.length, right: all.filter(({ right }) => right).length };
  }
  const wrong = Object.values(done)
    .flat()
    .filter(({ right }) => !right);
  return { ...counts, wrong: Object.fromEntries(wrong.map(({ name, did }) => [name, did.join(" and ") || "nobody"])) };
}

function show({ say, did, right, said }) {
  console.log(`${right ? "yes" : "no "}  asked ${did.join(" and ") || "nobody"}\n     > ${say}`);
  if (said) console.log(`     ${said.replace(/\s+/g, " ").slice(0, 300)}`);
}

async function main() {
  const { values: options } = parseArgs({
    options: {
      url: { type: "string", default: "http://127.0.0.1:8300/v1" },
      model: { type: "string", default: "qwen3.5-4b" },
      parallel: { type: "string", default: "2" },
      show: { type: "boolean", default: false },
      save: { type: "string" },
    },
  });
  const done = await tryLines({ ...options, parallel: Number(options.parallel) }),
    counts = countsOf(done);
  if (options.show) Object.values(done).flat().forEach(show);
  const of = (part) => `${counts[part].right} of ${counts[part].messages}`;
  console.log(`
${options.model}
for us, and it asked us at once           ${of("forUs")}
not for us, and it left us alone          ${of("notForUs")}
for one of four, and it asked that one    ${of("fourPlaces")}`);
  for (const [name, asked] of Object.entries(counts.wrong)) console.log(`  wrong: "${name}" asked ${asked}`);
  if (options.save) await keep(options.save, { atOnce: counts });
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(`${error.message}\nNothing was saved.`);
    process.exitCode = 1;
  });
}
