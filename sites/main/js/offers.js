// What the guide offers to ask other websites by itself. It has noticed something in the visitor's words,
// such as that they live alone, or one of their goals is on stage. The words that would go out are ours:
// a small model that had to write them asked "Who is at home?" and told the desk on which floor somebody
// lives. The visitor reads them, and one tap sends exactly these.

import { topicsIn } from "../agents/topics.js";
import { NEW_JOINT } from "../count/sentences.js";
import { inEnglish, t } from "../ui/translate.js";
import { KINDS, lifeIn } from "./life.js";

/** A joint, or both while nobody knows which it is: after "before", and after "their own". */
const JOINTS = {
  knee: [NEW_JOINT.knee, t`new knee`],
  hip: [NEW_JOINT.hip, t`new hip`],
  either: [t`a new hip or knee`, t`new hip or knee`],
};

// For each thing somebody tells: which desk knows about it, under which of the topics in
// ../agents/topics.js, and what to ask. A desk is asked once at a time, so two of those with a `who` go
// into one question. The desks read English, so that is what they get. For a visitor who reads another
// language the page says the same in it.
const ABOUT_LIFE = {
  alone: { desk: "recovery", topic: "living alone", who: t`lives alone`, ask: (joint) => t`What should somebody who lives alone get ready before ${joint}?` },
  caring: { desk: "recovery", topic: "looking after", ask: (_, own) => t`What free help can a carer get before their own ${own}?` },
  upstairs: { desk: "recovery", topic: "stairs", who: t`has stairs at home`, ask: (joint) => t`How do people manage stairs in the first days after ${joint}?` },
  tablets: { desk: "recovery", topic: "painkillers", who: t`can't take some painkillers`, ask: (joint) => t`What should somebody who can't take some painkillers do before ${joint}?` },
  helped: { desk: "recovery", topic: "looking after", who: t`has a helper at home`, ask: (joint) => t`What can a helper at home do after ${joint}?` },
  drives: { desk: "recovery", topic: "driving", who: t`has to drive`, ask: (joint) => t`When can people drive again after ${joint}?` },
  works: { desk: "recovery", topic: "back to work", who: t`has a job`, ask: (joint) => t`When can people go back to work after ${joint}?` },
  waits: { desk: "evidence", topic: "which hospital", ask: (joint) => t`Can people choose another hospital when the wait for ${joint} is long?` },
  planned: { desk: "recovery", topic: "getting ready", ask: (joint) => t`What should people get ready at home before ${joint}?` },
};

// For each goal, the desk that can say most about it first.
const ABOUT_GOALS = {
  kneel: [["evidence", (joint) => t`What helps people kneel after ${joint}?`], ["recovery", (joint) => t`When can people try kneeling on ${joint}?`]],
  pain: [["evidence", (joint) => t`What helps people with pain after ${joint}?`], ["recovery", (joint) => t`What should people know about pain relief after ${joint}?`]],
  sudden: [["evidence", (joint) => t`What helps people with sudden sharp pains after ${joint}?`]],
  night: [["evidence", (joint) => t`What helps people sleep at night after ${joint}?`], ["recovery", (joint) => t`How do people sleep best in the first weeks after ${joint}?`]],
  wash: [["recovery", (joint) => t`How do people wash and dress in the first weeks after ${joint}?`], ["evidence", (joint) => t`What helps people wash and dress after ${joint}?`]],
  transport: [["recovery", (joint) => t`How do people get into a car after ${joint}?`], ["evidence", (joint) => t`What helps people get in and out of a car or onto a bus after ${joint}?`]],
  walk: [["evidence", (joint) => t`What helps people walk further after ${joint}?`], ["recovery", (joint) => t`How far should people walk in the first weeks after ${joint}?`]],
  stand: [["evidence", (joint) => t`What helps people stand up from a chair after ${joint}?`]],
  limp: [["evidence", (joint) => t`What helps people walk without a limp after ${joint}?`], ["recovery", (joint) => t`When can people walk without a stick after ${joint}?`]],
  work: [["evidence", (joint) => t`What helps people get back to their usual work after ${joint}?`], ["recovery", (joint) => t`When can people do housework again after ${joint}?`]],
  giveway: [["evidence", (joint) => t`What helps people keep their balance after ${joint}?`]],
  shop: [["recovery", (joint) => t`When can people carry shopping again after ${joint}?`], ["evidence", (joint) => t`What helps people do their own shopping after ${joint}?`]],
  stairs: [["recovery", (joint) => t`How do people manage stairs in the first days after ${joint}?`], ["evidence", (joint) => t`What helps people with stairs after ${joint}?`]],
  socks: [["recovery", (joint) => t`How do people put on socks and shoes after ${joint}?`], ["evidence", (joint) => t`What helps people put on socks and tights after ${joint}?`]],
  better: [["recovery", (joint) => t`How long does it take to get over ${joint}?`]],
  result: [["recovery", (joint) => t`How long does it take to get over ${joint}?`]],
  readmitted: [["recovery", (joint) => t`Which warning signs need a call at once after ${joint}?`]],
  wound: [["recovery", (joint) => t`How do people look after the wound after ${joint}?`]],
  urine: [["recovery", (joint) => t`What helps with trouble passing water after ${joint}?`]],
  bleeding: [["recovery", (joint) => t`What should people know about bleeding after ${joint}?`]],
  allergy: [["recovery", (joint) => t`What should somebody who can't take some painkillers do before ${joint}?`]],
};

