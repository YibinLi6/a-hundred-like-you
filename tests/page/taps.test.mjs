// What the visitor taps about themselves never leaves the page.
//
// Two people want to kneel again. They tap different answers about themselves, so they see different numbers.
// Then both write the same words: a message that the guide's AI answers, for which it reads the talk so far, and a
// question that goes to another website after a yes. This writes down every request that their pages send, and every
// word that an AI gets to read. Both lists have to be the same: whoever sees them can't tell the two apart.
//
// Then four people load each part of the page again, with a goal that they have dropped, and use all that stands there.
// One had it worst, one in between, one had no trouble and no pain at all, and one has skipped every question. And three
// answer the questions in different ways: one goes on, one skips them, and one goes back and changes everything.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { CITEGUARD, citeGuard } from "../agents/helpers/citeguard.mjs";
import { openIn } from "../agents/helpers/neighbour.mjs";
import { sowClockWith } from "../agents/helpers/sow-clock.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { answerRequest, askHere, offer } from "./helpers/offers.mjs";
import { openSites } from "./helpers/sites.mjs";
import { questions, visitWith } from "./helpers/visits.mjs";
import { answerWith, browser, caption, openPage, scene, textOf, titleOf, write } from "./helpers/window.mjs";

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
  same(one.read, other.read);
  same(one.sent, other.sent);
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
  await isQuiet(page, requests);
  return { kneeling, pain, who, why, read: readBy(sites, mark), sent: sentIn(requests, mark) };
}

/** A slow computer still fetches the last files of a scene. All is done when nothing more is asked for. */
async function isQuiet(page, requests) {
  for (let before = -1; before < requests.length; await page.waitForTimeout(1500)) before = requests.length;
}
// Nothing may differ but the mark, and the number that the runtime draws by lot for each call of a tool.
const without = (mark, text) =>
  String(text ?? "")
    .replaceAll(mark, "")
    .replace(/\bcall_[\da-f-]{36}\b/g, "call");
/** Fails with what only one of two lists has. All of it would be hundreds of lines. */
function same(one, other, message) {
  const [more, less] = [one.filter((line) => !other.includes(line)), other.filter((line) => !one.includes(line))];
  assert.deepEqual({ more, less }, { more: [], less: [] }, message);
  assert.equal(one.length, other.length, message);
}
/** Each request once. Addresses with "blob:" lead nowhere outside of the page. */
const sentIn = (requests, mark = " (nobody)") =>
  [
    ...new Set(
      requests
        .map((request) => `${request.method()} ${request.url()} ${without(mark, request.postData())}`)
        .filter((line) => !line.includes("blob:")),
    ),
  ].sort();
const readBy = (sites, mark) =>
  sites.model.askedAbout(mark).map(({ messages }) => without(mark, JSON.stringify(messages)));

// --- Every part of the page, loaded again ---------------------------------------------------------------------------

const GOALS = ["knee-kneel", "knee-night", { question: "knee-stairs", state: "dropped" }];
const about = (value, start, taps) => ({ start, taps: { ...taps, "now:knee-pain": value } });
const EVERYBODY = {
  "the worst": about("0", 0, { disability: "yes", anxious: "yes", conditions: "2+", sex: "woman", long: "yes" }),
  "in between": about("2", 2, { disability: "no", anxious: "no", conditions: "0", sex: "man", long: "no" }),
  "no trouble, no pain": about("4", -1, { disability: "no", anxious: "no", conditions: "1", sex: "woman", long: "no" }),
  "all skipped": {
    taps: Object.fromEntries(
      GOALS.map((goal) => goal.question ?? goal)
        .flatMap((id) => questions.get(id).traits.map((trait) => (trait === "now" ? `now:${id}` : trait)))
        .map((name) => [name, null]),
    ),
  },
};
const CLOCK = sowClockWith(),
  { origin: CITES } = new URL(CITEGUARD.url);

/** What each person does there, step by step. What they see differs, and what goes out must not. */
const PARTS = {
  answer: {
    place: { scene: "answer", question: "knee-kneel" },
    steps: {
      "looks at it": (page) => page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor(),
      "asks about their age": (page, say) => say("What was it at my age?"),
      "asks why": (page, say) => say("Why 12 and not 30?"),
      "asks about others": (page, say) => say("And for men?"),
      "has it in plain words": (page, say) => say(AGAIN),
      async "looks up a hospital"(page) {
        await page.locator("#hospital input").fill("leeds general infirmary");
        await page.getByRole("group", { name: "Hospitals" }).getByRole("button").first().click();
        await page.locator("#hospital .own > div:not([aria-busy]):not(:empty)").waitFor();
      },
      async "goes on"(page) {
        await page.locator("#answer .onward").getByRole("button", { name: "Next: sleep" }).click();
        await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
      },
    },
    see: (page) => titleOf(page),
  },
  sheet: {
    place: { scene: "sheet" },
    steps: {
      "looks at it": (page) => page.locator("#sheet .still-stands:not([hidden])").waitFor(),
      async "asks whether the studies stand"(page) {
        await page
          .locator("#sheet .still-stands")
          .getByRole("button", { name: /CiteGuard/ })
          .click();
        await page.locator("#sheet .still-stands", { hasText: "looked on" }).waitFor();
      },
      async "leaves a question out"(page) {
        await page
          .locator("#sheet .table .asks > ul > li")
          .first()
          .getByRole("button", { name: /^Leave this out/ })
          .click();
      },
      "has the AI write it": (page, say) => say("Please write my questions for the surgeon."),
    },
    see: (page) => textOf(page, "#sheet .table .paper"),
  },
  fridge: {
    place: { scene: "sheet", view: "fridge" },
    steps: {
      async "asks three websites"(page) {
        await page.locator(".fridge-side .do button").first().click();
        await page.locator(".fridge-side .do").getByRole("button", { name: "Print", exact: true }).waitFor();
      },
    },
    see: (page) => textOf(page, ".fridge-door"),
  },
};

