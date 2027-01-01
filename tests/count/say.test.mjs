import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { answerFrom } from "../../kit/lib/answer.js";
import { cellAt, layoutOf } from "../../kit/lib/layout.js";
import { Count, widened } from "../../shared/count/count.js";
import {
  PERIOD,
  sayAnswer,
  sayChange,
  sayFigure,
  sayOwn,
  sayPeople,
  sayRegion,
  saySame,
} from "../../shared/count/say.js";
import { sources } from "../../tools/records.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { World } from "./world.mjs";

const catalogue = JSON.parse(readFileSync(new URL("../../shared/catalogue/catalogue.json", import.meta.url), "utf8"));
const question = (id) => catalogue.questions.find((entry) => entry.id === id);
const ALL_IN = { answered: 9, asked: 9, compared: true, leftOut: [] };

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
  levels.forEach((people, level) => {
    counts[cellAt(layout, group, level)] = people;
  });
  return { ...counted(id, layout, counts, about), about, regions: ALL_IN };
}

/** What Count.answer makes of these counts, with the range that is told. */
function counted(id, layout, counts, about) {
  const { everyone, steps, chosen } = answerFrom(layout, counts, about);
  return { everyone: widened(everyone, id), steps: steps.map((step) => widened(step, id)), chosen };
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
  return traits.reduce(
    (all, trait) => all.flatMap((about) => catalogue.traits[trait].bins.map((value) => ({ ...about, [trait]: value }))),
    [{}],
  );
}

/** The numbers in a text, with 0 for "fewer than 1" and 100 for "more than 99". */
const numbersIn = (text) =>
  [...text.replaceAll("of 100", "").matchAll(/(fewer than )?(more than )?(\d+)/gi)].map(([, fewer, more, digits]) =>
    fewer ? 0 : more ? 100 : Number(digits),
  );
const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);

test("the years are those of the files", async () => {
  const { from, to } = await sources();
  assert.equal(PERIOD, `from ${from} to ${to}`, "change PERIOD in shared/count/say.js");
});

test("the answer of the product's example, word for word", { skip: NEEDS_DATA }, () => {
  const note =
    "Some people never try. In a study of 122 people with a full or partial new knee, " +
    "more than twice as many could kneel when they tried as thought they could.";
  const said = sayAnswer(
    question("knee-kneel"),
    count.answer("knee-kneel", { now: "0", disability: "yes", sex: "woman" }),
  );
  assert.deepEqual(said, {
    number: "12",
    of: "of 100 people like you",
    did: "could kneel down and get up again with little or no difficulty",
    when: "about six months after a new knee",
    sentence:
      "About six months after a new knee, 12 of 100 people like you could kneel down and get up again with little or no difficulty.",
    others: [
      { of100: 30, text: "42 if you count those who found it harder." },
      { of100: 58, text: "58 could not." },
    ],
    partly: 30,
    counts: 'That counts everyone who answered "With a little difficulty" or "Yes, easily".',
    already: "",
    still: "",
    note,
    from: "Counted from 10,068 women with a disability who could not kneel down and get up again before the operation.",
    fromParts: [
      "Counted from 10,068 ",
      { trait: "sex", text: "women" },
      " with ",
      { trait: "disability", text: "a disability" },
      " who ",
      { trait: "now", text: "could not kneel down and get up again" },
      " before the operation.",
    ],
    unused: "",
    range: "Counted in another year, the figure would most likely be between 9 and 16.",
    everyone: "Everyone: 30 of 100.",
    close: "",
    regions: "All nine regions answered.",
    aloud:
      "About six months after a new knee, 12 of 100 people like you could kneel down and get up again with little or no difficulty. " +
      "42 if you count those who found it harder. 58 could not. " +
      "Counted from 10,068 women with a disability who could not kneel down and get up again before the operation. " +
      "Counted in another year, the figure would most likely be between 9 and 16. " +
      `Of everyone who had a new knee, it was 30 of 100. ${note}`,
  });
});

test("a worry, for everyone", { skip: NEEDS_DATA }, () => {
  const said = sayAnswer(question("knee-readmitted"), count.answer("knee-readmitted", {}));
  assert.equal(
    said.sentence,
    "About six months after a new knee, 7 of 100 people had been back in hospital since the operation.",
  );
  assert.equal(said.when, "asked about six months after a new knee");
  assert.equal(said.from, "Counted from 64,257 people in England who had a new knee.");
  assert.equal(said.counts, 'That counts everyone who answered "Yes".');
  assert.deepEqual(
    [said.others, said.partly],
    [[{ of100: 93, text: "93 had not." }], 0],
    "with only two answers, nobody is in between",
  );
});

