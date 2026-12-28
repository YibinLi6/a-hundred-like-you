// What the page can tell a visitor by itself: whole sentences with a reference where a figure
// stands, in the visitor's language when it is one of those in languages/. For other languages
// an AI has to translate the English ones.
//
// They are the same for every visitor, because an AI may read them later in the visit, and a figure
// for "people like you" would tell it what somebody tapped. Where the taps make a difference, a
// second version is for the page alone: see withTheTaps().

import { joined } from "../agents/caption.js";
import { LanguageFiles } from "../agents/language-files.js";
import { describeGroup } from "../count/say.js";
import { shortName } from "../agents/hospital-names.js";
import english from "./languages/en.js";

const LONGEST_QUOTE = 60; // characters. What is longer gets lost on the way through a model
/** The worries people were asked about, in the order in which they are told. */
const WORRIES = ["wound", "urine", "allergy", "bleeding", "readmitted", "again"];

const learnt = new LanguageFiles(
  english,
  (code) => import(`./languages/${code}.js`),
  (code) => `The page's sentences in "${code}" did not load, so an AI has to translate them.`,
);

/** Loads the sentences for a language, if there are any: "es" or null, from Words.language. */
export const learn = (code) => learnt.learn([code]);

/** A site from siteOf() in partners.js, with the name that a caption in this language gives it. */
export function named(site, code) {
  const own = learnt.get(code) ?? english;
  const short = site.kind === "hospital" ? own.desks.hospital(placeIn(own, site.place)) : own.desks[site.kind];
  return short ? { ...site, short } : site;
}

/** Whether the sentences of a language are here. */
export const speaks = (code) => learnt.get(code) !== undefined;

const jointsOf = (joint) => (joint ? [joint] : ["knee", "hip"]);

/** The questions behind the answer to "What can go wrong?", for a joint or for both. */
export const worriesOf = (joint) => jointsOf(joint).flatMap((one) => WORRIES.map((worry) => `${one}-${worry}`));

/** The questions behind the answer to "Does it work?" */
export const overallOf = (joint) => jointsOf(joint).map((one) => `${one}-better`);

// The start of a long quote, up to the last whole word.
function inQuotes(quote) {
  const start = quote.length > LONGEST_QUOTE ? `${quote.slice(0, LONGEST_QUOTE).replace(/\s+\S*$/u, "")}…` : quote;
  return `"${start}"`;
}

const capital = (text) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** A hospital in the middle of a sentence. Only in English some have an article: "at the Royal Wolverhampton". */
const placeIn = (say, place) => (say === english ? place : place.replace(/^the /, ""));
/** A region there: "the North East", and "London". */
const regionIn = (say, name) => (say === english && !/^(?:London|Yorkshire)/.test(name) ? `the ${name}` : name);

// What there is to say of a question by age. Where it mattered, the catalogue has it as a note: "People under 60 said this
// a little less often."
const byAge = ({ note = "" }, hasAges) =>
  /^People under 60 /.test(note) ? "young" : /^People aged 80 or over /.test(note) ? "old" : hasAges ? "each" : "none";

