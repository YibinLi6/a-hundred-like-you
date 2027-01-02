// The walk to the three websites of other teams (strangers.mjs), on a copy of our page and with stand-ins for all of
// them. So nobody finds out only online, twice a day, that one of its buttons has another name now.

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { citeGuard } from "../agents/helpers/citeguard.mjs";
import { neighbour, openIn } from "../agents/helpers/neighbour.mjs";
import { sowClockWith } from "../agents/helpers/sow-clock.mjs";
import { openChrome } from "../chrome.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { openSites } from "../page/helpers/sites.mjs";
import { askAll, NAMES } from "./strangers.mjs";

const { neighbours } = await readJson(inRoot("sites", "main", "neighbours.json"));
const { url: PRIMER, question } = neighbours.find(({ name }) => name === "Endpoint Primer");
const STAND_INS = [neighbour({ url: PRIMER }), citeGuard(), sowClockWith()];

const browser = NEEDS_DATA ? null : await openChrome().catch(() => null);
let sites;

describe("the three websites of other teams", { skip: NEEDS_DATA || (browser ? false : "needs Google Chrome") }, () => {
  before(async () => {
    sites = await openSites();
    sites.model.when(question, ({ last }) =>
      last.role === "tool"
        ? { text: "A confidence interval is a range." }
        : { tool: "website_explain_term", input: { term: "confidence interval" } },
    );
    sites.model.when("does your catalog say sunflowers", ({ last }) =>
      last.role === "tool"
        ? { text: "Sunflowers can be sown outdoors from the last spring frost on." }
        : { tool: "website_get_crop_catalog", input: {} },
    );
  });
  after(async () => {
    await browser?.close();
    await sites?.close();
  });

  async function linesWith(before, more = {}) {
    const lines = [];
    const couldAsk = await askAll({
      url: sites.origins.main,
      browser,
      before,
      say: (line) => lines.push(line),
      ...more,
    });
    return { couldAsk, lines };
  }

  test("each of them is asked with the button on our page, and its answer comes with its time", async () => {
    const { couldAsk, lines } = await linesWith(async (page) => {
      for (const one of STAND_INS) await openIn(page.context(), one);
    });
    assert.equal(couldAsk, true, lines.join("\n"));
    assert.deepEqual(
      lines.map((line) =>
        line
          .replace(/\d+\.\d s/, "… s")
          .replace(/ \d+ studies/, " … studies")
          .replace(/ CiteGuard, an.*$/, ""),
      ),
      [
        "Endpoint Primer answered after … s: A confidence interval is a range.",
        "CiteGuard answered after … s: None of the … studies behind your questions has been withdrawn.",
        "Sow Clock answered after … s: After the last frost, sow beans, sunflowers and basil.",
        "The agent of Sow Clock answered after … s: Sunflowers can be sown outdoors from the last spring frost on.",
      ],
    );
  });

  test("when they are out of reach, that is a line for each and no fault of our page", async () => {
    const { couldAsk, lines } = await linesWith((page) =>
      page.context().route(
        (url) => STAND_INS.some(({ origin }) => origin === url.origin),
        (route) => route.abort(),
      ),
    );
    assert.equal(couldAsk, true, lines.join("\n"));
    lines.forEach((line, i) => assert.match(line, new RegExp(`^${NAMES[i]} gave no answer in \\d+\\.\\d s\\.$`)));
    assert.equal(lines.length, NAMES.length);
  });

  test("a page of ours without the button is our fault", async () => {
    const { couldAsk, lines } = await linesWith(
      (page) => page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: "<p>Nothing</p>" })),
      { patience: { ours: 1000, theirs: 1000 } },
    );
    assert.equal(couldAsk, false);
    lines.forEach((line, i) => assert.ok(line.startsWith(`${NAMES[i]} was not asked: `), line));
  });
});
