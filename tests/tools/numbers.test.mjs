import assert from "node:assert/strict";
import { test } from "node:test";
import {
  accountedFor,
  publicTexts,
  statisticsIn,
  straysIn,
  straysOnCards,
  stringsIn,
  visibleText,
  WHAT_TO_DO,
  wrongFactsIn,
} from "../../tools/check-numbers.mjs";
import { makeFacts } from "../../tools/facts.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const FACTS = {
  people: { value: 6457, text: "6,457" },
  share: { value: 13, text: "13 of 100" },
  desks: { value: 249, text: "249" },
  england: { value: 3198, text: "about 3,200" },
};
const isKnown = accountedFor(FACTS, [{ number: "75 of 100", source: "a leaflet" }]);
const strays = (text) =>
  statisticsIn(text)
    .filter((statistic) => !isKnown(statistic))
    .map(({ number, line }) => `${number} in line ${line}`);

test("statistics are found in all the ways people write them", () => {
  const text =
    "13 of 100 people.\nAbout 12% and 3.5 percent, or 7 per cent.\n8 out of 100, 9 in 100.\nIn all 75,436 operations at 249 hospitals, 18 large desks.";
  assert.deepEqual(
    statisticsIn(text).map(({ number, share, line }) => [number, share, line]),
    [
      ["13", true, 1],
      ["12", true, 2],
      ["3.5", true, 2],
      ["7", true, 2],
      ["8", true, 3],
      ["9", true, 3],
      ["75436", false, 4],
      ["249", false, 4],
      ["18", false, 4],
    ],
  );
});

test("numbers that are no statistics are left alone", () => {
  assert.deepEqual(
    statisticsIn(
      "In 2023/24, scene 3, port 8100, version 1.2.3, SHA-256, 20 px, 7:1, 8 seconds, step 4 of 5, [^.]{0,120}.",
    ),
    [],
  );
});

test("a known number passes, and the same number in another role does not", () => {
  assert.deepEqual(
    strays("13 of 100, from 6,457 people at 249 desks. About 3,200 people. The leaflet says 75 of 100."),
    [],
  );
  assert.deepEqual(strays("14 of 100.\n249 of 100. 13 desks."), ["14 in line 1", "249 in line 2", "13 in line 2"]);
  assert.deepEqual(strays("100 of 100."), ["100 in line 1"], "every share is of 100, and that alone says nothing");
  assert.ok(accountedFor({ all: { text: "100 of 100" } }, [])({ number: "100", share: true }));
});

test("an excuse for one text does not hold for another", () => {
  const others = [{ number: "76 of 100", source: "an example", in: ["kit/README.md"] }];
  const [statistic] = statisticsIn("76 of 100 people");
  assert.equal(accountedFor(FACTS, others, "kit/README.md")(statistic), true);
  assert.equal(accountedFor(FACTS, others, "sites/main/index.html")(statistic), false);
});

test("an excuse for a folder holds for every text in it, and for none beside it", () => {
  const others = [{ number: "76 of 100", source: "an example", in: ["sites/main/js/page/languages/"] }];
  const [statistic] = statisticsIn("76 of 100 people");
  assert.equal(accountedFor(FACTS, others, "sites/main/js/page/languages/es.js")(statistic), true);
  assert.equal(accountedFor(FACTS, others, "sites/main/js/page/words.js")(statistic), false);
});

test("a page is read as its visitors see it, with the right line numbers", () => {
  const page =
    "<style>\n.a { width: 40% }\n</style>\n<!-- 50% -->\n<p>Only <b>14</b> of&nbsp;100 people</p>\n<script>const a = '60%';</script>";
  assert.deepEqual(strays(visibleText(page)), ["14 in line 5"]);
});

test("two cells of a table are not one sentence", () => {
  assert.deepEqual(
    strays(
      visibleText(
        "<tr><th>April 2023/24</th><td\n class='a'><b data-fact='x'></b> of 100</td>\n<td>15 of <i>100</i></td></tr>",
      ),
    ),
    ["15 in line 3"],
  );
});

test("in a script only the text between quotes counts", () => {
  const script =
    "// 41 of 100\nconst a = 42; /* 43 desks */\nconst b = 'About 44 of 100 people';\nconst c = `${d} of 100, width 45%, 46 desks`;\n";
  assert.deepEqual(strays(stringsIn(script)), ["44 in line 3", "46 in line 4"]);
});

test("a number that a page marks as a fact has to be that fact", () => {
  const page =
    '<b data-fact="people">6,457</b> <b data-fact="desks">250</b> <b data-fact="doctors">3</b> <b data-fact="share"></b> <b data-fact="nurses"></b>';
  assert.deepEqual(wrongFactsIn(page, FACTS), [
    'data-fact="desks" shows "250", but the fact is "249"',
    'data-fact="doctors" names a fact that does not exist',
    'data-fact="nurses" names a fact that does not exist',
  ]);
});

