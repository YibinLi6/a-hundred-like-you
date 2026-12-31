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

/** The languages that have a file in languages/. In all others the English is said, and an AI translates it. */
export const LANGUAGES = ["es", "zh", "fr", "de", "it", "pt", "pl", "ro", "tr"];
const learnt = new LanguageFiles(
  english,
  (code) => import(`./languages/${code}.js`),
  (code) => `What is said about other people in "${code}" did not load, so an AI has to translate it.`,
);

/** Loads the sentences for a language, if there are any: "es" or null, from Words.language. */
export const learn = (code) => learnt.learn(LANGUAGES.filter((one) => one === code));

const NOW = "now";
/** What the records don't tell, and somebody still can tell the visitor something about. */
const FOR_A_DOCTOR = ["weight", "smoking", "drinking"];

/**
 * The sentences on one question, for somebody who writes in a language: "es", or null while it is not known. hasAges tells
 * that there are figures for each age: only while no region is left out.
 */
export function sentencesOn(question, code, { hasAges = true } = {}) {
  // A question that is new in the catalogue has no words in the other languages yet.
  const isHere = sentencesIn(code).could(question) && learnt.get(code);
  const own = isHere || english,
    main = sentencesIn(isHere ? code : "en"),
    { id } = question;
  const all = `[everyone:${id}]`;
  const ref = ({ fact, value }, kind = "everyone") => `[${kind}:${id}:${GROUPS[fact][value]}]`;
  const who = ({ fact, value, step }) => own.who(question, fact, value, { isTheirs: Boolean(step) });
  // "could kneel down and get up again ...". Of people of whom was just said that they could not: "could afterwards ..."
  // In some languages men do something in other words than women: "solos", not "solas".
  const could = ({ fact, value }) =>
    ((words) => own.bySex?.(words, value) ?? words)(
      (fact === NOW && own.afterwards?.(question)) || main.could(question),
    );
  const of = (group) => own.of(who(group), ref(group), could(group));
  const listed = (topics) =>
    (topics.length > 1 && main.join?.(topics, main.and)) ||
    [topics.slice(0, -1).join(", "), topics.at(-1)].filter(Boolean).join(` ${main.and} `);
  const topicOf = (fact) => (fact === AGE ? own.age : main.topics[fact]),
    theirTopics = listed([...question.traits, ...(hasAges ? [AGE] : [])].map(topicOf));
  const ofAll = () => (hasAges ? own.onlyAges(all) : own.oneForAll(all)); // nothing else that people said tells them apart
  // "30 more could, but with more difficulty." The first half of what became of the others. After a worry there is none.
  const more = () => {
    const [close, ...rest] = main.others(question);
    return rest.length
      ? `${close.charAt(0).toLocaleUpperCase(code ?? "en")}${close.slice(1)}${main.between[2]}`.replace(
          "{n}",
          `[partly:${id}]`,
        )
      : "";
  };

  return {
    more,

    /**
     * Why the figure of people like the visitor is another one than everyone's.
     *
     * :param found: what Groups.explain returned, for the page alone
     */
    why: (found = null) => {
      if (!question.traits.length) return ofAll();
      if (!found) return own.counted(all);
      const { kind, first, second } = found,
        atEveryone = own.everyone(all);
      const said = {
        largest: () => [of(first), atEveryone, own.largest],
        alone: () => [of(first), atEveryone, own.alone],
        both: () => [own.both(who(first), ref(first), could(first), who(second), ref(second)), atEveryone, own.equal],
        against: () => [of(first), atEveryone, own.butOf(who(second), ref(second))],
        mixed: () => [
          own.asEveryone,
          second ? own.butOfBoth(who(first), ref(first), who(second), ref(second)) : own.butOf(who(first), ref(first)),
        ],
        same: () => [own.asEveryone, own.littleDifference],
        chance: () => [main.comparisonOf(question), own.chance],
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
     * :param away: how far these figures lie apart: "hardly", "chance" or null, from apart() in groups.js. Then nobody asks
     *   what caused that
     * :param hasAll: whether each age has a figure
     * :param ending, before: the last word and the first, by their names in languages/
     * :param likeYou: for the page alone, { away } when these groups have a figure among the people who are like the visitor
     *   otherwise. Those come first then. away is as above, for their figures
     */
    by: (fact, { ends, isNamed = false, away = null, hasAll = true, ending = null, before = null, likeYou = null }) => {
      const [one, other] = ends.map((value) => ({ fact, value }));
      const atAges = (kind) => Object.keys(GROUPS[AGE]).map((value) => ref({ fact, value }, kind));
      const told = () => {
        if (fact === AGE && !isNamed && hasAll) return [own.ages(main.could(question), ...atAges()), own[away]];
        if (!other) return [(own.ofAll ?? own.of)(who(one), ref(one), could(one)), own.everyone(all), own[away]];
        if (fact === NOW) return [of(one), own.was(who(other), ref(other)), own[away]];
        return [own.bothOfAll(who(one), ref(one), could(one), who(other), ref(other)), own[away]];
      };
      const toldAlike = () => {
        if (fact === AGE && !isNamed)
          return [own.agesLikeYou(main.could(question), ...atAges("count")), own[likeYou.away]];
        if (fact === AGE)
          return [
            own.of(own.whoLikeYou(one.value), ref(one, "count"), could(one)),
            own.everyoneLikeYou(`[count:${id}]`),
            own[likeYou.away],
          ];
        const isAlone = before || ending; // that is enough to read at once
        return [
          own.bothLikeYou(who(one), ref(one, "count"), could(one), who(other), ref(other, "count")),
          own[likeYou.away],
          !isAlone && own.ofEveryone(ref(one), ref(other)),
        ];
      };
      const hasCause = !(likeYou ?? { away }).away; // nobody asks what caused a difference that is none
      return joined(
        [
          own[before] ?? main[before],
          ...(likeYou ? toldAlike() : told()),
          (hasCause || ending !== "noCause") && own[ending],
        ].filter(Boolean),
      );
    },

    /** Whether the people like the visitor can come first in this language. */
    canBeLikeYou: Boolean(own.bothLikeYou),

    /** Whether several things that people have in common can be said in this language. */
    canName: Boolean(own.whoAll),

    /**
     * How it went for people who have several things in common: "women over 80".
     *
     * :param name: what they are called in a reference
     * :param away: how far their figure lies from everyone's, as above
     * :param isFew: whether there are fewer than 100 of them, for the page alone
     */
    group: (match, name, { ending = null, before = null, away = null, isFew = false } = {}) => {
      const who = own.whoAll(question, match),
        can = could({ fact: NOW in match ? NOW : null, value: match.sex });
      const told = isFew ? own.tooFew(who) : own.of(who, `[everyone:${id}:${name}]`, can);
      return joined(
        [
          own[before] ?? main[before],
          told,
          own.everyone(all),
          !isFew && own[away],
          !isFew && (!away || ending !== "noCause") && own[ending],
        ].filter(Boolean),
      );
    },

    /** That there are no figures for each age while a region is left out. */
    noAges: own.noAges,

    /** That a question can't be counted by a fact, and what it can be counted by. */
    notBy: (fact) => (question.traits.length ? own.notBy(topicOf(fact), theirTopics) : ofAll()),

    /** That the records say nothing about something, such as weight, and what the page can count by instead. */
    notTold: (what) => {
      if (what === "onTheirOwn") return own.onTheirOwn;
      return joined(
        [
          own.notTold(own.untoldOf[what]),
          FOR_A_DOCTOR.includes(what) && own.askThem,
          question.traits.length > 0 && own.countsBy(theirTopics),
        ].filter(Boolean),
      );
    },

    /** For somebody who has lost hope: how many could, how many more with some trouble, and that it is no forecast. */
    hope: (group = "like_me") => joined([main.figureOf(question, group), more(), main.notAForecast]),
  };
}
