// How long the knee or hip has been a problem. A new joint, a wait and an old operation have their years, too.

import assert from "node:assert/strict";
import { test } from "node:test";

import { factsIn } from "../../shared/agents/facts.js";
import { Words } from "../../shared/agents/words.js";
import { catalogue } from "../agents/helpers/source.mjs";

const words = new Words(catalogue);
const since = (years) => new Date().getFullYear() - years;

const SAID = {
  yes: [
    "She has had knee pain for ten years.",
    "She's been struggling with her knee for eight years.",
    "My knee has been giving me trouble for 12 years.",
    "He has put up with it for twenty years.",
    "Her knee has been bad for the past 8 years.",
    "For the last ten years she has had pain in her knee.",
    "Has had trouble with the stairs for ten years.",
    "It all started about ten years ago.",
    "He was diagnosed with arthritis ten years ago.",
    `The pain began in ${since(12)}.`,
    `Knee pain since ${since(9)}.`,
    "Knee trouble, ten years.",
    "Knee trouble (ten years).",
    "Knee arthritis, 10+ years.",
    "Ten years of knee pain.",
    "Knee pain for 10 to 15 years.",
    "Knee pain for at least six years.",
    "Knee pain for almost ten years.",
    "Bad knee for decades.",
    // Our own words for it.
    "It has been a problem for six years or more.",
    "How long it has been a problem: six years or more.",
    "How long: over ten years.",
    "Duration: 12 years.",
    "How long they have had the problem: 7 years.",
    "For how long: 7 years.",
    "Length of problem: 6+ years.",
    "Years of knee trouble: 8.",
    "Knee trouble for over a decade.",
    `Since when: since ${since(16)}.`,
  ],
  no: [
    "She has had knee pain for 3 years.",
    "Knee pain for about two years.",
    "Knee pain for 2 to 3 years.",
    "Knee pain for up to five years.",
    "Knee pain for less than six years.",
    "Knee pain for almost six years.",
    "It started two years ago.",
    `Knee pain since ${since(2)}.`,
    "How long it has been a problem: less than six years.",
    "Duration: 18 months.",
    "How long: a year.",
  ],
  // Said, but the line between the two answers runs through it.
  "?": [
    "Knee pain for years.",
    "Knee pain for 5 to 10 years.",
    "Knee pain for over five years.",
    "Knee pain for less than ten years.",
  ],
  // The years of something else, or only of a part of it.
  "": [
    "She had her other knee done ten years ago.",
    "Her left knee was replaced 8 years ago.",
    "She had a new hip 8 years ago.",
    "Her husband had his knee done ten years ago.",
    "She has waited for a new knee for two years.",
    "She retired ten years ago because of her knee.",
    "She injured her knee 20 years ago.",
    "She has had hip pain for ten years.",
    "She has had back pain for ten years.",
    "She has had diabetes for ten years.",
    "Bad knee, 74 years.",
    "A woman, 74 years old, with a bad knee.",
    "No pain for ten years.",
    "Has been free of pain for ten years.",
    "The pain has been worse for 2 years.",
    "Severe pain for two years.",
    "Trouble with the stairs for two years.",
    "She has been on painkillers for two years.",
    "Pain twice a week.",
    "Pain every 2 weeks.",
    "After 6 months her knee is still bad.",
    "How long: not said.",
    "How long she has waited: 2 years.",
    "How long after that: 7 years.",
    "Length of hospital stay: 2 weeks.",
  ],
};
const ABOUT_OTHERS = [
  "How many new knees last 10 years?",
  "Does a new knee last 15 years?",
  "Will my new knee last more than 15 years?",
  "How many can kneel about ten years after a new knee?",
  "How many can kneel 2 to 4 years after a new knee?",
  "How many can kneel for ten years after a new knee?",
  "How many need a second operation within ten years of a new knee?",
  "How many have knee pain for two years after the operation?",
  "How many still have knee pain after two years?",
  "Will I be free of pain for ten years?",
  "How many are free of knee pain for more than ten years?",
  "Does the pain come back within ten years?",
  "How many live with pain for ten years after a new knee?",
];

const read = (text) => {
  const { facts, unclear } = factsIn(text, words.byId.get("knee-kneel"), words);
  return facts.long ?? (unclear.includes("long") ? "?" : "");
};
for (const [wanted, all] of Object.entries(SAID)) {
  test(`how long it has been a problem: ${wanted || "not said"}`, () => {
    for (const said of all)
      for (const text of [
        `How many can kneel after a new knee? ${said}`,
        `${said} How many can kneel after a new knee?`,
      ])
        assert.equal(read(text), wanted, text);
  });
}
test("the years of a new knee say nothing about how long it has been a problem", () => {
  for (const text of ABOUT_OTHERS) assert.equal(read(text), "", text);
});
test("a question about people who have had it for long is about them", () => {
  for (const text of [
    "How many people who have had knee pain for ten years can kneel after a new knee?",
    "How many people with knee pain for over ten years can kneel after a new knee?",
  ])
    assert.equal(read(text), "yes", text);
});
