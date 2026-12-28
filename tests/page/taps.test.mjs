// What the visitor taps about themselves never leaves the page.
//
// Two people want to kneel again. They tap different answers about themselves, so they see different numbers.
// Then both write the same words: a message that the guide's AI answers, for which it reads the talk so far, and a
// question that goes to another website after a yes. This writes down every request that their pages send, and every
// word that an AI gets to read. Both lists have to be the same: whoever sees them can't tell the two apart.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { NEEDS_DATA } from "../needs.mjs";
import { answerRequest, askHere, offer } from "./helpers/offers.mjs";
import { openSites } from "./helpers/sites.mjs";
import { answerWith, browser, caption, openPage, scene, textOf } from "./helpers/window.mjs";

const PEOPLE = [
  { answer: 0, disability: "Yes", sex: "A woman" }, // the first answer of each list, the worst one
  { answer: 2, disability: "No", sex: "A man" },
];
const WHO = "Who are these people?",
  WHY = "Why is my number lower than everyone's?",
  AGAIN = "Could you put that in plain words?",
  FOR_A_DESK = "Is there anything else about kneeling that I should ask about?";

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
  const [one, other] = await Promise.all(PEOPLE.map((person, i) => visit(t, sites, person, ` (${i})`)));
  assert.notEqual(one.kneeling, other.kneeling);
  assert.notEqual(one.pain, other.pain);
  assert.notEqual(one.who, other.who);
  assert.notEqual(one.why, other.why);
  for (const said of [
    "These are [people:knee-kneel] people who gave the same answers as you",
    "I have counted it again for everyone who has just one thing in common with you",
  ]) {
    assert.ok(
      one.read.some((read) => read.includes(AGAIN) && read.includes(said)),
      `the guide's AI has read what the page said: ${said}`,
    );
  }
  assert.ok(
    one.read.some((read) => read.includes(`New knee: ${FOR_A_DESK}`)),
    "a desk's AI has read the question",
  );
  assert.deepEqual(one.read, other.read);
  assert.deepEqual(one.sent, other.sent);
});

/** A whole visit. All that this person writes ends with their mark, by which the model tells the two apart. */
async function visit(t, sites, { answer, disability, sex }, mark) {
  const requests = [];
  const page = await openPage(t, sites, {
    before: (page) => page.context().on("request", (request) => requests.push(request)),
  });
  const button = (name) => page.getByRole("button", { name, exact: true }),
    press = (name) => button(name).click();

  // The goal, and three answers about oneself.
  await press("My knee");
  await page.locator('.tile[data-id="knee-kneel"]').click();
  await press("Go on");
  await answerWith(page, answer);
  for (const answer of [disability, sex]) await button(answer).press("Enter");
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

  // Further down on the answer both ask our own two desks.
  await askHere(page, "#help");

  // The page says by itself who these people are and why their figure is another one than everyone's, and both differ. Then
  // the guide's AI reads the talk, and a desk's the question.
  await page.locator("#ai[data-on]").waitFor();
  const say = async (words) => {
    await page.locator("#guide-box").fill(words + mark);
    await page.keyboard.press("Enter");
  };
  await say(WHO);
  const who = await caption(page);
  await say(WHY);
  const why = await caption(page);
  await say(AGAIN);
  await caption(page);
  await say(FOR_A_DESK);
  await answerRequest(page);
  await scene(page, "found");
  await caption(page);
  // A slow computer still fetches the last files of that scene. Both are done when nothing more is asked for.
  for (let before = -1; before < requests.length; await page.waitForTimeout(1500)) before = requests.length;

  // Nothing may differ but the mark.
  const plain = (text) => String(text ?? "").replaceAll(mark, "");
  const sent = requests
    .map((request) => `${request.method()} ${request.url()} ${plain(request.postData())}`)
    .filter((line) => !line.includes("blob:")); // these addresses lead nowhere outside of the page
  const read = sites.model.askedAbout(mark).map(({ messages }) => plain(JSON.stringify(messages)));
  return { kneeling, pain, who, why, read, sent: [...new Set(sent)].sort() };
}
