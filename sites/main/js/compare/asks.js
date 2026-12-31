// "Why is mine so much lower?" "Is it different for men?" "I'm 82, does that matter?" "So it's hopeless for me?" Whoever
// asks something like this wants the figure counted again for other people. Code finds that out, so nobody waits for
// an AI. It would rather miss one than take a question for another: "How many weeks on crutches?" is not about people
// with crutches.
//
// asks/ has the phrases, one file per language. shared/agents/phrases.js says how they are written, and here is what
// the lines are for. They all count within one sentence.
//
//   opens, asksInside         how a sentence begins that asks something, with or without a question mark, or what it holds
//   others                    words of another question, which some desk can answer. Then nobody is compared
//   why, whyAlone             they ask for the reason, or whether they are to blame. A line that ends in Alone counts when it
//                             is all there is, but for fillers. Next to "Why?" there may be a short remark, or one that is aboutIt
//   few                       the figure seems low to them
//   compare                   they want both figures side by side
//   hopeless, hopelessAlone   they have lost hope, unless one of notHopeless stands there, too
//   frames                    how somebody asks whether something has to do with it. @self is what that is
//   matterAlone               the same, when it was said before: "I'm 82. Does that matter?"
//   because, whatIf           they want to know the cause, or what would be if
//   facts                     what the figure can be counted by. For each:
//       they                  who these people are. "men" in a question is enough
//       self                  what somebody says of themselves, which needs one of the frames
//       alone                 what is enough when nothing else is there: "And my husband?"
//       partner               somebody else, of whom the other sentences may tell more: "He can still kneel a little."
//       the rest              a group that somebody can name, by its value in groups.js
//     unasked is no fact: nobody was asked about that, such as weight
//   aged                      a pattern for an age, in a text as phrases are compared with it
//   under                     the words before an age that leave it out
//   digits                    turns ages in words into figures: "eighty-three"
//   thatAge                   people as old as somebody has said in another sentence: "I'm 82. What about people my age?"
//   tooOld, tooOldFor, tooOldForIt   whether they are too old, for something else, or for the operation
//   stick, illness            a thing that nobody was asked about, and one of the illnesses that were only counted
//   noGoal                    words that are the name of a goal elsewhere: "better", "stick"

import { LanguageFiles } from "../../agents/language-files.js";
import { HAN, inClauses, patternOf, plain } from "../../agents/phrases.js";
import { Reading, sentencesIn } from "../../agents/urgent/reading.js";
import { AGES } from "../../count/ages.js";
import english from "./asks/en.js";
import { AGE } from "./groups.js";

/** The languages that have a file in asks/. Somebody who writes in another one asks an AI. */
export const LANGUAGES = ["es", "zh"];
const learnt = new LanguageFiles(
  english,
  (code) => import(`./asks/${code}.js`),
  (code) => `How people ask in "${code}" to have others counted did not load, so only an AI understands it.`,
);

/** Loads the phrases for a language, if there are any: "es" or null, from Words.language. */
export const learn = (code) => learnt.learn(LANGUAGES.filter((one) => one === code));

const UNASKED = "unasked";
const FIRST = 40,
  LAST = 99; // an age that somebody with a new hip or knee can have
const SHORT = 5,
  REMARK = 4,
  SIGNS = 1.6; // words, and how many characters a Chinese one has
const HELPERS = new Set(["they", "self", "alone", "yes", "partner"]);

const lengthOf = (text) =>
  HAN.test(text) ? Math.ceil(text.replace(/[^\p{L}\p{N}]/gu, "").length / SIGNS) : plain(text).split(" ").length;

const made = new Map(); // a language > for each fact its phrases, with the lines that all of them share
function phrasesFor(language, fact) {
  if (!made.has(language))
    made.set(
      language,
      Object.fromEntries(
        Object.entries(language.facts).map(([name, lines]) => [
          name,
          { ...language, fillers: language.around, ...lines },
        ]),
      ),
    );
  return made.get(language)[fact];
}

/** One sentence of a message, and what it says in a language. */
class Said {
  #readings = new Map();

  constructor(text, language) {
    Object.assign(this, { text, language, length: lengthOf(text) });
  }

