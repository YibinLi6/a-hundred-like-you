// What one hospital's desk says. Its figure never stands alone: next to it is what would be usual
// there, and what chance alone can do. "Your hospital" and a reply on stage both take it from here.

import { chanceOf, shareOf } from "../../count/say-chance.js";
import { sayFigure, sayOwn } from "../../count/sentences.js";
import { el } from "../../ui/dom.js";
import { t, together } from "../../ui/translate.js";
import { shortName } from "../../agents/hospital-names.js";
import { forWhom } from "./wording.js";

const UNKNOWN = t`We can't tell right now what would be usual there. Without that, this number says little.`;
const OURS = t`The hospital does not run this desk and has not checked it. It is built from records NHS England publishes.`;

/** Asks what would be usual for the people of a hospital. Nothing else on this page asks for it. See Count.usual. */
const usualAt = (count, { code, question }) => count.usual(code, question).catch(() => ({ ok: false }));

/** How it went for people like the visitor, once they are counted, so that nobody takes a hospital's figure for it. */
export function likeThem({ visit, whose }, { question }) {
  const { answer, step } = visit.shown(question) ?? {},
    theirs = answer?.steps[step];
  if (!theirs || answer.regions.leftOut.length) return "";
  return forWhom(t`People like you, all over England: ${sayFigure(theirs)}.`, whose);
}

/**
 * :param own: what visit.showHospital() gave
 * :return: { said, sentence, everyone, answered, here, usual, chance, facts }. `said` is what sayOwn() gave, and `sentence` the one in it.
 *     `everyone` says that this is not about people like the visitor, and `answered` how many it is about, and how it was before the operation.
 *     `here` and `usual` are elements that stand next to each other: the hospital's figure, and the range that would be usual there. `chance` says how the
 *     two go together, or why nobody can say what would be usual. Then `usual` is null. All of them are
 *     empty, and `facts` say only whose desk it is, when the desk has no figure.
 */
export async function ownWords({ visit: { count, questions }, whose }, own) {
  const question = questions.get(own.question);
  const said = sayOwn(question, { ...own, name: shortName(own.name) }),
    { sentence, before, from } = said;
  if (!own.figure)
    return { said, sentence, everyone: "", answered: "", here: null, usual: null, chance: "", facts: OURS };
  const { figure: usual, notCompared } = await usualAt(count, own),
    { of100 } = own.figure;
  const compared =
    usual &&
    chanceOf(
      question,
      of100,
      usual,
      count.regions.reduce((all, { desks }) => all + desks, 0),
    );
  return {
    said,
    sentence,
    // Elsewhere, the page says how it went for people like the visitor. This figure is about everybody there, and is easily taken for theirs.
    everyone: forWhom(t`This is everyone there, not only people like you.`, whose),
    answered: together(from, before),
    here: el("div", {}, el("b", {}, shareOf(of100)), " ", t`of 100 there`),
    usual: compared && el("div", {}, el("b", { class: "usual" }, compared.range), " ", t`${compared.label}.`),
    chance: compared?.sentence ?? (notCompared ? t(notCompared) : UNKNOWN),
    facts: OURS,
  };
}