test("every question, with every answer a visitor can give", { skip: NEEDS_DATA }, () => {
  let answers = 0;
  for (const {
    entry,
    about,
    step,
    said: { fromParts, others, partly, ...parts },
  } of everythingSaid()) {
    for (const [part, text] of [...Object.entries(parts), ...others.map(({ text }) => ["others", text])]) {
      const where = `${entry.id} ${JSON.stringify(about)} ${part}: ${text}`;
      assert.doesNotMatch(
        text,
        /undefined|NaN|null|Infinity|\[object|\s\s|\s[.,]|[!\u2013\u2014]|people people/,
        where,
      );
      if (["sentence", "counts", "from", "range", "everyone", "regions", "aloud"].includes(part))
        assert.match(text, /^[A-Z].*\.$/, where);
      if (["still", "note", "unused", "close"].includes(part) && text) assert.match(text, /^[A-Z].*\.$/, where);
      if (part === "others" && text)
        assert.match(
          text,
          /^([1-9]\d?|(100|More than 99) of 100|Fewer than 1 of 100|For ([1-9]\d?|fewer than 1 of 100)),? [a-z][^{}]*\.$/,
          where,
        );
      if (part !== "aloud") continue;
      assert.ok(
        text.startsWith([parts.sentence, ...others.map((group) => group.text).filter(Boolean)].join(" ")),
        `the others come right after the headline: ${where}`,
      );
      for (const extra of ["sentence", "still", "note", "from", "unused", "range", "close"])
        assert.ok(text.includes(parts[extra]), `${where} lacks "${extra}"`);
    }
    const [, low, high] = parts.range.match(/between (\d+) and (\d+)/).map(Number);
    const headline = Math.round(step.share * 100);
    assert.ok(
      low <= headline && headline <= high && high <= 100,
      `${entry.id}: ${parts.number} lies within ${parts.range}`,
    );
    answers += 1;
  }
  assert.ok(answers > 3000, `${answers} answers were said`);
});

const TROUBLE = /had it on some|often |got in the way|called it fair/;

test(
  "the headline and the others are a hundred people, and nobody is left to guess what became of them",
  { skip: NEEDS_DATA },
  () => {
    for (const { entry, about, chosen, step, said } of everythingSaid()) {
      const where = `${entry.id} ${JSON.stringify(about)} ${chosen}: ${said.number}, ${JSON.stringify(said.others)}`;
      assert.equal(total([...numbersIn(said.number), ...said.others.map(({ of100 }) => of100)]), 100, where);
      said.others.forEach(({ of100, text }, i) => {
        const inGroup = (numbers) => total(entry.others[i].levels.map((level) => numbers[entry.levels.indexOf(level)])),
          people = inGroup(step.levels);
        assert.deepEqual(step.others[i], { people, of100 }, where);
        assert.ok(Math.abs(of100 - (100 * people) / step.people) < 1, where);
        assert.equal(of100, inGroup(step.hundred), `the lines for the single answers say the same: ${where}`);
        // Of two groups the first is said together with the people of the headline, and not at all where it is nobody.
        // Not where its words name a trouble that those people had.
        const isTogether = i === 0 && said.others.length === 2 && !TROUBLE.test(entry.others[0].text),
          number = isTogether ? numbersIn(said.number)[0] + of100 : of100,
          isSaid = people > 0 && (!isTogether || of100 > 0);
        assert.equal(numbersIn(text)[0], isSaid ? number : undefined, where);
      });
      assert.equal(said.partly, said.others.length > 1 ? said.others[0].of100 : 0, where);
    }
  },
);

test("the others, for shares our data doesn't have", () => {
  const others = (id, levels) => sayAnswer(question(id), madeUp(id, levels)).others.map(({ text }) => text);
  assert.deepEqual(others("knee-kneel", [100, 50, 50, 0, 0]), [
    "50 if you count those who found it harder.",
    "50 could not.",
  ]);
  assert.deepEqual(others("knee-kneel", [1, 0, 1, 98, 0]), [
    "99 if you count those who found it harder.",
    "1 could not.",
  ]);
  assert.deepEqual(
    others("knee-kneel", [1, 0, 0, 0, 999]),
    ["", "Fewer than 1 of 100 could not."],
    "nobody is no number",
  );
  assert.deepEqual(others("knee-kneel", [999, 0, 0, 0, 1]), ["", "More than 99 of 100 could not."]);
  assert.deepEqual(others("knee-work", [1, 0, 1, 499, 499]), [
    "For fewer than 1 of 100, pain got in the way moderately.",
    "For fewer than 1 of 100, it got in the way a great deal or completely.",
  ]);
  assert.deepEqual(others("knee-better", [40, 30, 10, 10, 10]), [
    "70 if you count those who said a little better.",
    "30 said the same or worse.",
  ]);
});

test("a catalogue that has no words for the others gets their answers, the nearest first", () => {
  const { others: _, ...plain } = question("knee-kneel");
  const layout = layoutOf(catalogue, plain),
    counts = new Array(layout.size).fill(0);
  [40, 20, 10, 20, 10].forEach((people, level) => {
    counts[cellAt(layout, [0, 0, 0], level)] = people;
  });
  const said = sayAnswer(plain, { ...answerFrom(layout, counts, {}), about: {}, regions: ALL_IN });
  assert.deepEqual(
    said.others.map(({ text }) => text),
    [
      '10 answered "With some difficulty".',
      '20 answered "Only with great difficulty".',
      '40 answered "No, not at all".',
    ],
  );
  assert.equal(said.partly, 30, "all but the last ones");
});

test("better or worse than before, in words", { skip: NEEDS_DATA }, () => {
  const change = (id, about = {}) => sayChange(question(id), count.change(id, about));
  assert.equal(
    change("knee-kneel", { now: "0", disability: "yes", sex: "woman" }),
    "42 of 100 found it easier than before the operation. For 58 it was the same.",
  );
  assert.equal(
    change("knee-kneel"),
    "53 of 100 found it easier than before the operation. For 35 it was the same, and 12 found it harder.",
  );
  assert.equal(
    change("knee-kneel", { now: "4" }),
    "For 38 of 100 it was the same as before the operation, and 62 found it harder.",
    "nothing is better than the best",
  );
  assert.equal(
    change("knee-pain"),
    "88 of 100 had less pain than before the operation. For 10 it was the same, and 2 had more pain.",
  );
  for (const id of ["knee-better", "knee-wound", "hip-limp"])
    assert.equal(change(id), "", "nobody can tell from its tables");
  assert.equal(sayChange(question("knee-kneel"), { people: 0, better: 0, same: 0, worse: 0 }), "");

  const least = (better, same, worse) =>
    sayChange(question("knee-night"), { people: better + same + worse, better, same, worse });
  assert.equal(
    least(999, 1, 0),
    "More than 99 of 100 had pain in bed on fewer nights than before the operation. For fewer than 1 it was the same.",
  );
  assert.equal(
    least(1, 0, 999),
    "Fewer than 1 of 100 had pain in bed on fewer nights than before the operation. More than 99 had pain on more nights.",
  );
  assert.equal(least(50, 0, 0), "More than 99 of 100 had pain in bed on fewer nights than before the operation.");
});

test("better or worse than before, for every question and everybody who can ask it", { skip: NEEDS_DATA }, () => {
  let sentences = 0;
  for (const entry of catalogue.questions.filter(({ traits }) => traits.includes("now"))) {
    for (const about of combinations(entry.traits)) {
      const change = count.change(entry.id, about),
        said = sayChange(entry, change),
        where = `${entry.id} ${JSON.stringify(about)}: ${said}`;
      const exact = [change.better, change.same, change.worse]
          .filter((people) => people > 0)
          .map((people) => (100 * people) / change.people),
        numbers = numbersIn(said);
      assert.deepEqual([numbers.length, total(numbers)], [exact.length, 100], where);
      numbers.forEach((number, i) => assert.ok(Math.abs(number - exact[i]) < 1, where));
      assert.match(
        said,
        change.better > 0
          ? /^(More than |Fewer than )?\d+ of 100 [a-z ]+ than before the operation\./
          : /^For (more than )?\d+ of 100 it was the same as before the operation/,
        where,
      );
      assert.doesNotMatch(said, /undefined|NaN|\s\s|\.\.|because|due to|thanks/, where);
      sentences += 1;
    }
  }
  assert.ok(sentences > 1000, `${sentences} changes were said`);
});

test("the sentence about the group comes in pieces, one for each thing the visitor said", { skip: NEEDS_DATA }, () => {
  // A page makes each piece a button, so it has to be true on its own: never "a disability" for somebody without one.
  const alone = {
    sex: { woman: "women", man: "men" },
    disability: { yes: "a disability", no: /^(no|without a) disability$/ },
    anxious: { yes: "felt anxious or low", no: "did not feel anxious or low" },
    conditions: {
      0: "no other health condition",
      1: "one other health condition",
      "2+": "two or more other health conditions",
    },
    long: { yes: "had had the problem for six years or more", no: "had had the problem for up to five years" },
  };
  const today = new Map(); // what is said for each answer about today
  for (const {
    entry,
    about,
    chosen,
    step,
    said: { from, fromParts },
  } of everythingSaid()) {
    const where = `${entry.id} ${JSON.stringify(about)} ${chosen}: ${JSON.stringify(fromParts)}`;
    assert.equal(fromParts.map((part) => part.text ?? part).join(""), from, where);
    if (chosen === "everyone") {
      assert.deepEqual(fromParts, [from], where);
      continue;
    }
    const pieces = fromParts.filter((part) => typeof part !== "string");
    assert.deepEqual(pieces.map(({ trait }) => trait).sort(), [...step.traits].sort(), where);
    fromParts.forEach((part, i) =>
      assert.ok(i % 2 === 1 ? part.text : typeof part === "string" && part, `strings and pieces take turns: ${where}`),
    );
    for (const { trait, text } of pieces) {
      if (trait === "now") today.set(`${entry.id} ${about.now}`, text);
      else if (alone[trait][about[trait]] instanceof RegExp) assert.match(text, alone[trait][about[trait]], where);
      else assert.equal(text, alone[trait][about[trait]], where);
    }
  }
  const asked = catalogue.questions.filter(({ traits }) => traits.includes("now"));
  assert.equal(today.size, asked.length * 5);
  for (const { id } of asked)
    assert.equal(
      new Set([0, 1, 2, 3, 4].map((level) => today.get(`${id} ${level}`))).size,
      5,
      `${id}: another text for each answer`,
    );
});

test("shares below 1 and above 99 of 100 are never said as none or all", () => {
  const rare = sayAnswer(question("knee-again"), madeUp("knee-again", [3, 4997]));
  assert.equal(rare.number, "Fewer than 1");
  assert.equal(
    rare.sentence,
    "About six months after a new knee, fewer than 1 of 100 people had already had another operation on the same knee.",
  );
  assert.equal(rare.range, "Counted in another year, the figure would most likely be between 0 and 2.");
  const nobody = sayAnswer(question("knee-again"), madeUp("knee-again", [0, 400]));
  assert.equal(nobody.number, "Fewer than 1");
  const nearlyAll = sayAnswer(question("hip-result"), madeUp("hip-result", [3000, 900, 95, 4, 1]));
  assert.equal(
    nearlyAll.sentence,
    "About six months after a new hip, more than 99 of 100 people called the result good, very good or excellent.",
  );
  assert.equal(nearlyAll.range, "Counted in another year, the figure would most likely be between 98 and 100.");
  assert.equal(sayFigure({ share: 0.004 }), "fewer than 1 of 100");
  assert.equal(sayFigure({ share: 0.12 }), "12 of 100");
  assert.equal(sayPeople({ people: 10068 }), "10,068 people");
});

test("a group that is too small gives way to everyone, and says so", () => {
  const few = madeUp("knee-kneel", [20, 20, 10, 5, 5], { now: "0" });
  assert.equal(few.chosen, "everyone");
  assert.match(
    sayAnswer(question("knee-kneel"), few).from,
    /^Too few people started out like you to say something fair, so this is everyone\. Counted from 60 people in England/,
  );
  const askedSomethingElse = { ...few, steps: [], about: { long: "yes" } };
  assert.match(sayAnswer(question("knee-kneel"), askedSomethingElse).from, /^Counted from 60 people/);
});

test("somebody who can do it already hears how many could not keep it", { skip: NEEDS_DATA }, () => {
  const still = (id, about, change = {}) => sayAnswer(question(id), { ...count.answer(id, about), ...change }).still;
  assert.equal(
    still("knee-kneel", { now: "4" }),
    "You can do this now. Afterwards, 29 of 100 people like you could not, or not that well.",
  );
  assert.equal(
    still("knee-pain", { anxious: "no", now: "3", conditions: "0" }),
    "You have little or no trouble with this now. Afterwards, 18 of 100 people like you had more.",
  );
  assert.equal(still("knee-kneel", { now: "2" }), "", "somebody who can't do it yet has nothing to lose");
  assert.equal(
    still("knee-kneel", { now: "4" }, { chosen: "everyone" }),
    "",
    "everyone is not a group like the visitor",
  );
  assert.equal(still("knee-pain", { anxious: "no", now: "4" }), "", "the group leaves out what they said about today");
  assert.equal(still("knee-better", { anxious: "no", conditions: "0" }), "");
});

test("losses too rare or too common for a number are said in words", () => {
  const still = (levels) => sayAnswer(question("knee-kneel"), madeUp("knee-kneel", levels, { now: "4" })).still;
  assert.equal(
    still([0, 0, 1, 0, 999]),
    "You can do this now. Afterwards, fewer than 1 of 100 people like you could not, or not that well.",
  );
  assert.equal(
    still([999, 0, 0, 0, 1]),
    "You can do this now. Afterwards, more than 99 of 100 people like you could not, or not that well.",
  );
});

test("an answer that too few people gave is left out, and the visitor hears why", { skip: NEEDS_DATA }, () => {
  const unused = (id, about, change = {}) => sayAnswer(question(id), { ...count.answer(id, about), ...change }).unused;
  // Without this, "no pain" shows a lower figure than "very mild pain", and nobody can see why.
  assert.equal(
    unused("knee-pain", { anxious: "no", now: "4" }),
    "Too few people said the same about today as you, so we left that answer out.",
  );
  assert.equal(
    unused("knee-pain", { anxious: "no", now: "4", conditions: "0" }),
    "Too few people said the same about today as you, so we left out that answer and what you said about other health conditions.",
  );
  assert.equal(unused("knee-pain", { anxious: "no", now: "3", conditions: "0" }), "", "every answer is used");
  assert.equal(
    unused("knee-pain", { anxious: "no", now: "4", conditions: "?" }),
    unused("knee-pain", { anxious: "no", now: "4" }),
    "a skipped question is no answer",
  );

  // 2,006 people, 376 of them with a disability, 92 of those women. The answer starts with the 376.
  const woman = { now: "3", disability: "yes", sex: "woman" };
  assert.deepEqual(
    count.answer("knee-kneel", woman).steps.map(({ people }) => people),
    [2006, 376, 92],
  );
  assert.equal(
    unused("knee-kneel", woman),
    "Too few women said the same as you, so this figure counts women and men together.",
  );
  assert.equal(unused("knee-kneel", woman, { chosen: 2 }), "", "the visitor asked for the smaller group");
  assert.equal(unused("knee-kneel", woman, { chosen: 0 }), "", "the visitor asked for more people");
  assert.equal(unused("knee-kneel", woman, { chosen: "everyone" }), "", "the visitor asked for everyone");

  const others = madeUp(
    "hip-sudden",
    [60, 60, 30, 10, 5],
    { now: "0", disability: "yes", long: "yes" },
    { now: "0", disability: "yes", long: "no" },
  );
  assert.equal(
    sayAnswer(question("hip-sudden"), others).unused,
    "Too few people said the same as you about how long it has been a problem, so we left that answer out.",
  );

  // Women and men are together again in a wider group, and that is said, too.
  const [first, both] = [
    { now: "0", disability: "yes", sex: "woman" },
    { now: "0", disability: "no", sex: "man" },
  ].map(
    (theirs) =>
      sayAnswer(
        question("knee-kneel"),
        madeUp("knee-kneel", [60, 60, 30, 10, 5], { now: "0", disability: "yes", sex: "woman" }, theirs),
      ).unused,
  );
  assert.deepEqual(
    [first, both],
    [
      "",
      "Too few people said the same about having a disability as you, so we left that answer out. The number is for women and men together.",
    ],
  );
});

test("what belongs with a question's figure is said with it", { skip: NEEDS_DATA }, () => {
  const said = sayAnswer(question("hip-pain"), count.answer("hip-pain", {}));
  assert.equal(said.note, question("hip-pain").note);
  assert.match(
    said.aloud,
    /be between \d+ and \d+\. The true figure is probably a few points higher\. [^.]* before the operation\.$/,
    "at the end",
  );
  const plain = catalogue.questions.find(({ note }) => !note);
  assert.equal(sayAnswer(plain, count.answer(plain.id, {})).note, "");
});

test(
  "a figure close to everyone's says so, but only where the group is large enough to tell",
  { skip: NEEDS_DATA },
  () => {
    const close = (id, levels, of = 1000) => {
      // The rest of the people did not say how it is today, and 30 of 100 of them could.
      const layout = layoutOf(catalogue, question(id)),
        counts = new Array(layout.size).fill(0);
      levels.forEach((people, level) => {
        counts[cellAt(layout, [0, 0, 0], level)] = people;
      });
      [counts[cellAt(layout, [5, 0, 0], 0)], counts[cellAt(layout, [5, 0, 0], 4)]] = [of * 70, of * 30];
      const about = { now: "0" },
        answer = { ...counted(id, layout, counts, about), about, regions: ALL_IN };
      return sayAnswer(question(id), { ...answer, chosen: 0 });
    };
    assert.equal(close("knee-kneel", [1035, 0, 0, 0, 465]).close, "Much the same as for everyone: 30 of 100.");
    assert.match(
      close("knee-kneel", [1035, 0, 0, 0, 465]).aloud,
      /between 26 and 36\. Much the same as for everyone: 30 of 100\. Some people never try\./,
    );
    assert.equal(close("knee-kneel", [1005, 0, 0, 0, 495]).close, "", "three apart");
    assert.match(
      close("knee-kneel", [1005, 0, 0, 0, 495]).aloud,
      /between 28 and 38\. Of everyone who had a new knee, it was 30 of 100\./,
    );
    assert.deepEqual(
      [close("knee-kneel", [910, 0, 0, 0, 390]).close, close("knee-kneel", [840, 0, 0, 0, 360]).close],
      ["Much the same as for everyone: 30 of 100.", ""],
      "1,300 people can tell, 1,200 can't",
    );

    let said = 0;
    for (const {
      entry,
      about,
      chosen,
      step,
      said: { number, everyone, range, close: text },
    } of everythingSaid()) {
      const [[own], [all], [low, high]] = [number, everyone, range].map(numbersIn);
      // Rounded outwards, a range of up to 10 points is printed with 11 at most.
      const canTell = chosen !== "everyone" && high - low <= 10,
        isNear = Math.abs(own - all) <= 2;
      if (text)
        assert.ok(
          isNear && chosen !== "everyone" && high - low <= 11,
          `${entry.id} ${JSON.stringify(about)} ${step.people}: ${number}, ${range} ${text}`,
        );
      if (text) said += 1;
      else
        assert.ok(
          !(canTell && isNear),
          `${entry.id} ${JSON.stringify(about)} ${step.people}: ${number}, ${range} ${everyone}`,
        );
    }
    assert.ok(said > 300, `${said} figures were close to everyone's`);
  },
);

test("a region that is left out, in words", () => {
  const region = { name: "North West", ok: false };
  assert.equal(sayRegion({ name: "North East", ok: true }), "The North East has answered.");
  assert.equal(sayRegion({ name: "London", ok: true }), "London has answered.");
  assert.equal(sayRegion({ ...region, reason: "late" }), "The North West is left out: it did not answer in time.");
  assert.equal(sayRegion({ ...region, reason: "missing" }), "The North West is left out: it could not be reached.");
  assert.equal(
    sayRegion({ ...region, reason: "changed" }),
    "The North West is left out: its numbers are not the ones it published.",
  );
  assert.equal(
    sayRegion({ ...region, reason: "nonsense" }),
    "The North West is left out: the sum of its numbers makes no sense.",
  );
  const apart = [
      { match: { now: "0", sex: "woman" }, there: 0.97, elsewhere: 0.38 },
      { match: { now: "0" }, there: 0.5, elsewhere: 0.4 },
    ],
    out = { ...region, reason: "apart" };
  assert.equal(sayRegion(out), "The North West is left out, because its numbers don't fit those of all other regions.");
  assert.equal(
    sayRegion({ ...out, apart }),
    "The North West is left out, because its figures for some people don't fit: 97 of 100 there, 38 of 100 in all other regions together.",
  );
  const wrongDesks = [{ name: "Bolton NHS Foundation Trust" }, { name: "Fairfield Hospital" }];
  assert.equal(
    sayRegion({ ...region, reason: "changed", wrongDesks }),
    "The North West is left out: the numbers of Bolton NHS Foundation Trust and Fairfield Hospital are not the ones published there.",
  );
});

test("which regions are counted, in words", () => {
  const one = question("knee-kneel"),
    layout = layoutOf(catalogue, one),
    about = { now: "0", disability: "no", sex: "woman" },
    counts = new Array(layout.size).fill(50);
  const said = (regions, chosen) => {
    const answer = { ...counted(one.id, layout, counts, about), about, regions };
    return sayAnswer(one, { ...answer, chosen: chosen ?? answer.chosen }).regions;
  };
  const late = { name: "London", ok: false, reason: "late" },
    out = { name: "North West", ok: false, reason: "apart" };
  const apart = [
    { match: { sex: "woman", now: "0", disability: "no" }, there: 0.97, elsewhere: 0.38 },
    { match: { now: "0" }, there: 0.5, elsewhere: 0.4 },
  ];
  const nobodySees = "With so few regions, nobody can see if one is wrong.";
  assert.equal(
    said({ answered: 8, asked: 9, compared: true, leftOut: [{ ...out, apart }] }),
    "The North West is left out, because its figures don't fit: 97 of 100 there, 38 of 100 in all other regions together. Only the other eight regions are counted.",
  );
  assert.match(
    said({ answered: 8, asked: 9, compared: true, leftOut: [{ ...out, apart }] }, 0),
    /its figures don't fit: 50 of 100 there, 40 of 100 in all other regions together\./,
    "a wider group has its own figures",
  );
  assert.match(
    said({ answered: 8, asked: 9, compared: true, leftOut: [{ ...out, apart }] }, "everyone"),
    /its figures for some people don't fit: 97 of 100 there, 38 of 100 in/,
  );
  assert.equal(
    said({ answered: 5, asked: 7, compared: false, leftOut: [late, { ...out, apart: [] }] }),
    `London is left out: it did not answer in time. The North West is left out, because its numbers don't fit those of all other regions. Only the other five regions are counted. ${nobodySees}`,
  );
  assert.equal(
    said({ answered: 5, asked: 6, compared: false, leftOut: [late] }),
    `London is left out: it did not answer in time. The other five regions answered. ${nobodySees}`,
  );
  assert.equal(
    said({ answered: 3, asked: 3, compared: false, leftOut: [] }),
    `All three regions answered. ${nobodySees}`,
  );
  assert.equal(said({ answered: 1, asked: 1, compared: false, leftOut: [] }), `One region answered. ${nobodySees}`);
});

test("how many others gave the same answer", { skip: NEEDS_DATA }, () => {
  const same = (id, trait, value) => saySame(question(id), trait, value, count.spread(id, trait));
  assert.equal(same("knee-kneel", "now", "0"), "Before their new knee, 42 of 100 people said the same.");
  assert.equal(same("knee-kneel", "sex", "woman"), "Of 100 people with a new knee, 56 were women.");
  assert.equal(same("knee-stairs", "conditions", "0"), "Before their new knee, 36 of 100 had none of these either.");
  assert.equal(same("knee-kneel", "now", "4"), "Before their new knee, fewer than 1 of 100 people said the same.");
});

test("one hospital's own figure, in words", () => {
  const own = {
    name: "The Royal Orthopaedic Hospital NHS Foundation Trust",
    ok: true,
    figure: { people: 1440, of100: 36, before: 2 },
  };
  assert.equal(
    sayOwn(question("knee-kneel"), own).aloud,
    "About six months after a new knee, 36 of 100 people operated on at the Royal Orthopaedic Hospital NHS Foundation Trust " +
      "could kneel down and get up again with little or no difficulty. Before the operation it was 2 of 100. About 1,440 people answered there.",
  );
  assert.equal(
    sayOwn(question("knee-kneel"), { ...own, figure: { people: 200, of100: 36, giveOrTake: 4 } }).aloud,
    "About six months after a new knee, 36 of 100 people operated on at the Royal Orthopaedic Hospital NHS Foundation Trust " +
      "could kneel down and get up again with little or no difficulty. Give or take 4. This hospital blurs its figures a little, so that nobody can be picked out. About 200 people answered there.",
  );
  const worry = sayOwn(question("knee-wound"), { ...own, figure: { people: 100, of100: 0 } });
  assert.equal(worry.number, "Fewer than 1");
  assert.equal(worry.before, "");
  assert.match(
    sayOwn(question("knee-kneel"), { ...own, figure: null }).aloud,
    /^Fewer than 30 people operated on at the Royal/,
  );
});
