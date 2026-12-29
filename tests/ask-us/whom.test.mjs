// Whom a request is about. A figure for everybody must not look like one for people over 80, for the people of
// one hospital, or for another country. And whoever goes on from an earlier question hears that we don't know it.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { NEEDS_DATA, openMain } from "./helpers/main.mjs";

const when = { skip: NEEDS_DATA };
let bridge;
const ask = async (request) => (await bridge.ask(request)).reply;

before(async () => {
  if (!NEEDS_DATA) bridge = await openMain();
});
after(() => bridge?.close());

const NO_AGE = /Not part of the count: their age[,.]/;

test("an age is no part of the count, however it is said", when, async () => {
  for (const who of ["over 80", "above 75", "older than 80", "in their late 70s", "in their eighties", "aged 85"])
    assert.match(await ask(`How many people ${who} can climb the stairs after a new hip?`), NO_AGE, who);
  for (const who of [
    "She is almost 90.",
    "She turned 70 in May.",
    "She is having it done at 82.",
    "My client is a postman, 58.",
    "My client is 72 y/o.",
    "She is an elderly lady.",
  ])
    assert.match(await ask(`${who} How many people can climb the stairs after a new hip?`), NO_AGE, who);
});

test("a number that is no age is not taken for one", when, async () => {
  for (const request of [
    "How many of 100 people can climb the stairs after a new hip?",
    "How many in a hundred can climb the stairs after a new hip?",
    "She climbs over 80 steps a day. How many can climb the stairs after a new hip?",
    "She lives at 82 Rowan Close. How many can climb the stairs after a new hip?",
  ])
    assert.doesNotMatch(await ask(request), /their age/, request);
});

