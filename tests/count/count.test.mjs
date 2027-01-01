import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import { answerFrom } from "../../kit/lib/answer.js";
import { openRegion } from "../../kit/lib/open.js";
import { Count, widened } from "../../shared/count/count.js";
import { pointsWider } from "../../shared/count/widths.js";
import { sayAnswer, sayOwn } from "../../shared/count/say.js";
import { sayChance } from "../../shared/count/say-chance.js";
import { inRoot, readJson, sha256 } from "../../tools/files.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { USUAL, World } from "./world.mjs";

const skip = NEEDS_DATA;
let world;
before(async () => {
  if (!skip) world = await World.open();
});
beforeEach(() => world?.repair());

const open = (options = {}) => Count.open({ base: "http://main.test/", fetch: world.fetch, ...options });
/** Milliseconds for a region that never answers. The others have to be in by then, on a busy computer, too. */
const SHORT = 3000;
const KNEEL = "knee-kneel";
const bundle = (region, question = KNEEL) => `http://${region}.test/bundles/${question}.bin`;
const ALL = { now: "0", disability: "yes", sex: "woman" };

/** A file with some of its text replaced. */
const replacing = (from, to) => (bytes) => {
  const text = new TextDecoder().decode(bytes);
  assert.ok(text.includes(from), `the file contains ${from}`);
  return new TextEncoder().encode(text.replace(from, to));
};

/** Counted with other tools, straight from the files of NHS England. */
const KNOWN = [
  [KNEEL, {}, 19152, 64676, [18731, 11294, 15499, 13831, 5321]],
  [KNEEL, { now: "0" }, 4728, 26955],
  [KNEEL, { now: "0", disability: "yes" }, 2130, 15359],
  [KNEEL, ALL, 1258, 10068, [5809, 1676, 1325, 881, 377]],
  ["hip-shop", { now: "0", disability: "yes", conditions: "2+" }, 1325, 3408],
  ["hip-socks", { now: "1", disability: "no", conditions: "0" }, 3526, 4293],
  ["knee-giveway", {}, 54710, 60496],
  ["knee-again", {}, 1829, 64291],
];
const PEOPLE = KNOWN[0][3];
const DESKS = (await readJson(inRoot("data", "desks.json"))).length;

test("known answers come out exactly", { skip }, async () => {
  const count = await open();
  for (const [id, about, can, people, levels] of KNOWN) {
    await count.table(id);
    const { everyone, steps } = count.answer(id, about);
    const step = steps.at(-1) ?? everyone;
    assert.deepEqual([id, step.can, step.people], [id, can, people]);
    if (levels) assert.deepEqual(step.levels, levels);
  }
});

test(
  "a range is wider than for chance alone, by as much as our research found for its question, and ends at none and at all",
  { skip },
  async () => {
    const count = await open(),
      { points_wider: widths } = await readJson(inRoot("research", "results", "ranges.json"));
    assert.deepEqual(
      widths,
      Object.fromEntries(count.catalogue.questions.map(({ id }) => [id, pointsWider(id)])),
      "shared/count/widths.js has other widths than research/ranges.py found",
    );
    for (const [id, about] of KNOWN) {
      const { layout, counts } = await count.table(id);
      const [forChance, shown] = [answerFrom(layout, counts, about), count.answer(id, about)].map(
        ({ everyone, steps }) => [everyone, ...steps],
      );
      assert.deepEqual(
        shown.map(({ low, high }) => [low, high]),
        forChance.map(({ low, high }) => [Math.max(0, low - widths[id] / 100), Math.min(1, high + widths[id] / 100)]),
        id,
      );
    }
    assert.deepEqual(widened({ people: 400, low: 0.001, high: 0.999 }, "knee-walk"), { people: 400, low: 0, high: 1 });
    assert.deepEqual(
      widened({ people: 0, low: null, high: null }, "knee-walk"),
      { people: 0, low: null, high: null },
      "nobody has no range",
    );
  },
);

