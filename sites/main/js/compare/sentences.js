// What is said when a figure has been counted again for other people: whole sentences with a reference where a figure
// stands, in the visitor's language when it is one of those in languages/.
//
// Like all that an AI may read later (../sentences.js), they are the same for every visitor. Where the visitor's own
// answers make a difference, there is a second one for the page alone.

import { joined } from "../../agents/caption.js";
import { LanguageFiles } from "../../agents/language-files.js";
import { sentencesIn } from "../sentences.js";
import { AGE, GROUPS } from "./groups.js";
import english from "./languages/en.js";

const learnt = new LanguageFiles(english, (code) => import(`./languages/${code}.js`), (code) => `What is said about other people in "${code}" did not load, so an AI has to translate it.`);

/** Loads the sentences for a language, if there are any: "es" or null, from Words.language. */
export const learn = (code) => learnt.learn([code]);

const NOW = "now";
/** What nobody was asked about, and somebody still can tell the visitor something about. */
const FOR_A_DOCTOR = ["weight", "smoking", "drinking"];

/** The sentences on one question, for somebody who writes in a language: "es", or null while it is not known. */
export function sentencesOn(question, code) {
  // A question that is new in the catalogue has no words in the other languages yet.
  const isHere = sentencesIn(code).could(question) && learnt.get(code);
  const own = isHere || english, main = sentencesIn(isHere ? code : "en"), { id } = question;
  const all = `[everyone:${id}]`;
  const ref = ({ fact, value }, kind = "everyone") => `[${kind}:${id}:${GROUPS[fact][value]}]`;
  const who = ({ fact, value, step }) => own.who(question, fact, value, { isTheirs: Boolean(step) });
  // "could kneel down and get up again ...". Of people of whom was just said that they could not: "could afterwards ..."
  const could = (group) => (group.fact === NOW && own.afterwards?.(question)) || main.could(question);
  const of = (group) => own.of(who(group), ref(group), could(group));
  const listed = (topics) => main.join?.(topics.slice(0, -1), topics.at(-1)) ?? [topics.slice(0, -1).join(", "), topics.at(-1)].filter(Boolean).join(` ${main.and} `);
  const topicOf = (fact) => (fact === AGE ? own.age : main.topics[fact]), theirTopics = listed(question.traits.map(topicOf));
  // "30 more could, but with more difficulty." The first half of what became of the others. After a worry there is none.
  const more = () => {
    const [close, ...rest] = main.others(question);
    return rest.length ? `${close.charAt(0).toLocaleUpperCase(code ?? "en")}${close.slice(1)}${main.between[2]}`.replace("{n}", `[partly:${id}]`) : "";
  };

  return {
    more,

    /**
     * Why the figure of people like the visitor is another one than everyone's.
     *
     * :param found: what Groups.explain returned, for the page alone
     */
    why: (found = null) => {
      if (!question.traits.length) return own.oneForAll(all);
      if (!found) return own.counted(all);
      const { kind, first, second } = found, atEveryone = own.everyone(all);
      const said = {
        largest: () => [of(first), atEveryone, own.largest],
        alone: () => [of(first), atEveryone, own.alone],
        both: () => [own.both(who(first), ref(first), could(first), who(second), ref(second)), atEveryone, own.equal],
        against: () => [of(first), atEveryone, own.butOf(who(second), ref(second))],
        mixed: () => [own.asEveryone, second ? own.butOfBoth(who(first), ref(first), who(second), ref(second)) : own.butOf(who(first), ref(first))],
        same: () => [own.asEveryone, own.littleDifference],
        few: () => [main.tooFew, first && of(first)],
        untold: () => [own.untold],
      }[kind]();
      return joined(said.filter(Boolean));
    },

    /**
     * How it went for the groups of one fact: women and men, or those who could not kneel before and those who could.
     *
     * :param ends: the one or two groups that are named, by their value: see Groups.ends
     * :param isNamed: whether the visitor named the first of them
     * :param isHardly: whether the figure of that age is much the same as everyone's
     * :param hasAll: whether each age has a figure
     * :param ending, before: the last word and the first, by their names in languages/
     * :param canCompare: whether there is a figure for those like the visitor otherwise, for the page alone
     */
    by: (fact, { ends, isNamed = false, isHardly = false, hasAll = true, ending = null, before = null, canCompare = true }) => {
      const [one, other] = ends.map((value) => ({ fact, value }));
      const told = () => {
        if (fact === AGE && !isNamed && hasAll) return [own.ages(main.could(question), ...Object.keys(GROUPS[AGE]).map((value) => ref({ fact, value })))];
        if (!other || (isNamed && (fact === AGE || fact === NOW))) return [of(one), own.everyone(all), isHardly && own.hardly];
        if (fact === AGE || fact === NOW) return [of(one), own.was(who(other), ref(other))];
        const isAlone = ending === "noPromise" || before || question.traits.length < 2 || !canCompare;
        return [own.both(who(one), ref(one), could(one), who(other), ref(other)), !isAlone && own.otherwise(who(one), ref(one, "count"), who(other), ref(other, "count"))];
      };
      return joined([own[before] ?? main[before], ...told(), own[ending]].filter(Boolean));
    },

    /** Whether several things that people have in common can be said in this language. */
    canName: Boolean(own.whoAll),

    /**
     * How it went for people who have several things in common: "women over 80".
     *
     * :param name: what they are called in a reference
     * :param isFew: whether there are fewer than 100 of them, for the page alone
     */
    group: (match, name, { ending = null, before = null, isFew = false } = {}) => {
      const who = own.whoAll(question, match), can = (NOW in match && own.afterwards?.(question)) || main.could(question);
      const told = isFew ? own.tooFew(who) : own.of(who, `[everyone:${id}:${name}]`, can);
      return joined([own[before] ?? main[before], told, own.everyone(all), !isFew && own[ending]].filter(Boolean));
    },

    /** That a question can't be counted by a fact, and what it can be counted by. */
    notBy: (fact) => (question.traits.length ? own.notBy(topicOf(fact), theirTopics) : own.oneForAll(all)),

    /** That nobody was asked about something, such as weight, and what they were asked about. */
    notAsked: (what) => joined([own.notAsked(own.unasked[what], theirTopics || null), ...(FOR_A_DOCTOR.includes(what) ? [own.askThem] : [])]),

    /** For somebody who has lost hope: how many could, how many more with some trouble, and that it is no forecast. */
    hope: (group = "like_me") => joined([main.figureOf(question, group), more(), main.notAForecast]),
  };
}
