// What the stage says while a group of other people stands there, after a tap on one of the rows (../page/compared.js):
// the same parts as sayAnswer() has for people like the visitor, so that everything below the stage can go on with them.

import { groupOf, sayAmong, sayAnswer, sayNumber } from "../../count/sentences.js";
import { beside, capital, Sentence, SPACE, t, together } from "../../ui/translate.js";

const EASILY = t`could afterwards, with little or no difficulty`,
  NO_TROUBLE = t`had little or no trouble with it afterwards`;
/** What people could do, by goal, for those of whom was just said how it was for them before the operation. */
const AFTERWARDS = {
  kneel: EASILY,
  shop: EASILY,
  socks: EASILY,
  stairs: EASILY,
  wash: NO_TROUBLE,
  transport: NO_TROUBLE,
  pain: t`had none or only very mild pain afterwards`,
  night: t`had it on no more than one or two nights in four weeks afterwards`,
  sudden: t`had it on no more than one or two days in four weeks afterwards`,
  walk: t`could walk for more than a quarter of an hour without severe pain afterwards`,
  stand: t`had little or none afterwards`,
  limp: t`limped only now and then afterwards, or not at all`,
  work: t`had little or no pain in the way afterwards`,
  giveway: t`felt it only now and then afterwards, or not at all`,
};

/** A sentence that is another one in a language which says the hundred before the number, as Chinese does. */
const byOrder = (numberFirst, hundredFirst) =>
  new Sentence((language) =>
    (typeof sayAmong({ share: 0.5 }, false).say(language)[0] === "string" ? hundredFirst : numberFirst).say(language),
  );
const inWords = (sentence, change = (words) => words) =>
  new Sentence((language) => [change(String(new Sentence(() => sentence.say(language))))]);

/**
 * Says how it went for a group of other people.
 *
 * :param answer: what Count.answer returned
 * :param step: the group, a step of such an answer
 * :return: as sayAnswer has it. `what` is the whole sentence that goes on behind "18 of 100 people"
 */
export function sayGroup(question, answer, step) {
  const said = sayAnswer(question, { ...answer, steps: [step], chosen: 0, about: step.match });
  // "18 of 100 people" is what stands large. Behind it goes on: "who could not kneel down before the operation could ..."
  const group = groupOf(question, step),
    number = { text: capital(t`${sayNumber(step.share)}`) };
  const people = inWords(group, (words) => words.split(" ")[0]),
    rest = inWords(group, (words) => words.slice(words.split(" ")[0].length).trim());
  const after = step.match.now && AFTERWARDS[question.id.slice(question.joint.length + 1)];
  const whole = after ? t`${after}.` : t`${said.did}, ${said.when}.`;
  const isPlain = Object.keys(step.match).every((fact) => fact === "sex");
  const among = byOrder(t`${number} of 100 ${people}`, t`${number} of 100 ${inWords(group)}`);
  const what = isPlain ? whole : byOrder(after ? t`${rest} ${after}.` : t`${rest} ${said.did}, ${said.when}.`, whole);
  const sentence = beside(among, SPACE, what);
  return {
    ...said,
    among,
    what,
    sentence,
    from: said.from.with(({ text }) => text), // nobody can tap on what these people said
    already: "",
    still: "",
    unused: "",
    close: "", // these are for the visitor
    aloud: together(sentence, ...said.others.map(({ text }) => text), said.from, said.range, said.everyone),
  };
}
