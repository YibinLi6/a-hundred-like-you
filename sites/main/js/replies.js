// What a partner's reply does to the page. Only references count, and only those the asked site
// may give: E cards from the evidence desk, H cards from the recovery desk, a hospital's own
// figures from its own desk. The rest of the reply is read by nobody but the visitor.

import { NO_CARD } from "../agents/cards.js";
import { readReference } from "../guard/references.js";
import { sentencesIn } from "./sentences.js";

const LETTERS = { evidence: "E", recovery: "H" };
const MOST_CARDS = 4;
const MOST_FIGURES = 2;

/** Shows what a reply stands for, or says why there is none. Returns { shown: [{ ref, title }], tell } as in Agents. */
export async function showReply(visit, { site, request, refs, text, failed, declined, another }) {
  const say = sentencesIn(visit.finder.language);
  if (another) return {}; // the next question is which one
  if (!site) return { tell: say.noHospital };
  if (declined) return { tell: say.notSent(site.short) };
  if (failed) return { tell: say.noAnswer(site.short) };
  return site.kind === "hospital" ? showFigures(visit, site, { request, refs }) : showCards(visit, site, { refs, text });
}

async function showCards(visit, site, { refs, text }) {
  const letter = LETTERS[site.kind];
  const { shown } = await visit.showCards(refs.filter((ref) => letter && readReference(ref)?.kind === "card" && ref.startsWith(letter)).slice(0, MOST_CARDS));
  const cards = visit.cards.filter((card) => shown.includes(card.ref)).map(({ ref, title }) => ({ ref, title }));
  if (!cards.length || !text.startsWith(NO_CARD)) return { shown: cards };
  const [{ ref, title }] = cards;
  return { shown: cards, tell: `${site.name} has no card on this. The closest is "${title}" [${ref}].` };
}

async function showFigures(visit, site, { request, refs }) {
  const say = sentencesIn(visit.finder.language);
  // Our request names a question. If the desk forgot it, or looked up another one, the page
  // still fetches what the visitor asked for.
  const { asked, unasked } = visit.finder.readRequest(request, visit.joint ?? undefined);
  const named = refs.map(readReference).filter((one) => one?.kind === "hospital" && one.code === site.code).map(({ question }) => question);
  const right = named.filter((id) => asked.includes(id));
  const wanted = asked.length && !right.length ? asked.slice(0, 1) : [...new Set(asked.length ? right : named)].slice(0, MOST_FIGURES);
  const figures = (await Promise.all(wanted.map((id) => visit.showHospital(`${site.code}:${id}`)))).filter(Boolean);
  const shown = figures.filter(({ ok }) => ok).map(({ ref, question }) => ({ ref, title: visit.questions.get(question).name }));
  const [closest] = asked.length ? [] : unasked.flatMap((one) => one.closest);
  if (closest) return { shown, tell: `${say.notAsked} ${say.closestTo(visit.questions.get(closest))}` };
  if (!figures.length) return {};
  // With what is usual next to it, one figure fills the caption. The page shows them all.
  const [first] = figures;
  return { shown, tell: say.atHospital(visit.questions.get(first.question), first) };
}
