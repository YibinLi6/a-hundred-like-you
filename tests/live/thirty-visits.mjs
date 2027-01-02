// Thirty visits to the live site with a stopwatch, and how long each answer of an agent took.
//
//   node tests/live/thirty-visits.mjs                  thirty visits, into docs/checks/thirty-visits.json and .md
//   --visits 2          so many of them
//   --only 3,20         these ones, counted from 1
//   --url https://…     the website, ours unless it says otherwise
//   --fake              a copy that is built and served here, with a made-up AI. It shows that the stopwatch works
//   --out folder        writes there instead
//
// A visit: a first message (tests/visit/fixtures), the short questions, the yes to both desks, two further sentences,
// one question about a hospital and a farewell. What is timed is what she waits for, from her click or Enter until the
// answer stands on the page. The AI is our free one, so ask nobody else to use it meanwhile.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { spentIn } from "../../shared/agents/spent.js";
import { inRoot } from "../../tools/files.mjs";
import { openChrome } from "../chrome.mjs";
import { page, seconds, summary } from "./thirty-report.mjs";
import { theVisits } from "./thirty-visitors.mjs";

const { values: options } = parseArgs({
  options: {
    url: { type: "string", default: "https://a-hundred.like-you.workers.dev" },
    visits: { type: "string", default: "30" },
    only: { type: "string" },
    fake: { type: "boolean", default: false },
    out: { type: "string" },
  },
});

// --- The stopwatch ----------------------------------------------------------------------------------

const LONGEST = 75_000; // ms that anybody would wait for one answer
const now = () => performance.now();

/** Polls in the page until `check` holds. Returns the ms since `began`, or null when it took too long. */
async function until(page, began, check, arg, timeout = LONGEST) {
  try {
    await page.waitForFunction(check, arg, { timeout, polling: 50 });
    return Math.round(now() - began);
  } catch {
    return null;
  }
}

/** What the guide has said so far, as the page keeps it, and whether it is still at work. */
const said = (page) =>
  page.evaluate(() => {
    const { agents } = JSON.parse(sessionStorage.getItem("hundred-visit") ?? "null") ?? {};
    return {
      lines: agents?.transcript?.length ?? 0,
      log: agents?.log?.length ?? 0,
      busy: document.querySelector("#guide.busy") !== null,
    };
  });

/** In the page: the guide has answered after line `lines`, or wants a yes for a request, or asks which hospital. */
function hasAnswer({ lines }) {
  if (document.querySelector("dialog.request[open], dialog.which[open]")) return true;
  const { agents } = JSON.parse(sessionStorage.getItem("hundred-visit") ?? "null") ?? {};
  const isSaid = agents?.transcript?.slice(lines).some(({ who }) => who !== "visitor");
  return Boolean(isSaid) && !document.querySelector("#guide.busy");
}

/** Who was asked since entry number `from` of the log: our own agents by their names, and other websites. */
const askedSince = (page, from) =>
  page.evaluate((from) => {
    const { agents } = JSON.parse(sessionStorage.getItem("hundred-visit") ?? "null") ?? {};
    return (agents?.log ?? [])
      .slice(from)
      .map((entry) => ({
        kind: entry.kind,
        who: entry.kind === "model" ? entry.agent : entry.site || entry.to,
        ms: entry.ms ?? null,
        failed: entry.failed ?? null,
      }));
  }, from);

/** Whether an agent had a part in an answer. The listener alone has none: it only looks for a call for help. */
const isByAgent = (calls) => calls.some(({ kind, who }) => kind === "partner" || who !== "listener");
/** Whether the relay asked one of the calls a second time. The listener's don't count: nobody waits for its word on the page. */
const wasAskedTwice = (relay) => relay.some(({ tries, isListener }) => tries > 1 && !isListener);

