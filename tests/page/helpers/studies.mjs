// The cards of our two desks with the studies behind them, as the desks publish them. What a test expects of CiteGuard it
// counts from here, for the cards that are on the page. So another order of the cards changes no test.

import { inRoot, readJson } from "../../../tools/files.mjs";

const shelves = await Promise.all(
  ["evidence", "recovery"].map((desk) =>
    Promise.all(["cards.json", "studies.json"].map((file) => readJson(inRoot("sites", desk, file)))),
  ),
);
/** Every card by its reference. */
export const CARDS = new Map(shelves.flatMap(([cards]) => cards.map((card) => [card.ref, card])));
/** The numbers (DOI) of the studies by their links. */
const DOIS = Object.assign({}, ...shelves.map(([, numbers]) => numbers));

/** The studies behind these cards, each once and in the order in which CiteGuard is asked: [{ doi, name, url }]. */
export function studiesOf(...refs) {
  const cards = refs.map((ref) => CARDS.get(ref)),
    all = new Map();
  for (const { url, source, year } of [...cards, ...cards.flatMap(({ also = [] }) => also)]) {
    if (DOIS[url] && !all.has(url))
      all.set(url, { doi: DOIS[url], name: [source, year].filter(Boolean).join(", "), url });
  }
  return [...all.values()];
}
export const numbersOf = (...refs) => studiesOf(...refs).map(({ doi }) => doi);

const cardsIn = (page, questions) =>
  page
    .locator("#sheet .table .paper")
    .first()
    .locator(questions)
    .evaluateAll((all) => all.map(({ dataset }) => dataset.id))
    .then((ids) => ids.filter((id) => CARDS.has(id)));
/** The cards with a question on the visitor's paper, by their references, in its order. */
export const cardsOn = (page) => cardsIn(page, ".asks > ul > li");
/**
 * The same with those that wait below it, under "more you could ask", in the order of their references. The page asks about the
 * studies behind all of them: which ones fit on the paper depends on what somebody has tapped, and that is nobody's business.
 */
export const cardsFor = (page) => cardsIn(page, ":is(.asks > ul, details) li").then((refs) => refs.sort());
