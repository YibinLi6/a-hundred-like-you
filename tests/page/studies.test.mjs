// How the page says what CiteGuard has found about the studies behind some questions or behind one card, on the screen
// and on paper. It may only speak of the studies that CiteGuard was asked about.

import assert from "node:assert/strict";
import test from "node:test";
import { inEnglish } from "../../shared/ui/translate.js";
import { load } from "../agents/helpers/source.mjs";

const { CARD, onPaper, sayGone, sayStudies, whoFound } = await load("sites/main/js/page/studies-words.js");

const link = (number) => `https://pubmed.ncbi.nlm.nih.gov/${number}/`;
const card = (...numbers) => ({
  ref: `E0${numbers[0]}`,
  desk: "evidence",
  source: `Author ${numbers[0]}`,
  year: 2020,
  url: link(numbers[0]),
  also: numbers.slice(1).map((number) => ({ url: link(number), source: `Author ${number}` })),
});
const NHS = { ref: "H01", desk: "recovery", source: "NHS", url: "https://www.nhs.uk/knee/" };
const DAY = Date.parse("2026-12-24T12:00:00Z"),
  fine = { isWithdrawn: false, isHalf: false, works: 30, bad: 0, at: DAY };
/** A visit that knows this about the studies with these numbers. */
const knowing = (said) => ({ saidOf: (url) => said[url.match(/\d+/)[0]] });
const paper = (cards, said) => inEnglish(onPaper(knowing(said), cards));
const LOOKED = "CiteGuard, another team's website, looked on 24 December 2026.";

test("it says how many studies there are, in good English for one, two and more", () => {
  assert.equal(paper([card(1)], { 1: fine }), `The study behind these questions has not been withdrawn. ${LOOKED}`);
  assert.equal(
    paper([card(1), NHS, card(2)], { 1: fine, 2: fine }),
    `Neither of the 2 studies behind these questions has been withdrawn. ${LOOKED}`,
  );
  assert.equal(
    paper([card(1, 3), card(2, 1)], { 1: fine, 2: fine, 3: fine }),
    `None of the 3 studies behind these questions has been withdrawn. ${LOOKED}`,
  );
});

test("beside the paper it speaks of all the visitor's questions, because more of them wait below", () => {
  const says = (cards, said) => inEnglish(sayStudies(knowing(said), cards).says);
  assert.equal(says([card(1)], { 1: fine }), "The study behind your questions has not been withdrawn.");
  assert.equal(
    says([card(1, 3), card(2)], { 1: fine, 2: fine, 3: fine }),
    "None of the 3 studies behind your questions has been withdrawn.",
  );
  assert.equal(
    says([card(1), card(2, 3)], { 1: fine }),
    "1 of the 3 studies behind your questions was looked up, and it has not been withdrawn.",
  );
});

test("as long as nobody has asked, and where no study is, the paper says nothing about it", () => {
  assert.equal(paper([card(1), card(2)], {}), "");
  assert.equal(paper([NHS], { 1: fine }), "");
  assert.equal(paper([], {}), "");
});

test("it speaks of no study that nobody has looked up", () => {
  assert.equal(
    paper([card(1), card(2, 3)], { 1: fine }),
    `1 of the 3 studies behind these questions was looked up, and it has not been withdrawn. ${LOOKED}`,
  );
  assert.equal(
    paper([card(1), card(2, 3)], { 1: fine, 3: fine }),
    `2 of the 3 studies behind these questions were looked up, and none of them has been withdrawn. ${LOOKED}`,
  );
  assert.deepEqual(
    sayStudies(knowing({ 1: fine }), [card(1), card(2, 3)]).open.map(({ url }) => url),
    [link(2), link(3)],
    "these can still be asked about",
  );
});

test("of several days the first one counts", () => {
  assert.match(
    paper([card(1), card(2)], { 1: { ...fine, at: DAY + 3 * 86_400_000 }, 2: fine }),
    /looked on 24 December 2026\.$/,
  );
});

test("half an answer looks like one, and so does a study that cites a withdrawn work", () => {
  const half = { ...fine, isHalf: true },
    cites = { ...fine, works: 85, bad: 1 };
  assert.equal(
    paper([card(1)], { 1: half }),
    `The study behind these questions has not been withdrawn. ${LOOKED} It could only look in one of two registers of research.`,
  );
  assert.equal(
    paper([card(1), card(2)], { 1: half, 2: fine }),
    `Neither of the 2 studies behind these questions has been withdrawn. ${LOOKED} For 1 of them it could only look in one of two registers of research.`,
  );
  assert.equal(
    paper([card(1)], { 1: cites }),
    `The study behind these questions has not been withdrawn. ${LOOKED} Author 1, 2020: one of the 85 works that it cites has been withdrawn.`,
  );
  assert.equal(
    paper([card(1), card(2)], { 1: { ...cites, bad: 2 }, 2: half }),
    `Neither of the 2 studies behind these questions has been withdrawn. ${LOOKED} Author 1, 2020: 2 of the 85 works that it cites have been withdrawn. For 1 of them it could only look in one of two registers of research.`,
  );
  assert.deepEqual(
    [fine, cites].map((one) => sayStudies(knowing({ 1: one }), [card(1)]).citesBad),
    [false, true],
  );
});

test("a card speaks of itself, and of its study as the only one where there is no other", () => {
  const onCard = (one, said) => {
    const { says, who } = sayStudies(knowing(said), [one], CARD);
    return says && inEnglish(says) + " " + inEnglish(who);
  };
  assert.deepEqual(
    [1, 2, 3].map((n) => inEnglish(CARD.ask(n))),
    [
      "Has this study been withdrawn?",
      "Has one of the 2 studies behind this card been withdrawn?",
      "Has one of the 3 studies behind this card been withdrawn?",
    ],
  );
  assert.equal(onCard(card(1), {}), null);
  assert.equal(onCard(card(1), { 1: fine }), `This study has not been withdrawn. ${LOOKED}`);
  assert.equal(
    onCard(card(1, 2), { 1: fine, 2: fine }),
    `Neither of the 2 studies behind this card has been withdrawn. ${LOOKED}`,
  );
  assert.equal(
    onCard(card(1, 2, 3), { 1: fine, 2: fine, 3: fine }),
    `None of the 3 studies behind this card has been withdrawn. ${LOOKED}`,
  );
  assert.equal(
    onCard(card(1, 2, 3), { 2: fine }),
    `1 of the 3 studies behind this card was looked up, and it has not been withdrawn. ${LOOKED}`,
  );
  assert.equal(
    onCard(card(1, 2, 3), { 2: fine, 3: fine }),
    `2 of the 3 studies behind this card were looked up, and none of them has been withdrawn. ${LOOKED}`,
  );
});

test("a withdrawn study is named, with who found it out", () => {
  const gone = card(3, 2).also;
  assert.deepEqual(
    gone.map((study) => inEnglish(sayGone(study))),
    ["This study has been withdrawn: Author 2. Don't rely on it. Its question is not on this page."],
  );
  assert.equal(
    inEnglish(sayGone(card(1))),
    "This study has been withdrawn: Author 1, 2020. Don't rely on it. Its question is not on this page.",
  );
  assert.equal(inEnglish(whoFound(knowing({ 2: { ...fine, isWithdrawn: true } }), gone)), LOOKED);
});
