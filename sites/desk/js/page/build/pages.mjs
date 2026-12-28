// Puts the pages of a region in place: one for the region at its address, and one for each desk in
// the desk's folder, with usual.json next to it. No desk signs that file, so the region's list names
// its hash. The templates and these modules are not part of the site.

import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { FEWEST_PEOPLE, ofHundred } from "../../../../../kit/lib/answer.js";
import { jsonText, sha256, toBytes } from "../../../../../kit/lib/bytes.js";
import { numbersIn } from "./cloth.mjs";
import { deskPage } from "./desk.mjs";
import { hospitalsFile } from "./hospitals.mjs";
import { fill } from "./html.mjs";
import { countOperated } from "./operated.mjs";
import { sayNotCompared } from "./question.mjs";
import { regionPage } from "./region.mjs";
import { countUsual, usualFile } from "./usual.mjs";

/** The question whose hidden tables are on show. */
const SHOWN = "knee-kneel";

const template = (name) => readFile(new URL(`../../../${name}`, import.meta.url), "utf8");
const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

/** Takes what tools/build.mjs hands to a region's build. */
export async function writePages({ out, root, origins, region, catalogue, facts, desks: all }) {
  const { main, source } = origins;
  const { do_not_compare: notCompared, maybe_lower_because_of_the_form: otherForms } = await readJson(
    path.join(root, "research", "results", "hospital_limits.json"),
  );
  const beside = await countUsual(catalogue, Object.keys(notCompared)),
    operated = await countOperated(root);
  const desks = await Promise.all(
    region.desks.map(async (desk) => {
      const from = path.join(region.data, desk.folder);
      const { epoch, figures } = await readJson(path.join(from, "own.json"));
      const { statement } = await readJson(path.join(from, "desk.json"));
      const counted = { ...beside.desks.get(desk.code), operated: operated.get(desk.code) };
      checkSame(desk, figures, counted.answers);
      if (!(counted.operated >= counted.people))
        throw new Error(
          `${desk.code} has ${counted.people} people in the records, but ${counted.operated} operations in research/data/participation-*.csv.`,
        );
      const usual = usualFile({
        epoch,
        figures,
        answers: counted.answers,
        formMatters: otherForms.hospitals.includes(desk.code) ? otherForms.questions : [],
        notCompared: notCompared[desk.code] && sayNotCompared(notCompared[desk.code]),
      });
      return {
        ...desk,
        ...counted,
        figures,
        usual,
        statement,
        table: numbersIn(await readFile(path.join(from, "tables", `${SHOWN}.bin`))),
      };
    }),
  );

  const page = await template("index.html"),
    pinned = new Map();
  await Promise.all(
    desks.map(async (desk) => {
      const usual = jsonText(desk.usual);
      pinned.set(desk.code, await sha256(toBytes(usual)));
      await writeFile(path.join(out, desk.folder, "usual.json"), usual);
      await writeFile(
        path.join(out, desk.folder, "index.html"),
        fill(page, deskPage({ desk, region, catalogue, facts, all: beside.all, main, source })),
      );
    }),
  );
  const list = await readJson(path.join(region.data, "region.json"));
  list.desks = list.desks.map((entry) => ({ ...entry, extra: { "usual.json": pinned.get(entry.code) } }));
  await writeFile(path.join(out, "region.json"), jsonText(list));
  await writeFile(path.join(out, "hospitals.json"), jsonText(hospitalsFile(all, origins.desks)));

  const question = catalogue.questions.find(({ id }) => id === SHOWN);
  await writeFile(
    path.join(out, "index.html"),
    fill(
      await template("region.html"),
      regionPage({ region: { ...region, desks }, question, catalogue, facts, all, main }),
    ),
  );
  await rm(path.join(out, "region.html"));
  await rm(path.join(out, "js", "page", "build"), { recursive: true });
}

/**
 * A figure and what we say is usual must come from the same records. And where a figure is missing, the page
 * says that fewer than 30 people answered. So a desk that holds one back for another reason gets no page.
 *
 * Nor does one that blurs its figures. The parts in this folder can show them, but these pages also have numbers
 * that are counted from the records one by one. Those would undo what the hospital hides.
 */
export function checkSame({ code }, figures, answers) {
  if (Object.values(figures).some(({ giveOrTake }) => giveOrTake)) {
    throw new Error(
      `The desk ${code} blurs its figures, but its page would also show exact numbers from its records: how many people they hold, and what is usual for them. Take these out of the page first.`,
    );
  }
  const inWords = (of100) => (of100 === undefined ? "no figure" : `${of100} of 100`);
  for (const id of new Set([...Object.keys(answers), ...Object.keys(figures)])) {
    const { people = 0, can } = answers[id] ?? {},
      counted = people < FEWEST_PEOPLE ? undefined : ofHundred(can / people),
      given = figures[id]?.of100;
    if (given !== counted)
      throw new Error(
        `The desk ${code} gives ${inWords(given)} for "${id}", but the records in data/raw/ say ${inWords(counted)}. Build the desks again: delete dist/desks/, then run "npm run build".`,
      );
  }
}