  #read(fact) {
    if (!this.#readings.has(fact))
      this.#readings.set(fact, new Reading([this.text], fact ? phrasesFor(this.language, fact) : this.language));
    return this.#readings.get(fact);
  }

  has(line, fact = "") {
    return this.#read(fact).mentions(line);
  }

  isAll(line, fact = "") {
    return this.#read(fact).isAll(line);
  }

  /** Whether it asks something. Few put a question mark. */
  get asks() {
    this.isAsking ??=
      /[?？]/.test(this.text) ||
      this.#read("")
        .places("opens")
        .some(({ from }) => from === 0) ||
      this.has("asksInside");
    return this.isAsking;
  }

  /** The group of the age that it names, or null: "80 or over". */
  get age() {
    const found = this.language.aged.exec(this.language.digits(` ${inClauses(this.text)} `)),
      age = found && Number(found.slice(1).find(Boolean));
    if (!age || age < FIRST || age > LAST) return null;
    const last = this.language.under.test(found[0]) ? age - 1 : age;
    return AGES.findLast(({ from }) => last >= from).id;
  }

  /** The one group of a fact that it names, by its value, or null: "man", for both "men" and "if I was a man". */
  groupOf(fact) {
    if (fact === AGE) return this.age;
    const named = Object.keys(this.language.facts[fact]).filter((line) => !HELPERS.has(line) && this.has(line, fact));
    if (named.length > 1 && fact !== UNASKED) return null; // "men and women"
    return named[0] ?? (this.has("yes", fact) ? "yes" : null);
  }

  /** Whether it speaks of a fact at all, for a question that stands in another sentence. */
  tells(fact) {
    return this.has("self", fact) || this.has("they", fact) || (fact === AGE && this.age !== null);
  }

  /** Whether it asks how something has to do with the figure. */
  asksBy(fact) {
    if (this.has("they", fact) || this.has("frames", fact) || this.isAll("they", fact) || this.isAll("alone", fact))
      return true;
    if (fact === AGE && (this.has("tooOld") || (this.age && this.length <= SHORT))) return true;
    return this.has("matterAlone") && this.tells(fact); // "I'm a woman, does that matter?"
  }
}

/** The fact that a sentence asks about, or several, by the values that it names: { by, value } or { by, match }. */
function factsIn(said, facts, source, all, told) {
  const [first] = facts,
    theirAge = source.age ?? (said.has("thatAge") ? (ageIn(all) ?? told) : null); // "My dad is 82. What about men his age?"
  const named = facts.map((fact) => [fact, fact === AGE ? theirAge : source.groupOf(fact)]);
  const both = facts.find((fact) => fact === AGE && said.has("they", AGE) && !theirAge);
  if (both) return { by: AGE, value: null }; // "older women": how old they are matters here
  if (facts.length > 1 && !facts.includes(UNASKED) && named.every(([, value]) => value))
    return { by: first, value: named[0][1], match: Object.fromEntries(named) };
  const open = named.find(([, value]) => !value) ?? named[0]; // "men and women with a disability"
  return { by: open[0], value: open[1] };
}

const isFound = ([, value]) => value;
const ageIn = (all) => all.map((one) => one.age).find(Boolean) ?? null;
/** What the other sentences add to what one of them asks: "At my age? I'm 82." "And my husband? He can still kneel a little." */
function withTheOthers(found, said, all, names) {
  const others = all.filter((one) => one !== said);
  if (found.by === AGE && !found.value && !said.has("they", AGE)) return { ...found, value: ageIn(others) };
  if (found.match || !found.value || !(found.by in said.language.facts) || !said.has("partner", found.by)) return found;
  const told = names
    .filter((fact) => fact !== found.by && fact !== UNASKED)
    .map((fact) => [
      fact,
      others
        .filter((one) => one.tells(fact))
        .map((one) => one.groupOf(fact))
        .find(Boolean),
    ])
    .filter(isFound);
  return told.length ? { ...found, match: { [found.by]: found.value, ...Object.fromEntries(told) } } : found;
}

