// What our two other websites could be asked for this visitor, and what they have answered. The guide offers
// it by itself: it has noticed something in the visitor's words, such as that they live alone, or one of
// their goals is on stage. And each part of the page that waits for a desk's cards has a letter to that desk.
//
// The words that would go out are ours: a small model that had to write them asked "Who is at home?" and
// told the desk on which floor somebody lives. The visitor reads them, and one tap sends exactly these.

import { sentencesOf } from "../agents/caption.js";
import { clauses } from "../agents/quotes.js";
import { topicsIn } from "../agents/topics.js";
import { NEW_JOINT } from "../count/sentences.js";
import { inEnglish, t, together } from "../ui/translate.js";
import { hasBeenDone, KINDS, lifeIn } from "./life.js";
import { namesOf, PLANTS, plantsIn, plantsWanted } from "./sow-clock.js";
import { troublesIn } from "./told-and-asked.js";
import { whatElse } from "./what-else.js";

/** A joint, or both while nobody knows which it is: after "before", and after "their own". */
const JOINTS = {
  knee: [NEW_JOINT.knee, t`new knee`],
  hip: [NEW_JOINT.hip, t`new hip`],
  either: [t`a new hip or knee`, t`new hip or knee`],
};

// For each thing somebody tells: which desk knows about it, under which of the topics in
// ../agents/topics.js, what one gets, in a few words for a button, and what to ask. A desk is asked once at a time, so two of those with a `who` go
// into one question. The desks read English, so that is what they get. For a visitor who reads another
// language the page says the same in it.
const ABOUT_LIFE = {
  alone: {
    desk: "recovery",
    topic: "living alone",
    gets: t`Tips for living alone`,
    who: t`lives alone`,
    ask: (joint) => t`What should somebody who lives alone get ready before ${joint}?`,
  },
  caring: {
    desk: "recovery",
    topic: "looking after",
    gets: t`Help for carers`,
    ask: (_, own) => t`What free help can a carer get before their own ${own}?`,
  },
  upstairs: {
    desk: "recovery",
    topic: "stairs",
    gets: t`Tips for stairs`,
    who: t`has stairs at home`,
    ask: (joint) => t`How do people manage stairs in the first days after ${joint}?`,
  },
  tablets: {
    desk: "recovery",
    topic: "painkillers",
    gets: t`Advice on painkillers`,
    who: t`can't take some painkillers`,
    ask: (joint) => t`What should somebody who can't take some painkillers do before ${joint}?`,
  },
  helped: {
    desk: "recovery",
    topic: "looking after",
    who: t`has a helper at home`,
    gets: t`Tips for a helper at home`,
    ask: (joint) => t`What can a helper at home do after ${joint}?`,
  },
  drives: {
    desk: "recovery",
    topic: "driving",
    gets: t`When people drive again`,
    who: t`has to drive`,
    ask: (joint) => t`When can people drive again after ${joint}?`,
  },
  works: {
    desk: "recovery",
    topic: "back to work",
    gets: t`When people work again`,
    who: t`has a job`,
    ask: (joint) => t`When can people go back to work after ${joint}?`,
  },
  waits: {
    desk: "evidence",
    topic: "which hospital",
    gets: t`Choosing another hospital`,
    ask: (joint) => t`Can people choose another hospital when the wait for ${joint} is long?`,
  },
  planned: {
    desk: "recovery",
    topic: "getting ready",
    gets: t`Getting ready at home`,
    ask: (joint) => t`What should people get ready at home before ${joint}?`,
  },
  lasts: {
    desk: "evidence",
    topic: "how long it lasts",
    gets: t`How long a new joint lasts`,
    ask: (joint) => t`How many years does ${joint} last?`,
  },
};
// A trouble that they have now, after the operation. Nobody wrote for them when they told of it, so the guide offers to, once.
const ABOUT_TROUBLES = {
  wound: {
    desk: "recovery",
    topic: "wound",
    gets: t`Care for the wound`,
    ask: (joint) => t`How do people look after the wound after ${joint}?`,
  },
  swelling: {
    desk: "recovery",
    topic: "swelling",
    gets: t`Help with swelling`,
    ask: (joint) => t`What helps with swelling after ${joint}?`,
  },
  bruising: {
    desk: "recovery",
    topic: "bruising",
    gets: t`How long bruises last`,
    ask: (joint) => t`How long do people have bruising after ${joint}?`,
  },
  numb: {
    desk: "recovery",
    topic: "numb skin",
    gets: t`How long skin stays numb`,
    ask: (joint) => t`How long does the skin stay numb after ${joint}?`,
  },
  clicks: {
    desk: "recovery",
    topic: "clicking",
    gets: t`Is clicking usual?`,
    ask: (joint) => t`Is clicking usual after ${joint}?`,
  },
};
const TROUBLES = Object.keys(ABOUT_TROUBLES),
  ABOUT_ALL = { ...ABOUT_LIFE, ...ABOUT_TROUBLES };
