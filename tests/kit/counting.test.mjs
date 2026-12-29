import assert from "node:assert/strict";
import { test } from "node:test";
import { answerFrom, likelyRange, ofHundred, outOfHundred } from "../../kit/lib/answer.js";
import { parseCatalogue } from "../../kit/lib/catalogue.js";
import { parseCsv } from "../../kit/lib/csv.js";
import { cellAt, layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { noiseShare } from "../../kit/lib/noise.js";
import { ownFigures } from "../../kit/lib/own.js";
import { checkFigures, countedBehind, peopleBehind } from "../../kit/lib/own-check.js";
import { noRoomFor, rowsToCount, tally } from "../../kit/lib/tally.js";
import { missingYes, unknownAnswers } from "../../kit/lib/unknown.js";

const CATALOGUE = {
  rows: { column: "Kind", keep: ["first"], deskColumn: "Desk" },
  traits: {
    now: { bins: ["no", "a bit", "yes", "?"] },
    sex: { bins: ["woman", "man", "?"], column: "Sex", map: { woman: ["F", "Female"], man: ["M"] } },
    conditions: { bins: ["0", "1", "2+"], countOf: ["Heart", "Lungs", "Liver"], equals: "Y" },
  },
  questions: [
    {
      id: "walk",
      before: "Walk before",
      after: "Walk after",
      levels: ["no", "a bit", "yes"],
      counted: ["a bit", "yes"],
      traits: ["now", "conditions", "sex"],
    },
  ],
};
const [WALK] = CATALOGUE.questions;
const HEADINGS = "Desk,Kind,Sex,Heart,Lungs,Liver,Walk before,Walk after";
const sheet = (...rows) => ({ name: "answers.csv", ...parseCsv([HEADINGS, ...rows].join("\n")) });
const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);

test("a CSV as spreadsheets and databases write it", () => {
  const { columns, rows } = parseCsv('\ufeffName, Note ,Last\r\n"Smith, Ann","She said ""yes""\nand left",\r\nBob,,x');
  assert.deepEqual(
    [...columns],
    [
      ["Name", 0],
      ["Note", 1],
      ["Last", 2],
    ],
  );
  assert.deepEqual(rows, [
    ["Smith, Ann", 'She said "yes"\nand left', ""],
    ["Bob", "", "x"],
  ]);
  assert.deepEqual(parseCsv("a,b\r1,2\r\r3,4\r").rows, [
    ["1", "2"],
    ["3", "4"],
  ]);
  assert.throws(() => parseCsv('a,b\n1,"2'), /ends inside a quoted value/);
  assert.throws(() => parseCsv("\n\n"), /The CSV is empty/);
  // The number is the one a spreadsheet shows, where empty lines count.
  assert.throws(
    () => parseCsv("a,b\n\n1,2\n\n1,2,3\n"),
    /Row 5 of the CSV has 3 values, but the first line names 2 columns, with commas between them/,
  );
});

test("the first line says what separates the values: commas, semicolons or tabs", () => {
  const read = (text) => {
    const { separator, columns, rows } = parseCsv(text);
    return [separator, [...columns.keys()], ...rows];
  };
  assert.deepEqual(read("a,b\n1;5,2\n"), ["commas", ["a", "b"], ["1;5", "2"]]);
  assert.deepEqual(read("a;b\n1,5;2\n"), ["semicolons", ["a", "b"], ["1,5", "2"]]);
  assert.deepEqual(read("a\tb\n1,5\t2;5\n"), ["tabs", ["a", "b"], ["1,5", "2;5"]]);
  assert.deepEqual(
    read('"a;b;c",d\n"1;2",3\n'),
    ["commas", ["a;b;c", "d"], ["1;2", "3"]],
    "what is in quotes does not count",
  );
  assert.deepEqual(read("only\nyes\n"), ["commas", ["only"], ["yes"]]);
  const [before, after] = ["Read a book, without help, before", "Read a book, without help, after"];
  assert.deepEqual(
    read(`${before};${after}\nno;yes\n`),
    ["semicolons", [before, after], ["no", "yes"]],
    "more commas than semicolons",
  );
  assert.throws(
    () => parseCsv("a;b\n1;2;3\n"),
    /names 2 columns, with semicolons between them.*A value with semicolons in it needs quotation marks/,
  );
});