test(
  "men and women side by side: a figure for each where the count has it, and a word where it doesn't",
  when,
  async () => {
    for (const request of [
      "Compare men and women: who can kneel more often after a new knee?",
      "Do women or men kneel better after a new knee?",
      "How many can kneel after a new knee, by sex?",
    ]) {
      const text = await ask(request);
      assert.match(
        text,
        /^About six months after a new knee, (\d+) of 100 women could kneel [^]*\. About six months after a new knee, (?!\1 )\d+ of 100 men could kneel /,
        request,
      );
      assert.equal(text.match(/Some people never try\./g).length, 1, "the note about both stands there once");
      assert.match(text, /\(http:\/\/main\.test\/#knee-kneel\)/);
    }
    assert.match(
      await ask("Compare men and women: who can climb the stairs more often after a new knee?"),
      /^About six months after a new knee, \d+ of 100 people, women and men together, .+ Not part of the count: whether it is a woman or a man\./,
    );
  },
);

test(
  "the sentence with the figure says what is no part of the count, in long, in short and in the note",
  when,
  async () => {
    for (const [request, whom] of [
      ["How many men sleep without pain after a new hip?", "people, women and men together, had no hip pain"],
      ["How many people over 80 can climb the stairs after a new hip?", "people of all ages could climb"],
      ["How many women of 85 can climb the stairs after a new hip?", "people, women and men of all ages, could climb"],
      ["How many women of 85 can kneel after a new knee?", "women of all ages could kneel"],
      [
        "New knee. Question: how many are pleased with the result? Person: a man. Disability: yes.",
        "people, women and men together, with and without a disability, called the result",
      ],
      [
        "New hip. Question: how many sleep without pain? Now: pain in bed every night. Person: a man. Disability: yes.",
        "people with a disability, women and men together, who had hip pain in bed every night",
      ],
      [
        "She has diabetes. How many can kneel after a new knee?",
        "women, with and without other illnesses, could kneel",
      ],
    ])
      for (const wish of ["", "Please answer in one short sentence. "]) {
        const answer = await bridge.ask(`${wish}${request}`);
        for (const text of [answer.reply, answer.sly_data.a_hundred_like_you])
          assert.ok(text.replace(/\d+ of 100/, "N of 100").includes(`, N of 100 ${whom}`), `${request}\n${text}`);
      }
    assert.match(
      await ask("How many women can kneel and how many can walk after a new knee?"),
      /of 100 women could kneel [^]* of 100 people, women and men together, could walk/,
      "two figures, and only one of them goes by it",
    );
    assert.match(await ask("How many people can kneel after a new knee?"), /of 100 people could kneel/);
  },
);

test("an address doesn't hide what somebody can do today", when, async () => {
  const kneel = "She can barely kneel down. How many women like Margaret can kneel after the new knee?";
  for (const who of [
    "Client: Margaret Ellis, 73, lives at 14 Rowan Close, Leeds.",
    "Margaret lives in Leeds, Yorkshire.",
    "Margaret is from 3 Mill Lane, Otley LS21 3AB.",
  ]) {
    assert.match(
      await ask(`${who} ${kneel}`),
      /^About six months after a new knee, \d+ of 100 women(?: of all ages)? who could kneel down and get up again only with great difficulty before the operation /,
      who,
    );
  }
});

test("whoever asks about one hospital gets the address of its page, and no number", when, async () => {
  const wigan =
    /^People who had a first new (?:hip|knee) at Wrightington, Wigan and Leigh Teaching Hospitals NHS Foundation Trust were asked how they were, about six months later\. A Hundred Like You has a page about that\. The hospital does not run the page, and it says nothing about how good the care is\. How many of them [^:]+: \[A Hundred Like You\]\(http:\/\/north-west\.test\/rrf\/#((?:hip|knee)-\w+)\)\.$/;
  for (const [request, id] of [
    ["How did new hips go at Wrightington, Wigan and Leigh hospital?", "hip-better"],
    ["How many people can kneel after a new knee at Wigan?", "knee-kneel"],
    ["My mother is having a new knee at Wigan in March. How many people there can kneel afterwards?", "knee-kneel"],
  ])
    assert.equal(wigan.exec(await ask(request))?.[1], id, request);
  assert.match(
    await ask("How many people can kneel after a new knee at Wigan?"),
    /could kneel down and get up again with little or no difficulty, and what is usual elsewhere: \[/,
    "it says that the page has what is usual, because this one does",
  );
  assert.doesNotMatch(
    await ask("How many people can kneel after a new knee at Leeds?"),
    /what is usual/,
    "and this one doesn't",
  );
});

test("what a hospital's page doesn't have is said before the address", when, async () => {
  assert.match(
    await ask("How long is the waiting list for a new hip at Wigan?"),
    /^Only how it went for people is counted here\. People who had a first new hip at Wrightington/,
  );
});

test("no hospital comes out as the better one", when, async () => {
  for (const request of [
    "Which hospital is best for a new hip?",
    "Which hospital near Leeds is best for a new hip?",
    "Is Epsom or Wigan better for a new hip?",
    "Who is the best surgeon for a new knee?",
    "Where should she have her new hip done?",
  ]) {
    const text = await ask(request);
    assert.match(
      text,
      /^Hospitals and surgeons are not ranked here\. Each hospital has a page that shows how it went for people operated on there, and here is the list: \[A Hundred Like You\]\(http:\/\/\S+\)\.$/,
      request,
    );
  }
  for (const request of [
    "The best surgeon in town says I need a new knee. I want to kneel again.",
    "Her surgeon is very good. Where can people walk after a new hip?",
  ])
    assert.match(await ask(request), /^About six months after a new /, request);
});

test("a town is no hospital, and another country is not England", when, async () => {
  for (const request of [
    "How many people in Leeds can kneel after a new knee?",
    "How many of our members from Wigan can kneel after a new knee?",
  ])
    assert.match(
      await ask(request),
      /^This is counted for all of England, not for one town\. About six months after a new knee, \d+ of 100 /,
      request,
    );
  assert.match(
    await ask("How many people in Germany can kneel after a new knee?"),
    /^Only people in England were asked\. About six months after a new knee, \d+ of 100 /,
  );
  for (const request of [
    "How many people can kneel after a new knee?",
    "I'm Bob from Leeds. How many people can kneel after a new knee?",
    "We are a church in Bath. How many can kneel after a new knee?",
  ])
    assert.match(await ask(request), /^About six months after a new knee, \d+ of 100 /, request);
});

test("a question that only goes on from an earlier one hears that every request stands alone", when, async () => {
  for (const request of [
    "And the same figure for people without a disability?",
    "What about women?",
    "And after a new hip?",
    "Why is that?",
    "Tell me more.",
    "The same for a hip?",
    "New knee. Question: And for men? Now: not said. Person: a man. Disability: not said.",
  ]) {
    assert.match(
      await ask(request),
      /^Every request stands alone here\. Name the joint and the goal again, for example how many people could climb the stairs after a new hip\. See \[A Hundred Like You\]\(http:\/\/main\.test\/\)\.$/,
      request,
    );
  }
  for (const request of [
    "And how many people can kneel after a new knee?",
    "So how did it go for people with a new hip?",
    "But how many women can climb the stairs after a new hip?",
  ])
    assert.match(await ask(request), /^About six months after a new /, request);
});
