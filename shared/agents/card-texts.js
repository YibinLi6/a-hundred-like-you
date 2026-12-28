// The texts on a card of the evidence desk or the recovery desk. A desk can have them in another language, too:
// cards.es.json says for each English text of cards.json what it is in Spanish. A card that is changed afterwards has
// no line there any more, and stands in English until somebody writes it. The page that shows a card, the build and the
// tests have to mean the same texts.

/** All that somebody can read on a card, but for the time it is about and its sources. */
export const textsOn = ({ title, says, appliesTo, limits, ask, strength, signs = [] }) =>
  [
    title,
    says,
    appliesTo,
    limits,
    ask,
    strength,
    ...signs.flatMap(({ call, if: those, why }) => [call, ...those, why]),
  ].filter(Boolean);
