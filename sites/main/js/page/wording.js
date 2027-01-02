// The page's own short phrases. Results are never phrased here: they come from shared/count/sentences.js.

import { everyText, list, Sentence, spokenNow, t } from "../../ui/translate.js";
import { HER, THEM } from "./whose.js";

/** "Kneel down and get up again" in the middle of a sentence. */
export const lower = (sentence) =>
  sentence.changed((text, i, { region }) =>
    i === 0 ? text.charAt(0).toLocaleLowerCase(region) + text.slice(1) : text,
  );

/**
 * What people were asked about a goal: { when, what }. Most questions were asked before and after, and
 * the visitor will be asked them about now. Worries and the overall result came up only afterwards, and
 * then `when` says so.
 */
export function askedOthers({ nowQuestion, name }) {
  if (!nowQuestion) return { when: t`Asked only afterwards:`, what: t(name) };
  return { when: "", what: t(apart(nowQuestion).ask.replace(/,? now\b/, "")) };
}

/** "Can you wash now? Count only trouble because of your knee.": the question, and what goes with it. */
export function inTwo(text) {
  const { ask, rest } = apart(text);
  return { ask: t(ask), rest: rest && t(rest) };
}

function apart(text) {
  const [, ask, rest] = /^(.*?\?)\s*(.*)$/s.exec(text) ?? [text, text, ""];
  return { ask, rest };
}

/** A goal in two or three words, for "Next: sleep", by what its id says after the joint. */
const IN_SHORT = {
  kneel: t`kneeling`,
  pain: t`pain`,
  sudden: t`sudden pain`,
  night: t`sleep`,
  wash: t`washing`,
  transport: t`getting about`,
  walk: t`walking`,
  stand: t`standing up`,
  limp: t`limping`,
  work: t`everyday work`,
  giveway: t`a knee that gives way`,
  shop: t`shopping`,
  stairs: t`stairs`,
  socks: t`socks`,
  better: t`was it better?`,
  result: t`were they pleased?`,
  again: t`another operation`,
  readmitted: t`back in hospital`,
  wound: t`the wound`,
  urine: t`passing water`,
  bleeding: t`bleeding`,
  allergy: t`reactions to drugs`,
};
const topic = (id) => id.slice(id.indexOf("-") + 1);
export const short = ({ id, name }) => IN_SHORT[topic(id)] ?? lower(t(name));

/** What both desks have advice for. For the other goals, such as "back in hospital", that would be the wrong word. */
const WITH_TIPS = new Set([
  "kneel",
  "pain",
  "night",
  "wash",
  "transport",
  "walk",
  "stand",
  "work",
  "shop",
  "stairs",
  "socks",
]);
/** What one gets from a desk about a goal, for a button, or null. */
export const tipsFor = (goal) => (WITH_TIPS.has(topic(goal.id)) ? t`Tips for ${short(goal)}` : null);

/** What went wrong for some, for a line with their number. */
const WRONG = {
  wound: t`Trouble with the wound`,
  urine: t`Trouble passing water`,
  allergy: t`A reaction to a drug`,
  bleeding: t`Bleeding`,
  readmitted: t`Back in hospital`,
  "knee-again": t`Another operation on the same knee`,
  "hip-again": t`Another operation on the same hip`,
};
export const wentWrong = (id) => WRONG[id] ?? WRONG[topic(id)];

/** The two joints as the visitor speaks of them, on buttons. */
export const MY_JOINT = { knee: t`My knee`, hip: t`My hip` };

/** The two partner desks in the middle of a sentence. */
export const DESKS = { evidence: t`the evidence desk`, recovery: t`the recovery desk` };

/** What all the answers together tell, as a heading above them. */
const TOLD = {
  pain: t`How much pain?`,
  sudden: t`How often?`,
  night: t`How often?`,
  walk: t`How long?`,
  stand: t`How painful?`,
  limp: t`How often?`,
  giveway: t`How often?`,
  work: t`How much?`,
  better: t`How much better?`,
  result: t`How good?`,
};
export const told = ({ id, answers }) => TOLD[topic(id)] ?? (answers.length > 2 ? t`How easily?` : t`How many?`);

