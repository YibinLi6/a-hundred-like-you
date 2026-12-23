// Who a group of people is, in words: "women with a disability who could not kneel down and get up
// again". The catalogue has the answers as a visitor taps them, about today. Here they are put the
// way you talk about other people, before their operation.

import { inEnglish, piecesInEnglish, t } from "../ui/translate.js";

/** What people could do or felt before, by goal and by their answer from 0 (worst) to 4 (best). */
const BEFORE = {
  kneel: difficulty("kneel down and get up again"),
  shop: difficulty("do the household shopping on their own"),
  socks: difficulty("put on their own socks, stockings or tights"),
  stairs: { knee: difficulty("walk down a flight of stairs"), hip: difficulty("climb a flight of stairs") },
  wash: trouble("wash and dry themselves", "washing and drying themselves"),
  transport: trouble("get in and out of a car or use public transport", "getting in and out of a car or using public transport"),
  pain: (joint) => ["severe", "moderate", "mild", "very mild", "no"].map((pain) => `usually had ${pain} pain in the ${joint}`),
  night: (joint) => [
    `had ${joint} pain in bed every night`,
    `had ${joint} pain in bed most nights`,
    `had ${joint} pain in bed on some nights`,
    `had ${joint} pain in bed on one or two nights in four weeks`,
    `had no ${joint} pain in bed`,
  ],
  sudden: (joint) => [
    `had sudden, sharp ${joint} pain every day`,
    `had sudden, sharp ${joint} pain most days`,
    `had sudden, sharp ${joint} pain on some days`,
    `had sudden, sharp ${joint} pain on one or two days in four weeks`,
    `had no sudden, sharp ${joint} pain`,
  ],
  walk: [
    "could not walk without severe pain",
    "could walk only around the house",
    "could walk for 5 to 15 minutes",
    "could walk for 16 to 30 minutes",
    "could walk for more than 30 minutes",
  ],
  stand: (joint) => ["unbearable", "a lot of", "moderate", "slight", "no"].map((pain) => `had ${pain} pain in the ${joint} when standing up from a chair`),
  limp: (joint) => ["limped all the time", "limped most of the time", "often limped", "limped only sometimes or just at first", "rarely or never limped"]
    .map((limped) => `${limped} because of the ${joint}`),
  work: [
    "could not do their usual work because of the pain",
    "were held back a great deal in their usual work by the pain",
    "were held back moderately in their usual work by the pain",
    "were held back a little in their usual work by the pain",
    "were not held back in their usual work by pain",
  ],
  giveway: (joint) => [
    `felt all the time that the ${joint} might give way`,
    `felt most of the time that the ${joint} might give way`,
    `often felt that the ${joint} might give way`,
    `felt sometimes or just at first that the ${joint} might give way`,
    `rarely or never felt that the ${joint} might give way`,
  ],
};

function difficulty(act) {
  return [`could not ${act}`, `could ${act} only with great difficulty`, `could ${act} with some difficulty`, `could ${act} with a little difficulty`, `could easily ${act}`];
}

/** Only trouble from the joint counts here. People can have other reasons, too. */
function trouble(act, acting) {
  return (joint) => [
    `could not ${act} because of the ${joint}`,
    `could ${act} only with great difficulty because of the ${joint}`,
    `had some trouble ${acting} because of the ${joint}`,
    `had very little trouble from the ${joint} when ${acting}`,
    `had no trouble from the ${joint} when ${acting}`,
  ];
}

const NOUN = { woman: "women", man: "men" };
const FELT = { yes: "felt anxious or low", no: "did not feel anxious or low" };
const HAD_IT = { yes: "had had the problem for six years or more", no: "had had the problem for up to five years" };
const CONDITIONS = { 0: "no other health condition", 1: "one other health condition", "2+": "two or more other health conditions" };

/** Words for one thing that is known about these people. */
const known = (trait, words) => ({ trait, text: t(words) });

/**
 * Describes the people of one step of an answer. Without traits they are simply "people". In the
 * sentence, each thing that is known about them is { trait, text }, such as { trait: "sex", text: "women" }.
 */
export function groupOf(question, { match }) {
  const people = withWhat(NOUN[match.sex] ? known("sex", NOUN[match.sex]) : t`people`, match);
  const acts = { now: match.now && before(question)[match.now], anxious: FELT[match.anxious], long: HAD_IT[match.long] };
  const told = Object.entries(acts).filter(([, words]) => words).map(([trait, words]) => known(trait, words));
  if (told.length === 0) return people;
  return t`${people} who ${told.reduce((all, one) => t`${all} and ${one}`)} before the operation`;
}

/** The same as plain English text. */
export const describeGroup = (question, step) => inEnglish(groupOf(question, step));

/** The same in pieces: strings, and { trait, text } for each thing that is known. */
export const groupParts = (question, step) => piecesInEnglish(groupOf(question, step));

function before({ id, joint }) {
  const phrases = BEFORE[id.slice(id.indexOf("-") + 1)];
  if (typeof phrases === "function") return phrases(joint);
  return phrases[joint] ?? phrases;
}

/** Disability and other conditions in one breath: "women with a disability but no other health condition". */
function withWhat(people, { disability, conditions }) {
  const others = conditions && known("conditions", CONDITIONS[conditions]);
  const disabled = (words) => known("disability", words);
  if (!disability) return others ? t`${people} with ${others}` : t`${people}`;
  if (!others) return disability === "yes" ? t`${people} with ${disabled("a disability")}` : t`${people} ${disabled("without a disability")}`;
  if (disability === "yes") return conditions === "0" ? t`${people} with ${disabled("a disability")} but ${others}` : t`${people} with ${disabled("a disability")} and ${others}`;
  return conditions === "0" ? t`${people} with ${disabled("no disability")} and ${others}` : t`${people} with ${others} but ${disabled("no disability")}`;
}
