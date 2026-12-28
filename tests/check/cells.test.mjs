// The squares of a table: each number has one place in the picture, and a sentence that can be read
// aloud. This holds for every question of the catalogue, not only for the one we show first.

import assert from "node:assert/strict";
import { test } from "node:test";
import { openPage, sites, skip } from "./helpers/page.mjs";

const world = sites();

/** Everything about the squares of all questions, once for a wide screen and once for a phone. */
const everySquare = (page) =>
  page.evaluate(async () => {
    const [{ Published }, { Cells }] = await Promise.all(
      ["published", "cells"].map((name) => import(`/check/js/${name}.js`)),
    );
    const published = await Published.open();
    return published.catalogue.questions.flatMap(({ id, kind }) =>
      [1, 2].map((decks) => {
        const cells = new Cells(published.catalogue, published.question(id), decks);
        const all = Array.from({ length: cells.layout.size }, (_, cell) => cell);
        return {
          id,
          kind,
          decks,
          rows: cells.rows,
          columns: cells.columns,
          blocks: cells.blocks.length,
          heads: cells.heads,
          places: all.map((cell) => cells.place(cell)),
          back: all.map((cell) => {
            const { column, row } = cells.place(cell);
            return cells.at(column, row);
          }),
          outside: [cells.at(-1, 0), cells.at(cells.columns, 0), cells.at(0, cells.rows)],
          alike: all.map((cell) => cells.alike(cell).map((other) => cells.place(other))),
          said: all.map((cell) => [0, 1, 2, 1234].map((people) => cells.tell(cell, people))),
        };
      }),
    );
  });

test("every number has a place of its own, next to the people who started out alike", { skip }, async (t) => {
  const page = await openPage(t, world.site);
  for (const { id, decks, rows, columns, places, back, outside, alike } of await everySquare(page)) {
    const about = `${id}, ${decks}`;
    assert.equal(new Set(places.map(({ column, row }) => `${column} ${row}`)).size, places.length, about);
    assert.ok(
      places.every(({ column, row }) => column >= 0 && column < columns && row >= 0 && row < rows),
      about,
    );
    assert.deepEqual(
      back,
      places.map((_, cell) => cell),
      about,
    );
    assert.deepEqual(outside, [undefined, undefined, undefined], about);
    for (const row of alike)
      assert.ok(
        row.every((place, i) => place.row === row[0].row && place.column === row[0].column + i),
        `${about}: one row, side by side`,
      );
  }
});

test("every square can be said as a sentence", { skip }, async (t) => {
  const page = await openPage(t, world.site);
  const strange = [];
  for (const { id, decks, said, heads } of await everySquare(page)) {
    if (decks === 2) continue; // the words are the same
    for (const { text } of heads) if (!/^[\p{Lu}\d][^_{}]+$/u.test(text)) strange.push(`${id}: the heading "${text}"`);
    for (const versions of said) {
      const [none, one, two, many] = versions.map(({ who, story }) => `${who} ${story}`);
      const right =
        /^No (?:people|women|men)\b/.test(none) &&
        /^1 (?:person|woman|man)\b/.test(one) &&
        /^2 (?:people|women|men)\b/.test(two) &&
        /^1,234 (?:people|women|men)\b/.test(many);
      const whole = [none, one, two, many].every(
        (sentence) =>
          / who .+\.$/.test(sentence) &&
          !/undefined|null|NaN|\[object|\?|  | ,|\.\.|\bwho who\b/.test(sentence) &&
          sentence.length < 400,
      );
      if (!right || !whole || / (?:who|and) were /.test(one)) strange.push(`${id}: ${one} / ${two}`);
    }
  }
  assert.deepEqual(strange, []);
});