/** "How many are still happy after ten years?" Nobody asked them then, but the evidence desk knows how long a new joint lasts. */
const LASTS = "lasts",
  ABOUT = [...TROUBLES, LASTS, ...KINDS];

// For each goal, the desk that can say most about it first. For every one of them the recovery desk has a card.
// Where the evidence desk has none, nobody is told to ask it.
const ABOUT_GOALS = {
  kneel: [
    ["evidence", (joint) => t`What helps people kneel after ${joint}?`],
    ["recovery", (joint) => t`When can people try kneeling on ${joint}?`],
  ],
  pain: [
    ["evidence", (joint) => t`What helps people with pain after ${joint}?`],
    ["recovery", (joint) => t`What should people know about pain relief after ${joint}?`],
  ],
  sudden: [
    ["evidence", (joint) => t`What helps people with sudden sharp pains after ${joint}?`],
    ["recovery", (joint) => t`Which movements should people avoid after ${joint}?`],
  ],
  night: [
    ["evidence", (joint) => t`What helps people sleep at night after ${joint}?`],
    ["recovery", (joint) => t`How do people sleep best in the first weeks after ${joint}?`],
  ],
  wash: [
    ["recovery", (joint) => t`How do people wash and dress in the first weeks after ${joint}?`],
    ["evidence", (joint) => t`What helps people wash and dress after ${joint}?`],
  ],
  transport: [
    ["recovery", (joint) => t`How do people get into a car after ${joint}?`],
    ["evidence", (joint) => t`What helps people get in and out of a car or onto a bus after ${joint}?`],
  ],
  walk: [
    ["evidence", (joint) => t`What helps people walk further after ${joint}?`],
    ["recovery", (joint) => t`How far should people walk in the first weeks after ${joint}?`],
  ],
  stand: [
    ["evidence", (joint) => t`What helps people stand up from a chair after ${joint}?`],
    ["recovery", (joint) => t`How do people get up from a chair in the first weeks after ${joint}?`],
  ],
  limp: [
    ["evidence", (joint) => t`What helps people walk without a limp after ${joint}?`],
    ["recovery", (joint) => t`When can people walk without a stick after ${joint}?`],
  ],
  work: [
    ["evidence", (joint) => t`What helps people get back to their usual work after ${joint}?`],
    ["recovery", (joint) => t`When can people do housework again after ${joint}?`],
  ],
  giveway: [
    ["evidence", (joint) => t`What helps people keep their balance after ${joint}?`],
    ["recovery", (joint) => t`How do people walk safely in the first weeks after ${joint}?`],
  ],
  shop: [
    ["recovery", (joint) => t`When can people carry shopping again after ${joint}?`],
    ["evidence", (joint) => t`What helps people do their own shopping after ${joint}?`],
  ],
  stairs: [
    ["recovery", (joint) => t`How do people manage stairs in the first days after ${joint}?`],
    ["evidence", (joint) => t`What helps people with stairs after ${joint}?`],
  ],
  socks: [
    ["recovery", (joint) => t`How do people put on socks and shoes after ${joint}?`],
    ["evidence", (joint) => t`What helps people put on socks and tights after ${joint}?`],
  ],
  better: [
    ["recovery", (joint) => t`How long does it take to get over ${joint}?`],
    ["evidence", (joint) => t`How do people get on without ${joint}?`],
  ],
  "knee-result": [
    ["recovery", (joint) => t`How long does it take to get over ${joint}?`],
    ["evidence", (joint) => t`What helps people be pleased with ${joint}?`],
  ],
  "hip-result": [
    ["recovery", (joint) => t`How long does it take to get over ${joint}?`],
    ["evidence", (joint) => t`How do people get on without ${joint}?`],
  ],
  "knee-again": [["recovery", (joint) => t`What should people do when ${joint} is slow to get better?`]],
  "hip-again": [
    ["recovery", (joint) => t`What should people do when ${joint} is slow to get better?`],
    ["evidence", (joint) => t`What protects people from another operation on ${joint}?`],
  ],
  readmitted: [["recovery", (joint) => t`What helps people stay out of hospital after ${joint}?`]],
  wound: [["recovery", (joint) => t`How do people look after the wound after ${joint}?`]],
  urine: [["recovery", (joint) => t`What helps with trouble passing water after ${joint}?`]],
  bleeding: [["recovery", (joint) => t`What should people know about bleeding after ${joint}?`]],
  allergy: [["recovery", (joint) => t`What should somebody who can't take some painkillers do before ${joint}?`]],
};

