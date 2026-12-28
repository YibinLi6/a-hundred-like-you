// Makes this page from docs/FOR-HOSPITALS.md, so the document and the page can't say different things.

import { cp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fill, html } from "../../../desk/js/page/build/html.mjs";
import { tablePart } from "../../../evidence/js/page/build/notes.mjs";
import { bound } from "../../../recovery/js/page/build/words.mjs";

const doc = (name) => new URL(`../../../../docs/${name}`, import.meta.url);

/** The parts of the document in their order, by the names of their places in index.html. */
const PLACES = ["notDone", "gain", "nhs", "steps", "leaves", "questions", "ask", "abroad"];
/** Where some of its links lead from here. The review comes along as plain text, which every browser shows. */
const LINKS = { "KIT-REVIEW.md": "kit-review.txt", "https://a-hundred.like-you.workers.dev/kit/": "../" };
/** What it is written with, inside a line: a link, bold words, and a star that is meant as one. */
const INSIDE = /\[(?<words>[^\]]+)\]\((?<address>[^\s)]+)\)|\*\*(?<bold>[^*]+)\*\*|\\(?<star>\*)/g;
/** "Article 35" and the like stay on one line. */
const NUMBERED = /\b(Article|recital|ISB) (?=\d)/g;
/** So do "made-up" and the like. */
const HYPHENED = /(\S+-\S+)/;
/** Signs of anything else would reach people as they are, so they stop the build. */
const UNKNOWN = /^([+>] |\d+\. |#)|<[a-z/]|\]\(|\*|`/i;

/**
 * :param out: the folder of this page in the built site
 * :param address: where people find it, for those who read it on paper
 */
export default async function buildForHospitals({ out, address }) {
  const [title, ...blocks] = (await readFile(doc("FOR-HOSPITALS.md"), "utf8")).trim().split(/(?:\r?\n){2,}/);
  const [about, ...parts] = groups(blocks, "## ");
  if (parts.length !== PLACES.length)
    throw new Error(
      `docs/FOR-HOSPITALS.md has ${parts.length} parts, and the page has places for ${PLACES.length}. Change PLACES in sites/main/kit/for-hospitals/build.mjs and its index.html, too.`,
    );
  await writeFile(
    path.join(out, "index.html"),
    fill(await readFile(new URL("index.html", import.meta.url), "utf8"), {
      title: title.replace("# ", ""),
      address,
      about: about.map(blockPart),
      ...Object.fromEntries(parts.map((part, i) => [PLACES[i], sectionPart(part)])),
    }),
  );
  await cp(doc("KIT-REVIEW.md"), path.join(out, LINKS["KIT-REVIEW.md"]));
}

const tied = (text) =>
  bound(text)
    .replace(NUMBERED, "$1\u00a0")
    .split(HYPHENED)
    .map((piece, i) => (i % 2 === 1 ? html`<span class="whole">${piece}</span>` : piece));

/** Every heading opens a group. What comes before the first one is a group, too. */
function groups(blocks, heading) {
  const found = [[]];
  for (const block of blocks) block.startsWith(heading) ? found.push([block]) : found.at(-1).push(block);
  return found;
}

function sectionPart([heading, ...blocks]) {
  const [first, ...parts] = groups(blocks, "### ");
  return html`<h2>${heading.replace("## ", "")}</h2>
    ${first.map(blockPart)}
    ${parts.map(
      ([name, ...rest]) =>
        html`<div class="part">
          <h3>${name.replace("### ", "")}</h3>
          ${rest.map(blockPart)}
        </div> `,
    )}`;
}

function blockPart(block) {
  if (block.startsWith("|")) return tablePart(block, line);
  if (block.startsWith("- "))
    return html`<ul>
      ${block.split(/\r?\n(?=- )/).map((item) => html`<li>${line(item.slice(2))}</li>`)}
    </ul>`;
  return html`<p>${line(block)}</p>`;
}

function line(written) {
  const text = written.replace(/\r?\n */g, " "),
    left = text.replace(INSIDE, "").match(UNKNOWN);
  if (left) throw new Error(`The page for hospitals can't show "${left[0]}" in: ${text.slice(0, 80)}`);
  const pieces = [];
  let from = 0;
  for (const {
    0: all,
    index,
    groups: { words, address, bold, star },
  } of text.matchAll(INSIDE)) {
    pieces.push(
      tied(text.slice(from, index)),
      star ?? (words ? html`<a href="${LINKS[address] ?? address}">${tied(words)}</a>` : html`<b>${tied(bold)}</b>`),
    );
    from = index + all.length;
  }
  return [...pieces, tied(text.slice(from))];
}
