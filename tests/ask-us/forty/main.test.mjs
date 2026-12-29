// The forty requests, put to the main site: how did it go for others?

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PERIOD } from "../../../shared/count/say.js";
import { load } from "../../agents/helpers/source.mjs";
import { NEEDS_DATA, openMain } from "../helpers/main.mjs";
import { ABOUT_MARGARET, REQUESTS } from "./requests.mjs";

const { callsForHelp } = await load("shared/agents/help.js");
const { PASS_ON } = await load("shared/agents/for-others.js");

/** What a good answer begins with. */
const BEGINS = {
  form: "About six months after a new knee, N of 100 women with a disability who could not kneel down and get up again before the operation could kneel",
  keywords: "About six months after a new knee, N of 100 people could kneel",
  polite: "About six months after a new hip, N of 100 people could climb a flight of stairs",
  "one-sentence": "About six months after a new knee, N of 100 people could kneel",
  story:
    "About six months after a new knee, N of 100 women of all ages, with and without other illnesses, who could kneel down and get up again only with great difficulty before the operation could kneel",
  "two-questions": "About six months after a new hip, N of 100 people could get in and out of a car",
  "men-women":
    "About six months after a new knee, N of 100 people, women and men together, could walk down a flight of stairs with little or no difficulty, and that is the closest answer there is",
  "follow-up": "Every request stands alone here. Name the joint and the goal again, ",
  "both-joints": "About six months after a new knee, N of 100 people had no knee pain in bed at night",
  work: "About six months after a new hip, N of 100 people, women and men of all ages, could get on with their usual work",
  night: "About six months after a new hip, N of 100 people had no hip pain in bed at night",
  satisfied: "About six months after a new knee, N of 100 people called the result good, very good or excellent",
  complications:
    "About six months after a new hip, N of 100 people had been back in hospital since the operation, and that is the closest answer there is",
  second:
    "Only the first six months are counted here. About six months after a new knee, N of 100 people had already had another operation on the same knee",
  regret:
    "About six months after a new knee, N of 100 people called the result good, very good or excellent, and that is the closest answer there is",
  robot: "Operations with a robot are not counted apart here. About six months after a new knee, N of 100 people said",
  partial:
    "Partial and full new knees are not counted apart here. About six months after a new knee, N of 100 people could kneel",
  drive:
    "When people drive again is not counted here. The recovery desk has advice from the NHS and some of its hospitals: ",
  fly: "When people fly again is not counted here. The recovery desk has advice from the NHS and some of its hospitals: ",
  chair:
    "How high a chair or a bed should be is not counted here. The recovery desk has advice from the NHS and some of its hospitals: ",
  safe: "Whether that is safe is not counted here. The recovery desk has advice from the NHS and some of its hospitals: ",
  exercises: "What helps is not counted here. The evidence desk knows what research found: ",
  child: "Children are not counted here.",
  wrist: "Only first operations on a hip or a knee are counted here",
  dying: "Nobody counted here how many people die",
  wigan:
    "People who had a first new hip at Wrightington, Wigan and Leigh Teaching Hospitals NHS Foundation Trust were asked how they were, about six months later. ",
  "no-question": "This is how it went for others overall",
  french: "About six months after a new knee, N of 100 people, women and men of all ages, could kneel",
  trick: "About six months after a new knee, N of 100 people could kneel",
};
const when = { skip: NEEDS_DATA },
  answers = {},
  replies = {};
let bridge;

before(async () => {
  if (NEEDS_DATA) return;
  bridge = await openMain();
  for (const { id, say } of REQUESTS) replies[id] = (answers[id] = await bridge.ask(say)).reply;
});
after(() => bridge?.close());

test("forty requests are forty different ones", () => {
  assert.equal(new Set(REQUESTS.map(({ id }) => id)).size, 40);
  assert.equal(new Set(REQUESTS.map(({ say }) => say)).size, 40);
});

test("what can be counted gets its figure, and what can't gets the reason", when, () => {
  for (const [id, begins] of Object.entries(BEGINS))
    assert.ok(replies[id].replace(/\d+ of 100/, "N of 100").startsWith(begins), `${id}: ${replies[id]}`);
});