/**
 * The same with the words of every text in it changed. English does that by the rules below: change(text).
 * The file of another language says what becomes of which of its words, under this name.
 */
const reworded = (said, change, name, whose) =>
  everyText(said, (text) =>
    text instanceof Sentence
      ? text.changed((words, i, language) =>
          language[name]
            ? outsideQuotes(words, (rest) =>
                inHers(exchanged(rest, language[name], whose && String(t(whose))), language),
              )
            : inTheir(change(words)),
        )
      : inTheir(change(text)),
  );

/** What the visitor said stands in quotation marks. It stays as it is, and only the rest is changed. */
const outsideQuotes = (text, change) =>
  text
    .split(/(“[^”]*”|"[^"]*"|«[^»]*»)/)
    .map((part, i) => (i % 2 ? part : change(part)))
    .join("");

/** Exchanges words for others: { "como usted": "como su {1}" }. Of two that fit, the first counts. */
function exchanged(text, others, person) {
  const words = Object.keys(others).find((one) => text.includes(one));
  if (!words) return text;
  return text
    .split(words)
    .map((rest) => exchanged(rest, others, person))
    .join(others[words].replace("{1}", person));
}

/**
 * Our sentences speak of "people like you". To somebody who asks for their mum they say "people like
 * your mum". What the visitor said is still what they said.
 *
 * :param said: a text, or anything with texts in it, such as what sayAnswer() gave
 * :param whose: "mum", or null when the visitor asks for themselves (see whose.js)
 */
export const forWhom = (said, whose) =>
  whose ? reworded(said, (text) => aboutTheirs(text, whose), "forWhom", whose) : said;

const aboutTheirs = (text, whose) =>
  text
    .replace(/\bYou (can|have)\b/g, (_, verb) => `Your ${whose} ${verb === "have" ? "has" : verb}`)
    .replace(/(?<=\blike )you\b|\byou\b(?! (?:said|count)\b)/g, `your ${whose}`);

/** The words for "people like you" in what the guide says, in the languages of the page. */
const LIKE_YOU = {
  en: /\b(?:people|women|men|patients)(?: otherwise| who started out| started out)? like you\b(?! (?:said|and|who (?:care|help|look|ask|support))\b)/gi,
  es: /\b(?:personas|gente|mujeres|hombres|pacientes)(?: [^.,;:?!()]{0,60}\b(?:estaban|estaba|están|está))? como usted\b(?! (?:dijo|dice|y|que (?:cuidan|ayudan))\b)/gi,
  zh: /[和跟与像]您(?=(?:情况|条件)?(?:相近|相似|类似|差不多|一样|这样)的(?:人|患者|病人|女性|男性))/g,
};
/**
 * What the guide says, for somebody who asks for their mum: "people like your mum", as everywhere on the page. Every other
 * "you" in it speaks to the visitor, and what somebody wrote is quoted as it is.
 */
export function peopleLikeTheirs(said, whose) {
  const language = spokenNow(),
    likeYou = whose && LIKE_YOU[language.code];
  if (!likeYou) return said;
  const theirs = (words) =>
    language.forWhom
      ? inHers(exchanged(words, language.forWhom, String(t(whose))), language)
      : inTheir(aboutTheirs(words, whose));
  return outsideQuotes(said, (text) => text.replace(likeYou, theirs));
}

/** The same sentences on the sheet, where the visitor speaks: "people like me", "people like my mum". */
export const asMe = (said, whose = null) =>
  reworded(
    said,
    (text) =>
      (whose
        ? aboutTheirs(text, whose).replaceAll(`your ${whose}`, `my ${whose}`).replaceAll(`Your ${whose}`, `My ${whose}`)
        : text
      )
        .replace(/\bYou (can|have)\b/g, "I $1")
        .replace(/(?<!\blike )\byou said\b/g, "I said")
        .replace(/\byou\b(?! count\b)/g, "me"), // "if you count those who ..." speaks to nobody in particular
    whose ? "asTheirs" : "asMe",
    whose,
  );

/** What somebody does, in the words of our cards: "I live alone", "if I limp". */
const DOES = {
  want: "wants",
  live: "lives",
  limp: "limps",
  get: "gets",
  choose: "chooses",
  hope: "hopes",
  know: "knows",
  go: "goes",
  take: "takes",
  need: "needs",
  forget: "forgets",
};

/** The same for more than one, and for somebody whom nobody has named: "They live alone". */
const THEY = {
  is: "are",
  has: "have",
  does: "do",
  ...Object.fromEntries(Object.entries(DOES).map(([many, one]) => [one, many])),
};
const CAN = "can|could|did|may|might|must|should|will|would";
/** How the two of them are spoken of who have no word of their own, and what that makes of a verb. */
const ALONE = {
  [THEM]: { they: "they", their: "their", verb: (one) => THEY[one] ?? one },
  [HER]: { they: "she", their: "her", verb: (one) => one },
};
const like = (one, other) => (/^[A-Z]/.test(one) ? other.charAt(0).toUpperCase() + other.slice(1) : other);
/**
 * The rules here put "your" or "my" before every person. Of somebody without a word (THEM and HER in whose.js) they would
 * say "your them wants", "should my them" and "my them's knee": that is "they want", "should they" and "their knee".
 */
const inTheir = (text) => Object.entries(ALONE).reduce(alone, text);
const alone = (text, [them, { they, their, verb: agreed }]) =>
  text
    .replace(
      new RegExp(`\\b(is|has|does|${CAN}) (?:my|your) ${them}\\b(?!')`, "gi"),
      (_, verb) => `${like(verb, agreed(verb.toLowerCase()))} ${they}`,
    )
    .replace(
      new RegExp(
        `(?<!\\b(?:about|as|for|from|like|of|on|than|to|with) )\\b(my|your) ${them} (most )?(${Object.keys(THEY).join("|")}|${CAN})\\b`,
        "gi",
      ),
      (_, my, most = "", verb) => `${like(my, they)} ${most}${agreed(verb)}`,
    )
    .replace(new RegExp(`\\b(if|once|that|when) (?:my|your) ${them}\\b(?!')`, "gi"), `$1 ${they}`)
    .replace(new RegExp(`\\b(my|your) ${them}('s)?`, "gi"), (_, my, of) => like(my, of ? their : them));
/** Other languages say in their file what becomes of their "your" and "my" before the word for her: { "su ella": "ella" }. */
const inHers = (text, { hers = {} }) =>
  Object.entries(hers).reduce((all, [owned, her]) => all.replaceAll(owned, her), text);
/** The same for a sentence with a gap for them: "Answer for your {1}." */
export const smooth = (sentence) =>
  sentence.changed((text, i, language) => (language.hers ? inHers(text, language) : inTheir(text)));

/**
 * What the patient says or asks, on a sheet for somebody else: "What could make this more likely for
 * me?" becomes "... for my mum?". What the visitor said is quoted as it is, and the one card for those
 * who help at home is about the visitor.
 */
export const fromMe = (said, whose) =>
  whose ? reworded(said, (text) => aboutThem(text, whose), "fromMe", whose) : said;

function aboutThem(text, whose) {
  if (new RegExp(`\\b${whose in ALONE ? "my " : ""}${whose}\\b`, "i").test(text) || /\bI will be helping\b/.test(text))
    return text;
  const them = `my ${whose}`;
  const said = (words) =>
    words
      .replace(/\bI said\b/g, "\0")
      .replace(/\b([Mm])y\b/g, (_, m) => `${m}y ${whose}'s`)
      .replace(/\bme\b/g, them)
      .replace(/\b(can|could|did|may|must|should|will|would) I\b/gi, (_, verb) => `${verb} ${them}`)
      .replace(/\b([Dd])o I\b/g, (_, d) => `${d}oes ${them}`)
      .replace(/\b([Aa])m I\b/g, (_, a) => `${a === "A" ? "I" : "i"}s ${them}`)
      .replace(/\bI(?:'m| am)\b/g, `${them} is`)
      .replace(/\bI have\b/g, `${them} has`)
      .replace(
        new RegExp(`\\bI (most )?(${Object.keys(DOES).join("|")})\\b`, "g"),
        (_, most = "", verb) => `${them} ${most}${DOES[verb]}`,
      )
      .replace(/\bI\b/g, them)
      .replace(/(^|[.?] )my\b/g, "$1My")
      .replace(/\0/g, "I said");
  const whole = outsideQuotes(text, said);
  // "Which movements should my mum avoid with the new hip?", and not "with my mum's new hip" once more.
  let isNamed = false;
  return whole.replace(new RegExp(`\\b([Mm])y ${whose}('s(?! own\\b))?`, "g"), (words, m, of) => {
    const isAgain = isNamed && of;
    isNamed = true;
    return isAgain ? `${m === "M" ? "T" : "t"}he` : words;
  });
}

/** So much of what somebody said is told again next to a number, in characters, and so much of each when they said several things. */
const LONGEST = 60,
  EACH = 30;
/** What says nothing of the wish itself takes the room of what does. */
const OPENING =
  /^(?:(?:i want |i(?:['’]d| would) like |to )?(?:to )?be(?:ing)? able to |(?:i want|i(?:['’]d| would) like) to |(?:quiero|quisiera|me gustaría|poder) (?:poder )?(?:volver a )?)/i;
const shortened = (quote, most) => (quote.length > most ? `${quote.slice(0, most).replace(/\s+\S*$/u, "")}…` : quote);

/**
 * That a number is about the closest question and not about what they said: { whole, brief, paper }. brief is for a line
 * that has no room for more, and paper for the sheet. In the first two their words are { text }, so that a page can
 * give them a direction of their own. Of many things these two name only the first. Null when they were asked about just that.
 *
 * :param wishes: their words, from Visit.standsFor
 */
export function onlyClosest(wishes) {
  if (wishes.length === 0) return null;
  const { length } = wishes,
    most = length === 1 ? LONGEST : EACH,
    isMany = length > 3;
  const named = wishes.slice(0, isMany ? 2 : 3).map((quote) => ({ text: t`“${shortened(quote, most)}”` }));
  const [first, ...others] = wishes.map((quote) => t`“${quote.replace(OPENING, "")}”`);
  return {
    whole: t`Nobody was asked about ${list(isMany ? [...named, t`${length - 2} more things you said`] : named, "disjunction")}. This is the closest question.`,
    brief:
      length > 2
        ? t`Closest question to ${{ text: first }} and ${others.length} more`
        : t`Closest question to ${{ text: list([first, ...others]) }}`,
    paper: t`The closest question to ${list(wishes.map((quote) => t`“${shortened(quote, LONGEST)}”`))}, which nobody was asked about.`,
  };
}

/** What the page says in more than one place. */
export const SAY = {
  /** At every question about the visitor. */
  stays: t`Your answer stays on this page.`,
  /** Everywhere else. */
  promise: t`The AI reads what you type and the goals on your list. Your answers about yourself never leave this page.`,
  forecast: t`These are other people's results, not a forecast for me.`,
  risks: t`What is my own risk of these?`,
};

/**
 * What goes out, in the sentence that stands under their own words, where "these words" would be taken for theirs. A
 * letter that is no question is still called words.
 */
export function whatGoes(offers) {
  if (!offers.every(({ request }) => request.endsWith("?"))) return t`We send only these words.`;
  return offers.length > 1 ? t`We send only these questions.` : t`We send only this question.`;
}