test("every question with the answer before lists its answers from worst to best, as change() needs it", async () => {
  const best = {
    "No, not at all": "Yes, easily",
    "No, I can't": "Yes, no trouble at all",
    "I can't, the pain is severe at once": "More than 30 minutes, or no pain",
    "Severe": "No pain",
    "Every night": "No nights",
    "Every day": "No days",
    "It's unbearable": "Not at all",
    "Completely": "Not at all",
    "All the time": "Rarely or never",
  };
  const { questions, traits } = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
  const both = questions.filter((question) => question.traits.includes("now"));
  assert.ok(both.length >= 23);
  for (const { id, levels, counted, answers } of both) {
    assert.deepEqual(levels, ["0", "1", "2", "3", "4"], id);
    assert.deepEqual(traits.now.bins, [...levels, "?"]);
    assert.deepEqual(counted, levels.slice(-counted.length), `${id}: the headline counts the better end`);
    assert.equal(answers.at(-1), best[answers[0]], id);
  }
});

test("a trait that was skipped is left out, and the next one still counts", { skip }, async () => {
  const count = await open();
  await count.table(KNEEL);
  const { steps } = count.answer(KNEEL, { now: "0", sex: "woman" });
  assert.deepEqual(
    steps.map(({ traits }) => traits),
    [["now"], ["now", "sex"]],
  );
  const skipped = count.answer(KNEEL, { ...ALL, disability: "?" });
  assert.equal(skipped.steps.at(-1).people, steps.at(-1).people);
});

test("nine files are fetched at once for a question, and what the visitor taps sends nothing", { skip }, async () => {
  const count = await open();
  world.asked.length = 0;
  const counting = count.table(KNEEL);
  assert.equal(world.asked.length, 9, "all nine requests are on their way before the first answer");
  await counting;
  count.answer(KNEEL, ALL);
  count.answer(KNEEL, { ...ALL, now: "3" });
  count.spread(KNEEL, "disability");
  await count.table(KNEEL);
  assert.deepEqual(world.asked.sort(), count.regions.map(({ id }) => bundle(id)).sort());
});

test("every region is reported once, with the people who answered there", { skip }, async () => {
  const count = await open();
  const heard = [];
  const table = await count.table(KNEEL, { onRegion: (region) => heard.push(region) });
  assert.equal(heard.length, 9);
  assert.ok(heard.every((region) => region.ok && region.people > 0 && !("counts" in region)));
  assert.equal(
    heard.reduce((sum, { people }) => sum + people, 0),
    PEOPLE,
  );
  assert.equal(
    heard.reduce((sum, { desks }) => sum + desks, 0),
    DESKS,
  );
  assert.equal(table.regions.length, 9);
  assert.equal(
    table.counts.reduce((sum, people) => sum + people, 0),
    PEOPLE,
  );
});

/** What must hold whenever exactly one region is out. */
async function withoutOne(count, region) {
  const heard = [];
  const table = await count.table(KNEEL, { onRegion: (told) => heard.push(told) });
  const answer = count.answer(KNEEL, ALL);
  assert.deepEqual(
    answer.regions.leftOut.map(({ id }) => id),
    [region],
  );
  assert.equal(answer.regions.answered, 8);
  assert.ok(answer.everyone.people > PEOPLE / 2 && answer.everyone.people < PEOPLE);
  assert.equal(heard.filter(({ ok }) => ok).length, 8);
  assert.equal(
    table.counts.reduce((sum, people) => sum + people, 0),
    answer.everyone.people,
  );
  const said = sayAnswer(count.catalogue.questions[0], answer);
  assert.match(said.regions, /is left out: .* The other eight regions answered\.$/);
  assert.match(said.aloud, /The other eight regions answered\.$/);
  return answer.regions.leftOut[0];
}