/** One action of hers and the answer she waits for, into `visit.answers`. `names` says whose answer it is. */
async function timed(visit, { what, names, act, check, arg }) {
  const before = await said(visit.page),
    relayFrom = visit.relay.length,
    began = now();
  await act();
  const ms = await until(visit.page, began, check, typeof arg === "function" ? arg(before) : arg);
  await sleep(700); // the page writes its log down
  const calls = await askedSince(visit.page, before.log),
    ours = visit.relay.slice(relayFrom);
  const answer = {
    what,
    who: names(calls),
    ms,
    asked: calls,
    byAgent: isByAgent(calls),
    triedTwice: wasAskedTwice(ours),
    failed: calls.some(({ failed }) => failed) || ours.some(({ status }) => status && status !== "ok") || ms === null,
  };
  visit.answers.push(answer);
  return answer;
}

// --- One visit ---------------------------------------------------------------------------------------

const click = (page, selector) => page.locator(selector).first().click({ timeout: LONGEST });

/** Her first words. Where they hold a question for a desk, the page shows first what it would send. */
async function firstMessage(visit, text) {
  const { page } = visit;
  await page.locator("#say").fill(text);
  await timed(visit, {
    what: "first message",
    names: () => "goal finder",
    act: () => page.locator("#say").press("Enter"),
    check: () =>
      document.querySelector("dialog.request[open]") ||
      (document.querySelector("#heard:not([hidden]) .foot .btn") && !document.querySelector("#guide.busy")),
  });
  if (!(await page.locator("dialog.request[open]").isVisible())) return;
  await sleep(900); // a tap in the first moment doesn't count
  await timed(visit, {
    what: "first message, after her yes",
    names: whoAnswered,
    act: () => page.locator("dialog.request[open] .yes-no button.btn").first().click(),
    check: () =>
      !document.querySelector("#guide.busy, dialog.request[open]") &&
      document.querySelector("#found:not([hidden]) .leaf, #heard:not([hidden]) .foot .btn"),
  });
  await sleep(900);
  await backToTheAnswer(page);
}

/** The short questions, with the first answer to each, until the number stands there. No agent has a part in it. */
async function shortQuestions({ page }) {
  await click(page, "#heard .foot .btn");
  for (let i = 0; i < 8; i += 1) {
    const next = await page
      .waitForFunction(
        () =>
          document.querySelector("#answer:not([hidden]):not(.asking) .whom:not(:empty)")
            ? "answer"
            : document.querySelector("#about:not([hidden]) .ballot button") && "question",
        undefined,
        { timeout: LONGEST, polling: 50 },
      )
      .then((found) => found.jsonValue());
    if (next === "answer") return;
    await sleep(900); // a tap in the first moment doesn't count
    await page.locator("#about .ballot button").first().press("Enter");
    await sleep(900);
  }
  throw new Error("The questions did not end.");
}

/** The yes to both desks, and what each sends. */
async function bothDesks(visit) {
  const { page } = visit;
  // After a desk was asked about her first words the guide may have nothing left to offer.
  const isOffered = await page
    .locator("#guide .offer")
    .waitFor({ timeout: 20_000 })
    .then(
      () => true,
      () => false,
    );
  if (!isOffered) return void (visit.notes = [...(visit.notes ?? []), "The guide offered to ask no desk."]);
  await sleep(900);
  if (!(await page.locator(".slips").isVisible())) {
    await page.locator("#guide .offer .what").click();
    await sleep(1700);
  }
  const yes = page.locator("#guide .offer button.yes");
  for (let i = 0; i < 4 && /read on|seguir leyendo|继续往下看/i.test(await yes.innerText()); i += 1) {
    await yes.click();
    await sleep(1700);
  }
  const before = await said(page),
    relayFrom = visit.relay.length,
    began = now();
  await yes.click();
  await sleep(300); // the letters are written down as they leave
  // The guide offers to ask both desks, or only the one that has something to answer.
  const asked = (await askedSince(page, before.log)).filter(({ kind }) => kind === "partner").map(({ who }) => who);
  const desks = ["evidence", "recovery"].filter((desk) => asked.some((who) => who.toLowerCase().includes(desk)));
  if (!desks.length) throw new Error(`No desk was asked. The log has: ${asked.join(", ")}`);
  const stands = (desk) =>
    until(page, began, (desk) => document.querySelector(`#found:not([hidden]) [data-kind="${desk}"] .leaf`), desk);
  const times = await Promise.all(desks.map(stands));
  await sleep(1500);
  const calls = await askedSince(page, before.log),
    ours = visit.relay.slice(relayFrom);
  desks.forEach((desk, i) => {
    const own = calls.filter(({ who }) => who.toLowerCase().includes(desk));
    visit.answers.push({
      what: "yes to both desks",
      who: `${desk} desk`,
      ms: times[i],
      asked: own,
      byAgent: true,
      triedTwice: wasAskedTwice(ours),
      failed: own.some(({ failed }) => failed) || times[i] === null,
    });
  });
  await page
    .locator("#found")
    .getByRole("button")
    .filter({ hasText: /^(Go back|Volver|返回)$/ })
    .first()
    .click();
  await page.locator("#answer:not([hidden])").waitFor({ timeout: LONGEST });
}

