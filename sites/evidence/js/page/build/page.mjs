// Writes the page of the evidence desk. All cards are in it before any script runs, and the choices of a
// joint and of a goal work without one too: they are radio buttons, and the style sheet hides the cards that
// are about something else.

import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { aiButton } from "../../../../desk/js/page/build/ai.mjs";
import { fill, html } from "../../../../desk/js/page/build/html.mjs";
import { copySame } from "../../../../desk/js/page/build/same.mjs";
import { bound, dayOf } from "../../../../recovery/js/page/build/words.mjs";
import { cardPart } from "./card.mjs";
import { writeNotes } from "./notes.mjs";
import { othersPart } from "./others.mjs";

/** The goals as people say them, and the questions of the catalogue behind each. */
const GOALS = [
  { id: "kneeling", name: "Kneeling", questions: ["kneel"] },
  { id: "pain", name: "Pain", questions: ["pain", "sudden"] },
  { id: "sleeping", name: "Sleeping", questions: ["night"] },
  { id: "walking", name: "Walking", questions: ["walk", "limp", "giveway"] },
  { id: "stairs", name: "Stairs", questions: ["stairs"] },
  { id: "chairs", name: "Standing up", questions: ["stand"] },
  { id: "dressing", name: "Washing, dressing", questions: ["wash", "socks"] },
  { id: "shopping", name: "Shopping", questions: ["shop"] },
  { id: "travel", name: "Car and bus", questions: ["transport"] },
  { id: "work", name: "Work", questions: ["work"] },
  { id: "deciding", name: "Making up my mind", questions: ["better", "result", "again"] },
];

const JOINTS = [{ id: "for-knee", name: "A new knee" }, { id: "for-hip", name: "A new hip" }];

/** Choices as radio buttons. The one that hides nothing is ticked before anybody chooses. */
const choices = (group, all) => all.map(({ id, name, more, ticked }) => html`<label${more}><input type="radio" name="${group}" id="${id}"${ticked && html` checked`}><span>${name}</span></label>`);

/** The goals a card is about. A goal that no choice leads to is a mistake in GOALS. */
function goalsOf(card) {
  const questions = card.goals.map((goal) => goal.replace(/^(knee|hip)-/, ""));
  const lost = questions.find((question) => !GOALS.some((goal) => goal.questions.includes(question)));
  if (lost) throw new Error(`Card ${card.ref} is about "${lost}", and no choice on the page leads there.`);
  return GOALS.filter((goal) => goal.questions.some((question) => questions.includes(question))).map(({ id }) => id);
}

export async function writePage({ out, origins, facts }) {
  const at = (name) => new URL(`../../../${name}`, import.meta.url);
  const cards = JSON.parse(await readFile(at("cards.json"), "utf8"));
  const found = { id: "found", name: "Your question", more: html` hidden` };
  const page = fill(await readFile(at("index.html"), "utf8"), {
    main: origins.main,
    ai: aiButton(Boolean(origins.relay)),
    desks: facts.desks.text,
    joints: choices("joint", [...JOINTS, { id: "both", name: "Both", ticked: true }]),
    goals: choices("goal", [{ id: "all", name: "Everything", ticked: true }, ...GOALS, found]),
    filters: [...JOINTS, ...GOALS, found].map(({ id }) => html`:has(#${id}:checked) .card:not(.${id}){display:none}`),
    cards: cards.map((card, i) => cardPart(card, [...card.joints.map((joint) => `for-${joint}`), ...goalsOf(card)], { open: i === 0 })),
    choosing: choosing(cards).map((line) => html`<li>${line}</li>`),
    others: othersPart({ main: origins.main, address: `${origins.evidence}/evidence`, ...example(cards.find(({ ref }) => ref === "E06")) }),
  });
  await writeFile(path.join(out, "index.html"), page);
  await writeNotes({ out, desk: "evidence", origins, ground: "#FA7F46", ink: "#14121F" });
  await copySame(out);
  await rm(path.join(out, "js", "page", "build"), { recursive: true });
}

/** A question of another website and what it gets, as bridge/bridge-actions.js says it. */
const example = ({ ref, says, appliesTo, source }) => ({ ref, asks: "Do walking lessons help after a new knee?", answer: `${says} Who it is about: ${appliesTo} Source: ${source}` });

function choosing(cards) {
  const studies = cards.filter(({ basis }) => ["full text", "abstract"].includes(basis));
  const whole = studies.filter(({ basis }) => basis === "full text").length;
  const [day, ...others] = new Set(cards.map(({ checked }) => checked));
  if (others.length > 0) throw new Error("The cards were checked on different days. The page says one day for all of them.");
  return [
    "We look for proper tests first. In a proper test, chance decides who gets the help and who doesn't. Where we found none, the card says so.",
    "Whom it was tried on and what it doesn't show are part of every card. They always stay with it.",
    html`Of the ${studies.length} studies that lead a card we read ${whole} in full. Of the other ${studies.length - whole}, only the summary is free to read. The words on the cards are ours. <a href="sources">Our notes</a> say where in the source each statement stands.`,
    html`Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" rel="noreferrer">Open Government Licence v3.0</a>.`,
    bound("A trial with fewer than 150 people is called small here. A difference is called clear only if chance alone would hardly make one like it."),
    `We searched on ${dayOf(day)}. A search can miss something. So we say that we found no test, and not that there is none.`,
  ];
}
