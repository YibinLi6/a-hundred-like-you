// What the guide offers to ask other websites by itself, and the letters to them that wait on the page.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inEnglish } from "../../shared/ui/translate.js";
import { catalogue, read } from "../agents/helpers/source.mjs";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { VisitAgents } = await load("sites/main/js/agents.js");
const { KINDS, learnLife } = await load("sites/main/js/life.js");
const { Offers } = await load("sites/main/js/offers.js");
const { learn } = await load("sites/main/js/sentences.js");
const { findCards } = await load("shared/agents/cards.js");
const { isPersonal } = await load("shared/agents/personal.js");
const { topicsIn } = await load("shared/agents/topics.js");
const { Words } = await load("shared/agents/words.js");

const KNEEL = "I want to kneel in my garden again. It's my knee.";

/** The agents of a visit, with an AI and desks that answer at once. `silent` holds the desks that don't. */
class Quick extends VisitAgents {
  ai = "own";
  silent = [];
  asked = [];

  get mode() {
    return this.ai;
  }

  async askSites(requests) {
    this.asked.push(requests);
    this.emit("change", { busy: true });
    this.emit("change", { busy: false });
    return { ok: true, parts: [], text: "", unanswered: requests.filter(({ tool }) => this.silent.includes(tool)) };
  }
}

/** A visit in which somebody typed this and kept every goal, with its agents. told: what the page noticed. */
async function visiting(words, { told = [], keep = true } = {}) {
  const { visit, partners } = await openVisit({ words: [words] });
  visit.matchWords();
  if (keep) for (const goal of visit.goals) visit.keep(goal.id);
  const agents = new Quick({ visit, base: "http://localhost/" });
  const events = [];
  agents.on("offers", () => events.push(agents.offers.map(({ id }) => id)));
  agents.restore({ offers: { told } });
  return { visit, partners, agents, events, requests: () => agents.offers.map(({ request }) => request) };
}

test("it asks one desk about what they told and the other about their goal", async () => {
  const { agents } = await visiting(KNEEL, { told: [["alone", "I live on my own"]] });
  assert.deepEqual(agents.offers.map(({ quote, request, site }) => [site.kind, site.short, quote, request]), [
    ["recovery", "The recovery desk", "I live on my own", "What should somebody who lives alone get ready before a new knee?"],
    ["evidence", "The evidence desk", null, "What helps people kneel after a new knee?"],
  ]);
  for (const { id, request, site } of agents.offers) assert.deepEqual([id, typeof site.host], [request, "string"], "what is tapped is what goes out");
});

test("the site of an offer has the name the visitor's language gives it", async () => {
  const { agents } = await visiting("Quiero volver a arrodillarme en el jardín. Es la rodilla.");
  await learn("es");
  assert.deepEqual(agents.offers.map(({ site }) => [site.short, site.name]), [["Nuestra página sobre la investigación médica", "The evidence desk"]]);
});

test("two things for one desk go into one question, and a third waits", async () => {
  const { agents, requests } = await visiting(KNEEL, { told: [["drives", "I drive a van"], ["upstairs", "my bed is upstairs"], ["alone", "I live alone"]] });
  assert.equal(requests()[0], "What should somebody who lives alone and has stairs at home know before a new knee?");
  assert.equal(agents.offers[0].quote, "I live alone … my bed is upstairs");
  assert.equal(agents.offers.length, 2);
  await agents.ask(agents.offers.map(({ id }) => id));
  assert.deepEqual(requests(), ["When can people drive again after a new knee?"]);
});

test("a goal is offered to the desk that knows most about it, and to the other one when that is taken", async () => {
  const stairs = "I want to climb the stairs without holding on. It's my knee.";
  assert.deepEqual((await visiting(stairs)).requests(), ["How do people manage stairs in the first days after a new knee?"]);
  assert.deepEqual((await visiting(stairs, { told: [["alone", "I live alone"]] })).requests()[1], "What helps people with stairs after a new knee?");
  assert.deepEqual((await visiting(stairs, { keep: false })).requests(), [], "nobody has said yet that this is their goal");
});

test("the goal on stage comes first, and each of them once", async () => {
  const { visit, agents, requests } = await visiting("I want to kneel again and sleep through the night. It's my knee.");
  assert.deepEqual(requests(), ["What helps people kneel after a new knee?"]);
  visit.go("answer", "knee-night");
  assert.deepEqual(requests(), ["What helps people sleep at night after a new knee?"]);
  await agents.ask([...requests()]);
  assert.deepEqual(requests(), [], "the next one comes with its own answer");
  visit.go("answer", "knee-kneel");
  assert.deepEqual(requests(), ["What helps people kneel after a new knee?"]);
});