/** One name for an agent, whether it stands in the log as the website that was asked or as the agent that read there. */
function nameOf(who) {
  if (/recovery/i.test(who)) return "recovery desk";
  if (/evidence/i.test(who)) return "evidence desk";
  if (who === "desk" || /operated on|hospital/i.test(who)) return "hospital desk";
  return who.replace("_", " ");
}

const whoAnswered = (calls) => {
  const names = calls.filter(({ who }) => who !== "listener").map(({ who }) => nameOf(who));
  return [...new Set(names)].join(" + ") || "the page itself, no agent";
};

/** A sentence of hers in the guide's box. Where the guide shows what it would send, her yes is a second answer. */
async function sentence(visit, what, words, place) {
  const { page } = visit,
    offer = page.locator("#guide .offer");
  // An offer stands where the message box was. She says no to it.
  if (await offer.isVisible()) {
    await sleep(900);
    await offer.getByRole("button", { name: /^(No|No, gracias|不用|不)$/ }).click();
    await sleep(900);
  }
  await page.locator("#guide-box").fill(words);
  await timed(visit, {
    what,
    names: whoAnswered,
    act: () => page.locator("#guide-box").press("Enter"),
    check: hasAnswer,
    arg: ({ lines }) => ({ lines }),
  });
  const which = page.locator("dialog.which[open]");
  if (await which.isVisible()) {
    await sleep(900);
    // It has not taken the place from her words. She types it.
    if ((await which.locator(".names button").count()) === 0) {
      visit.notes = [...(visit.notes ?? []), "The page asked which hospital, with an empty box."];
      await which.locator("input").fill(place);
    }
    await which.locator(".names button").first().click();
    await page.locator("dialog.request[open]").waitFor({ timeout: LONGEST });
  }
  if (!(await page.locator("dialog.request[open]").isVisible())) return;
  await sleep(900);
  await timed(visit, {
    what: `${what}, after her yes`,
    names: whoAnswered,
    act: () => page.locator("dialog.request[open] .yes-no button.btn").first().click(),
    check: hasAnswer,
    arg: ({ lines }) => ({ lines }),
  });
}

/** A hundred-like-you site may have turned to another scene. Escape and "Go back" lead to the answer again. */
async function backToTheAnswer(page) {
  const back = page
    .locator("#found:not([hidden])")
    .getByRole("button")
    .filter({ hasText: /^(Go back|Volver|返回)$/ });
  if (await back.first().isVisible()) await back.first().click();
}

