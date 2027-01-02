// Every English sentence that the page can say, with the place where it stands. A language needs a line
// for each of them.

import { readdir } from "node:fs/promises";
import { groupOf } from "../../../shared/count/groups.js";
import { sayRegion } from "../../../shared/count/sentences.js";
import { WHY } from "../../../shared/guard/guard.js";
import { inEnglish, t } from "../../../shared/ui/translate.js";
import { sayNotCompared } from "../../../sites/desk/js/page/build/question.mjs";
import { REGIONS } from "../../../tools/regions.mjs";
import { NOTICES } from "../../../worker/src/notices.js";
import { load, read } from "../../agents/helpers/source.mjs";
import { parsed } from "./markup.mjs";
import { textsIn } from "./sentences.mjs";

const { QUESTIONS } = await load("shared/agents/asks-back.js");
const { askedOthers, inTwo } = await load("sites/main/js/page/wording.js");
const { sentencesIn } = await load("sites/main/js/page/markup.js");
const { PEOPLE, THEM } = await load("sites/main/js/page/whose.js");
const json = (path) => JSON.parse(read(path));
export const catalogue = json("shared/catalogue/catalogue.json");
export const cards = ["evidence", "recovery"].flatMap((site) => json(`sites/${site}/cards.json`));

/** A sentence as it stands in a file of sentences, and after it those in its gaps: ["About {1} people answered there."] */
export function keysOf(sentence) {
  const keys = [];
  sentence.say({
    code: "en-heard",
    region: "en-GB",
    sentences: new Proxy({}, { get: (_, english) => keys[keys.push(english) - 1] }),
  });
  return keys;
}

/** The sentences in the page's markup, wherever they stand in it. Without scripts nobody can choose a language. */
export const inMarkup = () =>
  parsed(read("sites/main/index.html"))
    .find("body")
    .childNodes.filter(({ localName }) => localName && !["script", "noscript"].includes(localName))
    .flatMap((part) => [...sentencesIn(part)]);

/** English sentence > where it stands. */
export async function everySentence() {
  const all = new Map();
  const add = (where, ...texts) => {
    for (const text of texts.flat()) if (text && !all.has(plain(text))) all.set(plain(text), where);
  };

  for (const folder of ["shared/ui", "shared/count", "sites/main/js", "sites/main/js/compare", "sites/main/js/page"]) {
    for (const name of (await readdir(new URL(`../../../${folder}/`, import.meta.url))).filter((one) =>
      one.endsWith(".js"),
    )) {
      add(
        `${folder}/${name}`,
        textsIn(read(`${folder}/${name}`))
          .filter(({ marked }) => marked)
          .map(({ text }) => text),
      );
    }
  }
  add(
    "index.html",
    inMarkup().map(({ says }) => keysOf(says)[0]),
  );

  for (const question of catalogue.questions) {
    add(
      question.id,
      question.name,
      question.can,
      question.answers,
      question.note,
      question.others.map(({ text }) => text.replace("{n}", "{1}")),
    );
    const { ask, rest } = inEnglish(inTwo(question.nowQuestion ?? ""));
    add(question.id, ask, rest, inEnglish(askedOthers(question).what));
  }
  for (const [name, { ask, note, list, answers = {} }] of Object.entries(catalogue.traits))
    add(name, ask, note, list, Object.values(answers));
  for (const question of catalogue.questions) {
    for (const match of matches(question.traits))
      add(`who ${question.id} counts`, keysOf(groupOf(question, { match })));
  }
  for (const { name } of REGIONS) add("the regions", name, keysOf(sayRegion({ name, ok: true })));
  for (const reason of Object.values(json("research/results/hospital_limits.json").do_not_compare))
    add("a hospital that is not compared", sayNotCompared(reason));

  // What else a card says comes with it, from its desk: cards.es.json. The signs that need a call are here before anybody asks for them.
  for (const { ref, title, limits, when, signs = [] } of cards) {
    add(ref, signs.length ? [title, limits] : when);
    for (const { call, if: those, why } of signs) add(ref, `${call.replace(/999|111/, "{1}")} if`, those, why);
  }

  // What the recovery desk asks back, and what goes out for an answer.
  add(
    "shared/agents/asks-back.js",
    Object.values(QUESTIONS).flatMap(({ asks, yes, no, without }) => [asks, yes.says, no?.says, without]),
  );

  // What the agents and our free AI say when something went wrong, and what the guard gives as its reason.
  const saidIn = (path) =>
    textsIn(read(path))
      .map(({ text }) => text)
      .filter((text) => /^[A-Z][^{]* .*\.$|on this computer$/.test(text) || /^[A-Z].*\{1\}.*\.$/.test(text));
  add("shared/agents/errors.js", saidIn("shared/agents/errors.js"));
  add(
    "shared/agents/setup.js",
    saidIn("shared/agents/setup.js").flatMap((text) =>
      text.includes("{1}") ? SIGN_IN.map((name) => text.replace("{1}", name)) : text,
    ),
  );
  for (const file of ["ai-requests", "other-sites", "log"].map((name) => `shared/agents/${name}.js`))
    add(
      file,
      saidIn(file).filter((text) =>
        /^(?:The site (?:did|took|wanted)|It (?:took|was (?:slow|stopped))|The page was)/.test(text),
      ),
    );
  add(
    "sites/main/js/visit/findings.js",
    saidIn("sites/main/js/visit/findings.js").filter((text) => /^Without an AI/.test(text)),
  );
  add("worker/src/notices.js", Object.values(NOTICES));
  // The letter that goes to another team's website in the visitor's language, too, with the plant where {word} stands.
  add(
    "sites/main/neighbours.json",
    json("sites/main/neighbours.json")
      .neighbours.flatMap(({ errands = [] }) => errands)
      .flatMap(({ letter }) => (letter ? letter.en.replace("{word}", "{1}") : [])),
  );
  add("shared/guard/guard.js", Object.values(WHY));
  add(
    "the companies' keys",
    [...read("vendor/skills/agentify-website/runtime/ui.js").matchAll(/accessNote: "([^"]+)"/g)].map(([, note]) =>
      note.toLowerCase(),
    ),
  );
  const [, called] = /const OURS = \{([^}]+)\}/.exec(read("sites/main/js/page/story.js")); // these have words of their own there
  add(
    "the agents",
    [...read("sites/main/agents/hundred.hocon").matchAll(/"name": "(\w+)"/g)]
      .map(([, name]) => name)
      .filter((name) => !called.includes(` ${name}: `))
      .map((name) => name.charAt(0).toUpperCase() + name.slice(1).replaceAll("_", " ")),
  );
  add("whose.js", PEOPLE, THEM, ["mother-in-law", "father-in-law", "sister-in-law", "brother-in-law"]);
  return all;
}

/** Every answer about today and about oneself, alone and with one of each other kind: { now: "0", disability: "yes" }. */
export function matches(traits) {
  const known = traits.flatMap((trait) => catalogue.traits[trait].bins.map((value) => ({ [trait]: value })));
  return [
    {},
    ...known,
    ...known.flatMap((one) =>
      known.filter((other) => Object.keys(other)[0] > Object.keys(one)[0]).map((other) => ({ ...one, ...other })),
    ),
  ];
}

/** The companies where a visitor can sign in. */
const SIGN_IN = ["OpenRouter", "Otari"];

const plain = (text) => text.replaceAll("\u00A0", " ");
