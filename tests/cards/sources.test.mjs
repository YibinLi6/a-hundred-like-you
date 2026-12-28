// The notes about the sources: every card has its section, with every link and every number of the
// card in it, so that anyone can check a card in two minutes.

import assert from "node:assert/strict";
import { test } from "node:test";
import { evidence, shelves, sourcesOf } from "./shelf.mjs";

const NAMED = {
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
};
const READ = {
  "full text": /\bfull texts?\b/i,
  abstract: /\bsummar(?:y|ies)\b/i,
  "official advice": /\b(?:NHS|NICE|GOV\.UK|Arthritis UK|Hospital|Trust)\b/,
  "our own search": /\bour own search\b/i,
};

const everyCard = shelves.flatMap(({ desk, cards, sections }) =>
  cards.map((card) => ({ desk, card, section: sections.find(({ ref }) => ref === card.ref) })),
);
const longDay = (day) =>
  new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const withoutLinks = (text) => text.replace(/\]\([^)\s]*\)/g, "]");
/** The rows of the tables, without their headings. */
const rowsOf = (text) =>
  text
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) =>
      line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim()),
    )
    .filter(([first]) => !/^-+$/.test(first) && first !== "On the card");
/** What the notes say about the sources: everything but the first column, which repeats the card. */
const aboutSources = (text) =>
  withoutLinks(
    [
      ...text.split("\n").filter((line) => !line.startsWith("|")),
      ...rowsOf(text).map((cells) => cells.slice(1).join(" ")),
    ].join("\n"),
  );

// "81 of 100" is the number 81. Numbers written as words count as well.
function numbersIn(text) {
  const plain = text.replace(/\b(?:out )?of 100\b/g, "").replace(/−/g, "-");
  const digits = [...plain.matchAll(/(?<![\w.])\d[\d,]*(?:\.\d+)?/g)].map(([number]) =>
    Number(number.replace(/,/g, "")),
  );
  const named = [...plain.matchAll(/\b[a-z]+\b/gi)].map(([word]) => NAMED[word.toLowerCase()]).filter(Boolean);
  return new Set([...digits, ...named]);
}

test("the notes have one section for each card, with the card's own title, in the same order", () => {
  for (const { desk, cards, sections } of shelves) {
    assert.deepEqual(
      sections.map(({ ref, title }) => `${ref} ${title}`),
      cards.map(({ ref, title }) => `${ref} ${title}`),
      desk,
    );
  }
});

test("every link of a card stands in its section, and says how much was read", () => {
  for (const { card, section } of everyCard)
    for (const { url, basis } of sourcesOf(card)) {
      assert.ok(section.text.includes(`(${url})`), `${card.ref}: ${url} is not in the notes`);
      assert.match(section.text, READ[basis], `${card.ref}: the notes don't say that we read "${basis}"`);
    }
});

test("the notes say on which day the cards were checked", () => {
  for (const { desk, cards, notes } of shelves)
    for (const day of new Set(cards.map(({ checked }) => checked))) {
      assert.ok(notes.includes(longDay(day)), `${desk}: ${longDay(day)}`);
    }
});

test("every number on a card stands in the notes, on the side of the source", () => {
  for (const { card, section } of everyCard) {
    const known = numbersIn(aboutSources(section.text));
    // How soon to call and whom is part of the words, not a finding.
    const signs = (card.signs ?? []).flatMap((group) => [...group.if, group.why]);
    const shown = [
      card.says,
      card.appliesTo,
      card.limits,
      card.strength ?? "",
      ...signs,
      `${card.people ?? ""} ${card.treated ?? ""}`,
    ]
      .join(" ")
      .replace(/\b(?:999|111)\b/g, "");
    const missing = [...numbersIn(shown)].filter((number) => number !== 0 && !known.has(number));
    assert.deepEqual(missing, [], `${card.ref}: numbers without a source in the notes`);
  }
});

test("a range in the official advice stands in the notes as the same range, for the same joint", () => {
  // Knees and hips have pages of their own, and "1 to 4 days" for the one can be wrong for the other.
  const RANGE = /\b(\d+ to \d+)\b(?:(?: \w+)? (?:with|after) a new (hip|knee))?/g;
  for (const { desk, card, section } of everyCard)
    if (desk === "recovery") {
      const notes = aboutSources(section.text);
      for (const [, range, joint] of `${card.says} ${card.limits}`.matchAll(RANGE)) {
        assert.match(
          notes,
          new RegExp(`\\b${range}\\b${joint ? `[\\w ]* for ${joint}s` : ""}`),
          `${card.ref}: "${range}"${joint ? ` for a new ${joint}` : ""}`,
        );
      }
    }
});

test("where a card speaks of a trial, the notes say that the groups were drawn by lot", () => {
  for (const {
    card: { ref, kind, strength = "" },
    section,
  } of everyCard) {
    if (kind === "randomised trial") assert.match(aboutSources(section.text), /\bby lot\b/, ref);
    else if (/\btrials?\b/.test(strength)) assert.match(aboutSources(section.text), /\btrials?\b/, ref);
  }
});

test("where authors have a stake in what they tested, or were paid by its makers, the card says so too", () => {
  for (const interest of [/\bha(?:s|ve) a stake\b/, /\bpaid by (?:firms|makers)\b/]) {
    assert.ok(
      everyCard.some(({ section }) => interest.test(section.text)),
      `${interest}`,
    );
    for (const { card, section } of everyCard)
      assert.equal(interest.test(card.limits), interest.test(section.text), card.ref);
  }
});

test("a study that a card calls older or newer than its main one is just that", () => {
  const NEWER = /\bnewer\b|\bhas since\b/i,
    OLDER = /\b(?:older|earlier)\b[^.]*\b(?:trials?|stud(?:y|ies)|reviews?)\b/i;
  for (const { ref, says, limits, year, also = [] } of evidence.cards) {
    if (NEWER.test(`${says} ${limits}`))
      assert.ok(
        also.some((study) => study.year > year),
        `${ref} speaks of something newer than ${year}`,
      );
    if (OLDER.test(`${says} ${limits}`))
      assert.ok(
        also.some((study) => study.year < year),
        `${ref} speaks of something older than ${year}`,
      );
  }
});

test("a half on a card is explained in the notes", () => {
  for (const { card, section } of everyCard)
    if (/\bhalf\b/i.test(card.says)) assert.match(aboutSources(section.text), /\b(?:half|middle)\b/i, card.ref);
});

test("every table row names a place, and every research card says what was left out", () => {
  for (const { desk, card, section } of everyCard) {
    const rows = rowsOf(section.text);
    assert.ok(rows.length >= 2, `${card.ref} has ${rows.length} rows`);
    for (const cells of rows)
      assert.ok(cells.length === 2 && cells.every((cell) => cell.length > 2), `${card.ref}: "${cells.join(" | ")}"`);
    if (desk === "evidence") assert.match(section.text, /^Left out: /m, card.ref);
  }
});

test("nothing private stands in the notes or on the cards", () => {
  for (const { desk, cards, notes } of shelves) {
    assert.doesNotMatch(
      notes + JSON.stringify(cards),
      /(?<![a-z])[a-z]:[\\/]|\/(?:home|Users)\/|AppData|scratchpad|localhost/i,
      desk,
    );
    assert.doesNotMatch(notes, /[—–!]|TODO/, `${desk}: the notes keep to the house style`);
  }
});