async function oneVisit(browser, plan) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-GB" });
  const page = await context.newPage(),
    visit = { page, answers: [], relay: [] };
  page.setDefaultTimeout(LONGEST);
  context.on("response", (response) => {
    if (response.request().method() !== "POST" || !response.url().endsWith("/chat/completions")) return;
    const headers = response.headers();
    visit.relay.push({
      isListener: Boolean(response.request().postData()?.includes("You are the listener")),
      tries: Number(headers["x-relay-tries"] ?? 1),
      status: headers["x-relay-status"] ?? null,
    });
  });
  const result = { number: plan.number, language: plan.language, from: plan.from, first: plan.text, said: plan.follow };
  try {
    await page.goto(`${plan.url}/`);
    await page.locator("#say").waitFor();
    await sleep(3000); // the hundred walk in, and nobody types so soon
    await firstMessage(visit, plan.text);
    // Where her words were a question for a desk and held no wish, the page is back on its first screen after the answer.
    if (!(await page.locator("#heard .foot .btn").first().isVisible())) {
      result.endedEarly = "The desk answered, and the page was back on its first screen with no wish to go on with.";
      await finish();
      return result;
    }
    await shortQuestions(visit);
    await bothDesks(visit);
    const [meaning, home, hospital, bye] = plan.follow;
    for (const [what, words] of [
      ["second sentence", meaning],
      ["third sentence", home],
      ["question to a hospital", hospital],
      ["farewell", bye],
    ]) {
      await backToTheAnswer(page);
      await sentence(visit, what, words, plan.place);
    }
  } catch (error) {
    result.stopped = error.message.split("\n")[0];
    result.stood = await page
      .locator("#guide")
      .innerText({ timeout: 2000 })
      .catch(() => "");
    await page.screenshot({ path: path.join(options.out, `stopped-${plan.number}.png`) }).catch(() => {});
  }
  await finish();
  return result;

  /** What the visit has cost and how it went, and then its window closes. */
  async function finish() {
    const kept = await page
      .evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit") ?? "null")?.agents?.log ?? [])
      .catch(() => []);
    const spent = spentIn(kept);
    result.answers = visit.answers;
    result.notes = visit.notes ?? [];
    result.relayCalls = visit.relay.length;
    result.relayTwice = visit.relay.filter(({ tries }) => tries > 1).length;
    result.relayStatuses = [...new Set(visit.relay.map(({ status }) => status).filter(Boolean))];
    result.tokensIn = spent.tokensIn;
    result.tokensOut = spent.tokensOut;
    result.dollars = spent.dollars;
    result.models = [...new Set(kept.filter(({ kind }) => kind === "model").map(({ model }) => model))];
    result.listenerMs = kept.filter(({ agent }) => agent === "listener").map(({ ms }) => ms);
    result.measured = spent.measured;
    await context.close();
  }
}

// --- The run -----------------------------------------------------------------------------------------

options.out ??= inRoot("docs", "checks");
await mkdir(options.out, { recursive: true });

let url = options.url,
  sites = null;
if (options.fake) {
  const { openSites } = await import("../page/helpers/sites.mjs");
  sites = await openSites();
  url = sites.origins.main;
  sites.model.when("at", ({ last, tools }) =>
    last.role === "user" && tools.includes("my_hospital_desk") && / at | people /.test(last.content)
      ? { tool: "my_hospital_desk", input: { request: "How did kneeling go there?" } }
      : null,
  );
}

const only = options.only?.split(",").map(Number);
const plans = (await theVisits())
  .filter(({ number }) => (only ? only.includes(number) : number <= Number(options.visits)))
  .map((plan) => ({ ...plan, url }));

const browser = await openChrome({ online: !options.fake });
const visits = [];
const began = new Date();
for (const plan of plans) {
  const started = now();
  const result = await oneVisit(browser, plan);
  visits.push(result);
  const times = result.answers.map(({ who, ms }) => `${who} ${ms === null ? "never" : seconds(ms)}`).join(", ");
  console.log(`${plan.number} ${plan.language} ${result.stopped ?? "ok"} calls ${result.relayCalls} | ${times}`);
  const out = {
    date: began.toISOString().slice(0, 10),
    from: began.toISOString(),
    to: new Date().toISOString(),
    address: options.fake ? "a made-up AI on this computer" : url,
    models: [...new Set(visits.flatMap(({ models }) => models))],
    totals: summary(visits),
    visits,
  };
  await writeFile(path.join(options.out, "thirty-visits.json"), `${JSON.stringify(out, null, 1)}\n`);
  await writeFile(path.join(options.out, "thirty-visits.md"), page(out, LONGEST));
  // Our relay lets one address make so many calls a minute, and no more. So no two visits begin within a minute.
  if (!options.fake && plan !== plans.at(-1)) await sleep(Math.max(0, 62_000 - (now() - started)));
}
await browser.close();
await sites?.close();
