// What a partner's reply does to the page. Only references count, and only those the asked site
// may give: E cards from the evidence desk, H cards from the recovery desk, a hospital's own
// figures from its own desk. The rest of the reply is read by nobody but the visitor.

import { joined, sentencesOf } from "../agents/caption.js";
import { answersFrom, NO_CARD } from "../agents/cards.js";
import { readReference } from "../guard/references.js";
import { sentencesIn, speaks } from "./sentences.js";

const LETTERS = { evidence: "E", recovery: "H" };
const MOST_CARDS = 4;
const MOST_FIGURES = 2;

/** Shows what a reply stands for, or says why there is none. Returns { shown, says, brief, lead, nothing, tell } as in Agents. */
export async function showReply(visit, { site, request, refs, text, failed, isTooMuch, declined, another }) {
  const { language } = visit.finder, say = sentencesIn(language);
  if (another) return {}; // the next question is which one
  if (!site) return { tell: say.noHospital };
  if (declined) return { tell: say.notSent(site.short) };
  if (isTooMuch) return { tell: say.tooMuch(site.short) };
  if (failed) return { tell: visit.finder.asks("lasts", request) ? say.lasts : say.noAnswer(site.short) };
  if (site.kind === "hospital") return showFigures(visit, site, { request, refs });
  const reply = await showCards(visit, site, { request, refs, text });
  return speaks(language) ? { ...reply, lead: say.says(site.short), nothing: say.nothingThere(site.short) } : reply;
}

/** Returns say(text), which has sentences of a card in the visitor's language if its desk sent them in it, too. Otherwise they stay as they are. */
async function inTheirLanguage({ partners, finder }) {
  const known = await partners.translated(finder.language);
  return (text) => {
    const theirs = sentencesOf(text).map((sentence) => known[sentence]);
    return theirs.every(Boolean) ? joined(theirs) : text;
  };
}

async function showCards(visit, site, { request, refs, text }) {
  const letter = LETTERS[site.kind];
  const { shown } = await visit.showCards(refs.filter((ref) => letter && readReference(ref)?.kind === "card" && ref.startsWith(letter)).slice(0, MOST_CARDS));
  const cards = shown.map((ref) => visit.cards.find((card) => card.ref === ref)), say = await inTheirLanguage(visit);
  const titles = cards.map(({ ref, title }) => ({ ref, title, said: say(title) }));
  const answers = (options) => answersFrom(cards, visit.finder, request, options).map((answer) => ({ ...answer, text: say(answer.text) }));
  if (!cards.length || !text.startsWith(NO_CARD)) {
    // The titles of the evidence desk are findings, except for one. Those of the recovery desk only name a topic.
    if (site.kind !== "recovery" && !/\bcan't tell\b/.test(cards[0]?.title)) return { shown: titles };
    return { shown: titles, says: answers(), brief: answers({ isBrief: true }) };
  }
  const [{ ref, said }] = titles;
  return { shown: titles, tell: sentencesIn(visit.finder.language).noCard(site.short, `"${said}" [${ref}]`) };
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