const DESKS = ["recovery", "evidence"];
/** The third to be asked, about a wish to sow or plant something: Sow Clock, a website of another team. */
const GARDEN = "garden",
  PLANT = "plant";
/** So many characters the search of a desk takes (../agents/card-desk.js). What doesn't fit waits for the next letter. */
const LONGEST = 200;

const GOAL = "goal:"; // in front of a goal, among the things that somebody can be asked about
const suffixOf = (id) => id.slice(id.indexOf("-") + 1);
const goalKey = (id) => `${GOAL}${id}`;
const requestsFor = (id) => ABOUT_GOALS[id] ?? ABOUT_GOALS[suffixOf(id)];

/** Without a page, only as data. What can be asked about is one of KINDS, a trouble, or a goal: "alone", "goal:knee-kneel". */
export class Offers {
  #visit;
  #told = new Map(); // what they told about their life > their words for it
  #settled = new Set(); // what is being asked about just now, or what the visitor would rather not ask
  #answers = new Map(); // "evidence goal:knee-kneel" > the cards that this desk has sent about it, by their references
  #made = new Map(); // id > { desk, request, about, by }, an offer that was made. `by` is the agent that has worded it, if our code hasn't
  #garden;

  /** :param garden: gives Sow Clock, as neighbours.js has it, or null while it can't be asked */
  constructor(visit, { garden = () => null } = {}) {
    this.#visit = visit;
    this.#garden = garden;
  }

