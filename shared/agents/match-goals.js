// Matches everyday words to the questions the NHS asked, without AI: which goals somebody names, and what they name that
// nobody was asked about. The words themselves are in everyday-words.js and other-languages.js.
//
// What visitors of our main page write of themselves in English has rules of its own, in js/openly/ there. Once they are
// loaded, `openly` has them.

import { isAsked, knownAsks } from "./asks.js";
import { isOnlyTheChoice } from "./background.js";
import {
  ABOUT_THE_CHOICE,
  ABOUT_THE_PERSON,
  COMPANY,
  ELSEWHERE,
  IS_PHYSIO,
  MORE,
  NAMES_THE_OPERATION,
  NEVER_ASKED,
  PAINS,
  WHAT_IF,
  WILL_A_NEW_ONE_HELP,
  WILL_IT_HELP,
} from "./everyday-words.js";
import { jointIn } from "./joints.js";
import { languageOf } from "./language.js";
import { OTHER_LANGUAGES } from "./other-languages.js";
import { saysNoWish } from "./no-wish.js";
import { sentencesIn } from "./questions.js";
import { clauses, fold, withoutOpening } from "./quotes.js";
import { isTheWayToTheShops } from "./to-the-shops.js";
import { topicsIn } from "./topics.js";

export const suffixOf = (id) => id.slice(id.indexOf("-") + 1);
/** What people could do, without how hard it was: "could kneel down and get up again". */
export const inShort = ({ can }) => can.replace(/ (?:easily or )?with (?:little or no|a little) difficulty$/, "");
export const phrase = (word) => new RegExp(`(?<![a-z0-9])${fold(word).text.replace(/ /g, "\\s+")}(?![a-z0-9])`);

/** The topic of the one card on it, also for "Is it worth it?" */
export const WITHOUT = "without the operation";

export class GoalMatcher {
  /** The code of the language the texts are in. Null counts as English. */
  language = null;
  /** What reads the visitor's own English on our main page, once it is there. A desk has none. */
  openly = null;

  constructor(catalogue) {
    this.questions = catalogue.questions;
    this.byId = new Map(this.questions.map((question) => [question.id, question]));
    this.lists = new Map(
      this.questions.map((question) => [
        question.id,
        [...new Set([...question.words, ...(MORE[suffixOf(question.id)] || [])])].map((word) => ({
          word,
          find: word instanceof RegExp ? word : phrase(word),
        })),
      ]),
    );
    // The question in the catalogue's own words: its name, and what people could do.
    this.phrases = this.questions.flatMap((question) =>
      [question.name, inShort(question)].map((words) => ({ question, words: ` ${fold(words).text} ` })),
    );
  }

  /** The joint a text is about, in any language we know the word in, or null. */
  jointIn(text) {
    return this.english && this.openly ? this.openly.jointIn(text) : jointIn(text);
  }

  /**
   * Takes over the language somebody wrote in. A few words such as "stairs please" are too few
   * to tell, so they leave it as it was.
   */
  hear(text) {
    this.language = languageOf(text)?.code ?? this.language;
  }

  get english() {
    return this.language === null || this.language === "en";
  }

  /** True when this file knows words of the language, so that a claim can be checked. */
  get knowsLanguage() {
    return this.english || Object.hasOwn(OTHER_LANGUAGES, this.language);
  }

  /** The languages whose words count. While it is not clear which one it is, all do. */
  get codes() {
    return this.language === null ? knownAsks() : [this.english ? "en" : this.language];
  }

  // --- The operation ---

  /** Whether a text names the operation, or the joint that it is about. */
  namesTheOperation(text) {
    return this.jointIn(text) !== null || NAMES_THE_OPERATION.test(fold(text).text);
  }

  /** Whether it is about having the operation or not. "What if I don't have it?" is one for the evidence desk. */
  isAboutTheChoice(text) {
    const folded = fold(text).text;
    return (
      (ABOUT_THE_CHOICE.test(folded) || WILL_IT_HELP.test(folded) || isAsked("whether", text, this.codes)) &&
      !(WHAT_IF.test(folded) && topicsIn(text).includes(WITHOUT))
    );
  }

  /** "Will a new hip help mum with her socks?" It is about the choice, though it names a goal. */
  asksWhetherItHelps(text) {
    const folded = fold(text).text;
    return WILL_A_NEW_ONE_HELP.test(folded) || WILL_IT_HELP.test(folded);
  }

  /** True for "Should I have it done?", and not for "Should I do exercises before the operation?" */
  asksWhetherToOperate(text) {
    return this.isAboutTheChoice(text) && isOnlyTheChoice(text) && !IS_PHYSIO.test(fold(text).text);
  }

  // True for "I'm 71", "I live alone", "They say I need a new hip".
  isAboutThePerson(text) {
    return ABOUT_THE_PERSON.test(fold(text).text);
  }