test("a request says which joint, as soon as somebody knows", async () => {
  const { visit, requests } = await visiting("I live on my own and I am a bit worried.", { told: [["alone", "I live on my own"]] });
  assert.deepEqual(requests(), ["What should somebody who lives alone get ready before a new hip or knee?"]);
  visit.setJoint("hip");
  assert.deepEqual(requests(), ["What should somebody who lives alone get ready before a new hip?"]);
});

test("it offers the same without an AI, because its two desks answer by code, too", async () => {
  const { agents } = await visiting(KNEEL, { told: [["alone", "I live alone"]] }), before = inEnglish(agents.offers);
  agents.ai = "none";
  assert.equal(before.length, 2);
  assert.deepEqual(inEnglish(agents.offers), before);
});

test("there is nothing to offer before the desks are known", async () => {
  const { visit, agents, partners } = await visiting(KNEEL);
  visit.partners = null;
  assert.deepEqual(agents.offers, []);
  visit.partners = partners;
  assert.equal(agents.offers.length, 1);
});

test("after a no none of it comes back, but something new may", async () => {
  const { visit, agents, requests } = await visiting(KNEEL, { told: [["alone", "I live alone"], ["drives", "I drive"], ["works", "my job"]] });
  agents.decline(agents.offers.map(({ id }) => id));
  assert.deepEqual(requests(), []);
  visit.add("knee-night");
  visit.go("answer", "knee-night");
  assert.deepEqual(requests(), [], "nor does the next goal bring one");
  assert.equal(agents.asked.length, 0);
  const later = new Quick({ visit, base: "http://localhost/" });
  later.restore(structuredClone(agents.snapshot()));
  assert.deepEqual(later.offers, [], "not after a reload either");

  const offers = new Offers(visit);
  offers.restore(structuredClone(agents.snapshot()).offers);
  offers.notice("Codeine makes me sick, and I live alone.");
  assert.deepEqual(offers.open.map(({ quote }) => quote), ["Codeine makes me sick"]);
});

test("a yes sends exactly these words, once, and a desk that didn't answer can be asked again", async () => {
  const { agents, events, requests } = await visiting(KNEEL, { told: [["alone", "I live alone"]] });
  const both = requests();
  agents.silent = ["evidence"];
  await agents.ask(both);
  assert.deepEqual(agents.asked[0].map(({ tool, host, request }) => [tool, host, request]), [["recovery", "localhost", both[0]], ["evidence", "localhost", both[1]]]);
  assert.deepEqual(requests(), [both[1]]);
  assert.deepEqual(events.at(-1), [both[1]]);
  agents.silent = [];
  await agents.ask([both[1]]);
  assert.deepEqual([requests(), agents.asked.length, events.at(-1)], [[], 2, []]);
  assert.ok(events.every((ids, i) => String(ids) !== String(events[i - 1])), "nobody hears of a list that is still the same");
});

test("ids that nobody was offered send nothing", async () => {
  const { agents } = await visiting(KNEEL);
  await agents.ask(["Is Margaret Smith from Leeds at home?"]);
  assert.deepEqual(agents.asked, [[]]);
});

test("what they asked themselves is not offered once more", async () => {
  const { visit } = await visiting(KNEEL);
  const offers = new Offers(visit);
  offers.restore({ told: [["alone", "x"], ["drives", "x"], ["waits", "x"]] });
  offers.settle("recovery", "New knee: When can I drive again? I live on my own");
  offers.settle("evidence", "What helps people kneel after a new knee?");
  assert.deepEqual(offers.open.map(({ request }) => request), ["Can people choose another hospital when the wait for a new knee is long?"]);
});

