// Every English sentence that the page can say, with the place where it stands. A language needs a line
// for each of them.

import { readdir } from "node:fs/promises";
import { WHY } from "../../../shared/guard/guard.js";
import { inEnglish, speak } from "../../../shared/ui/translate.js";
import { sayNotCompared } from "../../../sites/desk/js/page/build/question.mjs";
import { CUT_SHORT, NOTICES } from "../../../worker/src/notices.js";
import { load, read } from "../../agents/helpers/source.mjs";
import { parsed } from "./markup.mjs";
import { textsIn } from "./sentences.mjs";

const { askedOthers, inTwo } = await load("sites/main/js/page/wording.js");
const { sentencesIn } = await load("sites/main/js/page/markup.js");
const json = (path) => JSON.parse(read(path));
export const catalogue = json("shared/catalogue/catalogue.json");
export const cards = ["evidence", "recovery"].flatMap((site) => json(`sites/${site}/cards.json`));

/** A sentence as it stands in a file of sentences: with numbers in its gaps, and spaces where a line may break or not. */
export function keyOf(sentence) {
  let key = "";
  const known = { code: "en", region: "en-GB", sentences: new Proxy({}, { get: (_, english) => { key ||= english; } }) };
  sentence.say(known);
  return key;
}

/** The sentences in the page's markup. */
export const inMarkup = () => {
  const page = parsed(read("sites/main/index.html"));
  return ["#arrive", "header", "a", "aside"].flatMap((place) => [...sentencesIn(page.find(place))]);
};

/** English sentence > where it stands. */
export async function everySentence() {
  const all = new Map();
  const add = (where, ...texts) => { for (const text of texts.flat()) if (/\p{L}/u.test(text ?? "") && !all.has(plain(text))) all.set(plain(text), where); };

  for (const folder of ["shared/ui", "shared/count", "sites/main/js/page"]) {
    for (const name of (await readdir(new URL(`../../../${folder}/`, import.meta.url))).filter((one) => one.endsWith(".js"))) {
      add(`${folder}/${name}`, textsIn(read(`${folder}/${name}`)).filter(({ marked }) => marked).map(({ text }) => text));
    }
  }
  add("index.html", inMarkup().map(({ says }) => keyOf(says)));

  for (const question of catalogue.questions) {
    add(question.id, question.name, question.can, question.answers, question.note, question.others.map(({ text }) => text.replace("{n}", "{1}")));
    const { ask, rest } = inEnglish(inTwo(question.nowQuestion ?? ""));
    add(question.id, ask, rest, inEnglish(askedOthers(question).what));
  }
  for (const [name, { ask, note, list, answers = {} }] of Object.entries(catalogue.traits)) add(name, ask, note, list, Object.values(answers));
  return all;
}

const plain = (text) => text.replaceAll("\u00A0", " ");