test("one changed byte: the region is out, the desk is named", { skip }, async () => {
  const count = await open();
  world.break(bundle("north-west"), (bytes) => {
    bytes[270 * 2 * 7 + 11] ^= 1; // somewhere in the table of the eighth desk
    return bytes;
  });
  const region = await withoutOne(count, "north-west");
  assert.equal(region.reason, "changed");
  const eighth = (await (await world.fetch("http://north-west.test/region.json")).json()).desks[7];
  assert.deepEqual(region.wrongDesks, [{ code: eighth.code, name: eighth.name }]);
});

test("two desks swapped: both are named", { skip }, async () => {
  const count = await open();
  world.break(bundle("london"), (bytes) => {
    const size = 270 * 2;
    const second = bytes.slice(size, size * 2);
    bytes.copyWithin(size, size * 4, size * 5);
    bytes.set(second, size * 4);
    return bytes;
  });
  const region = await withoutOne(count, "london");
  assert.equal(region.reason, "changed");
  assert.equal(region.wrongDesks.length, 2);
});

for (const [what, fault, reason] of [
  ["a region that is gone", "missing", "missing"],
  ["a region without a network", "no network", "missing"],
  ["a region that never answers", "never", "late"],
  ["a web page instead of a table", () => new TextEncoder().encode("<!doctype html><title>Welcome</title>"), "changed"],
  ["half a table", (bytes) => bytes.subarray(0, bytes.length / 2), "changed"],
  ["an empty file", () => new Uint8Array(), "changed"],
]) {
  test(`${what} is left out and the others answer`, { skip }, async () => {
    const count = await open(fault === "never" ? { patience: SHORT } : {});
    world.break(bundle("south-east"), fault);
    const region = await withoutOne(count, "south-east");
    assert.equal(region.reason, reason);
    assert.equal(region.people, 0);
  });
}

test("a changed table is still left out when the files that would name the desk are broken too", { skip }, async () => {
  const count = await open();
  const flip = (bytes) => {
    bytes[0] ^= 255;
    return bytes;
  };
  world.break(bundle("east"), flip);
  world.break("http://east.test/region.json", flip);
  const region = await withoutOne(count, "east");
  assert.deepEqual([region.reason, region.wrongDesks], ["changed", []]);
});

test("a slow region holds nobody up", { skip }, async () => {
  const count = await open();
  let answerNow;
  world.break(
    bundle("yorkshire"),
    (bytes) =>
      new Promise((resolve) => {
        answerNow = () => resolve(bytes);
      }),
  );
  const order = [];
  const { regions } = await count.table(KNEEL, {
    onRegion: ({ id }) => {
      if (order.push(id) === 8) answerNow();
    },
  });
  assert.deepEqual([order.length, order.at(-1)], [9, "yorkshire"], "it answers only after the other eight");
  assert.ok(regions.every(({ ok }) => ok));
});

test("asking again tries only the regions that were missing", { skip }, async () => {
  const count = await open();
  world.break(bundle("east-midlands"), "missing");
  await withoutOne(count, "east-midlands");
  world.repair();
  await count.table(KNEEL);
  assert.deepEqual(world.asked, [bundle("east-midlands")]);
  assert.equal(count.answer(KNEEL, {}).everyone.people, PEOPLE);
});

test("whoever doesn't want to wait again gets what is in, and asks only while nothing is", { skip }, async () => {
  const count = await open({ patience: SHORT }),
    told = [];
  for (const { id } of count.regions) world.break(bundle(id), "no network");
  await count.table(KNEEL, { again: false });
  world.repair();
  world.break(bundle("london"), "never");
  const table = await count.table(KNEEL, { again: false });
  assert.deepEqual(
    table.regions.filter(({ ok }) => !ok).map(({ id }) => id),
    ["london"],
    "with no region in there is nothing to go by",
  );
  world.asked.length = 0;
  assert.equal(await count.table(KNEEL, { again: false, onRegion: ({ id, ok }) => told.push([id, ok]) }), table);
  assert.deepEqual(world.asked, []);
  assert.deepEqual(
    told,
    count.regions.map(({ id }) => [id, id !== "london"]),
    "it still hears of each region",
  );
});

