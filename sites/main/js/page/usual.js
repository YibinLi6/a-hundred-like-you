// What one hospital's desk says. Its figure never stands alone: next to it is what would be usual
// there, and what chance alone can do. "Your hospital" and a reply on stage both take it from here.

import { sayOwn } from "../../count/say.js";
import { sayChance, sayShare } from "../../count/say-chance.js";
import { el } from "../../ui/dom.js";
import { shortName } from "../hospital-names.js";

const UNKNOWN = "We can't tell right now what would be usual there. Without that, this number says little.";
const OURS = "The hospital does not run this desk and has not checked it. It is built from records NHS England publishes.";

/** Asks what would be usual for the people of a hospital. Nothing else on this page asks for it. See Count.usual. */
const usualAt = (count, { code, question }) => count.usual(code, question).catch(() => ({ ok: false }));

/**
 * :param own: what visit.showHospital() gave
 * :return: { sentence, here, usual, chance, facts }. `here` and `usual` are elements that stand next to
 *     each other: the hospital's figure, and the range that would be usual there. `chance` says how the
 *     two go together, or why nobody can say what would be usual. Then `usual` is null. All three are
 *     empty when the desk has no figure.
 */
export async function ownWords({ visit: { count, questions } }, own) {
  const question = questions.get(own.question);
  const { sentence, before, from } = sayOwn(question, { ...own, name: shortName(own.name) });
  if (!own.figure) return { sentence, here: null, usual: null, chance: "", facts: OURS };
  const { figure: usual, notCompared = UNKNOWN } = await usualAt(count, own), { of100 } = own.figure;
  const said = usual && sayChance(question, of100, usual, count.regions.reduce((all, { desks }) => all + desks, 0));
  return {
    sentence,
    here: el("div", {}, el("b", {}, sayShare(of100)), " of 100 there"),
    usual: said && el("div", {}, el("b", { class: "usual" }, said.range), ` ${said.label}`),
    chance: said?.sentence ?? notCompared,
    facts: [before, from, OURS].filter(Boolean).join(" "),
  };
}
