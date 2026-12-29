// Whose hip or knee it is. After "Mum can't get her socks on" the page speaks of "people like your
// mum". The visitor's own words decide that, by the rules in ../openly/whose.js. No AI is asked, and none is told.
// Wherever the words name somebody the page asks: "Is this about you, or somebody else?" Where they leave it open it is
// the visitor until they have said so: somebody who is taken for their mum would think the page is broken.

import { canSay, spokenNow } from "../../ui/translate.js";

/** Whom people ask for, in the word that they use themselves: mum stays mum, and mom stays mom. */
export const PEOPLE = [
  "mum",
  "mummy",
  "mam",
  "mom",
  "mommy",
  "mother",
  "dad",
  "daddy",
  "father",
  "husband",
  "wife",
  "partner",
  "gran",
  "granny",
  "grandma",
  "grandmother",
  "nan",
  "nana",
  "nanna",
  "grandad",
  "granddad",
  "grandpa",
  "grandfather",
  "sister",
  "brother",
  "aunt",
  "auntie",
  "uncle",
  "friend",
  "neighbour",
  "neighbor",
];
/** Somebody else, for whom they have no such word: "Jo can't swing her leg over Biscuit any more." */
export const THEM = "them";
/** The woman of the example (../example.js): "12 of 100 people like her". */
export const HER = "her";

/** What the visitor wrote up to their first goal, and what else has a goal in it. A question to the guide can be about anything. */
function aboutGoals({ words, goals }) {
  const quotes = goals.filter(({ quote, state }) => quote && state !== "dropped").map(({ quote }) => quote);
  const hasGoal = (message) => quotes.some((quote) => message.includes(quote)); // every quote is a piece of a message
  const first = words.findIndex(hasGoal);
  return (first < 0 ? words : words.filter((message, i) => i < first || hasGoal(message))).join("\n");
}

/** Only whom the page has a word for. */
const inWords = (person) => (person && canSay(person) ? person : null);

/**
 * Whom the visitor asks for: "mum", or null for themselves. They can say so with a tap, too: `page.forMe` or
 * `page.forThem`. The file of another language has rules of its own, which give the same English words, and its word
 * for each person. For a person without a word there, the page speaks to the visitor.
 */
export function whose({ visit, forMe, forThem }) {
  if (forMe) return null;
  const words = aboutGoals(visit),
    { english, openly } = visit.finder;
  return inWords((english ? openly?.askedFor(words) : null) ?? spokenNow().asked?.(words) ?? forThem);
}

/** Whom it may be about, where the words leave that open. The rules for it are English. */
export const mayBeFor = ({ visit }) =>
  visit.finder.english ? inWords(visit.finder.openly?.mayAskFor(aboutGoals(visit))) : null;

/** Whom the words name, for certain or perhaps. The page asks about them (for-whom.js), so that one tap puts any mistake right. */
export const named = ({ visit }) => whose({ visit }) ?? mayBeFor({ visit });
