import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { answerFrom } from "../../kit/lib/answer.js";
import { cellAt, layoutOf } from "../../kit/lib/layout.js";
import { Count } from "../../shared/count/count.js";
import { PERIOD, sayAnswer, sayFigure, sayOwn, sayPeople, sayRegion, saySame } from "../../shared/count/say.js";
import { sources } from "../../tools/records.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { World } from "./world.mjs";

const catalogue = JSON.parse(readFileSync(new URL("../../shared/catalogue/catalogue.json", import.meta.url), "utf8"));
const question = (id) => catalogue.questions.find((entry) => entry.id === id);
const ALL_IN = { answered: 9, asked: 9, leftOut: [] };

let count;
before(async () => {
  if (NEEDS_DATA) return;
  const world = await World.open();
  count = await Count.open({ base: "http://main.test/", fetch: world.fetch });
  await Promise.all(catalogue.questions.map(({ id }) => count.table(id)));
});

/**
 * An answer with exactly these people at each level, for shares our data doesn't have. All of them
 * said `theirs` about themselves, and the visitor says `about`.
 */
function madeUp(id, levels, about = {}, theirs = about) {
  const layout = layoutOf(catalogue, question(id));
  const counts = new Array(layout.size).fill(0);
  const group = layout.traits.map(({ name, bins }) => Math.max(0, bins.indexOf(theirs[name])));
  levels.forEach((people, level) => { counts[cellAt(layout, group, level)] = people; });
  return { ...answerFrom(layout, counts, about), about, regions: ALL_IN };
}

/** Everything a visitor can be told: every question, with every answer they can give, for every group they can choose. */
function* everythingSaid() {
  for (const entry of catalogue.questions) {
    for (const about of combinations(entry.traits)) {
      const answer = count.answer(entry.id, about);
      for (const chosen of ["everyone", ...answer.steps.keys()]) {
        const step = chosen === "everyone" ? answer.everyone : answer.steps[chosen];
        yield { entry, about, chosen, step, said: sayAnswer(entry, { ...answer, chosen }) };
      }
    }
  }
}

function combinations(traits) {
  return traits.reduce((all, trait) => all.flatMap((about) => catalogue.traits[trait].bins.map((value) => ({ ...about, [trait]: value }))), [{}]);
}

test("the years are those of the files", async () => {
  const { from, to } = await sources();
  assert.equal(PERIOD, `from ${from} to ${to}`, "change PERIOD in shared/count/say.js");
});

test("the answer of the product's example, word for word", { skip: NEEDS_DATA }, () => {
  const note = "Some people never try. In a study of 122 people with a full or partial new knee, "
    + "more than twice as many could kneel when they tried as thought they could.";
  const said = sayAnswer(question("knee-kneel"), count.answer("knee-kneel", { now: "0", disability: "yes", sex: "woman" }));
  assert.deepEqual(said, {
    number: "12",
    of: "of 100 people like you",
    did: "could kneel down and get up again",
    when: "about six months after a new knee",
    sentence: "About six months after a new knee, 12 of 100 people like you could kneel down and get up again.",
    counts: 'That counts everyone who answered "With a little difficulty" or "Yes, easily".',
    still: "",
    note,
    from: "Counted from 10,068 women with a disability who could not kneel down and get up again before the operation.",
    fromParts: [
      "Counted from 10,068 ", { trait: "sex", text: "women" }, " with ", { trait: "disability", text: "a disability" },
      " who ", { trait: "now", text: "could not kneel down and get up again" }, " before the operation.",
    ],
    unused: "",
    range: "With many more people the figure would most likely land between 11 and 14.",
    everyone: "Everyone: 30 of 100.",
    regions: "All nine regions answered.",
    aloud: "About six months after a new knee, 12 of 100 people like you could kneel down and get up again. "
      + "That means easily or with a little difficulty. "
      + "Counted from 10,068 women with a disability who could not kneel down and get up again before the operation. "
      + "With many more people the figure would most likely land between 11 and 14. "
      + `Of everyone who had a new knee, it was 30 of 100. ${note}`,
  });
});

