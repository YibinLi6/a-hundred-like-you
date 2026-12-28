// What CiteGuard has said about the studies behind the cards, as the visit keeps it. Nobody should rely on a study that
// has been withdrawn, so its question leaves the page for the appointment.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { openVisit, PUBLISHED } from "./helpers/world.mjs";

const study = (number) => `https://pubmed.ncbi.nlm.nih.gov/${number}/`;
const STANDS = { isWithdrawn: false, isHalf: false, works: 30, bad: 0, at: Date.parse("2026-12-24T10:00:00Z") },
  WITHDRAWN = { ...STANDS, isWithdrawn: true };

// In the shelf of these tests the card about kneeling rests on two studies, and the one about sleep on another.
const [address] = [...PUBLISHED.keys()].filter((one) => one.endsWith("/evidence/cards.json")),
  epoch = address.replace("evidence/cards.json", "epoch.json");
const LINKS = { E07: { url: study(7), also: [{ url: study(70), source: "Another, 2019" }] }, E11: { url: study(11) } };
const shelf = JSON.stringify(JSON.parse(PUBLISHED.get(address)).map((card) => ({ ...card, ...LINKS[card.ref] })));
const pins = JSON.parse(PUBLISHED.get(epoch));
pins.cards.evidence.sha256 = createHash("sha256").update(shelf).digest("hex");
PUBLISHED.set(address, shelf);
PUBLISHED.set(epoch, JSON.stringify(pins));

/** A page for the appointment with a question from each of the two cards. */
async function atSheet() {
  const { visit } = await openVisit(),
    heard = [];
  for (const id of ["knee-kneel", "knee-night"]) visit.add(id);
  await visit.showCards(["E07", "E11"]);
  visit.draftSheet();
  assert.deepEqual(asked(visit), ["E07", "E11"]);
  visit.on("change", ({ what }) => heard.push(what));
  return { visit, heard };
}
const asked = ({ sheet: { questions } }) =>
  questions.filter(({ kind }) => kind === "evidence").map(({ source }) => source);
const everywhere = ({ sheet: { questions, more } }) => [...questions, ...more].map(({ source }) => source);

test("a study that stands changes nothing on the page", async () => {
  const { visit, heard } = await atSheet(),
    before = visit.sheet;
  visit.learnOf([
    [study(7), STANDS],
    [study(70), STANDS],
  ]);
  assert.deepEqual(visit.saidOf(study(7)), STANDS);
  assert.equal(visit.saidOf(study(11)), undefined);
  assert.deepEqual([visit.sheet, visit.takenOff], [before, []]);
  assert.deepEqual(
    heard,
    ["studies", "sheet"],
    "whoever shows it hears first what is known, and then that the page is laid out",
  );
});

test("a withdrawn study takes its question off, whether the card tells of it or only names it as well", async () => {
  for (const number of [7, 70]) {
    const { visit } = await atSheet();
    visit.addToSheet("E07"); // even if the visitor has put it there by hand
    visit.learnOf([[study(number), WITHDRAWN]]);
    assert.deepEqual(asked(visit), ["E11"]);
    assert.ok(!everywhere(visit).includes("E07"), "it doesn't wait below the page either");
    assert.deepEqual(
      visit.takenOff.map(({ ref }) => ref),
      ["E07"],
    );
    assert.deepEqual(
      visit.cards.map((card) => [card.ref, visit.isWithdrawn(card)]),
      [
        ["E07", true],
        ["E11", false],
      ],
      "the card itself is still here, and has to say so",
    );
    assert.deepEqual(
      visit.withdrawnBehind(visit.cards).map(({ url }) => url),
      [study(number)],
      "only that one is named",
    );
  }
});

test("without the goal that it was for, nobody misses the question", async () => {
  const { visit } = await atSheet();
  visit.learnOf([[study(7), WITHDRAWN]]);
  visit.drop(visit.goals.find(({ question }) => question === "knee-kneel").id);
  assert.deepEqual(visit.takenOff, []);
});

test("after a reload the page still knows it, also while the desk with the cards can't be reached", async () => {
  const { visit } = await atSheet();
  visit.learnOf([
    [study(7), WITHDRAWN],
    [study(11), STANDS],
  ]);
  const kept = JSON.parse(JSON.stringify(visit.snapshot()));
  const { visit: later } = await openVisit();
  await later.restore(kept);
  later.draftSheet();
  assert.deepEqual([asked(later), later.takenOff.map(({ ref }) => ref)], [["E11"], ["E07"]]);
  assert.deepEqual(JSON.parse(JSON.stringify(later.snapshot())).studies, kept.studies);
  const { visit: first } = await openVisit();
  await first.restore({ ...kept, studies: undefined });
  assert.equal(first.saidOf(study(7)), undefined, "a visit from before this page could ask has nothing");
});