  // Another language that a sentence is in, where that is clear: "I want to walk again. Mi madre quiere arrodillarse."
  #anotherIn(sentence) {
    const code = languageOf(sentence)?.code;
    return code !== (this.language ?? "en") && (code === "en" || Object.hasOwn(OTHER_LANGUAGES, code)) ? code : null;
  }

  /** How well a clause fits a question: "strong", "weak" or null. */
  fit(id, clause, language = this.#anotherIn(clause) ?? this.language) {
    const folded = fold(clause).text;
    const other = (language ?? "en") === "en" ? null : (OTHER_LANGUAGES[language] ?? {});
    const isElsewhere =
      PAINS.has(suffixOf(id)) && (other ? other.elsewhere : ELSEWHERE)?.test(folded) && !this.jointIn(clause);
    if (isElsewhere) return null;
    if (other)
      return other.goals?.[suffixOf(id)]?.test(folded)
        ? "strong"
        : suffixOf(id) === "kneel" && other.kneelToo?.test(folded)
          ? "weak"
          : null;
    let best = null;
    for (const { word, find } of this.lists.get(id) || []) {
      if (!find.test(folded)) continue;
      const rule = COMPANY[word];
      if (rule?.only && !rule.only.test(folded)) continue;
      if (rule?.not && rule.not.test(folded)) continue;
      if (!rule?.weak) return "strong";
      best = "weak";
    }
    return best;
  }

  // Where a folded text first names walking or the shopping: see to-the-shops.js.
  #waysOf(joint, language) {
    const other = (language ?? "en") === "en" ? null : (OTHER_LANGUAGES[language]?.goals ?? {});
    const firstOf = (id) => (folded) =>
      (this.lists.get(id) ?? [])
        .map(({ find }) => find.exec(folded))
        .filter(Boolean)
        .sort((one, two) => one.index - two.index)[0] ?? null;
    const [walks, shops] = ["walk", "shop"].map((goal) =>
      other ? (folded) => other[goal]?.exec(folded) ?? null : firstOf(`${joint}-${goal}`),
    );
    return { walks, shops };
  }

  /** The nearest questions for something nobody was asked about, or null when it was not that. */
  neverAsked(clause, joint, { weak = true } = {}) {
    const entry = this.#neverAskedEntry(clause, joint, weak);
    if (!entry) return null;
    const closest = Array.isArray(entry.closest) ? entry.closest : entry.closest[joint] || [];
    return closest.map((suffix) => `${joint}-${suffix}`).filter((id) => this.byId.has(id));
  }

  #neverAskedEntry(clause, joint, weak) {
    const folded = fold(clause).text;
    return NEVER_ASKED.find(
      (item) =>
        (!item.joint || item.joint === joint) &&
        (weak || !item.weak) &&
        item.find.test(folded) &&
        !item.not?.test(folded),
    );
  }

  // The word in a clause that names what nobody was asked about: "dancing". Chinese has no spaces around it.
  #topicOf(clause, joint) {
    const { text, at } = fold(clause);
    const { index, 0: found } = this.#neverAskedEntry(clause, joint, true).find.exec(text);
    const isChinese = /\p{Script=Han}/u.test(found);
    const start = isChinese ? index : text.lastIndexOf(" ", index) + 1;
    const end = isChinese ? index + found.length : `${text} `.indexOf(" ", index + found.length - 1);
    return clause.slice(at[start], (at[end] ?? clause.length) || clause.length).replace(/[\s\p{P}]+$/u, "");
  }

  /** Every question of a joint that fits a clause. Strong matches push weak ones out. */
  questionsIn(clause, joint, language = this.language) {
    const fits = this.questions
      .filter((question) => question.joint === joint)
      .map((question) => [question.id, this.fit(question.id, clause, language)]);
    const strong = fits.filter(([, fit]) => fit === "strong").map(([id]) => id);
    if (strong.length) return { ids: strong, strong: true };
    // A weak match is the first in catalogue order: goals come before worries.
    return {
      ids: fits
        .filter(([, fit]) => fit === "weak")
        .map(([id]) => id)
        .slice(0, 1),
      strong: false,
    };
  }

  /**
   * Reads what a visitor wrote, without AI.
   * Returns { goals: [{ question, quote, strong }], unasked: [{ quote, closest }] }.
   * Quotes are stretches of the text.
   */
  match(text, joint) {
    const { goals, unasked } =
      this.english && this.openly ? this.openly.match(text, joint) : this.#matchIn(text, joint, this.language);
    const inAnother = (part) => {
      const code = this.#anotherIn(part);
      return code ? [this.#matchIn(part, joint, code)] : [];
    };
    const isNew = (one, all) =>
      !all.some(({ question, quote }) => (one.question ? question === one.question : quote.includes(one.quote)));
    for (const sentence of sentencesIn(text)) {
      const whole = inAnother(sentence),
        others = whole.length ? whole : clauses(sentence).flatMap((clause) => inAnother(clause.text));
      for (const more of others) {
        goals.push(...more.goals.filter((one) => isNew(one, goals)));
        unasked.push(...more.unasked.filter((one) => isNew(one, [...unasked, ...goals])));
      }
    }
    return { goals, unasked };
  }

  #matchIn(text, joint, language) {
    const goals = new Map();
    const unasked = [];
    for (const clause of clauses(text)) {
      const quote = withoutOpening(clause).text;
      if (saysNoWish(clause.text, language)) continue;
      const { ids, strong } = this.questionsIn(clause.text, joint, language);
      if (this.isAboutTheChoice(clause.text) && !strong) continue;
      const closest = this.neverAsked(clause.text, joint, { weak: !strong });
      if (closest && !(strong && ids.some((id) => !closest.includes(id)))) {
        unasked.push({ quote, closest });
        continue;
      }
      const isOnlyTheWay =
        ids.includes(`${joint}-shop`) &&
        isTheWayToTheShops(fold(clause.text).text, this.#waysOf(joint, language), fold(text).text);
      for (const question of ids) {
        if (isOnlyTheWay && suffixOf(question) === "walk") continue;
        const known = goals.get(question);
        if (!known || (strong && !known.strong)) goals.set(question, { question, quote, strong });
      }
    }
    return { goals: [...goals.values()], unasked };
  }

  /**
   * What a short request such as "kneeling" is about, in any language we know words of:
   * { asked: [ids], unasked: [{ topic, closest: [ids] }] }. unasked holds what nobody was asked
   * about, such as "dancing". Both are empty when it names nothing.
   */
  readRequest(text, joint) {
    const joints = joint ? [joint] : ["knee", "hip"];
    const fits = (id) => !joint || this.byId.get(id).joint === joint;
    const inFull = this.#inFull(text).filter(fits);
    // "knee-pain" is an id here, "my knee pain at night" is not.
    const apart = String(text).replace(/(knee|hip) (?=[a-z])/gi, "$1, ");
    const ids = inFull.length ? inFull : joints.flatMap((one) => this.idsIn(apart, one)).filter(fits);
    if (ids.length) return { asked: [...new Set(ids)], unasked: [] };
    // Words of one language mean something else in another: "car" is French for "because".
    const { code } = languageOf(text) ?? {};
    const languages =
      code === "en" || OTHER_LANGUAGES[code] ? [code] : new Set([this.language, "en", ...Object.keys(OTHER_LANGUAGES)]);
    for (const language of languages) {
      const found = joints.map((one) => this.#matchIn(text, one, language));
      const asked = found.flatMap(({ goals }) => goals.map(({ question }) => question));
      const unasked = asked.length
        ? []
        : found.flatMap((one, i) =>
            one.unasked.map(({ quote, closest }) => ({ topic: this.#topicOf(quote, joints[i]), closest })),
          );
      if (asked.length || unasked.length) return { asked, unasked };
    }
    return { asked: [], unasked: [] };
  }

  // The questions whose own words stand in a text. "Walk without a limp" is not also "Walk ...".
  #inFull(text) {
    const folded = ` ${fold(text).text} `;
    const found = this.phrases.filter(({ words }) => folded.includes(words));
    return found
      .filter(({ words }) => !found.some((other) => other.words !== words && other.words.includes(words)))
      .map(({ question }) => question.id);
  }

  /**
   * The catalogue ids named in whatever a model wrote in a field: "knee-kneel",
   * "kneel", "knee-kneel = Kneel down and get up again; knee-pain = ...".
   */
  idsIn(field, joint = null) {
    const text = String(field ?? "").toLowerCase();
    const full = [...text.matchAll(/(?<![a-z])(knee|hip)[-_ ]([a-z]+)(?![a-z])/g)]
      .map((match) => `${match[1]}-${match[2]}`)
      .filter((id) => this.byId.has(id));
    if (full.length) return [...new Set(full)];
    const word = text.trim().replace(/[.;:"']+$/g, "");
    const short = this.questions.filter(
      (question) => suffixOf(question.id) === word || question.name.toLowerCase() === word,
    );
    const ids = short.filter((question) => !joint || question.joint === joint).map((question) => question.id);
    return ids.length ? ids.slice(0, 1) : short.slice(0, 1).map((question) => question.id);
  }

  /** The same question for the other joint, or null when it was asked for one joint only. */
  forJoint(id, joint) {
    const twin = `${joint}-${suffixOf(id)}`;
    return this.byId.has(twin) ? twin : null;
  }
}
