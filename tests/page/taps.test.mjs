// What the visitor taps about themselves never leaves the page.
//
// Two people want to kneel again. They tap different answers about themselves, so they see different numbers.
// Then both write the same words to the guide. This writes down every request that their pages send, and every
// word that the AI gets to read. Both lists have to be the same: whoever sees them can't tell the two apart.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { NEEDS_DATA } from "../needs.mjs";
import { offer } from "./helpers/offers.mjs";
import { openSites } from "./helpers/sites.mjs";
import { browser, caption, openPage, scene, textOf } from "./helpers/window.mjs";

const PEOPLE = [
  { answer: 0, disability: "Yes", sex: "A woman" }, // the first answer of each list, the worst one
  { answer: 2, disability: "No", sex: "A man" },
];
const WORDS = "Is there anything else about kneeling that I should ask about?";

// All our websites, built for this test. A model that the tests write stands in for the AI.
const skip = NEEDS_DATA || (browser ? false : "needs Google Chrome");
let opening;
before(() => (opening = skip ? null : openSites()));
after(async () => {
  const sites = await opening?.catch(() => null); // Node doesn't wait for `before` when this test is not chosen
  await browser?.close();
  await sites?.close();
});

test("what the visitor taps never leaves the page, with a guide or without", { skip }, async (t) => {
  const sites = await opening;
  const [one, other] = await Promise.all(PEOPLE.map((person, i) => visit(t, sites, person, `${WORDS} (${i})`)));
  assert.notEqual(one.kneeling, other.kneeling);
  assert.notEqual(one.pain, other.pain);
  assert.ok(one.read.length > 0);
  assert.deepEqual(one.read, other.read);
  assert.deepEqual(one.sent, other.sent);
});

/** A whole visit. `words` are what this person writes. They end with a mark, by which the model tells the two apart. */
async function visit(t, sites, { answer, disability, sex }, words) {
  const requests = [];
  const page = await openPage(t, sites, { before: (page) => page.context().on("request", (request) => requests.push(request)) });
  const press = (name) => page.getByRole("button", { name, exact: true }).click();

  // The goal, and three answers about oneself.
  await press("My knee");
  await page.locator('.tile[data-id="knee-kneel"]').click();
  await press("Go on");
  await page.locator("#about .ballot button").nth(answer).click();
  await press(disability);
  await press(sex);
  await scene(page, "answer");
  await page.locator("#answer:not(.asking) .t-number").waitFor();
  const kneeling = await textOf(page, "#answer h1");

  // The guide offers to ask somebody about kneeling. Both say no.
  await offer(page).waitFor();
  await page.waitForTimeout(800); // a tap sooner than this was meant for something else
  await offer(page).getByRole("button", { name: "No", exact: true }).click();

  // The pain, with a fourth answer.
  await page.locator("#answer .pain button").click();
  await page.locator("#pain .degrees button").nth(answer).click();
  await page.locator("#pain .whom:not(:empty)").waitFor();
  const pain = await textOf(page, "#pain h1");
  await press("Back to kneeling");
  await scene(page, "answer");

  // The words for the guide, and its answer.
  await page.locator("#ai[data-on]").waitFor();
  await page.locator("#guide-box").fill(words);
  await page.keyboard.press("Enter");
  await caption(page);

  // Nothing may differ but the mark. Which desk sends its cards first is chance, so their order is as well.
  const plain = (text) => String(text ?? "").replaceAll(words, WORDS)
    .replace(/(?<=Cards: )[^\\"]+(?=\.)/g, (cards) => cards.split("; ").sort().join("; "));
  const sent = requests.map((request) => `${request.method()} ${request.url()} ${plain(request.postData())}`)
    .filter((line) => !line.includes("blob:")); // these addresses lead nowhere outside of the page
  const read = sites.model.askedAbout(words).map(({ messages }) => plain(JSON.stringify(messages)));
  return { kneeling, pain, read, sent: [...new Set(sent)].sort() };
}
