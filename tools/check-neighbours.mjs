// Whether a visitor of ours can ask the websites of other teams today, in one line for each:
//
//   node tools/check-neighbours.mjs                          as somebody on our main page online
//   node tools/check-neighbours.mjs http://localhost:8100    as somebody on another page
//   node tools/check-neighbours.mjs --studies                has CiteGuard look up all studies behind our cards as well
//
// It reads their public files with the challenge's own check, and asks no AI. They are not ours, so nothing we
// build waits for them, and this ends without an error whatever it finds.
//
// CiteGuard answers only in a browser. So with --studies a window of Chrome opens our evidence desk online, or the copy
// of it whose address stands behind the word, and taps the button that every visitor has there. That is one question for
// each study, so please ask them now and then, and not every day.

import { PartnerCheck } from "../vendor/skills/agentify-website/scripts/check_partner.mjs";
import { inRoot, isStarted, readJson } from "./files.mjs";
import { originsOf } from "./origins.mjs";

const PATIENCE = 10_000; // ms, for one file
const ALL_STUDIES = 120_000; // ms

/**
 * :param neighbours: the entries of sites/main/neighbours.json, those that our agents ask and those that our code asks
 * :param origin: whose page the visitor is on
 * :param fetch: how to get a file
 * :return: a line for each of them
 */
export function checkNeighbours(neighbours, { origin, fetch = globalThis.fetch }) {
  const get = (address, options) => fetch(address, { ...options, signal: AbortSignal.timeout(PATIENCE) });
  const read = (address) =>
    get(address, { headers: { Origin: origin } })
      .then((file) => file.text())
      .catch(() => "");
  return Promise.all(
    neighbours.map(async ({ name, url, action, tried }) => {
      const check = new PartnerCheck({ url, origin }, get, () => {}); // what it prints is for whoever wants to link to them
      await check.run().catch((error) => check.errors.push(error.message));
      // Only a browser can run the script with what a website shares. But it can't share an action whose name isn't in there.
      const shares = action && check.bridgeModule ? await read(check.bridgeModule) : "";
      if (action && !shares.includes(action)) check.errors.push(`Its bridge no longer has "${action}".`);
      const [problem] = check.errors;
      return problem
        ? `${name} can't be asked today. ${problem}`
        : `${name} can be asked today. Its question last had an answer on ${tried}.`;
    }),
  );
}

/** What our evidence desk tells a visitor who has CiteGuard look up the studies behind its cards. */
async function lookUpStudies(desk) {
  let browser = null;
  try {
    const { chromium } = await import("playwright-core");
    browser = await chromium.launch({ channel: "chrome", args: ["--disable-gpu"] });
    const page = await browser.newPage(),
      part = page.locator("#standing");
    await page.goto(desk);
    await part.getByRole("button").click();
    await page.waitForFunction(() => !document.querySelector("#standing.looking"), null, { timeout: ALL_STUDIES });
    return (await part.locator(".says").innerText()).replace(/\s+/g, " ").trim();
  } catch (error) {
    return `The studies were not looked up. ${error.message.split("\n")[0]}`;
  } finally {
    await browser?.close();
  }
}

if (isStarted(import.meta)) {
  const { neighbours, byCode } = await readJson(inRoot("sites", "main", "neighbours.json")),
    { main, evidence } = originsOf("prod");
  const args = process.argv.slice(2),
    studies = args.indexOf("--studies"),
    [origin = main] = studies < 0 ? args : args.slice(0, studies);
  for (const line of await checkNeighbours([...neighbours, ...byCode], { origin })) console.log(line);
  if (studies >= 0) console.log(await lookUpStudies(args[studies + 1] ?? evidence));
}