test("people land in the cell for their answers", () => {
  const layout = layoutOf(CATALOGUE, WALK);
  assert.equal(layout.size, 4 * 3 * 3 * 3);
  const counts = tally(CATALOGUE, WALK, [
    sheet(
      "A,first,Female,Y,Y,Y,no,yes", // three conditions belong in "2+"
      "A,first,F,,Y,,no,yes",
      "A,first,M,,,,yes,a bit",
      "A,first,x,Y,,Y,not said,no", // answers nobody listed count as not given
      "A,first,M,,,,yes,", // no answer after treatment, so not in the table
    ),
  ]);
  const people = new Map([...counts].flatMap((count, cell) => (count ? [[cell, count]] : [])));
  assert.deepEqual(
    people,
    new Map([
      [cellAt(layout, [0, 1, 0], 2), 1],
      [cellAt(layout, [0, 2, 0], 2), 1],
      [cellAt(layout, [2, 0, 1], 1), 1],
      [cellAt(layout, [3, 2, 2], 0), 1],
    ]),
  );
  assert.deepEqual(levelsOf(layout, counts), [1, 1, 2]);
  assert.deepEqual(levelsOf(layout, counts, { now: "no", sex: "woman" }), [0, 0, 2]);
  assert.deepEqual(levelsOf(layout, counts, { conditions: "2+" }), [1, 0, 1]);
});

test("a cell holds at most 32,767 people, and one more is an error instead of a wrong number", () => {
  const crowd = (people) => tally(CATALOGUE, WALK, [sheet(...Array(people).fill("A,first,F,,,,no,yes"))]);
  assert.equal(Math.max(...crowd(32_767)), 32_767);
  assert.throws(
    () => crowd(32_768),
    /^PlainError: 32,768 people here are alike in everything that "walk" compares\. A table has room for 32,767 such people\./,
  );
});

test("each desk gets an equal share of the room in a total, and noise needs some of it, too", () => {
  const desks = (many) => Array(many).fill({}),
    counts = (most) => [3, most, 0];
  for (const [many, noise, share] of [
    [3, 0, 16_383],
    [10, 0, 4915],
    [52, 0, 945],
    [10, 5, 4910],
  ]) {
    assert.equal(noRoomFor(WALK, counts(share), { desks: desks(many), noise }), null);
    assert.match(
      noRoomFor(WALK, counts(share + 1), { desks: desks(many), noise }),
      new RegExp(`each of ${many} desks has room for ${share.toLocaleString("en-GB")}\\.`),
    );
    assert.ok(many * share + 10 * noise <= 49_151, "even if every desk is that large");
  }
});

test("only the rows the catalogue asks for are counted", () => {
  const mixed = sheet("A,first,F,,,,no,yes", "A,second,F,,,,no,yes");
  assert.equal(rowsToCount(CATALOGUE, mixed, "A").rows.length, 1);
  assert.throws(() => rowsToCount(CATALOGUE, mixed, "B"), /1 rows of answers\.csv belong to other desks, such as "A"/);
  assert.throws(
    () => rowsToCount(CATALOGUE, { name: "x.csv", ...parseCsv("a,b\n1,2") }, "A"),
    /x\.csv has no column "Kind"/,
  );
});

test("a heading that two columns have is refused, but only if the catalogue asks for it", () => {
  const countWith = (...more) => {
    const twice = parseCsv(`${[HEADINGS, ...more].join()}\n${["A,first,F,,,,no,yes", ...more].join()}`);
    return total(tally(CATALOGUE, WALK, [rowsToCount(CATALOGUE, { name: "answers.csv", ...twice }, "A")]));
  };
  assert.equal(countWith("Note", "Note", "", ""), 1);
  for (const heading of HEADINGS.split(",")) {
    assert.throws(
      () => countWith(` ${heading}`),
      new RegExp(`answers\\.csv has more than one column "${heading}", and the catalogue asks for it`),
    );
  }
});

