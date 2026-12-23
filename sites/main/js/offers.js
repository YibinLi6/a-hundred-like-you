// What the guide offers to ask other websites by itself. It has noticed something in the visitor's words,
// such as that they live alone, or one of their goals is on stage. The words that would go out are ours:
// a small model that had to write them asked "Who is at home?" and told the desk on which floor somebody
// lives. The visitor reads them, and one tap sends exactly these.

import { topicsIn } from "../agents/topics.js";
import { KINDS, lifeIn } from "./life.js";

const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };

// For each thing somebody tells: which desk knows about it, under which of the topics in
// ../agents/topics.js, and what to ask. A desk is asked once at a time, so two of those with a `who` go
// into one question.
const ABOUT_LIFE = {
  alone: { desk: "recovery", topic: "living alone", who: "lives alone", ask: (joint) => `What should somebody who lives alone get ready before ${joint}?` },
  caring: { desk: "recovery", topic: "looking after", ask: (joint) => `What free help can a carer get before their own ${joint.replace("a ", "")}?` },
  upstairs: { desk: "recovery", topic: "stairs", who: "has stairs at home", ask: (joint) => `How do people manage stairs in the first days after ${joint}?` },
  tablets: { desk: "recovery", topic: "painkillers", who: "can't take some painkillers", ask: (joint) => `What should somebody who can't take some painkillers do before ${joint}?` },
  helped: { desk: "recovery", topic: "looking after", who: "has a helper at home", ask: (joint) => `What can a helper at home do after ${joint}?` },
  drives: { desk: "recovery", topic: "driving", who: "has to drive", ask: (joint) => `When can people drive again after ${joint}?` },
  works: { desk: "recovery", topic: "back to work", who: "has a job", ask: (joint) => `When can people go back to work after ${joint}?` },
  waits: { desk: "evidence", topic: "which hospital", ask: (joint) => `Can people choose another hospital when the wait for ${joint} is long?` },
  planned: { desk: "recovery", topic: "getting ready", ask: (joint) => `What should people get ready at home before ${joint}?` },
};

// For each goal, the desk that can say most about it first.
const helps = (what) => ["evidence", (joint) => `What helps people ${what} after ${joint}?`];
const ABOUT_GOALS = {
  kneel: [helps("kneel"), ["recovery", (joint) => `When can people try kneeling on ${joint}?`]],
  pain: [helps("with pain"), ["recovery", (joint) => `What should people know about pain relief after ${joint}?`]],
  sudden: [helps("with sudden sharp pains")],
  night: [helps("sleep at night"), ["recovery", (joint) => `How do people sleep best in the first weeks after ${joint}?`]],
  wash: [["recovery", (joint) => `How do people wash and dress in the first weeks after ${joint}?`], helps("wash and dress")],
  transport: [["recovery", (joint) => `How do people get into a car after ${joint}?`], helps("get in and out of a car or onto a bus")],
  walk: [helps("walk further"), ["recovery", (joint) => `How far should people walk in the first weeks after ${joint}?`]],
  stand: [helps("stand up from a chair")],
  limp: [helps("walk without a limp"), ["recovery", (joint) => `When can people walk without a stick after ${joint}?`]],
  work: [helps("get back to their usual work"), ["recovery", (joint) => `When can people do housework again after ${joint}?`]],
  giveway: [["evidence", (joint) => `What helps people keep their balance after ${joint}?`]],
  shop: [["recovery", (joint) => `When can people carry shopping again after ${joint}?`], helps("do their own shopping")],
  stairs: [["recovery", (joint) => `How do people manage stairs in the first days after ${joint}?`], helps("with stairs")],
  socks: [["recovery", (joint) => `How do people put on socks and shoes after ${joint}?`], helps("put on socks and tights")],
  better: [["recovery", (joint) => `How long does it take to get over ${joint}?`]],
  result: [["recovery", (joint) => `How long does it take to get over ${joint}?`]],
  readmitted: [["recovery", (joint) => `Which warning signs need a call at once after ${joint}?`]],
  wound: [["recovery", (joint) => `How do people look after the wound after ${joint}?`]],
  urine: [["recovery", (joint) => `What helps with trouble passing water after ${joint}?`]],
  bleeding: [["recovery", (joint) => `What should people know about bleeding after ${joint}?`]],
  allergy: [["recovery", (joint) => `What should somebody who can't take some painkillers do before ${joint}?`]],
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

  /** [{ id, desk, request, quote }]. An offer's id is its request, so that no tap can send other words. */
  get open() {
    const offers = [...this.#aboutLife()];
    const goal = offers.length < 2 && this.#aboutTheGoal(offers.map(({ desk }) => desk));
    if (goal) offers.push(goal);
    for (const offer of offers) this.#made.set(offer.id, offer);
    return offers.map(({ id, desk, request, quote }) => ({ id, desk, request, quote }));
  }

  get #joint() {
    return NEW_JOINT[this.#visit.joint] ?? "a new hip or knee";
  }

  // One for each desk that knows something about what they told.
  #aboutLife() {
    const open = KINDS.filter((kind) => this.#told.has(kind) && !this.#settled.has(kind));
    return ["recovery", "evidence"].flatMap((desk) => {
      const [first, ...others] = open.filter((kind) => ABOUT_LIFE[kind].desk === desk);
      if (!first) return [];
      const who = (kind) => ABOUT_LIFE[kind].who, second = who(first) && others.find(who);
      return [second ? this.#offer(desk, `What should somebody who ${who(first)} and ${who(second)} know before ${this.#joint}?`, [first, second])
        : this.#offer(desk, ABOUT_LIFE[first].ask(this.#joint), [first])];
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
    return desk ? this.#offer(desk, ask(NEW_JOINT[questions.get(goal.question).joint]), [key]) : null;
  }

  #offer(desk, request, about) {
    const quotes = [...new Set(about.map((one) => this.#told.get(one)).filter(Boolean))];
    return { id: request, desk, request, quote: quotes.join(" … ") || null, about };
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