test("when no region can be reached, that is said and nothing breaks", { skip }, async () => {
  const count = await open();
  for (const { id } of count.regions) world.break(bundle(id), "no network");
  await count.table(KNEEL);
  const answer = count.answer(KNEEL, ALL);
  assert.deepEqual([answer.regions.answered, answer.chosen, answer.steps], [0, "everyone", []]);
  assert.match(sayAnswer(count.catalogue.questions[0], answer).aloud, /None of the regions can be reached right now/);
});

test("without the list of desks, or with questions that don't fit it, it says what to do", { skip }, async () => {
  world.break("http://main.test/epoch.json", "missing");
  await assert.rejects(open(), { name: "PlainError", message: /Check your connection and load the page again/ });
  world.repair();
  world.break("http://main.test/catalogue/catalogue.json", replacing("Kneel down", "Kneel"));
  await assert.rejects(open(), { name: "PlainError", message: /Load the page again in a minute/ });
});

test("mistakes in a call are named", { skip }, async () => {
  const count = await open();
  await assert.rejects(count.table("knee-dance"), /The catalogue has no question "knee-dance"/);
  assert.throws(() => count.answer(KNEEL, {}), /Call table\("knee-kneel"\)/);
  assert.throws(() => count.change(KNEEL, {}), /Call table\("knee-kneel"\)/);
  assert.throws(() => count.byRegion(KNEEL, {}), /Call table\("knee-kneel"\)/);
  await count.table(KNEEL);
  assert.throws(() => count.answer(KNEEL, { sex: "robot" }), /"robot" is not an answer for "sex"/);
  assert.throws(() => count.change(KNEEL, { sex: "robot" }), /"robot" is not an answer for "sex"/);
  assert.throws(() => count.spread(KNEEL, "long"), /has no trait "long"/);
});

test("people like the visitor, region by region, add up to the group the answer starts with", { skip }, async () => {
  const count = await open(),
    sum = (regions) => regions.reduce((all, { people }) => all + people, 0);
  const chosen = ({ everyone, steps, chosen }) => steps[chosen] ?? everyone;
  for (const [question, about] of [
    [KNEEL, {}],
    [KNEEL, ALL],
    [KNEEL, { now: "0", sex: "woman" }],
    ["hip-socks", { now: "4", disability: "yes", conditions: "2+" }],
    ["knee-again", { sex: "woman" }],
  ]) {
    await count.table(question);
    const byRegion = count.byRegion(question, about);
    assert.deepEqual(
      byRegion.map(({ id, name, desks }) => [id, name, desks]),
      count.regions.map(({ id, name, desks }) => [id, name, desks]),
    );
    assert.equal(sum(byRegion), chosen(count.answer(question, about)).people, `${question} ${JSON.stringify(about)}`);
  }

  // London once more, from its own files and with the kit alone.
  const region = await openRegion(
    async (name) => new Uint8Array(await (await world.fetch(`http://london.test/${name}`)).arrayBuffer()),
  );
  const { layout, counts } = await region.total(KNEEL),
    alone = answerFrom(layout, counts, ALL).steps.at(-1).people;
  assert.equal(count.byRegion(KNEEL, ALL).find(({ id }) => id === "london").people, alone);

  world.break(bundle("london"), "missing");
  const without = await open();
  await without.table(KNEEL);
  const eight = without.byRegion(KNEEL, ALL);
  assert.deepEqual(
    eight,
    count.byRegion(KNEEL, ALL).filter(({ id }) => id !== "london"),
  );
  assert.deepEqual([sum(eight), chosen(without.answer(KNEEL, ALL)).people], [10068 - alone, 10068 - alone]);
});