test("answers that are not in the catalogue are found, but not what stands for no answer", () => {
  const catalogue = {
    ...CATALOGUE,
    noAnswer: ["9"],
    traits: { ...CATALOGUE.traits, sex: { ...CATALOGUE.traits.sex, map: { ...CATALOGUE.traits.sex.map, "?": ["x"] } } },
  };
  const some = [
    ...Array(38).fill("A,first,F,Y,,,no,yes"),
    "A,first,F,,,,?,Yes",
    "A,first,Female,,,,9,Yes",
    "A,first,f,,,,,9",
    "A,first,x,,,,,",
  ];
  const found = (...rows) => unknownAnswers(catalogue, [WALK], sheet(...rows));
  assert.deepEqual(found(...some), [
    { column: "Walk after", unknown: 2, people: 40, example: "Yes", known: ["no", "a bit", "yes"], isTooMany: false },
    { column: "Sex", unknown: 1, people: 41, example: "f", known: ["F", "Female", "M"], isTooMany: false },
  ]);
  const [after] = found(...some, "A,first,F,,,,no,YES");
  assert.deepEqual(
    [after.unknown, after.people, after.example, after.isTooMany],
    [3, 41, "Yes", true],
    "3 of 41 are more than 5 of 100",
  );
  assert.deepEqual(unknownAnswers(catalogue, [], sheet(...some)), [], "without a question nobody looks");
});

test("a trait that counts how many columns say yes is told apart from another word for yes", () => {
  const nobody = (...rows) => missingYes(CATALOGUE, [WALK], sheet(...rows));
  assert.deepEqual(nobody("A,first,F,N,N,J,no,yes", "A,first,F,N,,?,no,yes"), [
    { name: "conditions", columns: 3, equals: "Y", said: ["N", "J"] },
  ]);
  assert.deepEqual(nobody("A,first,F,N,N,J,no,yes", "A,first,F,N,Y,N,no,yes"), [], "somebody has a yes");
  assert.deepEqual(nobody("A,first,F,,,,no,yes"), [], "nobody has said anything");
});

test("the likely range is the Wilson interval, by published examples", () => {
  // Newcombe, Statistics in Medicine 1998, volume 17, page 857 to 872, table I, method 3.
  for (const [can, people, low, high] of [
    [81, 263, 0.2553, 0.3662],
    [15, 148, 0.0624, 0.1605],
    [0, 20, 0, 0.1611],
    [1, 29, 0.0061, 0.1718],
  ]) {
    const range = likelyRange(can, people);
    assert.ok(
      Math.abs(range.low - low) < 6e-5 && Math.abs(range.high - high) < 6e-5,
      `${can} of ${people}: ${range.low} to ${range.high}`,
    );
  }
  assert.deepEqual(likelyRange(0, 0), { low: null, high: null });
});

test("with noise the likely range is wide enough", async () => {
  // Many regions of 600 people, of whom 30 in 100 can walk afterwards. How often does the range
  // hold the true share? The people come from a fixed starting point, so the result is always the same.
  const layout = layoutOf(CATALOGUE, { ...WALK, traits: ["now"] });
  const rounds = 1500;
  const noise = 12;
  const shares = await noiseShare(
    noise,
    1,
    new Uint8Array(32).fill(3),
    { epoch: "test", roster: "test" },
    "walk",
    layout.size * rounds,
  );
  let state = 1;
  const random = () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
  let [inside, tooNarrow] = [0, 0];
  for (let round = 0; round < rounds; round += 1) {
    const counts = shares.slice(round * layout.size, (round + 1) * layout.size);
    for (let person = 0; person < 600; person += 1)
      counts[Math.floor(random() * 4) * 3 + (random() < 0.7 ? 0 : 1 + Math.floor(random() * 2))] += 1;
    const { everyone } = answerFrom(layout, counts, {}, noise);
    const without = answerFrom(layout, counts, {}).everyone;
    if (everyone.low <= 0.3 && 0.3 <= everyone.high) inside += 1;
    if (without.low <= 0.3 && 0.3 <= without.high) tooNarrow += 1;
  }
  assert.ok(inside / rounds > 0.93 && inside / rounds < 0.97, `${inside} of ${rounds} ranges hold the true share`);
  assert.ok(tooNarrow / rounds < 0.85, "a range that ignored the noise would be too narrow");
});

