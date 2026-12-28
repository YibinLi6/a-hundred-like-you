// The two shelves of cards and the notes about their sources, as the checks in this folder read them.

import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

// A section of the notes begins with "## E07 Title" and ends at the next heading of that size.
function sectionsOf(notes) {
  return notes
    .split(/^## /m)
    .slice(1)
    .flatMap((section) => {
      const [heading, ...lines] = section.split("\n");
      const [, ref, title] = /^([EH]\d{2}) (.+)$/.exec(heading.trim()) ?? [];
      return ref ? [{ ref, title, text: lines.join("\n") }] : [];
    });
}

function open(desk) {
  const notes = read(`sites/${desk}/SOURCES.md`).replace(/\r\n/g, "\n");
  return { desk, cards: JSON.parse(read(`sites/${desk}/cards.json`)), notes, sections: sectionsOf(notes) };
}

export const evidence = open("evidence");
export const recovery = open("recovery");
export const shelves = [evidence, recovery];
export const cards = shelves.flatMap((shelf) => shelf.cards);

export const catalogue = JSON.parse(read("shared/catalogue/catalogue.json"));

/** Everything on a card that a visitor can read, by field. */
export function wordsOn({ title, says, appliesTo, limits, ask, strength, signs = [] }) {
  const lines = signs.flatMap((group) => [group.call, ...group.if, group.why]);
  return Object.entries({ title, says, appliesTo, limits, ask, strength, signs: lines.join(". ") }).filter(
    ([, text]) => text,
  );
}

/** The sources of a card, the main one first. */
export const sourcesOf = (card) => [card, ...(card.also ?? [])];