  /** Looks for something to ask in what the visitor typed. `also` is what the goal finder noticed there. */
  notice(text, also) {
    const { finder } = this.#visit;
    for (const [kind, quote] of lifeIn(finder, text, also)) if (!this.#told.has(kind)) this.#told.set(kind, quote);
    for (const { topics, quote } of hasBeenDone(finder, this.#visit.text) ? troublesIn(finder, text) : []) {
      const kind = TROUBLES.find((one) => topics.includes(ABOUT_TROUBLES[one].topic));
      if (kind && !this.#told.has(kind)) this.#told.set(kind, quote);
    }
    if (whatElse(finder, text).years) this.#told.set(LASTS, "");
    const wish = this.#wishIn(text);
    if (wish && !this.#told.has(PLANT)) this.#told.set(PLANT, wish);
  }

  // Their words for wanting to sow or plant something: a clause of theirs that says it. The goal finder isn't asked
  // about it: with that kind in its prompt it no longer found the goal in the same sentence.
  #wishIn(text) {
    const sentence = sentencesOf(text).find((one) => plantsWanted([one]).size > 0);
    if (!sentence) return null;
    const clause = clauses(sentence).find((one) => plantsWanted([one.text]).size > 0);
    return (clause?.text ?? sentence).trim().replace(/[.!。！]+$/u, "");
  }

  /** The visitor's words for one of KINDS, or undefined. */
  wordsFor(kind) {
    return this.#told.get(kind);
  }

  /**
   * What the guide offers: [{ id, desk, request, says, gets, quote, goal }], at most one for each desk, and one to
   * Sow Clock after them, as `desk` "garden". What the visitor told comes first, then the goal on stage. An offer's id is its request, so that no tap can send other words.
   * `says` is the request as a sentence of the page, `gets` what one gets for something they told, and `goal` the id and the name of the goal that it is about.
   */
  get open() {
    const offers = this.#aboutLife();
    const goal = offers.length < 2 && this.#aboutTheGoal(offers.map(({ desk }) => desk));
    const garden = this.#forTheGarden();
    return this.#make([...(goal ? [...offers, goal] : offers), ...(garden ? [garden] : [])]);
  }

  /** Whether Sow Clock has been offered to them or they have said yes or no to it, so that nothing asks once more. */
  get hasOfferedGarden() {
    return this.#settled.has(PLANT) || [...this.#made.values()].some(({ desk }) => desk === GARDEN);
  }

  // For whoever wants to sow or plant something and has kept a goal that Sow Clock goes with. The letter names the plants
  // and nothing else, and goes out in English.
  #forTheGarden() {
    const garden = this.#garden(),
      { goals, words } = this.#visit;
    if (!garden || this.#settled.has(PLANT)) return null;
    if (!goals.some(({ question, state }) => state === "kept" && garden.goals.includes(question))) return null;
    const told = this.#told.get(PLANT),
      sentences = words.flatMap(sentencesOf),
      named = plantsWanted(sentences),
      all = new Set([...named, ...(told ? plantsIn([told]) : [])]),
      plants = Object.keys(PLANTS).filter((id) => all.has(id));
    if (plants.length === 0) return null;
    const says = t(garden.letter.replace("{word}", "{1}"), namesOf(plants.slice(0, 3).map((id) => ({ id })))),
      request = inEnglish(says);
    return { id: request, desk: GARDEN, request, says, gets: null, quote: this.wish, about: [PLANT] };
  }

  /** What they want to do again, in their own words, as an offer to another team's website quotes it. Null while they have named nothing. */
  get wish() {
    const { goals, words } = this.#visit,
      quoted = goals.filter(({ quote }) => quote);
    // Their words for the goal say it best, if the plant stands there.
    return (
      quoted.find(({ quote }) => plantsWanted([quote]).size > 0)?.quote ??
      this.#told.get(PLANT) ??
      this.#wishIn(words.flatMap(sentencesOf).join(" ")) ??
      quoted.find(({ state }) => state === "kept")?.quote ??
      null
    );
  }

  /**
   * A letter to one desk, for a part of the page with a button of its own: what they told about their life, and
   * then each of these goals that the desk has not answered yet. It is one request, because one yes can only go to
   * a website once. Like one of `open`, or null when no goal is left.
   */
  letter(desk, questionIds) {
    const goals = questionIds
      .filter((id) => !this.answer(desk, id))
      .flatMap((id) => {
        const [, ask] = requestsFor(id).find(([one]) => one === desk) ?? [];
        return ask ? [this.#offer(desk, ask(...JOINTS[this.#visit.questions.get(id).joint]), [goalKey(id)])] : [];
      });
    if (goals.length === 0) return null;
    const [first, ...others] = [...this.#aboutLife().filter((one) => one.desk === desk), ...goals];
    const all = others.reduce((letter, one) => {
      if (letter.request.includes(one.request)) return { ...letter, about: [...letter.about, ...one.about] };
      const says = together(letter.says, one.says),
        request = inEnglish(says);
      return request.length > LONGEST
        ? letter
        : { ...letter, id: request, request, says, about: [...letter.about, ...one.about] };
    }, first);
    return this.#make([all])[0];
  }

  /** The cards that a desk has sent about a goal, by their references. Undefined as long as it hasn't answered. */
  answer(desk, questionId) {
    return this.#answers.get(`${desk} ${goalKey(questionId)}`);
  }

  /** Whether a desk has answered this question already, or everything that it is about. */
  isAnswered(desk, request) {
    const about = this.#aboutIn(desk, request),
      has = (one) => this.#answers.has(`${desk} ${one}`);
    return has(request) || (about.length > 0 && about.every(has));
  }

  /** A question to a desk that `by` has written, an agent of ours: one more offer, so that a yes can send it. Its id is the question, too. */
  add(desk, request, by) {
    this.#make([{ id: request, desk, request, by, about: [request, ...this.#aboutIn(desk, request)] }]);
  }

  // The same words can be about two things, such as stairs at home and stairs as a goal.
  #make(offers) {
    return offers.map(({ about, ...offer }) => {
      const { id, desk, request, by } = offer;
      this.#made.set(id, { desk, request, by, about: new Set([...(this.#made.get(id)?.about ?? []), ...about]) });
      return offer;
    });
  }

  /** Whether the guide may still offer to ask about this. */
  #isOpen(about) {
    return !this.#settled.has(about) && !DESKS.some((desk) => this.#answers.has(`${desk} ${about}`));
  }

  get #joint() {
    return JOINTS[this.#visit.joint ?? "either"];
  }

  // One for each desk that knows something about what they told.
  #aboutLife() {
    const { finder, text } = this.#visit;
    // Help for a carer before their own operation is nothing for whoever writes about their mother's, or about both parents'.
    const isForOthers = () => Boolean(finder.openly?.askedFor(text) || finder.openly?.asksForTwo(text)),
      isTheirs = (kind) => kind !== "caring" || !(finder.english && isForOthers());
    const open = ABOUT.filter((kind) => this.#told.has(kind) && this.#isOpen(kind) && isTheirs(kind));
    return DESKS.flatMap((desk) => {
      const [first, ...others] = open.filter((kind) => ABOUT_ALL[kind].desk === desk);
      if (!first) return [];
      const who = (kind) => ABOUT_ALL[kind].who,
        second = who(first) && others.find(who);
      return [
        second
          ? this.#offer(
              desk,
              t`What should somebody who ${who(first)} and ${who(second)} know before ${this.#joint[0]}?`,
              [first, second],
            )
          : this.#offer(desk, ABOUT_ALL[first].ask(...this.#joint), [first]),
      ];
    });
  }

  // About the goal on stage, from a desk that nobody else needs. After a "No" there is no other one.
  #aboutTheGoal(taken) {
    if (this.#settled.has(GOAL)) return null;
    const { goals, question, questions } = this.#visit;
    const kept = goals.filter((goal) => goal.question && goal.state === "kept");
    const goal = kept.find((one) => one.question === question) ?? kept[0];
    if (!goal || !this.#isOpen(goalKey(goal.question))) return null;
    const [desk, ask] = requestsFor(goal.question).find(([one]) => !taken.includes(one)) ?? [];
    if (!desk) return null;
    const { id, name, joint } = questions.get(goal.question);
    return { ...this.#offer(desk, ask(...JOINTS[joint]), [goalKey(id)]), goal: { id, name } };
  }

  #offer(desk, says, about) {
    // "My wife died in May" says that they live alone. Nobody wants to read it there as the reason for a letter.
    const isToShow = (words) => words && !this.#visit.finder.tellsOfADeath(words);
    const quotes = [...new Set(about.map((one) => this.#told.get(one)).filter(isToShow))],
      request = inEnglish(says);
    const told = this.#told.get(about[0]),
      gets = told === "" || isToShow(told) ? ABOUT_ALL[about[0]].gets : null;
    return { id: request, desk, request, says, gets, quote: quotes.join(" … ") || null, about };
  }

  /** Whether these words were ever offered. */
  has(id) {
    return this.#made.has(id);
  }

  /** An offer that was made: { desk, request, about, by }, or undefined. */
  made(id) {
    return this.#made.get(id);
  }

  /** Takes offers off the list, because the visitor said yes. Returns those that have no answer yet: { desk, request, about, by }. */
  take(ids) {
    const taken = ids
      .map((id) => this.#made.get(id))
      .filter((offer) => offer && [...offer.about].some((one) => !this.#answers.has(`${offer.desk} ${one}`)));
    for (const { about } of taken) about.forEach((one) => this.#settled.add(one));
    return taken;
  }

  /** Puts offers back that got no answer. */
  putBack(offers) {
    for (const { about } of offers) about.forEach((one) => this.#settled.delete(one));
  }

  /** The visitor doesn't want these. They never come back, and neither does anything else they have told so far. */
  decline(ids) {
    this.take(ids);
    for (const kind of this.#told.keys()) this.#settled.add(kind);
    this.#settled.add(GOAL);
  }

  /**
   * A desk has answered this request with these cards, or the visitor would not send it, and then `cards` is
   * null. Nobody offers the same once more. A card belongs to those things in the request that it names among its
   * goals, and to all of them when it names none.
   */
  settle(desk, request, cards) {
    const asked = [...(this.#made.get(request)?.about ?? this.#aboutIn(desk, request))];
    const isOn = ({ goals = [] }, about) => goals.some((id) => goalKey(id) === about);
    for (const about of asked) {
      const key = `${desk} ${about}`;
      if (!cards) this.#settled.add(about);
      else
        this.#answers.set(key, [
          ...new Set([
            ...(this.#answers.get(key) ?? []),
            ...cards.filter((card) => isOn(card, about) || !asked.some((one) => isOn(card, one))).map(({ ref }) => ref),
          ]),
        ]);
    }
  }

  // What a request is about that the visitor or an AI has put in words.
  #aboutIn(desk, request) {
    const { finder, joint } = this.#visit,
      topics = topicsIn(request);
    return [
      ...ABOUT.filter((kind) => ABOUT_ALL[kind].desk === desk && topics.includes(ABOUT_ALL[kind].topic)),
      ...finder.readRequest(request, joint ?? undefined).asked.map(goalKey),
    ];
  }

  snapshot() {
    return { told: [...this.#told], settled: [...this.#settled], answers: [...this.#answers] };
  }

  restore({ told = [], settled = [], answers = [] } = {}) {
    this.#told = new Map(told.filter(([kind]) => kind === PLANT || ABOUT.includes(kind)));
    this.#settled = new Set(settled);
    this.#answers = new Map(answers);
  }
}