test("a letter to a desk has what they told and each goal it hasn't answered, and is gone when none is left", async () => {
  const { visit } = await visiting("I want to kneel and climb the stairs again. It's my knee."), offers = new Offers(visit);
  offers.restore({ told: [["alone", "I live alone"], ["tablets", "codeine"], ["drives", "my car"]] });
  const letter = (desk, ...ids) => offers.letter(desk, ids).map(({ request }) => request);
  const ALONE = "What should somebody who lives alone and can't take some painkillers know before a new knee?", KNEEL = "When can people try kneeling on a new knee?";
  assert.deepEqual(letter("recovery", "knee-kneel"), [ALONE, KNEEL]);
  assert.deepEqual(letter("recovery", "knee-kneel", "knee-stairs", "knee-night"), [ALONE, KNEEL, "How do people manage stairs in the first days after a new knee?"], "no more than three at a time");
  assert.deepEqual(letter("evidence", "knee-kneel", "knee-stairs"), ["What helps people kneel after a new knee?", "What helps people with stairs after a new knee?"]);
  offers.settle("recovery", ALONE, ["H04"]);
  offers.settle("recovery", KNEEL, ["H13"]);
  assert.deepEqual(offers.answer("recovery", "knee-kneel"), ["H13"]);
  assert.deepEqual(letter("recovery", "knee-kneel"), [], "what else they told doesn't open it again");
  assert.deepEqual(letter("recovery", "knee-stairs"), ["When can people drive again after a new knee?", "How do people manage stairs in the first days after a new knee?"]);
  assert.deepEqual(letter("evidence", "knee-kneel").length, 1, "the other desk has not been asked");
});

test("whatever a desk was asked is offered no more, neither by the guide nor in a letter", async () => {
  const { visit } = await visiting(KNEEL), RESEARCH = "What helps people kneel after a new knee?", ADVICE = "When can people try kneeling on a new knee?";
  const now = (offers) => [offers.open, offers.letter("evidence", ["knee-kneel"]), offers.letter("recovery", ["knee-kneel"])].map((all) => all.map(({ request }) => request));
  const inPlace = new Offers(visit);
  assert.deepEqual(now(inPlace), [[RESEARCH], [RESEARCH], [ADVICE]]);
  inPlace.take([RESEARCH]);
  assert.deepEqual(now(inPlace), [[], [RESEARCH], [ADVICE]], "the letter stays in sight until there is an answer");
  inPlace.settle("evidence", RESEARCH, []);
  assert.deepEqual(now(inPlace), [[], [], [ADVICE]], "that it has nothing is an answer, too");
  assert.deepEqual(inPlace.take([RESEARCH]), []);

  const typed = new Offers(visit);
  typed.settle("evidence", "Is there a cushion that helps me kneel on my new knee?", ["E01"]);
  assert.deepEqual(now(typed), [[], [], [ADVICE]], "they had asked it in words of their own");
  const later = new Offers(visit);
  later.restore(structuredClone(typed.snapshot()));
  assert.deepEqual([now(later), later.answer("evidence", "knee-kneel")], [now(typed), ["E01"]], "a reload changes nothing");

  const wouldNot = new Offers(visit);
  wouldNot.settle("evidence", RESEARCH, null);
  assert.deepEqual(now(wouldNot), [[], [RESEARCH], [ADVICE]], "after a no the guide is quiet about it, and the letter can still be sent");
});

test("a no to the guide keeps what they told out of the letters", async () => {
  const { visit } = await visiting(KNEEL), offers = new Offers(visit);
  offers.restore({ told: [["alone", "I live alone"]] });
  offers.decline(offers.open.map(({ id }) => id));
  assert.deepEqual(offers.letter("recovery", ["knee-kneel"]).map(({ request }) => request), ["When can people try kneeling on a new knee?"]);
});

test("two things that are one question go out once, and the answer is to both", async () => {
  const { visit } = await visiting("I want to climb the stairs again. It's my knee."), offers = new Offers(visit), STAIRS = "How do people manage stairs in the first days after a new knee?";
  offers.restore({ told: [["upstairs", "my bed is upstairs"]] });
  assert.deepEqual(offers.letter("recovery", ["knee-stairs"]).map(({ request, quote }) => [request, quote]), [[STAIRS, "my bed is upstairs"]]);
  assert.equal(offers.take([STAIRS]).length, 1);
  offers.settle("recovery", STAIRS, ["H05"]);
  assert.deepEqual([offers.open, offers.letter("recovery", ["knee-stairs"]), offers.answer("recovery", "knee-stairs")], [[], [], ["H05"]]);
});

test("what somebody taps changes no request", async () => {
  const both = await Promise.all([0, 1].map(async (which) => {
    const { visit, requests } = await visiting(KNEEL, { told: [["alone", "I live alone"], ["works", "my job"]] });
    tapAll(visit, (most) => (which ? most - 1 : 0));
    return requests();
  }));
  assert.deepEqual(both[0], both[1]);
});

