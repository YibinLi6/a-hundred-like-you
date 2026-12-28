// What the cards cover: every goal that people were asked about, every situation at home, and the
// signs that need a call at once. The search the pages use must find them too.

import assert from "node:assert/strict";
import { test } from "node:test";
import { answersFrom, findCards } from "../../shared/agents/cards.js";
import { Words } from "../../shared/agents/words.js";
import { catalogue, evidence, recovery } from "./shelf.mjs";

const JOINTS = ["knee", "hip"];
const questions = catalogue.questions;
const words = new Words(catalogue);
await words.learn("", "en-GB");

/** Most cards of a desk that the main page shows for one goal, besides the urgent one. */
const SHOWN = 3;
const shownFor = (cards, { id, joint }, situations = []) =>
  findCards(cards, words, { joint, about: id, situations })
    .filter(({ when }) => when !== "urgent")
    .slice(0, SHOWN);

const urgentFor = (joint) => recovery.cards.filter((card) => card.when === "urgent" && card.joints.includes(joint));

test("cards name only questions that exist, and only for their own joints", () => {
  const known = new Map(questions.map((question) => [question.id, question]));
  for (const card of [...evidence.cards, ...recovery.cards])
    for (const goal of card.goals) {
      assert.ok(known.has(goal), `${card.ref} names the goal "${goal}"`);
      assert.ok(card.joints.includes(known.get(goal).joint), `${card.ref} is not about the joint of "${goal}"`);
    }
});

test("every goal of each joint has an evidence card that is more than general advice", () => {
  for (const { id, kind } of questions.filter((question) => question.kind !== "worry")) {
    const fitting = evidence.cards.filter((card) => card.goals.includes(id));
    assert.ok(
      fitting.some((card) => card.kind !== "official advice"),
      `${kind} ${id} has no evidence card of its own`,
    );
  }
});

test("every question of the catalogue has a recovery card that is about it", () => {
  for (const { id } of questions)
    assert.ok(
      recovery.cards.some((card) => card.goals.includes(id)),
      `${id} has no recovery card`,
    );
});

test("the recovery cards cover the situations and the tasks at home", () => {
  const about = (pattern) => (card) => pattern.test(card.title);
  const needed = {
    "living alone": [(card) => card.situations[0] === "alone", about(/live alone/i)],
    "stairs at home": [(card) => card.situations[0] === "stairs at home", about(/stairs/i)],
    "a carer": [(card) => card.situations[0] === "carer", about(/carer/i)],
    "work": [(card) => card.situations[0] === "working", about(/work/i)],
    "driving": [(card) => card.situations[0] === "driving", about(/driving/i)],
    "sleep": [about(/sleep/i)],
    "washing and dressing": [about(/washing and getting dressed/i)],
    "kneeling": [about(/kneeling/i)],
    "the wound": [about(/wound/i)],
    "getting the house ready": [about(/house ready/i)],
  };
  for (const [name, tests] of Object.entries(needed))
    assert.ok(
      recovery.cards.some((card) => tests.every((fits) => fits(card))),
      `no recovery card on ${name}`,
    );
  const times = new Set(recovery.cards.map(({ when }) => when));
  for (const when of ["before", "first days", "weeks 1 to 2", "weeks 2 to 6", "weeks 6 to 12", "later", "urgent"])
    assert.ok(times.has(when), `no recovery card for "${when}"`);
});