test("a hundred figures always add up, match the headline, and change the others as little as they can", () => {
  let state = 5;
  const random = (most) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % most;
  };
  const inGroup = (numbers, group) => total(group.map((level) => numbers[level]));
  for (let round = 0; round < 3000; round += 1) {
    const levels = Array.from({ length: 5 }, () => random(4) * random(300)),
      people = total(levels);
    if (people === 0) continue;
    const exact = levels.map((some) => (100 * some) / people),
      headline = ofHundred(inGroup(levels, [3, 4]) / people);
    for (const others of [
      [[1, 2], [0]],
      [[2], [0, 1]],
      [[2], [1], [0]],
    ]) {
      const hundred = outOfHundred(levels, [3, 4], others),
        where = `${levels} in ${JSON.stringify(others)}: ${hundred}`;
      assert.equal(total(hundred), 100, where);
      assert.equal(inGroup(hundred, [3, 4]), headline, where);
      hundred.forEach((figures, level) => {
        assert.ok(Math.abs(figures - exact[level]) < 1.5, `level ${level} of ${where}`);
        if (levels[level] === 0) assert.equal(figures, 0, where);
      });
      if (others.length > 2) continue;
      // Of all ways to share out the rest of the hundred, this one changes the two groups least.
      const change = (first) =>
        Math.max(
          Math.abs(first - inGroup(exact, others[0])),
          Math.abs(100 - headline - first - inGroup(exact, others[1])),
        );
      const least = Math.min(...Array.from({ length: 101 - headline }, (_, first) => change(first)));
      assert.ok(change(inGroup(hundred, others[0])) < least + 1e-9, where);
    }
  }
  assert.deepEqual(outOfHundred([0, 0], [1], [[0]]), [0, 0]);
  assert.deepEqual(outOfHundred([5, 7], [0, 1], []), [42, 58], "the headline counts everybody");
  assert.deepEqual([0, 0.0099, 0.01, 0.125, 0.99, 0.9901, 1].map(ofHundred), [0, 0, 1, 13, 99, 100, 100]);
});

test("the others come in the catalogue's groups, or one by one with the nearest first", () => {
  const groups = (levels, counted, others) => layoutOf(CATALOGUE, { levels, counted, others, traits: [] }).others;
  const [levels, could] = [
    ["not at all", "hardly", "a bit", "well", "easily"],
    ["well", "easily"],
  ];
  assert.deepEqual(groups(levels, could, [{ levels: ["hardly", "a bit"] }, { levels: ["not at all"] }]), [[1, 2], [0]]);
  assert.deepEqual(groups(levels, could), [[2], [1], [0]]);
  assert.deepEqual(groups(["much better", "better", "the same", "worse"], ["much better"], null), [[1], [2], [3]]);
  assert.deepEqual(groups(levels, levels), []);
});

test("the answer narrows step by step, and skips what was not said", () => {
  const layout = layoutOf(CATALOGUE, WALK);
  const counts = new Array(layout.size).fill(0);
  const put = (now, conditions, sex, level, people) => {
    counts[cellAt(layout, [now, conditions, sex], level)] = people;
  };
  put(0, 0, 0, 2, 90);
  put(0, 0, 1, 0, 60);
  put(0, 1, 0, 1, 20);
  put(2, 0, 0, 2, 400);

  const { everyone, steps, chosen } = answerFrom(layout, counts, { now: "no", conditions: "0", sex: "woman" });
  assert.equal(everyone.people, 570);
  assert.deepEqual(
    steps.map(({ traits, people, can }) => [traits.join(), people, can]),
    [
      ["now", 170, 110],
      ["now,conditions", 150, 90],
      ["now,conditions,sex", 90, 90],
    ],
  );
  assert.equal(chosen, 1, "the last step has fewer than 100 people");
  assert.deepEqual(
    answerFrom(layout, counts, { sex: "woman" }).steps.map(({ people }) => people),
    [510],
  );
  assert.deepEqual(
    answerFrom(layout, counts, { now: "no", conditions: "1" }).steps.length,
    1,
    "20 people are too few to show",
  );
  assert.equal(answerFrom(layout, counts, { now: "a bit" }).chosen, "everyone");
  assert.throws(
    () => answerFrom(layout, counts, { sex: "F" }),
    /"F" is not an answer for "sex". It can be woman, man, or left out/,
  );
});

