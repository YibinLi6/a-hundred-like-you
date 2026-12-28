// The studies behind our cards. A card names each by its link at PubMed. Whoever looks one up wants its number, the
// DOI: both desks publish a list of them, studies.json.

/** A link to one study. A search at PubMed leads to many, and a page of the NHS to none. */
const STUDY = /^https:\/\/(?:pubmed\.ncbi\.nlm\.nih\.gov\/\d+|pmc\.ncbi\.nlm\.nih\.gov\/articles\/PMC\d+)\/$/;
export const isStudy = ({ url }) => STUDY.test(url);

/** "Jenkins and others, Physical Therapy, 2008" */
export const nameOf = ({ source, year }) => [source, year].filter(Boolean).join(", ");

/** The studies behind these cards, each once: [{ url, source, year, desk }]. The ones that the cards tell of come first. */
export function studiesBehind(cards) {
  const all = new Map();
  const add = ({ url, source, year }, { desk }) => {
    if (!all.has(url) && isStudy({ url })) all.set(url, { url, source, year, desk });
  };
  for (const card of cards) add(card, card);
  for (const card of cards) for (const other of card.also ?? []) add(other, card);
  return [...all.values()];
}