const GOAL = "goal:"; // in front of a goal, among the things that were asked about
const suffixOf = (id) => id.slice(id.indexOf("-") + 1);

/**
 * At most two offers at a time, one for each desk. What the visitor told comes first, then the goal on
 * stage. Without a page, only as data.
 */
export class Offers {
  #visit;
  #told = new Map(); // what they told about their life > their words for it
  #settled = new Set(); // what was asked about, or what the visitor would rather not ask
  #made = new Map(); // id > an offer that was made

  constructor(visit) {
    this.#visit = visit;
  }

  /** Looks for something to ask in what the visitor typed. `also` is what the goal finder noticed there. */
  notice(text, also) {
    for (const [kind, quote] of lifeIn(this.#visit.finder, text, also)) if (!this.#told.has(kind)) this.#told.set(kind, quote);
  }

  /** [{ id, desk, request, says, quote }]. An offer's id is its request, so that no tap can send other words. `says` is the request as a sentence of the page. */
  get open() {
    const offers = [...this.#aboutLife()];
    const goal = offers.length < 2 && this.#aboutTheGoal(offers.map(({ desk }) => desk));
    if (goal) offers.push(goal);
    for (const offer of offers) this.#made.set(offer.id, offer);
    return offers.map(({ id, desk, request, says, quote }) => ({ id, desk, request, says, quote }));
  }

  get #joint() {
    return JOINTS[this.#visit.joint ?? "either"];
  }

  // One for each desk that knows something about what they told.
  #aboutLife() {
    const open = KINDS.filter((kind) => this.#told.has(kind) && !this.#settled.has(kind));
    return ["recovery", "evidence"].flatMap((desk) => {
      const [first, ...others] = open.filter((kind) => ABOUT_LIFE[kind].desk === desk);
      if (!first) return [];
      const who = (kind) => ABOUT_LIFE[kind].who, second = who(first) && others.find(who);
      return [second ? this.#offer(desk, t`What should somebody who ${who(first)} and ${who(second)} know before ${this.#joint[0]}?`, [first, second])
        : this.#offer(desk, ABOUT_LIFE[first].ask(...this.#joint), [first])];
    });
  }

  // About the goal on stage, from a desk that nobody else needs. After a "No" there is no other one.
  #aboutTheGoal(taken) {
    if (this.#settled.has(GOAL)) return null;
    const { goals, question, questions } = this.#visit;
    const kept = goals.filter((goal) => goal.question && goal.state === "kept");
    const goal = kept.find((one) => one.question === question) ?? kept[0];
    const key = goal && `${GOAL}${suffixOf(goal.question)}`;
    if (!goal || this.#settled.has(key)) return null;
    const [desk, ask] = ABOUT_GOALS[suffixOf(goal.question)]?.find(([one]) => !taken.includes(one)) ?? [];
    return desk ? this.#offer(desk, ask(...JOINTS[questions.get(goal.question).joint]), [key]) : null;
  }

  #offer(desk, says, about) {
    const quotes = [...new Set(about.map((one) => this.#told.get(one)).filter(Boolean))], request = inEnglish(says);
    return { id: request, desk, request, says, quote: quotes.join(" … ") || null, about };
  }

  /** Takes offers off the list, because the visitor said yes. Returns them. */
  take(ids) {
    const taken = ids.map((id) => this.#made.get(id)).filter(Boolean);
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

  /** A request went to a desk, or the visitor stopped it. Nobody offers the same once more. */
  settle(desk, request) {
    const { finder, joint } = this.#visit, topics = topicsIn(request);
    for (const [kind, about] of Object.entries(ABOUT_LIFE)) if (about.desk === desk && topics.includes(about.topic)) this.#settled.add(kind);
    for (const id of finder.readRequest(request, joint ?? undefined).asked) this.#settled.add(`${GOAL}${suffixOf(id)}`);
  }

  snapshot() {
    return { told: [...this.#told], settled: [...this.#settled] };
  }

  restore({ told = [], settled = [] } = {}) {
    this.#told = new Map(told.filter(([kind]) => KINDS.includes(kind)));
    this.#settled = new Set(settled);
  }
}