test("a group is shown from 30 people on, and the answer starts with it from 100 people on", () => {
  const question = { ...WALK, traits: ["now"] },
    layout = layoutOf(CATALOGUE, question);
  const people = (number, others = 0) => {
    // `others` didn't say how it was before
    const counts = new Array(layout.size).fill(0);
    counts[cellAt(layout, [0], 2)] = number;
    counts[cellAt(layout, [3], 2)] = others;
    return counts;
  };
  const answers = [29, 30, 99, 100].map((number) => answerFrom(layout, people(number), { now: "no" }));
  assert.deepEqual(
    answers.map(({ steps, chosen }) => [steps.length, chosen]),
    [
      [0, "everyone"],
      [1, "everyone"],
      [1, "everyone"],
      [1, 0],
    ],
  );

  // A desk's own figures have the same limit, and so has the share of those who could do it before.
  const own = (...numbers) =>
    ownFigures({ ...CATALOGUE, questions: [question] }, () => people(...numbers), "A", { arePublic: true }).figures;
  assert.deepEqual(
    [own(29), own(30), own(29, 1)],
    [{}, { walk: { people: 30, of100: 100, before: 0 } }, { walk: { people: 30, of100: 100 } }],
  );
  assert.doesNotThrow(() => checkFigures({ figures: own(30) }));
  assert.throws(
    () => checkFigures({ figures: { walk: { people: 29, of100: 100 } } }),
    /own\.json holds something else than figures/,
  );
});

test("a desk's own figures are rounded, and small groups have none", () => {
  const layout = layoutOf(CATALOGUE, WALK);
  const counts = new Array(layout.size).fill(0);
  counts[cellAt(layout, [0, 0, 0], 0)] = 21;
  counts[cellAt(layout, [0, 0, 0], 2)] = 42;
  counts[cellAt(layout, [2, 0, 0], 2)] = 10;
  counts[cellAt(layout, [3, 0, 0], 2)] = 9; // did not say how it was before
  assert.deepEqual(
    ownFigures(CATALOGUE, () => counts, "A"),
    { figures: { walk: { people: 80, of100: 74, before: 14 } }, heldBack: {} },
  );
  counts[cellAt(layout, [0, 0, 0], 2)] = 0;
  counts[cellAt(layout, [0, 0, 0], 0)] = 10;
  assert.deepEqual(
    ownFigures(CATALOGUE, () => counts, "A"),
    { figures: {}, heldBack: {} },
  ); // 29 people

  // What a stranger can tell from them. Every object has a "constructor", and it is no figure.
  assert.deepEqual(peopleBehind({ walk: { people: 80, of100: 74 } }, "walk"), { least: 78, most: 82 });
  assert.deepEqual(peopleBehind({ walk: { people: 80, of100: 74 } }, "constructor"), { least: 0, most: 29 });
  assert.deepEqual(peopleBehind(null, "walk"), { least: 0, most: Infinity });
});

test("a share is held back if only five people or fewer are on one side of it. The people count, not the rounded share", () => {
  const layout = layoutOf(CATALOGUE, WALK);
  /** What a desk says if `can` of `people` could walk afterwards, and `could` of the `asked` ones before. */
  const own = ([can, people], [could, asked] = [0, 0], options) => {
    const counts = new Array(layout.size).fill(0);
    for (let i = 0; i < people; i += 1)
      counts[cellAt(layout, [i < could ? 2 : i < asked ? 0 : 3, 0, 0], i < can ? 2 : 0)] += 1;
    return ownFigures(CATALOGUE, () => counts, "A", options);
  };
  const shown = (figure) => ({ figures: { walk: figure }, heldBack: {} }),
    held = (people, few) => ({ figures: {}, heldBack: { walk: { people, few } } });
  assert.deepEqual([own([6, 82]), own([76, 82])], [shown({ people: 80, of100: 7 }), shown({ people: 80, of100: 93 })]);
  for (const can of [0, 1, 5])
    assert.deepEqual(
      own([can, 82]),
      held(80, "counted"),
      `${can} of 82 could, and nobody hears whether that is anybody at all`,
    );
  for (const can of [77, 81, 82]) assert.deepEqual(own([can, 82]), held(80, "others"), `${can} of 82 could`);
  assert.deepEqual(
    [own([5, 2000]), own([6, 2000])],
    [held(2000, "counted"), shown({ people: 2000, of100: 0 })],
    "both are fewer than 1 of 100",
  );

  // The share before treatment goes alone. It counts only the people who said how it was before.
  const without = { people: 80, of100: 49 };
  assert.deepEqual(
    [
      [5, 70],
      [65, 70],
      [0, 70],
    ].map((before) => own([40, 82], before)),
    Array(3).fill(shown(without)),
  );
  assert.deepEqual(
    [
      [6, 70],
      [64, 70],
    ].map((before) => own([40, 82], before)),
    [shown({ ...without, before: 9 }), shown({ ...without, before: 91 })],
  );

  assert.deepEqual(
    own([5, 82], [5, 70], { arePublic: true }),
    shown({ people: 80, of100: 6, before: 7 }),
    "records that anybody can read keep nothing back",
  );
});