test("a worry, for everyone", { skip: NEEDS_DATA }, () => {
  const said = sayAnswer(question("knee-readmitted"), count.answer("knee-readmitted", {}));
  assert.equal(said.sentence, "About six months after a new knee, 7 of 100 people had been back in hospital since the operation.");
  assert.equal(said.when, "asked about six months after a new knee");
  assert.equal(said.from, "Counted from 64,257 people in England who had a new knee.");
  assert.equal(said.counts, 'That counts everyone who answered "Yes".');
});

test("every question, with every answer a visitor can give", { skip: NEEDS_DATA }, () => {
  let answers = 0;
  for (const { entry, about, step, said: { fromParts, ...parts } } of everythingSaid()) {
    for (const [part, text] of Object.entries(parts)) {
      const where = `${entry.id} ${JSON.stringify(about)} ${part}: ${text}`;
      assert.doesNotMatch(text, /undefined|NaN|null|Infinity|\[object|\s\s|\s[.,]|[!\u2013\u2014]|people people/, where);
      if (["sentence", "counts", "from", "range", "everyone", "regions", "aloud"].includes(part)) assert.match(text, /^[A-Z].*\.$/, where);
      if (["still", "note", "unused"].includes(part) && text) assert.match(text, /^[A-Z].*\.$/, where);
      if (part !== "aloud") continue;
      for (const extra of ["sentence", "still", "note", "from", "unused", "range"]) assert.ok(text.includes(parts[extra]), `${where} lacks "${extra}"`);
    }
    const [, low, high] = parts.range.match(/between (\d+) and (\d+)/).map(Number);
    const headline = Math.round(step.share * 100);
    assert.ok(low <= headline && headline <= high && high <= 100, `${entry.id}: ${parts.number} lies within ${parts.range}`);
    answers += 1;
  }
  assert.ok(answers > 3000, `${answers} answers were said`);
});

test("the sentence about the group comes in pieces, one for each thing the visitor said", { skip: NEEDS_DATA }, () => {
  // A page makes each piece a button, so it has to be true on its own: never "a disability" for somebody without one.
  const alone = {
    sex: { woman: "women", man: "men" },
    disability: { yes: "a disability", no: /^(no|without a) disability$/ },
    anxious: { yes: "felt anxious or low", no: "did not feel anxious or low" },
    conditions: { 0: "no other health condition", 1: "one other health condition", "2+": "two or more other health conditions" },
    long: { yes: "had had the problem for six years or more", no: "had had the problem for up to five years" },
  };
  const today = new Map(); // what is said for each answer about today
  for (const { entry, about, chosen, step, said: { from, fromParts } } of everythingSaid()) {
    const where = `${entry.id} ${JSON.stringify(about)} ${chosen}: ${JSON.stringify(fromParts)}`;
    assert.equal(fromParts.map((part) => part.text ?? part).join(""), from, where);
    if (chosen === "everyone") {
      assert.deepEqual(fromParts, [from], where);
      continue;
    }
    const pieces = fromParts.filter((part) => typeof part !== "string");
    assert.deepEqual(pieces.map(({ trait }) => trait).sort(), [...step.traits].sort(), where);
    fromParts.forEach((part, i) => assert.ok(i % 2 === 1 ? part.text : typeof part === "string" && part, `strings and pieces take turns: ${where}`));
    for (const { trait, text } of pieces) {
      if (trait === "now") today.set(`${entry.id} ${about.now}`, text);
      else if (alone[trait][about[trait]] instanceof RegExp) assert.match(text, alone[trait][about[trait]], where);
      else assert.equal(text, alone[trait][about[trait]], where);
    }
  }
  const asked = catalogue.questions.filter(({ traits }) => traits.includes("now"));
  assert.equal(today.size, asked.length * 5);
  for (const { id } of asked) assert.equal(new Set([0, 1, 2, 3, 4].map((level) => today.get(`${id} ${level}`))).size, 5, `${id}: another text for each answer`);
});

test("shares below 1 and above 99 of 100 are never said as none or all", () => {
  const rare = sayAnswer(question("knee-again"), madeUp("knee-again", [3, 4997]));
  assert.equal(rare.number, "Fewer than 1");
  assert.equal(rare.sentence, "About six months after a new knee, fewer than 1 of 100 people had had another operation on the same knee.");
  assert.equal(rare.range, "With many more people the figure would most likely land between 0 and 1.");
  const nobody = sayAnswer(question("knee-again"), madeUp("knee-again", [0, 400]));
  assert.equal(nobody.number, "Fewer than 1");
  const nearlyAll = sayAnswer(question("hip-result"), madeUp("hip-result", [3000, 900, 95, 4, 1]));
  assert.equal(nearlyAll.sentence, "About six months after a new hip, more than 99 of 100 people called the result good, very good or excellent.");
  assert.equal(nearlyAll.range, "With many more people the figure would most likely land between 99 and 100.");
  assert.equal(sayFigure({ share: 0.004 }), "fewer than 1 of 100");
  assert.equal(sayFigure({ share: 0.12 }), "12 of 100");
  assert.equal(sayPeople({ people: 10068 }), "10,068 people");
});

test("a group that is too small gives way to everyone, and says so", () => {
  const few = madeUp("knee-kneel", [20, 20, 10, 5, 5], { now: "0" });
  assert.equal(few.chosen, "everyone");
  assert.match(sayAnswer(question("knee-kneel"), few).from, /^Too few people started out like you to say something fair, so this is everyone\. Counted from 60 people in England/);
  const askedSomethingElse = { ...few, steps: [], about: { long: "yes" } };
  assert.match(sayAnswer(question("knee-kneel"), askedSomethingElse).from, /^Counted from 60 people/);
});

test("somebody who can do it already hears how many could not keep it", { skip: NEEDS_DATA }, () => {
  const still = (id, about, change = {}) => sayAnswer(question(id), { ...count.answer(id, about), ...change }).still;
  assert.equal(still("knee-kneel", { now: "4" }), "You can do this now. Of 100 people like you, 71 still could, and 29 could not, or not as easily.");
  assert.equal(still("knee-pain", { anxious: "no", now: "3", conditions: "0" }), "This is already true for you. Of 100 people like you, it was still true for 82, and no longer for 18.");
  assert.equal(still("knee-kneel", { now: "2" }), "", "somebody who can't do it yet has nothing to lose");
  assert.equal(still("knee-kneel", { now: "4" }, { chosen: "everyone" }), "", "everyone is not a group like the visitor");
  assert.equal(still("knee-pain", { anxious: "no", now: "4" }), "", "the group leaves out what they said about today");
  assert.equal(still("knee-better", { anxious: "no", conditions: "0" }), "");
});

test("losses too rare or too common for a number are said in words", () => {
  const still = (levels) => sayAnswer(question("knee-kneel"), madeUp("knee-kneel", levels, { now: "4" })).still;
  assert.equal(still([0, 0, 1, 0, 999]), "You can do this now. Of 100 people like you, more than 99 still could, and fewer than 1 could not, or not as easily.");
  assert.equal(still([999, 0, 0, 0, 1]), "You can do this now. Of 100 people like you, fewer than 1 still could, and more than 99 could not, or not as easily.");
});

test("an answer that too few people gave is left out, and the visitor hears why", { skip: NEEDS_DATA }, () => {
  const unused = (id, about, change = {}) => sayAnswer(question(id), { ...count.answer(id, about), ...change }).unused;
  // Without this, "no pain" shows a lower figure than "very mild pain", and nobody can see why.
  assert.equal(unused("knee-pain", { anxious: "no", now: "4" }), "Too few people said the same about today as you, so this figure leaves that answer out.");
  assert.equal(unused("knee-pain", { anxious: "no", now: "4", conditions: "0" }), "Too few people said the same about today as you, so this figure leaves that answer out, and what you said about other health conditions.");
  assert.equal(unused("knee-pain", { anxious: "no", now: "3", conditions: "0" }), "", "every answer is used");
  assert.equal(unused("knee-pain", { anxious: "no", now: "4", conditions: "?" }), unused("knee-pain", { anxious: "no", now: "4" }), "a skipped question is no answer");

  // 2,006 people, 376 of them with a disability, 92 of those women. The answer starts with the 376.
  const woman = { now: "3", disability: "yes", sex: "woman" };
  assert.deepEqual(count.answer("knee-kneel", woman).steps.map(({ people }) => people), [2006, 376, 92]);
  assert.equal(unused("knee-kneel", woman), "Too few women said the same as you, so this figure counts women and men together.");
  assert.equal(unused("knee-kneel", woman, { chosen: 2 }), "", "the visitor asked for the smaller group");
  assert.equal(unused("knee-kneel", woman, { chosen: 0 }), "", "the visitor asked for more people");
  assert.equal(unused("knee-kneel", woman, { chosen: "everyone" }), "", "the visitor asked for everyone");

  const others = madeUp("hip-sudden", [60, 60, 30, 10, 5], { now: "0", disability: "yes", long: "yes" }, { now: "0", disability: "yes", long: "no" });
  assert.equal(sayAnswer(question("hip-sudden"), others).unused, "Too few people said the same as you about how long it has been a problem, so this figure leaves that answer out.");
});

test("what belongs with a question's figure is said with it", { skip: NEEDS_DATA }, () => {
  const said = sayAnswer(question("hip-pain"), count.answer("hip-pain", {}));
  assert.equal(said.note, question("hip-pain").note);
  assert.match(said.aloud, /land between \d+ and \d+\. The true figure is probably a few points higher\. [^.]* before the operation\.$/, "at the end");
  const plain = catalogue.questions.find(({ note }) => !note);
  assert.equal(sayAnswer(plain, count.answer(plain.id, {})).note, "");
});

test("a region that is left out, in words", () => {
  const region = { name: "North West", ok: false };
  assert.equal(sayRegion({ name: "North East", ok: true }), "The North East has answered.");
  assert.equal(sayRegion({ name: "London", ok: true }), "London has answered.");
  assert.equal(sayRegion({ ...region, reason: "late" }), "The North West is left out: it did not answer in time.");
  assert.equal(sayRegion({ ...region, reason: "missing" }), "The North West is left out: it could not be reached.");
  assert.equal(sayRegion({ ...region, reason: "changed" }), "The North West is left out: its numbers are not the ones it published.");
  assert.equal(sayRegion({ ...region, reason: "nonsense" }), "The North West is left out: the sum of its numbers makes no sense.");
  const wrongDesks = [{ name: "Bolton NHS Foundation Trust" }, { name: "Fairfield Hospital" }];
  assert.equal(
    sayRegion({ ...region, reason: "changed", wrongDesks }),
    "The North West is left out: the numbers of Bolton NHS Foundation Trust and Fairfield Hospital are not the ones published there.",
  );
});

test("how many others gave the same answer", { skip: NEEDS_DATA }, () => {
  const same = (id, trait, value) => saySame(question(id), trait, value, count.spread(id, trait));
  assert.equal(same("knee-kneel", "now", "0"), "Of 100 people who had a new knee, 42 said the same before the operation.");
  assert.equal(same("knee-kneel", "sex", "woman"), "Of 100 people who had a new knee, 56 were women.");
  assert.equal(same("knee-stairs", "conditions", "0"), "Of 100 people who had a new knee, 36 had none of these either.");
  assert.equal(same("knee-kneel", "now", "4"), "Of 100 people who had a new knee, fewer than 1 said the same before the operation.");
});

test("one hospital's own figure, in words", () => {
  const own = { name: "The Royal Orthopaedic Hospital NHS Foundation Trust", ok: true, figure: { people: 1440, of100: 36, before: 2 } };
  assert.equal(sayOwn(question("knee-kneel"), own).aloud, "About six months after a new knee, 36 of 100 people operated on at the Royal Orthopaedic Hospital NHS Foundation Trust "
    + "could kneel down and get up again. That means easily or with a little difficulty. Before the operation it was 2 of 100. About 1,440 people answered there.");
  const worry = sayOwn(question("knee-wound"), { ...own, figure: { people: 100, of100: 0 } });
  assert.equal(worry.number, "Fewer than 1");
  assert.equal(worry.before, "");
  assert.match(sayOwn(question("knee-kneel"), { ...own, figure: null }).aloud, /^Fewer than 30 people operated on at the Royal/);
});