function readIn(language, words, told) {
  const all = sentencesIn(words).map((text) => new Said(text, language)),
    names = Object.keys(language.facts);
  if (
    all.some(
      (said) => (said.has("hopeless") && !said.has("notHopeless")) || (said.isAll("hopelessAlone") && all.length <= 2),
    )
  )
    return { hope: true };

  const isAloneThere = (said) => said.length <= SHORT && all.every((other) => other === said || other.isAll("fillers")); // "Over 80."
  const asking = all.filter((said) => (said.asks || isAloneThere(said)) && !said.has("others"));
  for (const said of asking) {
    let source = said,
      facts = names.filter((fact) => said.asksBy(fact));
    if (!facts.length && said.isAll("matterAlone")) {
      source = all.find((one) => one !== said && names.some((fact) => one.tells(fact)));
      facts = source ? names.filter((fact) => source.tells(fact)) : [];
    }
    if (said.has("tooOldFor") && !said.has("tooOldForIt")) continue; // "too young to get free help"
    if (!facts.length || (said.has("why") && facts.every((fact) => fact === AGE && !said.has("they", AGE)))) continue;
    const found = withTheOthers(factsIn(said, facts, source, all, told), said, all, names),
      has = (line) => said.has(line) || source.has(line);
    const before = { disability: "stick", conditions: "illness", [AGE]: "tooOld" }[found.by];
    return {
      ...found,
      isPartner: found.by === "sex" && said.has("partner", "sex"),
      ending: found.by === UNASKED ? null : said.has("because") ? "noCause" : said.has("whatIf") ? "noPromise" : null,
      before:
        before && has(before) ? { stick: "noStick", illness: "howManyIllnesses", tooOld: "choice" }[before] : null,
    };
  }

  const isPlain = all.some((said) => said.has("compare") && !said.has("why"));
  if (isPlain) return { by: "why", isPlain };
  const few = all.some((said) => said.has("few")),
    isRemark = (said) => said.length <= REMARK || said.has("aboutIt");
  if (all.some((said) => said.has("why"))) return { by: "why", few };
  const clauses = all.flatMap(({ text }) => inClauses(text).split(" / ")).map((text) => new Said(text, language)); // "Only 12, why?"
  for (const parts of [all, clauses]) {
    const said = parts.find((one) => one.isAll("whyAlone")),
      others = parts.filter((one) => one !== said);
    if (said && others.every(isRemark)) return { by: "why", few, nextTo: others.map(({ text }) => text).join(". ") };
  }
  return null;
}

const patterns = new Map();
/** The words without those that name a goal elsewhere. */
function withoutGoals(language, words) {
  if (!patterns.has(language)) {
    const phrases = patternOf(language.noGoal);
    patterns.set(language, new RegExp(HAN.test(phrases) ? phrases : `(?<= |^)(?:${phrases})(?= |$)`, "gu"));
  }
  return plain(words).replace(patterns.get(language), " ");
}

/**
 * Whom somebody wants the figure counted again for, or null when they ask for something else:
 *   by       "why" for what differs most from everyone's, one of FACTS in groups.js, or "unasked"
 *   value    the group they name, such as "man", or what nobody was asked about
 *   match    all of it, when they name several things: { sex: "woman", disability: "yes" }
 *   ending, before   sentences that belong to their way of asking (languages/): that nobody knows a cause, or that nobody was asked about a stick
 *   isPartner   they name somebody else, such as their husband
 *   few      they say that the figure is low
 *   nextTo   what else they say next to a mere "Why?", and that can be about something else: "It's swollen. Why?"
 *   isPlain  they only want both figures side by side
 *   hope     they have lost hope, so they hear how many could, and nothing is compared
 *   about    the words without those that only sound like a goal: in "Do men do better?" nobody asks who felt much better.
 *            For what nobody was asked about there are none: "Does my job matter?" doesn't ask about everyday work
 *
 * :param code: the language they write in, or null while nobody knows. In another one the same words can mean something
 *   else: "male" is Italian for "badly"
 * :param told: the group of the age that earlier messages told (told-age.js), or null
 */
export function comparisonIn(words, code = null, told = null) {
  for (const one of code === null ? learnt.codes : [code]) {
    const language = learnt.get(one),
      asked = language && readIn(language, words, told);
    if (asked) return { ...asked, about: asked.by === UNASKED ? "" : withoutGoals(language, words) };
  }
  return null;
}