test("what a desk holds back still says enough to compare the desk with the total", () => {
  const few = (side) => ({ walk: { people: 80, few: side } });
  assert.deepEqual(
    [peopleBehind(few("counted"), "walk"), countedBehind(few("counted"), "walk")],
    [
      { least: 78, most: 82 },
      { least: 0, most: 5 },
    ],
  );
  assert.deepEqual(
    [peopleBehind(few("others"), "walk"), countedBehind(few("others"), "walk")],
    [
      { least: 78, most: 82 },
      { least: 73, most: 82 },
    ],
  );
  for (const sound of [undefined, {}, few("counted"), few("others")])
    assert.doesNotThrow(() => checkFigures({ figures: {}, heldBack: sound }));
  for (const wrong of [
    null,
    "walk",
    ["walk"],
    { walk: null },
    { walk: { people: 80 } },
    few("some"),
    { walk: { people: 29, few: "others" } },
    { "a walk": { people: 80, few: "others" } },
  ]) {
    assert.throws(
      () => checkFigures({ figures: {}, heldBack: wrong }),
      /own\.json holds something else than figures/,
      JSON.stringify(wrong),
    );
  }
  assert.throws(
    () => checkFigures({ figures: { walk: { people: 80, of100: 50 } }, heldBack: few("counted") }),
    /own\.json holds something else than figures/,
    "both given and held back",
  );
});

/** Reads the catalogue with something changed in it. `work` gets the catalogue and its question. */
const change = (work) => {
  const catalogue = structuredClone(CATALOGUE);
  work(catalogue, catalogue.questions[0]);
  return () => parseCatalogue(JSON.stringify(catalogue));
};

test("a catalogue with a mistake in it says where", () => {
  assert.doesNotThrow(change(() => {}));
  assert.throws(() => parseCatalogue("{ no"), /The catalogue is not valid JSON/);
  assert.throws(
    change((all) => {
      all.questions = [];
    }),
    /has no questions/,
  );
  assert.throws(
    change((all, one) => {
      one.id = "Walk far";
    }),
    /can't be a question id/,
  );
  assert.throws(
    change((all) => {
      all.questions.push(all.questions[0]);
    }),
    /Two questions are called "walk"/,
  );
  assert.throws(
    change((all, one) => {
      delete one.after;
    }),
    /Question "walk" in the catalogue needs "after"/,
  );
  assert.throws(
    change((all, one) => {
      one.counted = ["maybe"];
    }),
    /needs "counted"/,
  );
  assert.throws(
    change((all, one) => {
      one.traits = ["age"];
    }),
    /uses the trait "age", which is not described/,
  );
  assert.throws(
    change((all, one) => {
      delete one.before;
    }),
    /needs "before"/,
  );
  assert.throws(
    change((all) => {
      all.traits.now.bins = ["no", "yes"];
    }),
    /Trait "now" in the catalogue needs the bin "\?"/,
  );
  assert.throws(
    change((all) => {
      delete all.traits.sex.map;
    }),
    /Trait "sex" in the catalogue needs a "map"/,
  );
  assert.throws(
    change((all) => {
      all.traits.sex.map.other = ["X"];
    }),
    /maps values to "other"/,
  );
  assert.throws(
    change((all) => {
      all.traits.conditions.bins = ["none", "some"];
    }),
    /its bins must look like 0, 1 or 2\+/,
  );
  assert.throws(
    change((all) => {
      delete all.traits.conditions.equals;
    }),
    /needs "equals"/,
  );
  assert.throws(
    change((all) => {
      all.traits.conditions.countOf = "Heart";
    }),
    /"countOf" has to be a list/,
  );
  // Without quotation marks a number would never be found in a CSV, where everything is text.
  assert.throws(
    change((all, one) => {
      one.levels = [0, 1];
      one.counted = [1];
    }),
    /needs "levels".* each in quotation marks/,
  );
  assert.throws(
    change((all) => {
      all.traits.now.bins = [0, 1, "?"];
    }),
    /needs a list called "bins".* each in quotation marks/,
  );
  assert.throws(
    change((all) => {
      all.traits.sex.map.man = "M";
    }),
    /needs a list of values for "man" in its "map"/,
  );
  assert.throws(
    change((all) => {
      all.traits.conditions.equals = 1;
    }),
    /needs "equals".* in quotation marks/,
  );
  assert.throws(
    change((all) => {
      all.rows.keep = "first";
    }),
    /"rows" in the catalogue needs "keep": the list of values in "Kind"/,
  );
  assert.throws(
    change((all) => {
      all.noAnswer = [9];
    }),
    /"noAnswer" in the catalogue has to be a list/,
  );
  assert.throws(
    change((all) => {
      all.noAnswer = null;
    }),
    /"noAnswer" in the catalogue has to be a list/,
  );
  assert.throws(
    change((all) => {
      all.questions.push({ ...all.questions[0], id: "knee-walk", joint: "knee" });
    }),
    /Some questions in the catalogue have a "joint", and "walk" has none\./,
  );
  assert.throws(
    change((all) => {
      all.traits.now.bins = Array.from({ length: 900 }, (_, i) => `${i}`).concat("?");
    }),
    /would need a table of 24327 cells/,
  );
});

