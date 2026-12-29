// A desk can hide and speak: in a region with noise, its own figures are blurred as well. Somebody who knows a
// lot must not learn more from them than the README says, and nobody may take them for exact ones.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { ofHundred } from "../../kit/lib/answer.js";
import { fromBase64Url } from "../../kit/lib/bytes.js";
import { parseCatalogue } from "../../kit/lib/catalogue.js";
import { parseCsv } from "../../kit/lib/csv.js";
import { layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { guessesRight, noiseShare, ownNoise } from "../../kit/lib/noise.js";
import { blurredFigures } from "../../kit/lib/own.js";
import { checkFigures, countedBehind, giveOrTake, peopleBehind, roomForNoise } from "../../kit/lib/own-check.js";
import { editionOf } from "../../kit/lib/region.js";
import { rowsToCount, tally } from "../../kit/lib/tally.js";
import { CLINICS, Clinics } from "./clinics.mjs";

const NOISE = 5;
let clinics, catalogue;
before(() => {
  // The noise is drawn anew each time. Now and then it moves a figure so far that a clinic leaves it out: then we draw again.
  for (let draw = 0; draw < 20; draw++) {
    clinics?.remove();
    clinics = new Clinics().publishAll({ noise: NOISE, "own-figures": true });
    if (CLINICS.every((clinic) => Object.keys(clinics.json("site", clinic, "own.json").figures).length === 3)) break;
  }
  catalogue = parseCatalogue(clinics.read("catalogue.json").toString());
});
after(() => clinics.remove());

const sum = (numbers) => numbers.reduce((all, number) => all + number, 0);
const wordsOf = (text) => text.replace(/\s+/g, " ");
/** The same secret for the same number, so that a test which passes once passes always. */
const secretOf = (number) => new Uint8Array(32).map((_, i) => (number >> (8 * (i % 4))) & 255);
const EDITION = { epoch: "test", roster: "test" };
/** A question with two answers and no traits. */
const yesOrNo = (id) => ({
  id,
  levels: ["no", "yes"],
  counted: ["yes"],
  others: [{ levels: ["no"], text: "" }],
  traits: [],
});

/** What a desk says about one question if `can` people said yes and `others` no, and the noise adds so many on both sides. */
const says = async ([can, others], draws, noise = NOISE) =>
  (
    await blurredFigures(
      { traits: {}, questions: [yesOrNo("walk")] },
      () => [others, can],
      "A",
      noise,
      () => draws,
    )
  ).walk;

/** What a direct count of a clinic's file gives: { can, people } for each question. */
function exactly(clinic) {
  const sheet = rowsToCount(
    catalogue,
    { name: clinic, ...parseCsv(clinics.read(clinic, "answers.csv").toString()) },
    clinic.toUpperCase(),
  );
  return Object.fromEntries(
    catalogue.questions.map((question) => {
      const layout = layoutOf(catalogue, question),
        levels = levelsOf(layout, tally(catalogue, question, [sheet]));
      return [question.id, { can: sum(layout.counted.map((level) => levels[level])), people: sum(levels) }];
    }),
  );
}

test("in a region with noise a desk gives figures of its own that are blurred, and says so next to each", async () => {
  const edition = await editionOf(clinics.json("roster.json"));
  let moved = 0;
  for (const clinic of CLINICS) {
    const { noise, figures, heldBack } = clinics.json("site", clinic, "own.json"),
      secret = fromBase64Url(clinics.json(clinic, "desk.private.json").noise);
    assert.deepEqual([noise, clinics.json("site", clinic, "desk.json").noise, heldBack], [NOISE, NOISE, undefined]);
    assert.deepEqual(Object.keys(figures), ["read", "steps", "infection"]);
    for (const [id, { can, people }] of Object.entries(exactly(clinic))) {
      const [more, others] = await ownNoise(NOISE, secret, edition, id);
      const counted = Math.max(0, can + more),
        all = counted + Math.max(0, people - can + others);
      const { people: about, of100 } = figures[id];
      assert.deepEqual([about, of100], [Math.round(all / 5) * 5, ofHundred(counted / all)], `${clinic}, ${id}`);
      assert.deepEqual(
        Object.keys(figures[id]),
        ["people", "of100", "giveOrTake"],
        "a share before treatment would be one more table that everybody is in",
      );
      assert.equal(figures[id].giveOrTake, giveOrTake({ people: about, of100 }, NOISE));
      moved += of100 !== ofHundred(can / people);
    }
  }
  assert.ok(moved >= 5, `only ${moved} of 9 figures are another one than the exact ones`);
  assert.equal(clinics.run("verify", "site").status, 0);
});

test("a clinic reads what such figures cost its patients, before it publishes and before it packs", () => {
  const look = clinics.run(...clinics.publishing("north", { "own-figures": true, list: null, site: "look" })).out;
  const { read } = clinics.json("site/north/own.json").figures;
  assert.match(look, new RegExp(`^  read .* everybody reads ${read.of100}, give or take ${read.giveOrTake}$`, "m"));
  const [without, withThem] = [3, 6].map((tables) => ofHundred(guessesRight(NOISE, tables)));
  for (const sentence of [
    "Only you see these numbers. Do they look right?",
    `Somebody who knows everybody else's answers guesses right ${withThem} of 100 times whether one of them took part, if that person answered all 3 questions. Without these figures it is ${without} of 100 times.`,
    "Noise of 7 with them protects like noise of 5 without.",
    "You can decide this alone, because it costs the patients of the other desks nothing.",
  ])
    assert.ok(wordsOf(look).includes(sentence), `${sentence}\n\n${look}`);
  assert.ok(
    wordsOf(clinics.must(...clinics.bundling())).includes(
      `guesses right ${without} of 100 times whether one person took part, if that person answered all 3 questions, and ${withThem} of 100 times at a desk that gives figures of its own.`,
    ),
  );

  const silent = clinics.run(...clinics.publishing("north", { list: null, site: "look" })).out;
  assert.doesNotMatch(
    silent,
    /everybody reads|give or take|protects like/,
    "a desk that says nothing about itself has nothing to pay",
  );
});

test("exact figures never get into a region with noise, whatever a desk asks for", () => {
  const { status, problem } = clinics.run(
    ...clinics.publishing("north", { "own-figures": true, "records-are-public": true, site: "exact" }),
  );
  assert.equal(status, 1);
  assert.match(
    problem,
    /--records-are-public would give the exact ones, and they would undo the noise\. Leave it out\./,
  );
});

test("somebody who knows everybody else's answers gets no further than the README says", async () => {
  // A thousand made-up hospitals and four people at each. Of one after the other, somebody knows everything but
  // whether they took part: also which answers they would have given to the 20 questions, and that they would be alone in
  // their cell of every total. The hospital's own figures are what it publishes: blurred, and rounded.
  const HOSPITALS = 1000,
    AT_EACH = 4,
    QUESTIONS = 20,
    noise = 10;
  const questions = Array.from({ length: QUESTIONS }, (_, i) => yesOrNo(`q${i}`));
  const totals = await Promise.all(
    questions.map(({ id }) => noiseShare(noise, 1, secretOf(1), EDITION, id, HOSPITALS * AT_EACH)),
  );
  let [fromTotals, fromBoth, tried] = [0, 0, 0];
  const isRight = (left, tables, tookPart) => left > tables / 2 === tookPart;
  for (let hospital = 0; hospital < HOSPITALS; hospital += 1) {
    const draws = new Map(
      await Promise.all(
        questions.map(async ({ id }) => [id, await ownNoise(noise, secretOf(1000 + hospital), EDITION, id)]),
      ),
    );
    for (let person = 0; person < AT_EACH; person += 1) {
      const tookPart = person % 2 === 1,
        no = 110 + (hospital % 30),
        yes = 90 + (hospital % 40); // what the others said
      const saysYes = (id) => (Number(id.slice(1)) + person) % 3 === 0;
      const counts = (id) => [no + Number(tookPart && !saysYes(id)), yes + Number(tookPart && saysYes(id))];
      const figures = await blurredFigures({ traits: {}, questions }, counts, "A", noise, (id) => draws.get(id));
      const inTotals = sum(totals.map((cells) => cells[hospital * AT_EACH + person] + Number(tookPart)));
      const inFigures = sum(
        questions.map(({ id }) => {
          const { people, of100 } = figures[id],
            said = (people * of100) / 100;
          return saysYes(id) ? said - yes : people - said - no;
        }),
      );
      fromTotals += isRight(inTotals, QUESTIONS, tookPart);
      fromBoth += isRight(inTotals + inFigures, 2 * QUESTIONS, tookPart);
      tried += 1;
    }
  }
  const [without, withThem] = [QUESTIONS, 2 * QUESTIONS].map((tables) => 100 * guessesRight(noise, tables));
  const [total, both] = [fromTotals, fromBoth].map((right) => (100 * right) / tried);
  assert.equal(tried, 4000);
  assert.ok(
    Math.abs(total - without) < 1.6,
    `from the totals alone ${total} of 100 guesses were right, and it should be ${without}`,
  );
  assert.ok(
    both < withThem + 1.6,
    `with the hospital's own figures ${both} of 100 guesses were right, and it may be ${withThem} at most`,
  );
  assert.ok(both > total + 1, "its own figures do cost something, so the README has to say what");
});

test("the average of many blurred figures is the right one, and 95 of 100 lie within their give or take", async () => {
  for (const [can, people] of [
    [90, 200],
    [120, 300],
    [60, 400],
  ]) {
    const all = [];
    for (let edition = 0; edition < 3000; edition += 1)
      all.push(await says([can, people - can], await ownNoise(10, secretOf(edition), EDITION, "walk"), 10));
    const share = (100 * can) / people,
      mean = (of) => sum(all.map(of)) / all.length;
    assert.ok(
      Math.abs(mean(({ of100 }) => of100) - share) < 0.4,
      `${share} of 100 comes out as ${mean(({ of100 }) => of100)}`,
    );
    assert.ok(
      Math.abs(mean((figure) => figure.people) - people) < 1.2,
      `${people} people come out as ${mean((figure) => figure.people)}`,
    );
    const within = mean(({ of100, giveOrTake: by }) => Number(Math.abs(of100 - share) <= by));
    assert.ok(within > 0.94 && within < 0.985, `${100 * within} of 100 are within it`);
  }
});

test("a rare answer is shown as it comes, and not only when the noise has pushed it up", async () => {
  // Three infections among 105 people. With a limit of five people on one side they would be shown only when the noise has
  // made more than five out of them, and then as about nine.
  const shares = [];
  for (let edition = 0; edition < 2000; edition += 1)
    shares.push((await says([3, 102], await ownNoise(NOISE, secretOf(edition), EDITION, "infection"))).of100);
  const mean = sum(shares) / shares.length;
  assert.ok(mean > 2.5 && mean < 4.2, `really it is 2.9 of 100, and on average it says ${mean}`);
});

test("what a desk leaves out comes from the blurred numbers alone, so that gives nothing away either", async () => {
  // The same blurred numbers from other people: 45 and 40 each time.
  for (const [people, draws] of [
    [
      [45, 40],
      [0, 0],
    ],
    [
      [40, 42],
      [5, -2],
    ],
    [
      [61, 25],
      [-16, 15],
    ],
  ])
    assert.deepEqual(await says(people, draws), { people: 85, of100: 53, giveOrTake: 9 });
  assert.deepEqual(
    [await says([100, 45], [-85, -31]), await says([14, 14], [15, 7])],
    [undefined, { people: 50, of100: 58, giveOrTake: 15 }],
    "too few are those who are too few once blurred",
  );
  assert.deepEqual(
    await says([2, 103], [-9, 3]),
    { people: 105, of100: 0, giveOrTake: 10 },
    "nobody is the least there can be",
  );
  assert.deepEqual(await says([103, 2], [3, -9]), { people: 105, of100: 100, giveOrTake: 10 });

  // One that the noise can move by more than 20 of 100 helps nobody.
  assert.deepEqual(
    [await says([18, 17], [0, 0]), await says([17, 15], [0, 0])],
    [{ people: 35, of100: 51, giveOrTake: 20 }, undefined],
  );
  assert.deepEqual(
    [await says([70, 70], [0, 0], 20), await says([68, 67], [0, 0], 20)],
    [{ people: 140, of100: 50, giveOrTake: 20 }, undefined],
  );
});

test("a clinic that is too small for the noise hears it, and gives no figure", (t) => {
  const loud = new Clinics();
  t.after(loud.remove);
  loud.publishAll({ noise: 40, "own-figures": true });
  for (const clinic of CLINICS)
    assert.deepEqual(
      [loud.json("site", clinic, "own.json").noise, loud.json("site", clinic, "own.json").figures],
      [40, {}],
    );
  const { out } = loud.run(...loud.publishing("north", { "own-figures": true, list: null, site: "look" }));
  assert.match(out, /^ {2}read .* no figure$/m);
  assert.match(
    wordsOf(out),
    /There is no figure for 3 of 3 questions, because fewer than 30 people would be behind it, or the noise could move it by more than 20 of 100\. So there is nothing to show\. Leave --own-figures out\./,
  );
  assert.equal(loud.run("verify", "site").status, 0, "a missing figure is no contradiction to the total");
});

test("publishing again gives the same figures, and speaking later leaves the hidden tables as they are", () => {
  const first = clinics.read("site/north/own.json"),
    table = clinics.read("site/north/tables/read.bin");
  clinics.must(...clinics.publishing("north", { "own-figures": true, site: "again" }));
  assert.deepEqual(
    clinics.read("again/north/own.json"),
    first,
    "with fresh noise each time, somebody could average it away",
  );
  clinics.must(...clinics.publishing("north", { site: "silent" }));
  assert.deepEqual(
    Object.keys(clinics.json("silent/north/own.json")),
    ["format", "code", "epoch", "figures"],
    "there is nothing in it that could be blurred",
  );
  assert.equal(clinics.json("silent/north/own.json").figures, null);
  assert.deepEqual(clinics.read("silent/north/tables/read.bin"), table);
});

test("the noise in a desk's own figures has nothing in common with its part of the noise in the total", async () => {
  const secret = secretOf(7),
    ids = Array.from({ length: 1500 }, (_, i) => `q${i}`);
  const [own, inTable] = await Promise.all([
    Promise.all(ids.map((id) => ownNoise(6, secret, EDITION, id))),
    Promise.all(ids.map((id) => noiseShare(6, 1, secret, EDITION, id, 2))),
  ]);
  const product = (one, other) =>
    sum(one.map((pair, i) => pair[0] * other[i][0] + pair[1] * other[i][1])) / (2 * ids.length);
  assert.ok(Math.abs(product(own, own) - 36) < 2.5, "the full noise that was agreed, and no share of it");
  assert.ok(Math.abs(product(own, inTable)) < 2.5, "whoever knows the one can't work out the other");
  assert.ok(
    Math.abs(sum(own.map(([one, other]) => one * other)) / ids.length) < 3,
    "nor one side of a figure from the other",
  );
  assert.deepEqual(await ownNoise(6, secret, EDITION, "q0"), own[0]);
  assert.notDeepEqual(
    await Promise.all(["q1", "q2", "q3"].map((id) => ownNoise(6, secret, { ...EDITION, roster: "other" }, id))),
    own.slice(1, 4),
  );
});

test("verify turns away figures whose noise is not the one in desk.json, or that don't say how far they can be off", async () => {
  const problemsOf = async (change) => {
    clinics.copy("site", "changed");
    const own = clinics.json("changed/north/own.json");
    change(own);
    clinics.write("changed/north/own.json", own);
    await clinics.resign("changed", "north");
    clinics.repack("changed");
    return [...clinics.run("verify", "changed").out.matchAll(/^ {2}PROBLEM +(.*)$/gm)].map(([, text]) => text);
  };
  assert.deepEqual(await problemsOf(() => {}), []);
  const otherNoise = (said) =>
    `north clinic: own.json says that its figures carry ${said}, but noise of 5 was agreed. Do not use them. Ask for a new file.`;
  assert.deepEqual(
    await problemsOf((own) => {
      own.noise = 4;
    }),
    [otherNoise("noise of 4")],
  );
  assert.deepEqual(
    await problemsOf((own) => {
      delete own.noise;
    }),
    [otherNoise("no noise")],
  );
  const wrong = "north clinic: own.json holds something else than figures. Do not use this file. Ask for a new one.";
  for (const change of [
    (own) => {
      own.noise = "5";
    },
    (own) => {
      delete own.figures.read.giveOrTake;
    },
    (own) => {
      own.figures.read.giveOrTake = 1;
    },
    (own) => {
      own.figures.read.before = 40;
    },
    (own) => {
      own.heldBack = { walk: { people: 100, few: "counted" } };
    },
  ])
    assert.deepEqual(await problemsOf(change), [wrong], String(change));
  assert.throws(() => checkFigures({ noise: 5, figures: {} }), /carry noise of 5, but no noise was agreed\./);
  const wide = { people: 30, of100: 50, giveOrTake: giveOrTake({ people: 30, of100: 50 }, 10) };
  assert.throws(() => checkFigures({ noise: 10, figures: { walk: wide } }, 10), /something else than figures/);
  assert.throws(() => checkFigures({ noise: 5, figures: [] }, 5), /something else than figures/);
  assert.doesNotThrow(() => checkFigures({ figures: null }, 5), "a desk that says nothing has nothing to blur");
});

test("verify says that a desk's own figures carry the noise, too, and finds no fault with sound regions", async () => {
  assert.match(
    clinics.must("verify", "site"),
    /^ {2}note +By agreement every total carries noise, about 5 people in each cell\. So does each figure that 3 desks give of their own\.$/m,
  );

  // The noise in the total and in the figures may add up. In a thousand regions of all sizes, nothing that is sound may look false.
  const noise = 8,
    shapes = [0, 3, 40, 90, 160];
  for (let region = 0; region < 1000; region += 1) {
    const desks = 3 + (region % 38),
      cells = [2, 3, 30, 90][region % 4];
    const [drawn, inTotal] = await Promise.all(
      [
        [`own ${region}`, 2 * desks],
        [`total ${region}`, 1],
      ].map(([id, many]) => noiseShare(noise, 1, secretOf(region), EDITION, id, many)),
    );
    const exact = Array.from({ length: desks }, (_, i) => [shapes[(region + i) % 5], shapes[(region * 3 + 2 * i) % 5]]);
    const figures = await Promise.all(
      exact.map(async (sides, i) => {
        const walk = await says(sides, drawn.slice(2 * i, 2 * i + 2), noise);
        return walk ? { walk } : {};
      }),
    );
    const room = roomForNoise(noise, cells, desks),
      off = inTotal[0] * Math.sqrt(cells);
    for (const [behind, really] of [
      [peopleBehind, sum(exact.flat())],
      [countedBehind, sum(exact.map(([can]) => can))],
    ]) {
      const limits = figures.map((own) => behind(own, "walk", noise)),
        [least, most] = ["least", "most"].map((end) => sum(limits.map((limit) => limit[end])));
      assert.ok(
        really + off >= least - room && really + off <= most + room,
        `region ${region}: ${really + off} is not between ${least - room} and ${most + room}`,
      );
    }
  }
});
