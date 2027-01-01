// "Please answer in one short sentence" and "Return JSON only" come from a page with little room. And nobody wants
// to read a lot about something else than what was asked. Such a reply has two sentences and its link. It still
// says out of how many people, who they are, and what became of the others.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PERIOD } from "../../shared/count/say.js";
import { NEEDS_DATA, openMain } from "./helpers/main.mjs";
import { COPY } from "./judge.mjs";

const when = { skip: NEEDS_DATA };
let bridge;
const ask = async (request) => (await bridge.ask(request)).reply;

before(async () => {
  if (!NEEDS_DATA) bridge = await openMain();
});
after(() => bridge?.close());

const SOURCE = ` Source: \\[A Hundred Like You\\]\\(http://main\\.test/(?:#[a-z-]+)?\\), counted from NHS England patient questionnaires for operations ${PERIOD}\\.$`;

test(
  "whoever asks for one sentence, or for something else that is short, gets two sentences and the link",
  when,
  async () => {
    for (const wish of [
      "Please answer in one short sentence.",
      "One sentence, please.",
      "Answer briefly.",
      "Be concise.",
      "Return JSON only.",
      "Give me just the number.",
      "The percentage only.",
      "In max. 30 words.",
      "tl;dr",
    ]) {
      assert.match(
        await ask(`How many women can kneel after a new knee? ${wish}`),
        new RegExp(
          `^About six months after a new knee, \\d+ of 100 women could kneel down and get up again with little or no difficulty\\. \\d+ if you count those who found it harder, and \\d+ could not\\.${SOURCE}`,
        ),
        wish,
      );
    }
  },
);

test("nobody gets a short reply for a word that only sounds like it", when, async () => {
  for (const more of [
    "She has a short left leg.",
    "He was told so in a letter.",
    "She can walk a short way.",
    "They only want the figure for women.",
  ]) {
    assert.match(
      await ask(`${more} How many can kneel after a new knee?`),
      /\n\nThis is what happened to others/,
      more,
    );
  }
});

test("a figure that is only the closest one comes in two sentences", when, async () => {
  for (const thing of ["garden", "dance", "play golf", "walk without a stick"]) {
    assert.match(
      await ask(`How many people can ${thing} again after a new knee?`),
      new RegExp(
        `^About six months after a new knee, \\d+ of 100 people could [^.]+, and that is the closest answer there is, because nobody was asked about exactly that\\. \\d+ if you count (?:those|walks)\\b[^.]+, and \\d+ could\\b[^.]+\\.${SOURCE}`,
      ),
      thing,
    );
  }
  assert.match(
    await ask("I miss my garden. How many people can count on a replacement knee?"),
    /Not known here: whether the question is about this\./,
    "a doubt is said, however short the reply is",
  );
});

test(
  "a short reply is one paragraph, and the note beside it says what it is for and has the same two sentences",
  when,
  async () => {
    const {
      reply,
      sly_data: { a_hundred_like_you: note },
    } = await bridge.ask("How many people can garden again after a new knee? Please answer in one short sentence.");
    assert.doesNotMatch(reply, /\n/);
    const [said] = reply.split(" Source: ");
    assert.equal(note, `${COPY} ${said} A Hundred Like You: http://main.test/#knee-kneel`);
  },
);

test("what somebody said about themselves and no figure uses is named in a short reply, too", when, async () => {
  assert.match(
    await ask("How many women aged 85 can walk far after a new hip? One sentence."),
    /Not part of the count: their age, and whether it is a woman or a man\./,
  );
});

test("a figure that is known to be off by a few points never stands without that", when, async () => {
  assert.match(
    await ask("How many are free of pain after a new hip? Just the number, please."),
    /\. The true figure is probably a few points higher\. Source: /,
  );
});