test("a catalogue that would count somebody twice, or in the wrong place, is refused", () => {
  for (const [work, message] of [
    [
      (all, one) => {
        one.counted = ["yes", "yes"];
      },
      /^Question "walk" in the catalogue needs "counted".* none of them twice/,
    ],
    [
      (all, one) => {
        one.levels = ["no", "a bit", "yes", "no"];
      },
      /^Question "walk" in the catalogue needs "levels".* none of them twice/,
    ],
    [
      (all, one) => {
        one.traits = ["sex", "sex"];
      },
      /^Question "walk" in the catalogue needs "traits".* none of them twice/,
    ],
    [
      (all) => {
        all.traits.sex.bins = ["woman", "man", "man", "?"];
      },
      /^Trait "sex" in the catalogue needs a list called "bins".* none of them twice/,
    ],
    [
      (all) => {
        all.traits.sex.map.man = ["M", "F"];
      },
      /^Trait "sex" in the catalogue has "F" in its "map" twice/,
    ],
    [
      (all) => {
        all.traits.conditions.countOf = ["Heart", "Lungs", "Heart"];
      },
      /^Trait "conditions" in the catalogue counts columns.* none of them twice/,
    ],
    [
      (all) => {
        all.traits.conditions.countOf = [];
      },
      /^Trait "conditions" in the catalogue counts columns, so "countOf" has to be a list/,
    ],
  ])
    assert.throws(change(work), { name: "PlainError", message });

  // Three columns to count. Whoever has a number that no bin is for would end up in the last one.
  const withBins = (bins) =>
    change((all) => {
      all.traits.conditions.bins = bins;
    });
  for (const bins of [
    ["0", "1+"],
    ["0", "1", "2", "3+"],
    ["0", "1", "2", "3"],
    ["0", "1", "2", "3", "4"],
  ])
    assert.doesNotThrow(withBins(bins), bins.join());
  for (const bins of [
    ["2+", "1", "0"],
    ["0", "1"],
    ["0", "1+", "2"],
    ["1", "2+"],
    ["0", "2+"],
    ["00", "1+"],
    ["0", "1", "2"],
  ]) {
    assert.throws(
      withBins(bins),
      { name: "PlainError", message: /its bins must look like 0, 1 or 2\+, in this order and without a gap/ },
      bins.join(),
    );
  }
});

