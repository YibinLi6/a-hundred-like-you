// Nobody was asked about painkillers. Whoever asks whether they will still need them half a year later hears that, and
// how bad the pain usually is. The medicine itself and the first weeks go where they went before.

import assert from "node:assert/strict";
import { test } from "node:test";
import { asking } from "./helpers/at-the-figure.mjs";

const LATER = [
  "Do most people still need painkillers after six months?",
  "Will I still need painkillers?",
  "Will I still be on painkillers in a year?",
  "How many people still take painkillers afterwards?",
  "Can people stop taking painkillers after a new knee?",
  "Will I be able to come off my painkillers?",
  "Do people manage without painkillers afterwards?",
  "Will she still need painkillers?",
  "Does my mum need painkillers after six months?",
  "What are the chances of still needing pain relief afterwards?",
  "Will I ever be able to stop taking painkillers?",
  "Do patients still take tramadol months after a new knee?",
];
const NOT_LATER = [
  "What painkillers can I take?",
  "When do I take my painkillers?",
  "Can I take ibuprofen?",
  "How long do I need painkillers after the operation?",
  "When can I stop the painkillers?",
  "I have run out of painkillers",
  "The painkillers don't help",
  "I have taken too many painkillers",
  "Are the painkillers addictive?",
  "Can I drive on painkillers?",
  "Do I need to stop my tablets before the operation?",
  "Will I be able to come off my tablets?",
  "Do I still need to take my painkillers?",
  "Should people stop painkillers after two weeks?",
  "Will I need to stop my painkillers before the surgery?",
  "Will the nurse still give me painkillers?",
  "Will my GP still prescribe painkillers after six months?",
  "Will my daughter still bring me my painkillers?",
  "Will the hospital still send me off with tramadol?",
  "Will someone still give my mum her painkillers a year on?",
];
const SAID =
  /^Nobody was asked about painkillers\. People were asked how bad the pain in their knee usually is\. \[(?:everyone|count):knee-pain\] of 100 /;

test("painkillers half a year later are answered with our figure on pain", async () => {
  for (const words of LATER) {
    const { said } = await asking(words);
    assert.match(said ?? "", SAID, words);
  }
  const { said } = await asking("Do people still need pain relief after a new hip?");
  assert.match(said, /in their hip usually is\. \[everyone:hip-pain\]/);
});

test("the medicine itself and the first weeks are not", async () => {
  for (const words of NOT_LATER) {
    const { said } = await asking(words);
    assert.doesNotMatch(said ?? "", /asked about painkillers|knee-pain/, words);
  }
});
