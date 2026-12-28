// Writes the page of our source notes from a SOURCES.md: for every card, what we read, and where in
// it each statement stands. The evidence desk and the recovery desk each have one.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fill, html } from "../../../../desk/js/page/build/html.mjs";
import { bound } from "../../../../recovery/js/page/build/words.mjs";

/** What our notes are written with, inside a line: a link, bold words, the number of another card. */
const INSIDE = /\[(?<words>[^\]]+)\]\((?<address>https:\/\/[^\s)]+)\)|\*\*(?<bold>[^*]+)\*\*|\b(?<card>[EH]\d\d)\b/g;
/** Signs of anything else would reach people as they are, so they stop the build. */
const UNKNOWN = /^([-*+>] |\d+\. |```|###|<)|\]\(|\*\*|`/;

/** The desks that have cards. */
const DESKS = ["evidence", "recovery"];
const fileOf = (desk, name) => new URL(`../../../../${desk}/${name}`, import.meta.url);
const refsOf = async (desk) =>
  new Set(JSON.parse(await readFile(fileOf(desk, "cards.json"), "utf8")).map(({ ref }) => ref));

/**
 * :param desk: whose notes, "evidence" or "recovery"
 * :param origins: the addresses of our sites, because the notes of one desk name cards of the other
 */
export async function writeNotes({ out, desk, origins, ground, ink }) {
  const [title, ...blocks] = (await readFile(fileOf(desk, "SOURCES.md"), "utf8")).trim().split(/(?:\r?\n){2,}/);
  const parts = [[]];
  for (const block of blocks) block.startsWith("## ") ? parts.push([block]) : parts.at(-1).push(block);
  const [about, ...sections] = parts;
  const places = await placesFor({
    desk,
    origins,
    refs: new Set(sections.map(([heading]) => refOf(heading)).filter(Boolean)),
  });
  // What is said about the `fields` of cards.json is for people who read the files.
  const forReaders = about.filter((block) => !block.includes("`"));
  await writeFile(
    path.join(out, "sources.html"),
    fill(await readFile(new URL("notes.html", import.meta.url), "utf8"), {
      title: title.replace("# ", ""),
      ground,
      ink,
      desk: `The ${desk} desk of A Hundred Like You`,
      about: forReaders.map((block) => blockPart(block, places)),
      notes: sections.map((section) => sectionPart(section, places)),
    }),
  );
}

const refOf = (heading) => heading.match(/^## ([EH]\d\d)\b/)?.[1];

/** Where the number of a card leads: to the notes about it on this page, or to the card at the other desk. */
async function placesFor({ desk, origins, refs }) {
  const alone = [...refs.symmetricDifference(await refsOf(desk))];
  if (alone.length > 0)
    throw new Error(`The cards and the notes of the ${desk} desk don't fit together: ${alone.join(", ")}.`);
  const places = new Map([...refs].map((ref) => [ref, `#${ref}`]));
  for (const other of DESKS.filter((one) => one !== desk)) {
    for (const ref of await refsOf(other)) places.set(ref, `${origins[other]}/#${ref}`);
  }
  return places;
}

function sectionPart([heading, ...blocks], places) {
  const ref = refOf(heading);
  return html`<section${ref && html` id="${ref}"`}>
    <h2 class="t-sub">${bound(heading.replace("## ", ""))}</h2>
    ${ref && html`<p><a href="./#${ref}">Back to the card</a></p>`}
    ${blocks.map((block) => blockPart(block, places))}
  </section>
  `;
}

const blockPart = (block, places) =>
  block.startsWith("|")
    ? tablePart(block, (cell) => line(cell, places))
    : html`<p>${line(block.replace(/\r?\n/g, " "), places)}</p>`;

/**
 * A phone shows the cells of a row below each other. The table keeps its roles there, and where a
 * row has more than two cells, each says what its column is called.
 *
 * :param block: the table as our notes have it, a line for each row
 * :param line: makes HTML of what is written in a cell
 */
export function tablePart(block, line) {
  const [head, , ...rows] = block.split(/\r?\n/);
  const cells = (row) =>
    row
      .slice(1, -1)
      .split("|")
      .map((cell) => cell.trim());
  const [, ...names] = cells(head);
  return html`<table role="table">
    <thead role="rowgroup">
      <tr role="row">
        ${cells(head).map((name) => html`<th role="columnheader" scope="col">${name}</th>`)}
      </tr>
    </thead>
    <tbody role="rowgroup">
      ${rows.map(cells).map(
        ([first, ...others]) =>
          html`<tr role="row">
            <th role="rowheader" scope="row">${line(first)}</th>
            ${others.map((cell, i) => html`<td role="cell" ${names.length > 1 && html` data-name="${names[i]}"`}>${line(cell)}</td>`)}
          </tr>`,
      )}
    </tbody>
  </table>`;
}

function line(text, places) {
  const left = text.replace(INSIDE, "").match(UNKNOWN);
  if (left) throw new Error(`The page of notes can't show "${left[0]}" in: ${text.slice(0, 80)}`);
  const pieces = [];
  let from = 0;
  for (const {
    0: all,
    index,
    groups: { words, address, bold, card },
  } of text.matchAll(INSIDE)) {
    if (card && !places.has(card))
      throw new Error(`The notes name ${card}, and there is no such card: ${text.slice(0, 80)}`);
    pieces.push(
      bound(text.slice(from, index)),
      words
        ? html`<a href="${address}">${bound(words)}</a>`
        : bold
          ? html`<b>${bound(bold)}</b>`
          : html`<a href="${places.get(card)}">${card}</a>`,
    );
    from = index + all.length;
  }
  return [...pieces, bound(text.slice(from))];
}