// --- With the cards the desks really have -------------------------------------------------------

const CARDS = Object.fromEntries(["evidence", "recovery"].map((desk) => [desk, JSON.parse(read(`sites/${desk}/cards.json`))].map((one) => (Array.isArray(one.cards) ? one.cards : one))));
/** The best card a desk has for a request. */
function cardFor({ desk, request }) {
  const words = new Words(catalogue);
  return findCards(CARDS[desk], words, { joint: words.jointIn(request), about: request })[0];
}
const visitOf = (joint, question) => ({
  joint, question, questions: new Map(catalogue.questions.map((one) => [one.id, one])), finder: new Words(catalogue),
  goals: question ? [{ id: "g1", question, state: "kept" }] : [],
});
function offersFor(told, joint, question = null) {
  const offers = new Offers(visitOf(joint, question));
  offers.restore({ told: told.map((kind) => [kind, "x"]) });
  return offers.open;
}

test("whatever it offers to ask, the desk has a card on it", () => {
  for (const joint of ["knee", "hip"]) {
    for (const kind of KINDS) {
      const [offer] = offersFor([kind], joint);
      const card = cardFor(offer);
      assert.ok(card, offer.request);
      assert.ok(topicsIn(offer.request).some((topic) => card.topics.includes(topic)), `${offer.request} brings ${card.ref} ${card.title}`);
      for (const other of KINDS) for (const { request, desk } of offersFor([kind, other], joint)) assert.ok(cardFor({ request, desk }), request);
    }
    for (const { id } of catalogue.questions.filter((one) => one.joint === joint)) {
      for (const told of [[], ["alone"], ["waits"]]) {
        const about = offersFor(told, joint, id).filter(({ quote }) => quote === null);
        for (const offer of about) {
          const card = cardFor(offer);
          assert.ok(card?.goals.includes(id) || topicsIn(offer.request).some((topic) => card?.topics.includes(topic)), `${id}: ${offer.request} brings ${card?.ref} ${card?.title}`);
        }
      }
    }
  }
});

test("every goal has a letter to the recovery desk, and each letter brings a card on that goal", () => {
  const without = [];
  for (const { id, joint, kind } of catalogue.questions) {
    const offers = new Offers(visitOf(joint, id));
    for (const desk of ["recovery", "evidence"]) {
      const [letter, ...more] = offers.letter(desk, [id]);
      assert.equal(more.length, 0);
      if (!letter) {
        without.push(`${desk} ${id}`);
        if (kind !== "worry") assert.fail(`nobody can ask the ${desk} desk about ${id}`);
        continue;
      }
      const card = cardFor(letter);
      assert.ok(card?.goals.includes(id) || topicsIn(letter.request).some((topic) => card?.topics.includes(topic)), `${id}: ${letter.request} brings ${card?.ref} ${card?.title}`);
    }
  }
  assert.deepEqual(without.filter((one) => one.startsWith("recovery")), []);
});

test("no request says anything about the visitor, or more than fits on the slip", () => {
  for (const joint of ["knee", "hip", null]) {
    const requests = [
      ...KINDS.flatMap((kind) => KINDS.flatMap((other) => offersFor([kind, other], joint))),
      ...catalogue.questions.filter((one) => one.joint === joint).flatMap(({ id }) => [[], ["alone"]].flatMap((told) => offersFor(told, joint, id))),
      ...catalogue.questions.filter((one) => one.joint === joint).flatMap(({ id }) => ["recovery", "evidence"].flatMap((desk) => new Offers(visitOf(joint, id)).letter(desk, [id]))),
    ].map(({ request }) => request);
    for (const request of requests) {
      assert.ok(request.length <= 140 && !isPersonal(request), request);
      assert.doesNotMatch(request, /\b(?:I|my|me|she|he|her|his)\b|\d/, request);
      assert.match(request, joint ? new RegExp(`\\bnew ${joint}\\b`) : /\bnew hip or knee\b/);
    }
  }
});

test("words in another language bring the same offers", async () => {
  const { visit } = await visiting("Quiero volver a arrodillarme. Me operan de la rodilla. Vivo sola.");
  await learnLife(visit.finder, visit.text);
  const offers = new Offers(visit);
  offers.notice(visit.text);
  assert.deepEqual(offers.open.map(({ quote, request }) => [quote, request])[0], ["Vivo sola", "What should somebody who lives alone get ready before a new knee?"]);
});