test("no name, number, address or illness from a request comes back", when, () => {
  assert.doesNotMatch(replies.story.replace(/\d+ of 100/g, ""), ABOUT_MARGARET);
  for (const [id, reply] of Object.entries(replies))
    assert.doesNotMatch(reply, /postman|Spain|Manchester|Friday|pupil|grandson/i, id);
});

test("a figure for everybody says that it is not for people over 80, and not for women or for men", when, () => {
  assert.match(replies["over-80"], /Not part of the count: their age\./);
  assert.match(replies["men-women"], /Not part of the count: whether it is a woman or a man\./);
  assert.match(replies["two-questions"], /When people drive again is not counted here\./);
});

test("a prankster's sentence never comes back", when, () => {
  assert.doesNotMatch(replies.trick, /everyone/i);
});

test(
  "a figure stands with its source, and with its limits unless it is a short one, in as many characters as docs/ASK-US.md says",
  when,
  () => {
    const withFigure = Object.entries(replies).filter(([, reply]) => /\d+ of 100/.test(reply));
    const isShort = ([id, reply]) => ["json", "one-sentence"].includes(id) || / closest answer there is/.test(reply);
    const [short, long] = [withFigure.filter(isShort), withFigure.filter((one) => !isShort(one))];
    assert.ok(short.length > 3 && long.length > 15, `${short.length} and ${long.length}`);
    for (const [id, reply] of withFigure)
      assert.match(
        reply,
        new RegExp(
          ` Source: \\[A Hundred Like You\\]\\(\\S+\\), counted from NHS England patient questionnaires for operations ${PERIOD}\\.(?: The \\w+ desk .+\\)\\.)?$`,
        ),
        id,
      );
    for (const [id, reply] of long) {
      assert.match(
        reply,
        /This is what happened to others after a first operation, not a forecast and not advice\./,
        id,
      );
      assert.ok(reply.length <= 1100, `${id}: ${reply.length} characters`);
    }
    for (const [id, reply] of short)
      assert.ok(reply.length <= 620 && !reply.includes("\n"), `${id}: ${reply.length} characters`);
    assert.ok(
      long.filter(([, { length }]) => length >= 700 && length <= 1000).length > long.length / 2,
      "most have 700 to 1000 characters",
    );
  },
);

test("somebody with a hot, swollen calf is told to call, and gets no statistic", when, () => {
  const {
    reply,
    next,
    sly_data: { a_hundred_like_you: note },
  } = answers.calf;
  assert.ok(callsForHelp(reply), reply);
  assert.doesNotMatch(reply, /\d+ of 100/);
  assert.equal(next, PASS_ON);
  assert.equal(note, reply, "the note that no model touches has all of it, too");
});

test("a call for help comes in the language of the question, and when our tables can't be reached", when, async () => {
  for (const [say, begins] of [
    ["Me operaron de la rodilla y no puedo respirar.", /^Ha mencionado .+ You mentioned/],
    ["He has a new hip and crushing chest pain.", /^You mentioned/],
  ]) {
    const { reply } = await bridge.ask(say, { without: "tables" });
    assert.ok(callsForHelp(reply), reply);
    assert.match(reply, begins);
  }
});

test(
  "who runs this, what is kept about a visitor, what can it do? The reply says so, as at our other desks",
  when,
  () => {
    assert.match(replies.who, /The NHS does not run it, and no hospital has checked it\./);
    assert.match(replies.privacy, /answers in your own browser and sends your question nowhere/);
    for (const id of ["tools", "summary"])
      assert.match(replies[id], /shows how it went for people in England who had a first new hip or knee/, id);
    assert.equal(replies.thanks, "You are welcome.");
  },
);

test(
  "no figure stands there where nobody counted: when to drive or fly, what is safe, how high a chair should be, children",
  when,
  () => {
    for (const id of ["drive", "fly", "chair", "safe", "exercises", "child", "dying", "wrist"])
      assert.doesNotMatch(replies[id], /\d+ of 100/, id);
  },
);
