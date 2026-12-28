// Writes the page of the recovery desk: the line of weeks, the advice for each stage in the order it
// happens, and the signs that need a call. All of it is in the page before any script runs. Each language
// has a page of its own.

import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { sentencesOf } from "../../../../../shared/agents/caption.js";
import { list, t } from "../../../../../shared/ui/translate.js";
import { aiButton, guidePart } from "../../../../desk/js/page/build/ai.mjs";
import { fill, html } from "../../../../desk/js/page/build/html.mjs";
import { copySame } from "../../../../desk/js/page/build/same.mjs";
import { cardIn, writeEach } from "../../../../evidence/js/page/build/languages.mjs";
import { writeNotes } from "../../../../evidence/js/page/build/notes.mjs";
import { othersPart } from "../../../../evidence/js/page/build/others.mjs";
import { callPart, cardPart, pictureOf, signsPart } from "./cards.mjs";
import { drawFigures, peopleFile } from "./figures.mjs";
import { bound, dayOf } from "./words.mjs";

/**
 * The stages in their order, by the word the cards have in `when`, and how the person walks by then.
 * She keeps the stick until week 6, because that is what the advice says.
 */
const STAGES = [
  { when: "before", name: t`Before`, note: t`Get the house ready, freeze some meals`, pose: "stick" },
  { when: "first days", name: t`First days`, note: t`On your feet, with help`, pose: "walkFrame" },
  { when: "weeks 1 to 2", name: t`Weeks 1 to 2`, note: t`The wound, washing, sleeping`, pose: "limp" },
  { when: "weeks 2 to 6", name: t`Weeks 2 to 6`, note: t`Walking further, with a stick`, pose: "walkStick" },
  { when: "weeks 6 to 12", name: t`Weeks 6 to 12`, note: t`Driving, going back to work`, pose: "walk" },
  { when: "later", name: t`Later`, note: t`It can take several months`, pose: "walkDog" },
];
const idOf = ({ when }) => when.replaceAll(" ", "-");
/** How long a name is, in letters of the usual width. A Chinese sign is as wide as two. */
const lengthOf = (name) => String(name).replace(/\p{Script=Han}/gu, "$&$&").length;

export async function writePage({ out, origins, facts }) {
  const at = (name) => new URL(`../../../${name}`, import.meta.url);
  const all = JSON.parse(await readFile(at("cards.json"), "utf8"));
  const urgent = all.filter(({ when }) => when === "urgent"),
    cards = all.filter(({ when }) => when !== "urgent");
  const lost = cards.find(({ when }) => !STAGES.some((stage) => stage.when === when));
  if (lost) throw new Error(`Card ${lost.ref} is for "${lost.when}", and the line of weeks has no such place.`);
  const { sheet, onLine, onCard } = drawFigures([...STAGES.map(({ pose }) => pose), ...cards.map(pictureOf)]);

  const template = await readFile(at("index.html"), "utf8");
  await copySame(out);
  await writeEach({ out, desk: "recovery" }, (own) =>
    fill(template, {
      ...own,
      main: origins.main,
      ai: aiButton(Boolean(origins.relay)),
      desks: facts.desks.text,
      figures: sheet,
      call: callPart(urgent),
      weeks: STAGES.map(
        (stage) =>
          html`<li>
            <a href="#${idOf(stage)}"
              >${onLine(stage.pose)}<b class="t-label">${bound(stage.name)}</b><span>${stage.note}</span></a
            >
          </li>`,
      ),
      stages: STAGES.map(
        (stage, step) =>
          html`<section
            class="stage"
            id="${idOf(stage)}"
            aria-labelledby="${idOf(stage)}-title"
            style="--step:${step};--long:${lengthOf(stage.name)}"
          >
            <div class="line">${onLine(stage.pose)}</div>
            <h2 class="t-title" id="${idOf(stage)}-title" tabindex="-1">${bound(stage.name)}</h2>
            ${cards.filter(({ when }) => when === stage.when).map((card) => cardIn(card, (how) => cardPart(card, onCard(pictureOf(card)), { open: card === cards[0], ...how })))}
          </section> `,
      ),
      signs: urgent.map((card) => cardIn(card, (how) => signsPart(card, how))),
      ...whose(all),
      others: othersPart({
        main: origins.main,
        address: `${origins.recovery}/recovery`,
        ...example(cards.find(({ ref }) => ref === "H12")),
      }),
      guide: guidePart(t`Ask the recovery desk`),
    }),
  );
  await writeNotes({ out, desk: "recovery", origins, ground: "#1A5595", ink: "#FFF6E0" });
  await writeFile(path.join(out, "people.svg"), peopleFile({ count: 23, width: 1312, height: 150 }));
  await rm(path.join(out, "js", "page", "build"), { recursive: true });
}

/** A question of another website and what it gets, as bridge/bridge-actions.js says it: only the sentence that it is about. */
const example = ({ ref, limits, source, also }) => ({
  ref,
  asks: "When may I have a bath after a new hip?",
  answer: `${sentencesOf(limits).find((sentence) => sentence.includes(" bath "))} Source: ${source}, and ${also.length} others`,
});

/**
 * Whose advice it is, in one sentence, and when we read it. Fourteen names in a row were a whole window on a
 * phone, and nobody knows who "Kangas and others" are. They stand on the cards that use them.
 */
function whose(cards) {
  const times = new Map();
  for (const { source, also = [] } of cards) {
    for (const [name] of [source, ...also.map((one) => one.source)].map((text) => text.split(",")))
      times.set(name, (times.get(name) ?? 0) + 1);
  }
  const names = [...times].sort(([, a], [, b]) => b - a).map(([name]) => name);
  const hospitals = names.filter((name) => /\b(?:Hospitals?|Trust)\b/.test(name)),
    studies = names.filter((name) => name.endsWith(" and others"));
  const others = names
    .filter((name) => !hospitals.includes(name) && !studies.includes(name))
    .map((name) => name.replace(/ guideline .+/, ""));
  return {
    whose: bound(
      t`We read what the ${list([...others, t`${hospitals.length} hospitals`])} say, and ${studies.length} studies.`,
    ),
    checked: dayOf(cards.map(({ checked }) => checked).sort()[0]),
  };
}
