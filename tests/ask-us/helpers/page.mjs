// What docs/ASK-US.md gives other websites to copy. The tests take it from there, so what we recommend is what we test.

import { readFile } from "node:fs/promises";
import { inRoot } from "../../../tools/files.mjs";

export const page = (await readFile(inRoot("docs", "ASK-US.md"), "utf8")).replaceAll("\r\n", "\n");
/** The page up to the end of the three steps, and from our other desks on. */
export const steps = page.slice(0, page.indexOf("## What comes back"));
export const others = page.slice(page.indexOf("## Our other desks"));

/** The blocks to copy: [{ kind, text }]. */
export const blocksIn = (text) => [...text.matchAll(/^```(\w+)\n([\s\S]*?)\n```$/gm)].map(([, kind, block]) => ({ kind, text: block }));

const textsIn = (text) => blocksIn(text).filter(({ kind }) => kind !== "sh").map((block) => block.text);
/** What every site copies, and then what only the garden club has: its tools, and its own last line. */
export const [peers, labels, clubsTools, asking, noReply, note, clubsLine] = textsIn(steps);
const [names, ...lines] = textsIn(others);
/** For a site that asks our other desks, too: the names of all four, and everything that its assistant is told about them. */
export const allLabels = names, aboutTheOthers = lines.join("\n");
