// The second language of the page: what hers.js promises, for somebody who writes in one of thirteen languages.
//
// It is the same sentence of our code, said with that language's file, so every number in it is the one that stands in
// the English above. Where a part of it can't be said in that language, nothing stands there.

import { fold } from "../../agents/quotes.js";
import { languageOf } from "../../agents/language.js";
import { ENGLISH as HELP, linesIn } from "../../agents/listener.js";
import { el } from "../../ui/dom.js";
import { ENGLISH, inEnglish, spokenNow, t, together } from "../../ui/translate.js";
import { hers } from "./hers.js";
import { addStyles } from "./styles.js";

/** The languages that have a file in hers/. Our guide speaks some of them, and then the facts come from its file. */
const WITH_GUIDE = ["pl", "ro", "pt", "it", "fr", "de", "tr"];
const OWN_SCRIPT = {
  pa: /\p{Script=Gurmukhi}/u,
  bn: /\p{Script=Bengali}/u,
  gu: /\p{Script=Gujarati}/u,
  ta: /\p{Script=Tamil}/u,
  ur: /\p{Script=Arabic}/u,
  ar: /\p{Script=Arabic}/u,
};
/** What says that a text is in another language of the same script: Assamese, and Persian without the letters that Arabic doesn't have. */
const ANOTHER = {
  bn: /[ৰৱ]/u,
  ar: /(?<!\p{L})(?:به|از|که|است|این|را|می|مي|من|برای|براي)(?!\p{L}).*(?<!\p{L})(?:به|از|که|است|این|را|می|مي|برای|براي|خواهم)(?!\p{L})/su,
};

/**
 * The code of the language that a message is in, if it is one of these and there is no doubt. English with a name, a place or
 * a word of another language stays English: a letter alone says nothing here, as in "Mr Żak", and in another script it has to
 * be more words than in ours.
 */
export function herLanguage(text) {
  const code = languageOf(text)?.code;
  const script = OWN_SCRIPT[code];
  if (!script) return WITH_GUIDE.includes(code) && languageOf(fold(text).text)?.code === code ? code : null;
  const words = text.split(/[^\p{L}\p{M}]+/u).filter(Boolean),
    own = words.filter((word) => script.test(word)).length;
  return own > words.length - own && !ANOTHER[code]?.test(text) ? code : null;
}

/**
 * A language out of its own file, what listener-words.js has in it, and the guide's file, where there is one. The guide always
 * speaks of several people; for other numbers the language's own file has the form. `questions` are those of the catalogue.
 */
export function inBoth(code, file, guide, questions, help) {
  const sentences = { ...file.sentences };
  for (const [name, words] of Object.entries(HELP)) if (help?.[name]) sentences[words] = help[name];
  if (guide) addGuide(sentences, guide, questions);
  for (const [english, words] of Object.entries(sentences)) {
    const forms = typeof words === "string" ? { other: words } : words,
      few = file.fewerIsOne ? forms.one : file.uncounted && forms.other?.replace(...file.uncounted);
    if (!few || few === forms.other) continue;
    const many = file.fewerIsOne ? forms.other : few;
    sentences[english] = { ...sameFor(TOO_SMALL, few), ...sameFor(TOO_LARGE, many), ...forms };
  }
  return { code, ...file, sentences };
}
/** What stands in a gap instead of a number that is not worth saying. */
const TOO_SMALL = ["fewer than 1", "fewer than 1 of 100"],
  TOO_LARGE = ["more than 99", "more than 99 of 100"];
const sameFor = (gaps, words) => Object.fromEntries(gaps.map((gap) => [gap, words]));

function addGuide(sentences, guide, questions) {
  const joints = Object.fromEntries(questions.map(({ joint }) => [joint, guide.when({ kind: "goal", joint })]));
  const each = (say) =>
    Object.fromEntries(Object.entries(joints).map(([joint, when]) => [`a new ${joint}`, say("{2}", "{3}", when)]));
  sentences["About six months after {1}, {2} of 100 people like you {3}."] ??= each(guide.likeYou);
  sentences["About six months after {1}, {2} of 100 people {3}."] ??= each(guide.everyone);
  sentences["It is what happened to other people, not a forecast for you."] = guide.notAForecast;
  for (const question of questions) {
    sentences[question.can] = { ...sentences[question.can], other: guide.could(question) };
    const others = guide.others(question);
    question.others?.forEach(({ text }, i) => {
      const english = text.replace("{n}", "{1}");
      sentences[english] = { ...sentences[english], other: others[i].replace("{n}", "{1}") + guide.between.at(-1) };
    });
  }
}

/** What a sentence is in this language, or null when a part of it would be in English. */
export function saidIn(language, sentence) {
  const pieces = sentence.say(language);
  return pieces.some((piece) => piece?.pieces) ? null : pieces.map((piece) => piece?.text ?? piece).join("");
}

async function load(code, questions) {
  const [file, guide, help] = await Promise.all([
    import(`./hers/${code}.js`),
    WITH_GUIDE.includes(code) ? import(`../languages/${code}.js`) : null,
    linesIn(code),
    addStyles("css/hers.css"),
  ]);
  return inBoth(code, file.default, guide?.default, questions, help);
}

// Nobody reads these on a page that has turned into another language, so only the files in hers/ have them.
const MADE_BY = "An AI translated this. No person has checked it.",
  ORIGINAL = "The English is the original.";

/** From now on these sentences stand in this language, too, as long as the page speaks English. */
function speakAsWell(language) {
  hers.line = (look, ...sentences) => {
    const said = together(...sentences),
      words = spokenNow() === ENGLISH && saidIn(language, said);
    return words && words !== inEnglish(said) // "No" is Italian, too
      ? el("span", { class: `hers ${look}`, lang: language.code, dir: language.dir ?? "ltr", translate: "no" }, words)
      : null;
  };
  const original = (words) => el("span", { class: "original" }, words); // left out where there is little room
  hers.madeBy = (isAnswer) => {
    const line = hers.line("", t(MADE_BY));
    if (!line) return null;
    if (isAnswer) line.append(" ", original(saidIn(language, t(ORIGINAL))));
    return el("span", { class: "made-by" }, el("span", {}, MADE_BY, isAnswer && [" ", original(ORIGINAL)]), line);
  };
  // What our code has found is said in the languages of our guide. Of anything else this language has these lines.
  hers.help = ({ call, alone, lines }) => ({
    title: hers.line("", alone ? t(HELP.talk) : t`Call ${call} now`),
    says:
      (alone || call === "999") && lines.every(({ lang }) => lang === "en")
        ? hers.line("t-lead", t(alone ? HELP.alone : HELP.now))
        : null,
    goOn: hers.line("", t(alone ? HELP.stay : HELP.goOn)),
  });
}

let begun = false;
/** Finds out which language the visitor's first messages are in, and brings it. */
export async function learn({ visit, places }) {
  const code = visit.words.map(herLanguage).find(Boolean);
  if (begun || !code) return;
  begun = true;
  try {
    speakAsWell(await load(code, visit.catalogue.questions));
  } catch (error) {
    begun = false; // the next message tries again
    throw error;
  }
  if (["heard", "about", "answer"].includes(places?.now?.scene) && !places.now.view) places.again();
}
