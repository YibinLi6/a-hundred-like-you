// Everything the page says in one language. Most of it is in the page's own file, languages/<code>.js. What
// people could do, what became of the others, when they can kneel and the names of our other websites are said by
// the guide, too.
// These come from the guide's file in ../languages/, so that no fact ever has two translations.
//
// What our desks' cards say comes from the desks, once somebody has asked them. But the page needs two things without any
// desk: the signs that need a call, and the questions for the surgeon. For these the build makes signs.<code>.json.

import { bySentence } from "../../agents/by-sentence.js";
import { adopt } from "./markup.js";
import { drawAgain, drawCard, sayAgain } from "./original.js";

const loaded = new Map(); // code > the language

/** Fetches a language: { code, region, sentences, ... }, for speak() in ui/translate.js. `questions` are those of the catalogue. */
export async function load(code, questions) {
  if (!loaded.has(code)) {
    const [page, guide, onCards] = await Promise.all([
      import(`./languages/${code}.js`),
      import(`../languages/${code}.js`),
      signsIn(code),
    ]);
    if (loaded.size === 0) adopt(document);
    loaded.set(code, combined(code, page.default, guide.default, questions, onCards));
  }
  return loaded.get(code);
}

/** Without them the page still speaks the language, and what they say is in English. */
async function signsIn(code) {
  try {
    return bySentence(await (await fetch(new URL(`../../signs.${code}.json`, import.meta.url))).json());
  } catch (error) {
    console.error(error);
    return {};
  }
}

/** One language out of what the page's file has, what the guide's file has, and what it can say of the cards by itself. */
export function combined(code, page, guide, questions, onCards = {}) {
  const inside = (text) => text.charAt(0).toLocaleLowerCase(code) + text.slice(1); // for the middle of a sentence
  const { evidence, recovery, hospital } = guide.desks,
    stop = guide.between.at(-1);
  const sentences = {
    ...page.sentences,
    ...onCards,
    "The evidence desk": evidence,
    "the evidence desk": inside(evidence),
    "The recovery desk": recovery,
    "the recovery desk": inside(recovery),
    "the desk for {1}": inside(hospital("{1}")),
    "After an operation in {1}, people can try kneeling in {2} at the earliest.": guide.byThen("{1}", "{2}"),
  };
  // The guide always speaks of several people. For one or none the page has words of its own.
  const inGuide = (english, words) => {
    sentences[english] = { other: words, ...page.sentences[english] };
  };
  for (const question of questions) {
    inGuide(question.can, guide.could(question));
    const others = guide.others(question);
    question.others?.forEach(({ text }, i) =>
      inGuide(text.replace("{n}", "{1}"), others[i].replace("{n}", "{1}") + stop),
    );
  }
  return { code, ...page, sentences, drawCard, drawAgain, sayAgain };
}