/** Goes through one part, and returns what went out at each step: { step: [request] }. */
async function use(t, sites, { place, steps, see }, person, mark) {
  const requests = [],
    sent = {};
  const page = await openPage(t, sites, {
    kept: visitWith(GOALS, {
      asked: ["knee-kneel", "knee-night"],
      words: ["I live on my own and want to kneel in my garden again."],
      ...person,
    }),
    place,
    strangers: [CLOCK.origin, CITES],
    async before(page) {
      page.context().on("request", (request) => requests.push(request));
      await openIn(page.context(), CLOCK, {});
      await openIn(page.context(), citeGuard({}));
    },
  });
  const say = async (words) => {
    await write(page, words + mark);
    await page.keyboard.press("Enter");
    await caption(page);
  };
  for (const [name, step] of Object.entries(steps)) {
    await step(page, say);
    await isQuiet(page, requests);
    sent[name] = sentIn(requests.splice(0), mark);
  }
  return { sent, read: readBy(sites, mark), seen: await see(page) };
}

for (const [name, part] of Object.entries(PARTS)) {
  test(
    `whoever loads the ${name} again asks for the same as everybody else, whatever they tapped`,
    { skip },
    async (t) => {
      const sites = await opening;
      const visits = Object.entries(EVERYBODY).map(([who, person], i) => async () => [
          who,
          await use(t, sites, part, person, ` (${name} ${i})`),
        ]),
        all = [];
      // Two at a time. With all of them at once a slow computer leaves the other websites no time to answer.
      while (visits.length > 0) all.push(...(await Promise.all(visits.splice(0, 2).map((visit) => visit()))));
      const [[, first], ...others] = all;
      assert.ok(new Set(all.map(([, { seen }]) => seen)).size > 2, "they see different figures");
      assert.ok(Object.values(first.sent).flat().length > 20);
      for (const [who, one] of others) {
        for (const step of Object.keys(part.steps)) same(one.sent[step], first.sent[step], `${who}: ${step}`);
        same(one.read, first.read, `${who}: what an AI reads`);
      }
    },
  );
}

// --- The questions, answered in other ways ---------------------------------------------------------------------------

const press = (page, name) => page.getByRole("button", { name, exact: true }).press("Enter");
const WAYS = {
  "goes on": async (page) => {
    for (let i = 0; i < 4; i++) await one(page, () => answerWith(page, 0));
  },
  "skips all": async (page) => {
    for (let i = 0; i < 4; i++) await one(page, () => press(page, "Skip this one"));
  },
  "changes everything": async (page) => {
    for (let i = 0; i < 2; i++) await one(page, () => answerWith(page, 0));
    for (let i = 0; i < 2; i++) await one(page, () => press(page, "Back"));
    for (let i = 0; i < 4; i++) await one(page, () => answerWith(page, 1));
  },
};
/** Does something about the question that is open, and waits for another one, or for the answer. */
async function one(page, act) {
  const before = await textOf(page, "#about .nth");
  await act();
  await page.waitForFunction((before) => {
    const section = document.getElementById("about");
    return section.hidden || section.querySelector(".nth").innerText.replace(/\s+/g, " ").trim() !== before;
  }, before);
}

test("nobody can tell who answered, who skipped and who changed their mind", { skip }, async (t) => {
  const sites = await opening;
  const all = await Promise.all(
    Object.entries(WAYS).map(async ([way, answer]) => {
      const requests = [];
      const page = await openPage(t, sites, {
        before: (page) => page.context().on("request", (request) => requests.push(request)),
      });
      await page.getByRole("button", { name: "My knee", exact: true }).click();
      for (const id of ["knee-kneel", "knee-night"]) await page.locator(`.tile[data-id="${id}"]`).click();
      await page.getByRole("button", { name: "Go on", exact: true }).click();
      await scene(page, "about");
      await isQuiet(page, requests);
      const first = sentIn(requests.splice(0));
      await answer(page);
      await scene(page, "answer");
      await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
      await isQuiet(page, requests);
      return { way, first, sent: sentIn(requests), seen: await titleOf(page) };
    }),
  );
  assert.equal(new Set(all.map(({ seen }) => seen)).size, all.length, "they see different figures");
  for (const { way, first, sent } of all) {
    same(first, all[0].first, `${way}: before the first answer`);
    same(sent, all[0].sent, way);
  }
});