test("the headline and the others of a question are everybody, each of them once", () => {
  const text = "{n} could not.";
  const withOthers = (others) =>
    change((all, one) => {
      one.others = others;
    });
  for (const others of [[{ levels: ["no"], text }], null]) assert.doesNotThrow(withOthers(others));
  assert.doesNotThrow(
    change((all, one) => {
      [one.counted, one.others] = [
        ["yes"],
        [
          { levels: ["a bit"], text: "{n} more could, a bit." },
          { levels: ["no"], text },
        ],
      ];
    }),
  );
  for (const [others, level] of [
    [[], "no"],
    [[{ levels: ["no", "a bit"], text }], "a bit"], // the headline counts it, too
    [
      [
        { levels: ["no"], text },
        { levels: ["no"], text },
      ],
      "no",
    ],
    [[{ levels: ["no", "no"], text }], "no"],
    [[{ levels: ["no", "never"], text }], "never"],
  ]) {
    const message = `Question "walk" in the catalogue needs every level once, either in "counted" or in the "levels" of "others". Look at "${level}".`;
    assert.throws(withOthers(others), { name: "PlainError", message }, JSON.stringify(others));
  }
  for (const others of [
    "no",
    {},
    [null],
    ["no"],
    [{ text }],
    [{ levels: [], text }],
    [{ levels: "no", text }],
    [{ levels: [0], text }],
    [{ levels: ["no"] }],
    [{ levels: ["no"], text: "Nobody could." }],
  ]) {
    assert.throws(
      withOthers(others),
      {
        name: "PlainError",
        message:
          /^Question "walk" in the catalogue needs "others" to be a list of groups\. Each has "levels", .* and a "text" with \{n\} in it/,
      },
      JSON.stringify(others),
    );
  }
});

test("a catalogue with something else in it than it should have gets a sentence, not a stack trace", () => {
  for (const text of ["null", "[]", '"walk"', "5"])
    assert.throws(() => parseCatalogue(text), { name: "PlainError", message: /^The catalogue has no questions/ }, text);
  for (const [work, message] of [
    [
      (all) => {
        all.questions = [null];
      },
      /^Question 1 in the catalogue is empty/,
    ],
    [
      (all) => {
        all.traits.sex = null;
      },
      /^Trait "sex" in the catalogue is empty/,
    ],
    [
      (all) => {
        all.traits.sex.column = 6;
      },
      /^Trait "sex" in the catalogue needs "column" in quotation marks/,
    ],
    [
      (all) => {
        all.traits.sex.map = "M";
      },
      /^Trait "sex" in the catalogue needs a "map"/,
    ],
    [
      (all, one) => {
        one.after = 6;
      },
      /^Question "walk" in the catalogue needs "after"/,
    ],
    [
      (all, one) => {
        one.traits = ["constructor"];
      },
      /uses the trait "constructor", which is not described/,
    ],
    ...["name", "can", "joint", "before"].map((field) => [
      (all, one) => {
        one[field] = 5;
      },
      new RegExp(`^Question "walk" in the catalogue needs "${field}" in quotation marks`),
    ]),
    [
      (all, one) => {
        one.joint = null;
      },
      /^Question "walk" in the catalogue needs "joint" in quotation marks/,
    ],
    ...["RN", [5]].map((codes) => [
      (all, one) => {
        one.leaveOut = codes;
      },
      /^Question "walk" in the catalogue needs "leaveOut" to be a list/,
    ]),
    [
      (all) => {
        all.rows = "first";
      },
      /^"rows" in the catalogue needs "column"/,
    ],
    [
      (all) => {
        all.rows = { colum: "Kind", keep: ["first"] };
      },
      /^"rows" in the catalogue needs "column"/,
    ],
    [
      (all) => {
        all.rows.column = 6;
      },
      /^"rows" in the catalogue needs "column"/,
    ],
    [
      (all) => {
        all.rows.keep = [];
      },
      /^"rows" in the catalogue needs "keep"/,
    ],
    [
      (all) => {
        all.rows.deskColumn = 6;
      },
      /^"rows" in the catalogue needs "deskColumn" in quotation marks/,
    ],
  ])
    assert.throws(change(work), { name: "PlainError", message });
  assert.doesNotThrow(
    change((all) => {
      all.rows = { deskColumn: "Desk" };
    }),
    "every row counts, as long as it is this desk's",
  );
  assert.doesNotThrow(
    change((all, one) => {
      [one.name, one.before, one.leaveOut, one.traits] = [null, null, null, ["sex"]];
    }),
    "null is another word for nothing",
  );
});
