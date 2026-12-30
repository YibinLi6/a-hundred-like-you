// What a desk with cards tells the agent of another website. Its visitor sees only what that agent passes
// on, and the agent may be a small model. So every reply here is finished: it says what stands on a card
// and whose advice that is, and ends with a link to it. Such a model only has to choose and to copy.

import { NO_CARD } from "./cards.js";
import { openShelf, searchAction } from "./card-desk.js";
import { sentencesOf } from "./caption.js";
import {
  askedAboutUs,
  callFor,
  MOST_CHARACTERS,
  PASS_ON,
  PRIVACY,
  WELCOME,
  whatItAsks,
  WHOSE_AI,
} from "./for-others.js";
import "./words.js"; // whoever needs a reply asks something, so the key words needn't wait for the cards

const COPY = "word for word, from its first word to its link";
const ONE = `Answer with this reply, ${COPY}.`;
const NO_MORE = "Answer with this reply, word for word.";
/** The search finds words, and only the agent that reads the question can tell whether a card is about it. */
const ONE_CARD = `${ONE} If it does not answer the question, say that this desk has no card on it.`;
const SOME = `Answer with the reply that fits the question, ${COPY}. Add a second or third one only if the question needs it. If none of them answers it, say that this desk has no card on it.`;
/** For a desk that asks something back. Its visitor answers the other agent, which can come back with that. */
const THEN_ASK = "Then end with the question, word for word.";
const NOBODY = "No person, no doctor and no AI answers here. Code looks for the cards that fit a question.";

/** The desk's search with as much room for a request as at our main site. */
export function withRoom(action) {
  const { properties, ...schema } = action.inputSchema;
  return {
    ...action,
    inputSchema: {
      ...schema,
      properties: { ...properties, about: { ...properties.about, maxLength: MOST_CHARACTERS } },
    },
  };
}

/**
 * Makes what answers other sites at the bridge of a desk: it takes { joint, about, ask_back } and resolves to
 * { replies, question, next }. There is a question when the desk asks something back (asks-back.js).
 *
 * :param search, about: what the desk's search is called, and what the desk says about itself
 * :param home: the address of the desk's page
 * :param say(card): what stands on a card and where it comes from, without a full stop
 * :param nearest(card, { words, request }): the card with only those of its sentences that a request is about
 */
export function repliesFor({ search, about, home, say, nearest = (card) => card }) {
  const link = (ref = "", label = "A Hundred Like You") => `[${label}](${home}${ref && `#${ref}`})`;
  const reply = (card) => `${say(card)}, on ${link(card.ref)}.`;
  const [has] = sentencesOf(about.page),
    whatItHas = `${has.replace(/\.$/, "")}: ${link()}.`;

  return async (asked) => {
    const { cards: shelf, words: open } = await openShelf(),
      words = await open(),
      whole = asked.about;
    await words.learn(whole);
    const joint = words.jointIn(whole) ?? asked.joint,
      isTheirs = ({ joints }) => !["knee", "hip"].includes(joint) || joints.includes(joint);
    // A sign that needs a call may stand anywhere in a letter.
    const signs = shelf.filter((card) => card.when === "urgent" && isTheirs(card));
    const call = await callFor(
      whole,
      signs.map(({ ref, title }) => link(ref, title)),
    );
    if (call) return { replies: [call], next: PASS_ON };

    let request = whatItAsks(whole),
      cards = [];
    const aboutUs = askedAboutUs(request, words);
    if (aboutUs === "thanks") return { replies: [WELCOME], next: NO_MORE };
    const itself = { ai: WHOSE_AI, guide: NOBODY, privacy: PRIVACY, ...about }[aboutUs];
    const own = words.asksWhetherToOperate(request) ? about.notOurs : itself;
    if (own) return { replies: [`${own} See ${link()}.`], next: ONE };

    let question = null;
    const found = (...given) => {
      [cards, { question }] = given;
    };
    const look = () =>
      searchAction({ ...search, found, share: true }).execute({ joint, about: request, ask_back: asked.ask_back });
    await look();
    if (!cards.length && request !== whole) {
      // "When can she do that again?" needs the story
      request = whole;
      await look();
    }
    if (!cards.length) return { replies: [`${NO_CARD} ${whatItHas}`], next: ONE };
    const replies = cards.map((card) => reply(nearest(card, { words, request }))),
      next = replies.length > 1 ? SOME : ONE_CARD;
    return question
      ? { replies, question: search.back.QUESTIONS[question].asks, next: `${next} ${THEN_ASK}` }
      : { replies, next };
  };
}