test("each joint has one urgent card, with the signs and the numbers of nhs.uk", () => {
  const needed = {
    999: [/hard to breathe/, /chest/, /passed out/, /confused/, /fallen/, /head, neck, back or hip/],
    "999 or go to A&E": [
      /hard to breathe/,
      /chest/,
      /slurred/,
      /blue, pale or blotchy/,
      /rash that does not fade/,
      /something is seriously wrong/,
      /very high or very low temperature/,
      /can't stop shivering/,
      /hurts or swells and you feel short of breath/,
    ],
    "urgent GP appointment or call 111": [
      /throbs or cramps/,
      /one leg, often the calf, swells .* hot, .* red, blue or darker/,
      /high temperature/,
      /hot, cold or shivery/,
      /wound leaks/,
      /pus/,
      /gets worse or does not get better/,
      /coughing up blood/,
    ],
    111: [/knocked your head without falling, and you take blood thinners/],
  };
  const ofJoint = {
    knee: {
      "999 or go to A&E": [/leg looks bent or twisted/],
      111: [/gives way/, /locks/, /put any weight on it/, /changed shape/],
    },
    hip: {
      "999 or go to A&E": [
        /suddenly hurts very badly, with or without a fall/,
        /leg suddenly looks shorter, or turned/,
        /can't walk any more, or can't put weight on the leg/,
        /hip pain after a fall or an injury/,
        /lost feeling/,
      ],
      "urgent GP appointment or call 111": [/swollen and hot/],
    },
  };
  for (const joint of JOINTS) {
    const [card, ...others] = urgentFor(joint);
    assert.ok(card && others.length === 0, `${joint} needs one urgent card`);
    const signsFor = (call) =>
      card.signs
        .filter((group) => group.call.includes(call))
        .flatMap((group) => group.if)
        .join("\n");
    for (const list of [needed, ofJoint[joint]])
      for (const [call, signs] of Object.entries(list))
        for (const sign of signs) {
          assert.match(signsFor(call), sign, `${card.ref} should name this sign with "${call}"`);
        }
    for (const word of ["999", "111", "A&E", "GP"])
      assert.ok(card.says.includes(word), `${card.ref} says nothing about ${word}`);
    assert.match(card.says, /Don't drive to A&E yourself/, card.ref);
  }
});

test("a cough with blood and a fever never lead to a slower call than a leg that throbs", () => {
  const calls = (card, sign) =>
    card.signs.filter((group) => group.if.some((line) => sign.test(line))).map((group) => group.call);
  for (const card of JOINTS.flatMap(urgentFor))
    for (const sign of [/coughing up blood/, /have a high temperature/])
      assert.deepEqual(calls(card, sign), calls(card, /throbs/), card.ref);
});

test("a new hip that may have slipped out of place never waits for a GP", () => {
  const [hip] = urgentFor("hip");
  const slower = hip.signs.filter(({ call }) => !call.includes("999")).flatMap((group) => group.if);
  for (const sign of slower)
    assert.doesNotMatch(sign, /very bad|suddenly|shorter|turned|stand|walk/, `"${sign}" can mean a slipped hip`);
  // One of these is enough. A new hip can slip and still carry somebody for a while.
  for (const { ref, says, limits } of recovery.cards)
    for (const sentence of `${says} ${limits}`.split(/(?<=\.)\s/))
      if (/\bhip suddenly hurts\b/.test(sentence)) assert.doesNotMatch(sentence, /\band you can't stand\b/, ref);
});

test("a card names the call that can't wait for its topic", () => {
  // A clot in the leg can reach the lungs, so a card about one of them names the signs of the other.
  const lungs =
    /\bcall 999 or go to A&E if [^.]*hard to breathe[^.]*chest|hard to breathe[^.]*chest[^.]*\bcall 999 or go to A&E\b/i;
  const soonest = {
    clots: lungs,
    swelling: lungs,
    bleeding:
      /\bcall 999 or go to A&E if [^.]*bleed heavily, can't stop a bleed or vomit blood[^.]*\. Call 999 after a fall if you may have hurt your head\. Call 111 if [^.]*black poo\b/i,
    "pass water": /can't pass water at all, call 111 straight away/i,
    precautions:
      /\b999 or go to A&E\b.*\bthat leg\. The same goes if it suddenly looks shorter or turned|leg suddenly looks shorter or turned.*\b999 or go to A&E\b/i,
  };
  for (const [topic, needed] of Object.entries(soonest)) {
    const about = recovery.cards.filter(({ topics }) => topics.includes(topic));
    assert.ok(about.length > 0, `no recovery card is about "${topic}"`);
    for (const { ref, says, limits } of about) assert.match(`${says} ${limits}`, needed, `${ref} is about "${topic}"`);
  }
});

test("a card on driving names all that has to come first", () => {
  const about = [...evidence.cards, ...recovery.cards].filter(({ title }) => /\bdriving\b/i.test(title));
  assert.ok(about.length >= 2);
  for (const { ref, says, limits } of about) {
    assert.match(says, /\bThe NHS says to wait at least 6 weeks\b/, `${ref} has to say it where everyone reads it`);
    for (const needed of [/\bdoctor\b/, /\binsurer\b/, /\bemergency stop\b/])
      assert.match(`${says} ${limits}`, needed, ref);
  }
});

test("a card that doubts exercises or rules never leaves it at that", () => {
  // Read alone, such a title could make somebody stop what their hospital has told them to do.
  const doubts = evidence.cards.filter(
    ({ title }) => /\b(?:exercises?|rules)\b/i.test(title) && /\b(?:not clear|no clear|not all agree)\b/i.test(title),
  );
  assert.ok(doubts.length >= 3);
  for (const { ref, says, limits } of doubts)
    assert.match(
      `${says} ${limits}`,
      /\bAsk before you leave\b|\bThis does not mean that you\b|\b[Kk]eep to your own hospital's rules\b/,
      ref,
    );
});

test("the main page finds evidence for every goal, and a card that names the goal comes first", () => {
  for (const question of questions.filter(({ kind }) => kind !== "worry")) {
    const [first] = shownFor(evidence.cards, question);
    assert.ok(first?.goals.includes(question.id), `${question.id} leads to ${first?.ref ?? "nothing"}`);
  }
});

test("the main page finds recovery cards for every question", () => {
  for (const question of questions) {
    const shown = shownFor(recovery.cards, question);
    assert.ok(
      shown.some((card) => card.goals.includes(question.id)),
      `${question.id} leads to ${shown.map(({ ref }) => ref).join(", ") || "nothing"}`,
    );
  }
});

test("whatever the goal, the situation a visitor tells us about brings its card", () => {
  for (const situation of ["alone", "stairs at home", "carer", "working", "driving"])
    for (const question of questions) {
      const shown = shownFor(recovery.cards, question, [situation]),
        refs = shown.map(({ ref }) => ref).join(", ");
      assert.ok(
        shown.some((card) => card.situations[0] === situation),
        `${question.id} with "${situation}" leads to ${refs}`,
      );
      assert.ok(
        shown.some((card) => card.goals.includes(question.id)),
        `${question.id} with "${situation}" leads to ${refs}, and none is about the goal`,
      );
    }
});

test("the desks find the right card for what people type", () => {
  const typed = [
    [evidence, "knee", "can I kneel again", "E01"],
    [evidence, "hip", "bending rules", "E12"],
    [evidence, "hip", "limp after surgery", "E13"],
    [evidence, "knee", "exercise before the operation", "E20"],
    [evidence, "knee", "which hospital can I choose", "E22"],
    [recovery, "hip", "sleeping on my side", "H13"],
    [recovery, "knee", "blood clots", "H11"],
    [recovery, "knee", "when can I drive", "H19"],
    [recovery, "hip", "putting on socks", "H12"],
    [recovery, "knee", "I live alone", "H04"],
    [recovery, "knee", "my wound is red", "H10"],
    [evidence, "knee", "how many years will it last", "E25"],
    [evidence, "hip", "how many years will it last", "E26"],
    [recovery, "knee", "putting weight on my leg", "H23"],
    [recovery, "hip", "flying home from a holiday", "H24"],
    [recovery, "hip", "sex", "H25"],
    [recovery, "knee", "swimming and cycling", "H26"],
    [recovery, "knee", "numb skin beside the scar", "H27"],
    [recovery, "hip", "asleep or awake", "H28"],
    [recovery, "knee", "what to pack", "H29"],
  ];
  for (const [{ cards }, joint, about, ref] of typed) {
    const found = findCards(cards, words, { joint, about }).map((card) => card.ref);
    assert.ok(found.includes(ref), `"${about}" (${joint}) leads to ${found.join(", ") || "nothing"}, not to ${ref}`);
  }
});

test("whoever asks about food or drink before the operation reads first that they have to stop", () => {
  // Another card says to drink plenty of water. That is for the time afterwards.
  for (const about of [
    "Can I drink water before the operation?",
    "When do I have to stop eating?",
    "Can I have breakfast before my operation?",
    "What can I eat before the operation?",
  ]) {
    const [first] = answersFrom(findCards(recovery.cards, words, { about }), words, about);
    assert.equal(first?.ref, "H29", about);
    assert.match(first.text, /^Hospital pages we read say to stop eating 6 hours before the operation/, about);
  }
});

test("whoever has a hot joint reads what is normal, and with it when to call", () => {
  for (const about of ["My knee is hot", "My knee is getting hotter", "My hip is hot"]) {
    const [first] = answersFrom(findCards(recovery.cards, words, { about }), words, about);
    assert.equal(first?.ref, "H27", about);
    assert.match(
      first.text,
      /a slightly warm scar.*Call 111 if the wound leaks or you have a fever.*call 111 if redness, heat, swelling or pain gets worse/,
      about,
    );
  }
});