test("a number on a card has to stand in the part of the sources about that card", () => {
  const sources =
    "# Sources\n\n88 people\n\n## E01 A lesson\n\n[Paper](https://example.org/77/1)\n| 1,204 people | Method: 536 of them |\n| 12 of 100 | Results |\n\n## E02 Another\n\n| 99 people | Method |\n| About 14 of 100 | 13.8% (4.8 to 31.0) |\n";
  const card = (ref, says, more = {}) => ({ ref, says, url: "https://example.org/65%20people", year: 2008, ...more });
  const strays = (...cards) => straysOnCards(cards, sources).map(({ ref, number }) => `${ref}: ${number}`);
  assert.deepEqual(
    strays(
      card("E01", "Of 1,204 people, 12 of 100 could.", { people: 1204, also: [{ people: 536 }] }),
      card("E02", "In the year after, 99 people."),
      card("E03", "Not tested yet.", { people: 0 }),
    ),
    [],
  );
  assert.deepEqual(
    strays(card("E01", "Of 99 people, 13 of 100 could.")),
    ["E01: 13", "E01: 99"],
    "99 belongs to another card",
  );
  assert.deepEqual(
    strays(card("E02", "14 of 100, and perhaps 5 of 100 or 31 of 100.")),
    [],
    "shares are rounded to whole people",
  );
  assert.deepEqual(
    strays(card("E02", "13 of 100, 32 of 100, and 5 people.")),
    ["E02: 13", "E02: 32", "E02: 5"],
    "rounded the right way, and people are counted exactly",
  );
  assert.deepEqual(
    strays(card("E01", "It helped.", { people: 54, also: [{ people: 204 }] })),
    ["E01: 54", "E01: 204"],
    "a part of a number is another number",
  );
  assert.deepEqual(
    strays(card("E01", "77 people."), card("E02", "88 people."), card("E03", "99 people.")),
    ["E01: 77", "E02: 88", "E03: 99"],
    "in an address, outside the parts, or on a card without a part",
  );
});

test("every statistic in our public texts can be accounted for", async () => {
  const texts = (await publicTexts()).map((file) => file.replaceAll("\\", "/"));
  assert.ok(
    [
      "kit/README.md",
      "docs/ASK-US.md",
      "examples/walking-group/README.md",
      "shared/catalogue/catalogue.json",
      "shared/count/say.js",
      "sites/evidence/cards.json",
    ].every((name) => texts.some((file) => file.endsWith(`/${name}`))),
  );
  const strays = await straysIn(texts);
  assert.equal(strays.length, 0, `\n${strays.join("\n")}\n${WHAT_TO_DO}`);
});

test("every number we excuse says where it comes from", async () => {
  for (const { number, source } of await readJson(inRoot("tools", "other-numbers.json")))
    assert.ok(/\d/.test(number) && source.length > 20, number);
});

test("facts.json is what the records say today", { skip: NEEDS_DATA }, async () => {
  const facts = await makeFacts();
  assert.deepEqual(await readJson(inRoot("shared", "catalogue", "facts.json")), facts, 'run "npm run facts"');
  // Worked out before in Python, from the same files.
  const known = {
    operations: "121,124",
    "operations-knee": "65,271",
    "operations-hip": "55,853",
    desks: "256",
    regions: "9",
    questions: "40",
    "desk-median": "324",
    "desk-smallest": "6",
    "desk-largest": "4,749",
    blanked: "16,021",
    "blanked-share": "13 of 100",
    "blanked-half": "51",
    "blanked-everybody": "14",
    "desks-under-30": "11",
    "blanked-under-30": "100 of 100",
    "blanked-30-to-99": "68 of 100",
    "blanked-100-to-299": "34 of 100",
    "blanked-300-to-999": "12 of 100",
    "blanked-1000-or-more": "4 of 100",
    example: "12 of 100",
    "example-people": "10,068",
    "example-can": "1,258",
    "example-low": "9",
    "example-high": "16",
    "knee-kneel-everyone": "30 of 100",
    "typical-group-hospital": "35",
    "typical-group-england": "about 5,300",
    "typical-group-hospital-all-goals": "28",
    "typical-group-england-all-goals": "about 4,600",
    "tables-per-person": "20",
    "cells-compared": "56,925",
    "knee-again-everyone": "3 of 100",
    "hip-again-everyone": "2 of 100",
    "knee-pain-both": "64,644",
    "knee-pain-less": "88 of 100",
    "knee-pain-same": "10 of 100",
    "knee-pain-more": "2 of 100",
    "hip-pain-both": "55,536",
    "hip-pain-less": "89 of 100",
    "hip-pain-same": "9 of 100",
    "hip-pain-more": "2 of 100",
    "counted-share": "24 of 100",
    "example-next": "30 of 100",
    "example-last": "58 of 100",
    "example-easier": "42 of 100",
    "example-under-60": "10 of 100",
    "example-60-to-79": "12 of 100",
    "example-80-or-over": "15 of 100",
    "range-held-at-least": "95 of 100",
    "range-held": "99 of 100",
    "knee-kneel-range-wider": "2.5",
    "knee-kneel-year-1": "31 of 100",
    "knee-kneel-year-2": "30 of 100",
    "knee-kneel-year-3": "28 of 100",
    "knee-pain-range-wider": "4.5",
    "knee-pain-year-1": "61 of 100",
    "knee-pain-year-2": "59 of 100",
    "knee-pain-year-3": "58 of 100",
    "hip-pain-before": "fewer than 1 of 100",
    "knee-kneel-if-worse": "25 of 100",
    "knee-pain-if-worse": "53 of 100",
    "hip-shop-if-worse": "64 of 100",
    "points-if-worse": "about 6",
    "knee-kneel-next": "41 of 100",
    "knee-kneel-last": "29 of 100",
    "knee-pain-next": "21 of 100",
    "knee-pain-last": "20 of 100",
    "hip-pain-next": "12 of 100",
    "hip-pain-last": "15 of 100",
    "knee-wash-last": "fewer than 1 of 100",
    "aged-under-60-knee": "9 of 100",
    "aged-60-to-79-knee": "81 of 100",
    "aged-80-or-over-knee": "10 of 100",
    "aged-under-60-hip": "12 of 100",
    "aged-60-to-79-hip": "75 of 100",
    "aged-80-or-over-hip": "13 of 100",
  };
  for (const [id, text] of Object.entries(known)) assert.equal(facts[id].text, text, id);
  for (const [id, { how }] of Object.entries(facts)) assert.ok(how.length > 10, `${id} says how it was made`);
});
