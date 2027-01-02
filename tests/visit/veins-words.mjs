// How often the agent of the website about varicose veins finds the right question for what ordinary
// people write. Somebody else writes the messages, and they are asked once, of the real AI, through the
// built page's own assistant.
//
//   node tests/visit/veins-words.mjs messages.json [--show] [--as https://garden-club.like-you.workers.dev]
//
// The file holds a list of { "message", "language", "question", "now" }. "question" is an id of
// kit/examples/veins/catalogue.json, "none" or "urgent". "now" is one of its answers, "1" to "4", or null.
//
//   --show   prints the messages that went wrong
//   --as     the address that our AI is told. It answers only our websites, and it knows
//            https://veins.like-you.workers.dev once it has been deployed with that website.

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { buildOnline } from "../../examples/build.mjs";
import { originsOf } from "../../tools/origins.mjs";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { openChrome } from "../chrome.mjs";

const {
  values: { show, as },
  positionals: [file],
} = parseArgs({
  allowPositionals: true,
  options: { show: { type: "boolean", default: false }, as: { type: "string" } },
});
if (!file) throw new Error("Name the file with the messages: node tests/visit/veins-words.mjs messages.json");
const messages = JSON.parse(await readFile(file, "utf8"));
const { relay, examples } = originsOf("prod");

const home = await mkdtemp(path.join(tmpdir(), "words-")),
  out = path.join(home, "site"),
  server = await serveSite(out, 0),
  address = addressOf(server);
await buildOnline({ example: "veins", origins: { ...originsOf("local"), examples: { veins: address }, relay }, out });
const browser = await openChrome();
const page = await browser.newPage();

/** What the AI gave our action for the message that is being asked. */
let called;
await page.route(`${relay}/**`, async (route) => {
  const request = route.request();
  const response = await route.fetch({ headers: { ...request.headers(), origin: as ?? examples.veins } });
  const body = await response.text();
  if (!response.ok()) console.error(`The AI answered ${response.status()}: ${body.slice(0, 200)}`);
  called ??= argumentsIn(body);
  await route.fulfill({ response, body, headers: { ...response.headers(), "access-control-allow-origin": address } });
});

/** The arguments of the first call in an answer, which comes in pieces. */
function argumentsIn(stream) {
  let text = "";
  for (const line of stream.split("\n")) {
    if (!line.startsWith("data: ") || line.includes("[DONE]")) continue;
    for (const call of JSON.parse(line.slice(6)).choices?.[0]?.delta?.tool_calls ?? [])
      if (!call.index) text += call.function?.arguments ?? "";
  }
  return text ? JSON.parse(text) : undefined;
}

const misses = [];
let questions = 0,
  nows = 0;
try {
  await page.goto(address);
  for (const { message, language, question, now } of messages) {
    await page.reload({ waitUntil: "networkidle" });
    called = undefined;
    await page.fill("#wish", message);
    await page.press("#wish", "Enter");
    await page.waitForSelector("#answer:not([hidden])", { timeout: 100_000 }).catch(() => {});
    const got = { question: called?.question ?? "no call", now: called?.now ?? null };
    const isRight = got.question === question,
      isNow = got.now === (now ?? null);
    questions += isRight;
    nows += isRight && isNow;
    if (!isRight || !isNow) misses.push({ language, message, expected: { question, now: now ?? null }, got });
  }
} finally {
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await browser.close();
  server.closeAllConnections();
  server.close();
  await rm(home, { recursive: true, force: true });
}

console.log(`${questions} of ${messages.length} got the right question.`);
console.log(`${nows} of ${messages.length} got the right question and the right "now".`);
if (show)
  for (const { language, message, expected, got } of misses)
    console.log(`\n${language}: ${message}\n  expected ${JSON.stringify(expected)}\n  got      ${JSON.stringify(got)}`);
