// What a visitor and the guide are told of a desk's answer. The page "Make the AI lie" shows it with the
// same code.

import { joined } from "./caption.js";

/** A sentence with the reference it comes from, before the full stop: "… after 3 months [H21]." */
export const withReference = (text, ref) =>
  `${text.replace(/[.。]$/, "")} [${ref}]${/\p{Script=Han}/u.test(text) ? "。" : "."}`;

/** What an agent reads when it goes on after something the visitor was told. */
export const alreadyTold = (text) => `The visitor has been told: ${text}`;

// Titles that say what is not known, or did not help. A title that sounds good must not stand alone
// when one of these is there, nor the other way round.
const IN_DOUBT = /\b(?:not|no|never|unclear|still|less|hardly)\b|n['’]t\b/i;
const isInDoubt = ({ title }) => IN_DOUBT.test(title);

const MAY_KNOW = "Your surgeon or physiotherapist may know.";

/**
 * What a desk says, from the cards it named: { text, brief, lead }. Where a title is no answer, the site
 * picks sentences from the cards. Else it is the best title, and one that says something else if there is
 * any. In brief there is only room for the second one if it does.
 *
 * :param name: how a caption calls the desk
 * :param shown: the cards the page shows, the best one first. `said` is a title in the visitor's language, if there is one
 * :param says: what the site picked, [{ ref, text }], if it did. brief is the same in brief
 * :param lead: what stands in front, in the visitor's language: "Nuestra página sobre la investigación médica dice:"
 * :param nothing: what is said for a desk without cards on this, in the visitor's language
 */
export function sayDesk(
  name,
  { shown = [], says, brief = says, lead, nothing = `${name} has nothing on this. ${MAY_KNOW}` },
) {
  if (!shown.length) return { text: nothing };
  const say = (lines) => joined([lead ?? `${name} says:`, ...lines.map(({ ref, text }) => withReference(text, ref))]);
  if (says?.length) return { text: say(says), brief: say(brief), lead };
  const [first, ...others] = shown;
  const balance = others.find((card) => isInDoubt(card) !== isInDoubt(first));
  const titles = (cards) => say(cards.filter(Boolean).map(({ ref, title, said = title }) => ({ ref, text: said })));
  return { text: titles([first, balance ?? others[0]]), brief: titles([first, balance]), lead };
}
