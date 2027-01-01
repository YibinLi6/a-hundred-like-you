// What a partner's reply does to the page. Only references count, and only those the asked site
// may give: E cards from the evidence desk, H cards from the recovery desk, a hospital's own
// figures from its own desk. The rest of the reply is read by nobody but the visitor.

import { joined, sentencesOf } from "../agents/caption.js";
import { answersFrom, saysItHasNone } from "../agents/cards.js";
import { learnGroups } from "../agents/named-groups.js";
import { DANGERS, learnCards, topicsIn, TROUBLES } from "../agents/topics.js";
import { tellsAWorry } from "../agents/worries.js";
import { readReference } from "../guard/references.js";
import { sayOfAHospital } from "./hospital-desk.js";
import { plainlyWanted } from "./route/desks.js";
import { sentencesIn, speaks } from "./sentences.js";

const LETTERS = { evidence: "E", recovery: "H" };
const MOST_CARDS = 4;
const MOST_FIGURES = 2;

/** Shows what a reply stands for, or says why there is none. Returns { shown, says, brief, lead, nothing, tell } as in Agents. */
export async function showReply(visit, { site, request, refs, text, failed, isTooMuch, declined, another }) {
  const { language } = visit.finder,
    say = sentencesIn(language);
  if (another) return {}; // the next question is which one
  if (!site) return { tell: say.noHospital };
  if (declined) return { tell: say.notSent(site.short) };
  if (isTooMuch) return { tell: say.tooMuch(site.short) };
  await Promise.all([visit.finder.learn(request), learnCards()]); // whoever only taps has not needed these words until now
  if (failed) return { tell: topicsIn(request).includes("how long it lasts") ? say.lasts : say.noAnswer(site.short) };
  if (site.kind === "hospital") return showFigures(visit, site, { request, refs });
  const reply = await showCards(visit, site, { request, refs, text });
  // "I lie awake thinking I won't wake up from the anaesthetic": a kind word comes before the card.
  const kind = site.kind === "recovery" && tellsAWorry(visit.words.at(-1) ?? "") ? sentencesOf(say.afraid)[0] : "";
  const nothing = joined([kind, say.nothingThere(site.short), site.kind in LETTERS ? say.mayKnow : ""]);
  return { ...reply, ...(speaks(language) && { lead: joined([kind, say.says(site.short)]) }), nothing };
}

/** What a card says, in the guide's language if all of it has come in that one, too. Otherwise it stays as it is. */
function inTheirLanguage(visit, text) {
  const theirs = sentencesOf(text).map((sentence) => visit.translationOf(sentence));
  return theirs.every(Boolean) ? joined(theirs) : text;
}

const SIGNS = ["warning signs", "signs of danger", "signs after the operation"];
// Which of a desk's cards answer. When its agent says that it has none, code there still sends the closest ones: they count
// if the request names their topic, and a card on swimming is no answer to "Can one hospital work out another's figures?"
// What to call 999 for answers whoever asks about signs or trouble, and nobody who only wants somebody to talk to.
function thatAnswer(cards, request, text) {
  const asked = topicsIn(request),
    isTrouble = asked.some((topic) => [...SIGNS, ...DANGERS, ...TROUBLES].includes(topic)),
    isNamed = ({ topics = [] }) => topics.some((topic) => asked.includes(topic)),
    isOnSigns = ({ topics = [] }) => topics.some((topic) => SIGNS.includes(topic));
  return cards.filter((card) => isNamed(card) || (!saysItHasNone(text) && (isTrouble || !isOnSigns(card))));
}

async function showCards(visit, site, { request, refs, text = "" }) {
  const letter = LETTERS[site.kind],
    isIts = (ref) => letter && readReference(ref)?.kind === "card" && ref.startsWith(letter),
    given = await Promise.all(
      refs.filter(isIts).map(async (ref) => ({ ref, ...(await visit.partners?.card(ref).catch(() => null)) })),
    );
  const { shown } = await visit.showCards(
    thatAnswer(given, request, text)
      .map(({ ref }) => ref)
      .slice(0, MOST_CARDS),
  );
  const cards = shown.map((ref) => visit.cards.find((card) => card.ref === ref)),
    say = (words) => inTheirLanguage(visit, words);
  const titles = cards.map(({ ref, title }) => ({ ref, title, said: say(title) }));
  const answers = (options) =>
    answersFrom(cards, visit.finder, request, options).map((answer) => ({ ...answer, text: say(answer.text) }));
  // The titles of the evidence desk are findings, except for one. Those of the recovery desk only name a topic.
  if (site.kind !== "recovery" && !/\bcan't tell\b/.test(cards[0]?.title)) return { shown: titles };
  return { shown: titles, says: answers(), brief: answers({ isBrief: true }) };
}

async function showFigures(visit, site, { request, refs }) {
  const say = sentencesIn(visit.finder.language);
  // Our request names a question. If the desk forgot it, or looked up another one, the page
  // still fetches what the visitor asked for.
  const { asked, unasked } = visit.finder.readRequest(request, visit.joint ?? undefined);
  const named = refs
    .map(readReference)
    .filter((one) => one?.kind === "hospital" && one.code === site.code)
    .map(({ question }) => question);
  const right = named.filter((id) => asked.includes(id));
  const wanted =
    asked.length && !right.length
      ? asked.slice(0, 1)
      : [...new Set(asked.length ? right : named)].slice(0, MOST_FIGURES);
  const figures = (await Promise.all(wanted.map((id) => visit.showHospital(`${site.code}:${id}`)))).filter(Boolean);
  const shown = figures
    .filter(({ ok }) => ok)
    .map(({ ref, question }) => ({ ref, title: visit.questions.get(question).name }));
  const [closest] = asked.length ? [] : unasked.flatMap((one) => one.closest);
  if (closest) return { shown, tell: `${say.notAsked} ${say.closestTo(visit.questions.get(closest))}` };
  if (!figures.length) return { nothing: say.nothingThere(site.short) };
  // With what is usual next to it, one figure fills the caption. The page shows them all.
  const [first] = figures;
  const last = visit.words.at(-1) ?? "",
    words = plainlyWanted(visit, last).includes("my_hospital_desk") ? last : ""; // whoever has tapped asked nothing about some of them
  await learnGroups(words, visit.finder.language);
  return { shown, tell: sayOfAHospital(visit, words, say, first) };
}