/** The sentences for somebody who writes in a language: "es", or null while it is not known. */
export function sentencesIn(code) {
  const own = learnt.get(code) ?? english;
  const listed = (items, last) => {
    const all = [...new Set(items)];
    if (all.length < 2) return all.join("");
    return own.join?.(all, last) ?? `${all.slice(0, -1).join(", ")} ${last} ${all.at(-1)}`;
  };
  // "Kneel and scrub the floor" also stands in "I want to kneel and scrub the floor". Two questions can fit that, but it is one wish.
  const apart = (words) => words.filter((one) => !words.some((other) => other !== one && other.includes(one)));
  const quotes = (words, last) => listed(apart(words).map(inQuotes), last);
  // A figure without some regions says so. Otherwise a part of England would pass for all of it.
  const missing = (regions = []) =>
    regions.length
      ? own.missing(
          listed(
            regions.map((name) => regionIn(own, name)),
            own.and,
          ),
        )
      : "";
  // "30 more could, but with more difficulty, and 58 could not."
  const inOne = (clauses) => {
    const [comma, last, stop] = own.between;
    return capital(`${[clauses.slice(0, -1).join(comma), clauses.at(-1)].filter(Boolean).join(last)}${stop}`);
  };
  // A question that is new in the catalogue has no words in the other languages yet.
  const about = (question, compose) => {
    const say = own.could(question) ? own : english;
    return compose(say, say.could(question), say.when(question));
  };

  // The groups of a figure, each as its reference in a clause. people as in behind().
  const groupsOf =
    ({ id }, people) =>
    (pairs) =>
      pairs
        .filter(([what]) => !people || people[what]?.people > 0)
        .map(([what, text]) => text.replace("{n}", `[${what}:${id}]`));
  // "30 more could, but with more difficulty", "58 could not"
  const othersIn = (say, question, groups) =>
    groups(say.others(question).map((text, i, { length }) => [i === length - 1 ? "rest" : "partly", text]));
  const figureOf = (question, group = "like_me") =>
    about(question, (say, could, when) =>
      group === "everyone"
        ? say.everyone(`[everyone:${question.id}]`, could, when)
        : say.likeYou(`[count:${question.id}]`, could, when),
    );

  return {
    ...own,

    /** "New knee: When can I drive again?" "New knee, kneel down and get up again: What helps?" */
    labelled: (about, text) => own.labelled?.(about, text) ?? `${about.join(", ")}: ${text}`,

    /** "[count:knee-kneel] of 100 people like you could kneel down and get up again, about ..." */
    figureOf,

    /**
     * What somebody hears who asks how many could do something: one question with what became of the others, or two.
     *
     * :param isForecast: they ask what will become of them
     * :param people: as in behind()
     */
    counted: ([question, second], isForecast = false, people = null) => {
      const others =
        second || isForecast ? [] : othersIn(own.could(question) ? own : english, question, groupsOf(question, people));
      return joined([
        figureOf(question),
        second ? figureOf(second) : "",
        others.length ? inOne(others) : "",
        isForecast ? own.notAForecast : "",
      ]);
    },

    /**
     * The same for everyone, while the visitor has not told enough for anybody to be like them.
     *
     * :param joint: the joint they mean, or null when there is a figure for each
     * :param leftOut: the names of the regions that are not in these figures, from Visit.leftOutOf
     */
    ofAll: (questions, { joint, leftOut }) =>
      joined([
        ...questions.map((question) => figureOf(question, "everyone")),
        missing(leftOut),
        ...(!joint && questions.length > 1
          ? [own.ofEveryone, own.whichJoint]
          : questions.some(({ traits }) => traits.length)
            ? [own.ofEveryone, own.thenLikeYou]
            : []),
      ]),

    /** How the figure of people like the visitor compares with everyone's. */
    comparisonOf: (question) =>
      about(question, (say, could) => say.compared(`[count:${question.id}]`, could, `[everyone:${question.id}]`)),

    /**
     * What became of the others, and for how many it was better than before the operation: the answer
     * to "Only 12?".
     *
     * :param people: what Visit.beyond returned, for the page alone. Then a group with nobody in it is
     *   left out, but that nobody did worse than before is said. Without it all groups are named
     */
    behind: (question, people = null) => {
      const say = own.could(question) ? own : english;
      const groups = groupsOf(question, people),
        others = othersIn(say, question, groups);
      if (!question.traits.includes("now") || (people && !people.same)) return others.length ? inOne(others) : "";
      const [better, same, worse, onlySame, noneWorse] = say.thanBefore;
      const hasBetter = !people || people.better.people > 0;
      const change = groups([
        ["better", better],
        ["same", hasBetter ? same : onlySame],
        ["worse", worse],
      ]);
      if (people && !people.worse.people) change.push(noneWorse);
      return joined([others, change].filter((clauses) => clauses.length).map(inOne));
    },

    /**
     * Who "people like you" are: what they have in common, and how old they were.
     *
     * :param hasAges: whether the page can count this question for each age: see Visit.hasAges
     * :param shown: what Visit.shown returned, for the page alone
     */
    alike: (question, hasAges, shown = null) => {
      const age = own.ages({ joint: question.joint, byAge: byAge(question, hasAges) });
      if (shown?.tooFew) return joined([own.tooFew, age]);
      const n = `[people:${question.id}]`;
      const step = shown?.answer.steps[shown.step];
      const traits = shown ? (step?.traits ?? []) : question.traits;
      if (!traits.length) return joined([own.everybody(n, question.joint), age]);
      if (step && own === english) return joined([`These are ${n} ${describeGroup(question, step)}.`, age]);
      return joined([
        own.sameAnswers(
          n,
          listed(
            traits.map((trait) => own.topics[trait]),
            own.and,
          ),
        ),
        age,
      ]);
    },

    /** How old the people behind a figure were, for somebody who asks whether they are too old. */
    agesOf: (question, hasAges) => own.ages({ joint: question.joint, byAge: byAge(question, hasAges) }),

    /**
     * Whether the operation does any good: how many said that they were much better.
     *
     * :param questions: that question, for one joint or for both
     * :param leftOut: the names of the regions that are not in these figures, from Visit.leftOutOf
     */
    worksFor: (questions, leftOut) =>
      joined([
        ...questions.map((question) =>
          about(question, (say, could, when) => say.everyone(`[everyone:${question.id}]`, could, when)),
        ),
        missing(leftOut),
        own.notAForecast,
      ]),

    /** The same the other way round, for somebody who asks how many were worse. The guide's bar shows two lines, so those come first. */
    worseAfter: (questions, leftOut) =>
      joined([
        ...questions.map((question) => {
          const [worse, much] = own.worseFirst(question.joint),
            [little] = own.others(question),
            ref = `everyone:${question.id}`;
          return inOne([
            own.everyone(`[${ref}:rest]`, worse, own.when(question)).replace(/[.。]$/, ""),
            little.replace("{n}", `[${ref}:partly]`),
            much.replace("{n}", `[${ref}]`),
          ]);
        }),
        missing(leftOut),
      ]),

    /** What can go wrong, and how often. While nobody has said which joint it is, for both. `leftOut` as above. */
    risks: (joint, leftOut) => {
      const of = (one) => Object.fromEntries(WORRIES.map((worry) => [worry, `[everyone:${one}-${worry}]`]));
      const first = joint ?? "knee";
      const when = capital(own.when({ kind: "goal", joint: first }));
      const said = own.wentWrong({ when, joint: first, ...of(first) });
      return joined(
        joint
          ? [said, missing(leftOut), own.notCounted]
          : [said, own.withHips(listed(Object.values(of("hip")), own.and)), missing(leftOut)],
      );
    },

    /**
     * What a hospital's own desk gave: its figure with what is usual next to it, or why there is
     * none, and all of England instead. England's figure never stands next to a hospital's: people
     * there may have started out differently, and chance alone moves the figure of one hospital.
     *
     * :param figure: what Visit.showHospital returned
     */
    atHospital: (question, { ref, name, ok, figure, leftOut, england, usual }) =>
      about(question, (say, could, when) => {
        const place = placeIn(say, shortName(name));
        if (!ok) return say.unreadable;
        const why = leftOut ? say.notUsed(place) : !figure && say.tooFewThere(place);
        if (why)
          return joined([
            why,
            ...(england ? [say.inEngland(`[everyone:${question.id}]`, could), missing(england.leftOut)] : []),
          ]);
        const [middle, low, high] = ["usual", "low", "high"].map((what) => `[${ref}:${what}]`);
        const first = say.there(`[${ref}]`, place, could, when);
        if (!usual) return joined([first, say.noUsual]);
        const isUsual = say.usual(middle, question.traits.length > 0);
        if (usual.maybeTheForm) return joined([first, capital(say.form(isUsual))]);
        return joined([
          first,
          { inside: say.within, outside: say.outside, far: say.far }[usual.where](isUsual, low, high),
        ]);
      }),

    /** That nobody with this joint was asked these questions. Only people with the other one were. */
    notWith: (joint, questions) =>
      own.notWith(
        joint,
        listed(
          questions.map(({ id }) => own.onlyThere[id.replace(/^\w+?-/, "")]),
          own.or,
        ),
      ),

    /** The nearest question to something nobody was asked about. */
    closestTo: (question) => about(question, (say, could) => say.closest(question, could)),

    /**
     * What was heard, in one sentence. Both are lists of the visitor's own words.
     *
     * :param asked: what people were asked about
     * :param never: what nobody was asked about
     */
    whatWasHeard: (asked, never) => {
      const others = quotes(never, own.or);
      if (!asked.length) return never.length ? own.nobodyAsked(others) : own.thereAlready;
      return never.length ? own.heardBut(quotes(asked, own.and), others) : own.heard(quotes(asked, own.and));
    },
  };
}

/**
 * A ready sentence as the page shows it. Some depend on the group on stage, which no AI hears of:
 * there may be too few people like the visitor, or nobody who did worse than before. Any other text
 * comes back as it is.
 */
export function withTheTaps(visit, text) {
  const say = sentencesIn(visit.finder.language);
  for (const question of visit.counted()) {
    if (text === say.behind(question)) return say.behind(question, visit.beyond(question.id));
    const hasAges = visit.hasAges(question.id);
    if (text === say.alike(question, hasAges)) return say.alike(question, hasAges, visit.shown(question.id));
    const counted = say.counted([question]);
    if (text.includes(counted))
      return text.replace(counted, () => say.counted([question], false, visit.beyond(question.id)));
  }
  return text;
}