test("the spread of a trait: who else started there", { skip }, async () => {
  const count = await open();
  await count.table(KNEEL);
  const { people, bins } = count.spread(KNEEL, "now");
  assert.deepEqual(
    bins.map(({ value }) => value),
    ["0", "1", "2", "3", "4"],
  );
  assert.deepEqual([bins[0].people, bins[0].of100], [26955, 42]);
  assert.equal(
    people,
    bins.reduce((sum, bin) => sum + bin.people, 0),
  );
});

test("all desks are listed with their addresses", { skip }, async () => {
  const count = await open();
  const desks = await count.desks();
  assert.equal(desks.length, DESKS);
  assert.equal(desks.find(({ code }) => code === "RRJ").url, "http://west-midlands.test/rrj/");
  assert.ok(desks.find(({ code }) => code === "B3W").note);
});

test("a list of hospitals that was changed is refused, and a later call tries again", { skip }, async () => {
  const count = await open();
  world.break("http://main.test/desks.json", replacing("Kettering", "Ketterin"));
  await assert.rejects(count.desks(), /The list of hospitals can't be loaded/);
  world.repair();
  assert.equal((await count.desks()).length, DESKS);
});

test("what it was at each age, for the people of one step", { skip }, async () => {
  const count = await open();
  const { ages, unknown } = await count.ages(KNEEL, ALL);
  assert.deepEqual(
    ages.map(({ id, people, can }) => [id, people, can]),
    [
      ["under 60", 1000, 96],
      ["60 to 69", 3014, 296],
      ["70 to 79", 4553, 636],
      ["80 or over", 1501, 230],
    ],
  );
  assert.equal(
    ages.reduce((sum, { people }) => sum + people, 0),
    10068,
    "whose sex the files tell, they tell the age of",
  );
  assert.deepEqual([ages[0].share, unknown], [0.096, 12]);
  assert.deepEqual((await count.ages(KNEEL, { sex: "woman" })).ages[0], {
    id: "under 60",
    people: 3455,
    can: 704,
    share: 704 / 3455,
  }); // two questions skipped
  assert.deepEqual(
    (await count.ages(KNEEL, { now: "3", disability: "no", sex: "woman" })).ages.map(({ people }) => people),
    [undefined, 167, 217, undefined],
  );
  assert.equal(
    world.asked.filter((address) => address === "http://main.test/ages.json").length,
    1,
    "one file for all of it",
  );
});

test("figures by age that somebody changed are refused, and a later call tries again", { skip }, async () => {
  const count = await open();
  world.break("http://main.test/ages.json", replacing("[1000,96]", "[1000,960]"));
  await assert.rejects(count.ages(KNEEL, ALL), /The figures for each age can't be loaded/);
  world.repair();
  assert.equal((await count.ages(KNEEL, ALL)).ages[0].can, 96);
});

test("one hospital's own figure, checked down to its signature", { skip }, async () => {
  const count = await open({ patience: SHORT });
  const own = await count.own("RRJ", KNEEL);
  assert.equal(own.ok, true);
  assert.equal(own.name, "The Royal Orthopaedic Hospital NHS Foundation Trust");
  assert.ok(own.figure.people > 1000 && own.figure.people % 5 === 0);

  const at = "http://west-midlands.test/rrj";
  const figure = `"of100": ${own.figure.of100}`;
  for (const [address, fault, reason, words] of [
    [`${at}/own.json`, replacing(figure, '"of100": 96'), "changed", /sent something else than it published/],
    [`${at}/desk.json`, replacing('"noise": 0', '"noise": 1'), "changed", /sent something else/],
    [
      "http://west-midlands.test/region.json",
      replacing("West Midlands", "East Midlands"),
      "changed",
      /sent something else/,
    ],
    [`${at}/own.json`, "missing", "missing", /could not be reached/],
    [`${at}/desk.json`, "never", "late", /did not answer in time/],
  ]) {
    world.repair();
    world.break(address, fault);
    const told = await (await open({ patience: SHORT })).own("RRJ", KNEEL);
    assert.deepEqual([address, told.ok, told.reason], [address, false, reason]);
    assert.match(sayOwn(count.catalogue.questions[0], told).aloud, words);
  }
});

test(
  "what is usual at a hospital comes from its usual.json, and only as our build left it there",
  { skip },
  async () => {
    const count = await open();
    const { figure } = await count.own("RRF", KNEEL),
      here = USUAL.RRF.figures[KNEEL];
    assert.deepEqual(await count.usual("RRF", KNEEL), { ok: true, figure: here });
    assert.match(
      sayChance(count.catalogue.questions[0], figure.of100, here, DESKS).sentence,
      /^\d+ is nothing unusual\. Chance alone makes hospitals with this many answers differ by that much\.$/,
    );
    assert.deepEqual(
      await count.usual("RRF", "knee-stairs"),
      { ok: true, figure: null },
      "a question without a figure",
    );
    assert.deepEqual(await count.usual("R0A", KNEEL), { ok: true, figure: null, notCompared: USUAL.R0A.notCompared });

    const [list, file] = ["http://north-west.test/region.json", "http://north-west.test/rrf/usual.json"];
    const better = replacing('"usual":28', '"usual":12'),
      hashes = [
        sha256(JSON.stringify(USUAL.RRF)),
        sha256(JSON.stringify(USUAL.RRF).replace('"usual":28', '"usual":12')),
      ];
    for (const [faults, reason] of [
      [{ [file]: better }, "changed"],
      [{ [file]: better, [list]: replacing(...hashes) }, "changed"], // also when the list was changed to fit it
      [{ [file]: "missing" }, "missing"],
    ]) {
      world.repair();
      for (const [address, fault] of Object.entries(faults)) world.break(address, fault);
      const again = await open();
      assert.deepEqual(await again.usual("RRF", KNEEL), { ok: false, reason });
      assert.equal(
        (await again.own("RRF", KNEEL)).ok,
        !(list in faults),
        "the hospital's own figure hangs on the list, not on that file",
      );
    }
    world.repair();
    assert.deepEqual(
      await count.usual("RRJ", KNEEL),
      { ok: false, reason: "missing" },
      "a desk whose usual.json the list doesn't name",
    );
    await assert.rejects(count.usual("XYZ", KNEEL), /There is no desk with the code "XYZ"/);
    await assert.rejects(count.usual("RRF", "knee-fly"), /knee-fly/);
  },
);

test(
  "a hospital's figure and what is usual there need the list of desks once, unless that fails",
  { skip },
  async () => {
    const count = await open(),
      list = "http://north-west.test/region.json";
    const both = () => Promise.all([count.own("RRF", KNEEL), count.usual("RRF", KNEEL)]);
    world.break(list, "missing");
    assert.deepEqual(
      (await both()).map(({ reason }) => reason),
      ["missing", "missing"],
    );
    world.repair();
    assert.ok((await both()).every(({ ok }) => ok));
    await count.usual("R0A", KNEEL);
    assert.equal(world.asked.filter((address) => address === list).length, 1);
  },
);

test("a hospital with too few answers says so, and one whose answers are not used says that", { skip }, async () => {
  const count = await open();
  const question = count.catalogue.questions.find(({ id }) => id === "knee-giveway");
  const desks = await count.desks();
  const told = await Promise.all(desks.map(({ code }) => count.own(code, "knee-giveway")));
  const few = told.filter(({ ok, figure, leftOut }) => ok && !figure && !leftOut);
  assert.ok(few.length > 0 && few.every((own) => /^Fewer than 30 people/.test(sayOwn(question, own).aloud)));
  const leftOut = told.filter((own) => own.leftOut);
  assert.ok(
    leftOut.length > 0 && leftOut.every(({ code }) => question.leaveOut.some((start) => code.startsWith(start))),
  );
  assert.match(sayOwn(question, leftOut[0]).aloud, /are not used/);
  await assert.rejects(count.own("XYZ", KNEEL), /There is no desk with the code "XYZ"/);
});
