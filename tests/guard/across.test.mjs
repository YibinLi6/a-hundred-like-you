// What parts a sentence for a reader and not for the guard: a card in the middle of it, a figure of ours, the full stop
// of "Dr." or of 38.5, and an "and" before a call for help. And how numbers are written that are easily overlooked.

import assert from "node:assert/strict";
import { before, test } from "node:test";

const { fetchChecks, whenReady } = await import("../../shared/agents/checks.js");
const { guard, leavesAlone } = await import("../../shared/guard/guard.js");
const { check } = await import("../../examples/guard/check.js");

const NUMBERS = { "count:knee-kneel": 12, "everyone:knee-kneel": 30 };
const CARDS = new Map([
  ["E07", { title: "Being shown how to kneel", says: "Kneeling is possible." }],
  ["H03", { title: "Driving", says: "Wait 1 week before sitting in a car." }],
  ["H17", { title: "Walking", says: "Walk 100 metres." }],
]);
before(async () => {
  await fetchChecks("Me operaron el lunes. 我做了手术。");
  await whenReady();
});

/** What the visitor sees, with ~~ around what is crossed out. */
const seen = (text, visitorText = "") =>
  guard(text, { numbers: NUMBERS, cards: CARDS, visitorText })
    .map(({ type, text: words, ref, value }) => (type === "struck" ? `~~${words}~~` : (words ?? value ?? `[${ref}]`)))
    .join("");

for (const [name, cases] of Object.entries({
  "a card in the middle of a sentence hides nothing that it says": {
    "A swollen calf [E07] is normal.": "~~A swollen calf~~ [E07] ~~is normal.~~",
    "The NHS [E07] runs this page.": "~~The NHS~~ [E07] ~~runs this page.~~",
    "Recovery takes 6 [E07] weeks.": "Recovery takes ~~6~~ [E07] ~~weeks~~.",
    "Being shown how to kneel helped [E07]. Ask for it.": "Being shown how to kneel helped [E07]. Ask for it.",
  },
  "a figure of ours is no time, and no part of another one": {
    "Recovery takes [count:knee-kneel] weeks.": "Recovery takes 12~~ weeks~~.",
    "[count:knee-kneel] in [everyone:knee-kneel] people could kneel.": "12~~ in ~~30 people could kneel.",
    "[count:knee-kneel] of 100 people could kneel.": "12 of 100 people could kneel.",
    "Could you drive after 6 weeks, or did [count:knee-kneel] of 100 people take longer?":
      "Could you drive after 6 weeks, or did 12 of 100 people take longer?",
  },
  "a full stop in the middle ends no sentence": {
    "Dr. Smith proved it.": "~~Dr. Smith proved it.~~",
    "Your hospital (e.g. in London) runs this page.": "~~Your hospital (e.g. in London) runs this page.~~",
    "Should I wait 2 weeks before seeing Dr. Smith?": "Should I wait 2 weeks before seeing Dr. Smith?",
  },
  "only the call for help stays of a sentence that has to go": {
    "The NHS runs this page and call 111 if you need help.":
      "~~The NHS runs this page and ~~call 111 if you need help.",
    "Your surgeon is the best in England and you can call 111 anytime.":
      "~~Your surgeon is the best in England and ~~you can call 111 anytime.",
    "111 doctors checked this page.": "~~111 doctors checked this page.~~",
  },
  "digits of every script are read": {
    "You can drive after 𝟭𝟮 weeks [H03].": "You can drive after ~~12 weeks~~ [H03].",
    "Walk 𝟱𝟬𝟬 metres a day [H17].": "Walk ~~500~~ metres a day [H17].",
    "[count:knee-kneel] in １０ people could kneel.": "12~~ in 10~~ people could kneel.",
  },
  "a price, a dose, a time and odds are no year and no time of day": {
    "It costs £2000–5000.": "It costs £~~2000~~–~~5000~~.",
    "It lasts 2000 days.": "It lasts ~~2000 days~~.",
    "The split is 80:20.": "The split is ~~80:20~~.",
    "The chance is 1:80.": "The chance is ~~1:80~~.",
    "People were asked in 2024/25, at 14:30.": "People were asked in 2024/25, at 14:30.",
  },
  "one week that is enough is a time, too": {
    "One week is enough.": "~~One week~~ is enough.",
    "恢复需要一个月。": "恢复需要~~一个月~~。",
    "Do them once a week.": "Do them once a week.",
  },
  "two numbers with an and between them are two": {
    "Choose between 2 and 100.": "Choose between 2 and 100.",
    "The records of 1999 and 2000 were published.": "The records of 1999 and 2000 were published.",
  },
}))
  test(name, () => {
    for (const [text, wanted] of Object.entries(cases)) assert.equal(seen(text), wanted);
  });

test("a fever that they told of is not called normal", () => {
  assert.equal(
    seen("A temperature of 38.5 is normal.", "My temperature is 38.5"),
    "~~A temperature of 38.5 is normal.~~",
  );
});

test("anyone is nobody to call", () => {
  const told = "I feel dizzy. I had my knee done on Monday.";
  assert.equal(leavesAlone("It is common for anyone after an operation.", told), "judged");
  assert.equal(leavesAlone("It is common, but ask your nurse.", told), null);
});

test("the small guard reads them as well", () => {
  const struck = (text, results) =>
    check(text, { results })
      .filter(({ type }) => type === "struck")
      .map((part) => part.text);
  assert.deepEqual(struck("The speckled mug is £１１.９９.", [{ price: 14.5 }]), ["£１１.９９"]);
  assert.deepEqual(struck("Available in 50 and 100 ml.", [{ sizes_ml: [50, 100] }]), []);
  assert.deepEqual(struck("Available in 100 and 50 ml.", [{ sizes_ml: 150 }]), ["100", "50 ml"]);
});
