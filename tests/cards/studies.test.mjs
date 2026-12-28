// The numbers of the studies behind the cards, their DOIs. A register of withdrawn studies is asked with them, so one
// that belongs to another study would clear the wrong one.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, read } from "../agents/helpers/source.mjs";
import { shelves, sourcesOf } from "./shelf.mjs";

const { isStudy, studiesBehind } = await load("shared/agents/studies.js");
const numbers = Object.fromEntries(shelves.map(({ desk }) => [desk, JSON.parse(read(`sites/${desk}/studies.json`))]));

test("every study that a card links to has its number there, and nothing else has", () => {
  for (const { desk, cards } of shelves) {
    const links = new Set(
      cards
        .flatMap(sourcesOf)
        .filter(isStudy)
        .map(({ url }) => url),
    );
    assert.deepEqual(Object.keys(numbers[desk]).sort(), [...links].sort(), desk);
  }
});

test("a link to PubMed or PMC that doesn't count as a study is a search", () => {
  for (const { cards } of shelves)
    for (const card of cards)
      for (const source of sourcesOf(card)) {
        if (!isStudy(source) && /pubmed|pmc\.ncbi/.test(source.url))
          assert.match(source.url, /^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/\?term=/, card.ref);
      }
});

test("a number looks like one, and each study has its own", () => {
  const all = new Map();
  for (const { desk } of shelves)
    for (const [url, doi] of Object.entries(numbers[desk])) {
      assert.match(doi, /^10\.\d{4,9}\/[^\s"<>]+$/, url);
      all.set(doi.toLowerCase(), [...new Set([...(all.get(doi.toLowerCase()) ?? []), url])]);
    }
  for (const [doi, links] of all) assert.equal(links.length, 1, `${doi} belongs to ${links.join(" and ")}`);
});

test("the studies behind some cards come once each, and those that the cards tell of come first", () => {
  const at = (number) => `https://pubmed.ncbi.nlm.nih.gov/${number}/`,
    study = (number, more) => ({ url: at(number), source: `Study ${number}`, year: 2000 + number, ...more });
  const cards = [
    { desk: "evidence", ...study(1), also: [study(3), { url: "https://www.nhs.uk/knee/", source: "NHS" }] },
    { desk: "evidence", ...study(2), also: [study(1)] },
    { desk: "recovery", url: "https://www.nhs.uk/hip/", source: "NHS", also: [study(4)] },
    { desk: "evidence", url: "https://pubmed.ncbi.nlm.nih.gov/?term=knee", source: "Our own search" },
  ];
  assert.deepEqual(
    studiesBehind(cards),
    [
      [1, "evidence"],
      [2, "evidence"],
      [3, "evidence"],
      [4, "recovery"],
    ].map(([number, desk]) => study(number, { desk })),
  );
  assert.deepEqual(studiesBehind([]), []);
});
