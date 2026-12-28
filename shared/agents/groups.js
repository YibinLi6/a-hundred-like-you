// Whether a question is only about some of the people: women, people with a disability, people who
// can't kneel today, people over 80, "people like me". Code decides that, not the mood of a model,
// because the figure for everybody would look like the answer.
//
// facts.js reads this from English. groups/ has the words of nine more languages, and for English
// only what nobody counts. phrases.js explains how the phrases are written.
//
//   woman, man, disabled, anxious        what is counted for some questions
//   ill                                  each line of it is one illness, and they are counted
//   denied, ofOthers, remembered         beside one of these an illness or a disability is not their own: it is denied
//                                        together with the one before it, runs in the family, or is said of people they work
//                                        for. Whoever only "had" what nobody gets rid of is not who gets the new joint,
//                                        unless a phrase of getsJoint says so. Only in the languages of the page. In English
//                                        facts.js knows it
//   cant, whoCant                        how it is today: they can't do what the question is about.
//                                        "How many can't?" says nothing about today. "Women who
//                                        can't" does, and so does "How many couldn't before?"
//   aged                                 how old they are
//   likeMe                               somebody like the one who writes
//   uncounted                            what nobody was asked, such as their weight or a wheelchair
//   quiet, n, no, noAfter, howMany, before, after   parts of the others, or how to read them

import { factsIn, saysAge } from "./facts.js";
import en from "./groups/en.js";
import { LanguageFiles } from "./language-files.js";
import { languagesOf } from "./language.js";
import { Reading, sentencesIn } from "./urgent/reading.js";

const PHRASES = new LanguageFiles(
  en,
  (code) => import(`./groups/${code}.js`),
  (code) =>
    `The words for groups of people in "${code}" did not load, so a question about one gets the figure for everybody.`,
);
const CLAUSE = /[,;:()、，；：]+|\s[-–—]+\s|[–—]/u;

/**
 * Whom a question is about, if not everybody, or null:
 *   facts      what is counted for some questions, such as { sex: "woman", disability: "yes" }
 *   named      those of them that the words name. That a mother is a woman is only implied
 *   both       true when it names women and men
 *   aged, likeMe, uncounted   true or false
 *
 * :param question: the question from the catalogue it is about. "Can't" is about that
 * :param words: the site's Words
 */
export async function groupIn(text, question, words) {
  const codes = languagesOf(text);
  await PHRASES.learn(codes.length ? codes : undefined);
  // A few words such as "women kneel" are too few to tell the language, so all of them are tried.
  for (const code of codes.length ? codes : PHRASES.codes) {
    const lines = PHRASES.get(code);
    if (!lines) continue;
    const group = readGroup(
      text,
      lines,
      code === "en" ? inEnglish(text, question, words) : factsOf(text, lines, { question, words, code }),
    );
    if (
      group.named.length ||
      Object.keys(group.facts).length ||
      group.both ||
      group.aged ||
      group.likeMe ||
      group.uncounted
    )
      return group;
  }
  return null;
}

function readGroup(text, lines, facts) {
  const readings = sentencesIn(text).map((sentence) => new Reading([sentence], lines));
  const has = (line) => readings.some((reading) => reading.mentions(line));
  const both = has("woman") && has("man");
  if (both) delete facts.sex;
  return {
    facts,
    named: Object.keys(facts).filter((trait) => trait !== "sex" || has("woman") || has("man")),
    both,
    aged: has("aged") || (lines === en && saysAge(text)),
    likeMe: has("likeMe"),
    uncounted: has("uncounted"),
  };
}

const inEnglish = (text, question, words) => ({ ...factsIn(text, question, words).facts });

function factsOf(text, lines, { question, words, code }) {
  const sentences = sentencesIn(text);
  const readings = sentences.map((sentence) => new Reading([sentence], lines));
  const besides = ["ofOthers", readings.some((one) => one.mentions("getsJoint")) ? "" : "remembered"];
  const says = (line) => readings.some((reading) => reading.says(line));
  const isDenied = (line) => readings.some((reading) => reading.mentions(line) && !reading.says(line));
  const yesOrNo = (line) =>
    readings.some((reading) => reading.says(line, { besides, ahead: ["denied"] }))
      ? "yes"
      : isDenied(line)
        ? "no"
        : null;
  const found = {
    now: sentences.some((sentence) =>
      sentence
        .split(CLAUSE)
        .some((clause) => words.fit(question.id, clause, code) && isToday(new Reading([clause], lines))),
    )
      ? "0"
      : null,
    disability: yesOrNo("disabled"),
    sex: says("woman") ? "woman" : says("man") ? "man" : null,
    conditions: conditionsIn(sentences, lines, besides),
    anxious: yesOrNo("anxious"),
  };
  return Object.fromEntries(Object.entries(found).filter(([, value]) => value));
}

/** Whether a part of a sentence tells what somebody can't do today, or could not before. */
function isToday(clause) {
  if (clause.mentions("whoCant")) return true;
  return (
    clause.mentions("cant") && (clause.mentions("before") || !(clause.mentions("howMany") || clause.mentions("after")))
  );
}

function conditionsIn(sentences, lines, besides) {
  const illnesses = lines.ill
    .split(/\s*\n\s*/)
    .filter((one) =>
      sentences.some((sentence) =>
        new Reading([sentence], { ...lines, one }).says("one", { besides, ahead: ["denied"] }),
      ),
    ).length;
  return illnesses > 1 ? "2+" : illnesses ? "1" : null;
}
