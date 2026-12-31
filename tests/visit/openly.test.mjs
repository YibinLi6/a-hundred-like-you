// How somebody says a thing decides whether it is a goal. These are sentences of our own, one or two for each rule in
// sites/main/js/openly/. understanding.test.mjs counts how far the rules get with messages that we did not write.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { cost } from "../agents/helpers/cost.mjs";
import { catalogue, load } from "../agents/helpers/source.mjs";
import { close, openPage } from "../agents/helpers/web.mjs";
import { openHalf } from "./helpers/understanding.mjs";

const { Words } = await load("shared/agents/words.js");
const { learnAsks } = await load("shared/agents/asks.js");
const { learnTopics } = await load("shared/agents/topics.js");
const { getReady, learnEnglish } = await load("sites/main/js/life.js");
await learnAsks();
await learnTopics();
after(close);

const finder = Object.assign(new Words(catalogue), { language: "en" });
await learnEnglish(finder);
/** What it hears in a message about a knee: the questions we have, and in brackets what nobody was asked about. */
const heard = (text) => {
  const { goals, unasked } = finder.match(text, "knee");
  return [...goals.map(({ question }) => question.replace("knee-", "")), ...unasked.map(({ quote }) => `(${quote})`)];
};
const holds = (sentences) => {
  for (const [text, expected] of sentences) assert.deepEqual(heard(text), expected, text);
};

test("what somebody only tells is no goal, though it has the words of one", () => {
  for (const text of [
    "We drove to the hospital yesterday and waited three hours in the car park.",
    "I took the train to London to see a specialist.",
    "I sold my car last year.",
    "My wife does the shopping.",
    "My son plays football every Saturday.",
    "He used to work in a shop.",
    "I don't care about stairs, I live in a bungalow.",
    "I have no pain at all, just stiff.",
    "I can already climb stairs.",
    "The stairs are the old oak ones from 1920, my brother built them.",
    "The night nurse was lovely.",
    "I can't see the point of getting up.",
  ])
    assert.deepEqual(heard(text), [], text);
  holds([["Since the stairs got too much she has been sleeping on the settee.", ["stairs"]]]);
});

test("the same words are a goal when somebody cannot do it, finds it hard, or loves it", () =>
  holds([
    ["I can't get to the bus stop.", ["walk"]],
    ["stairs are my enemy", ["stairs"]],
    ["My biggest goal is traveling to Italy with my wife.", ["transport"]],
    ["I live for my garden. I have roses and beans.", ["kneel"]],
    ["We travel a lot, mostly to see our son in Canada.", ["transport"]],
  ]));

test("what still works, what somebody never was and what the operation might do to them are no goals", () => {
  for (const text of [
    "I can wash and dress and I see to my own meals.",
    "I can drive because it's an automatic.",
    "I'm no swimmer.",
    "I'm not much of a gardener.",
    "not golf",
    "I'm not fussed about the gym.",
    "My sister does the shopping.",
    "I'm scared the anaesthetic will muddle her.",
    "I had a bad time with the anaesthetic once.",
    "What she wants to do again I will ask her.",
    "I keep going over it at night.",
    "I hated the dancing.",
  ])
    assert.deepEqual(heard(text), [], text);
  holds([
    ["I can wash but I can't dress myself.", ["wash", "(I can't dress myself)"]],
    ["I can walk but not far.", ["walk"]],
    ["Then I can wash and dress myself again. That's what I want.", ["wash", "(dress myself again)"]],
    ["No golf since March.", ["walk"]],
    ["I'm scared it will stop me dancing.", ["(I'm scared it will stop me dancing)"]],
    ["Will the anaesthetic kill me?", ["(Will the anaesthetic kill me)"]],
  ]);
});

test("a word that means something else beside others is no goal", () => {
  for (const text of [
    "Page 4 has stick people on it.",
    "It was only my gall bladder.",
    "I have sleep apnoea.",
    "The doctor sent me two falls ago.",
    "It's a two hour drive.",
    "My stomach keeps running.",
    "They do it with a needle and you stay awake.",
    "How long will I be on crutches?",
    "Is it better to wait?",
    "How long is she kept in, more than one night?",
    "I do nights at the bakery.",
    "He sleeps in his boots.",
    "I don't sleep for worrying about it.",
    "The taxi can't get in that far.",
    "There's a man near the market who gives injections.",
    "Our grandchildren in Ohio.",
    "I fell out with the surgeon.",
  ])
    assert.deepEqual(heard(text), [], text);
  holds([
    ["walk without a stick", ["walk", "limp"]],
    ["I have had two falls.", ["giveway"]],
    ["walk to the market", ["shop"]],
    ["walk home from the metro", ["walk"]],
    ["take the metro again", ["transport"]],
    ["I'm on crutches.", ["limp"]],
    ["I can't go down to the basement.", ["stairs"]],
  ]);
});

test("a number from somewhere else is what they come with only where they say nothing of their own", () =>
  holds([
    ["I read that 1 in 5 regret it. I want to sleep through the night again.", ["night"]],
    ["The leaflet says 1 in 10 still have pain. I'd like to walk the dog.", ["walk"]],
    ["My neighbour says most people can't dance afterwards, and I miss my garden.", ["kneel"]],
    ["They say half of them can kneel. I want to kneel in church.", ["kneel"]],
    ["I heard that 1 in 5 regret it.", ["result"]],
    ["My sister regrets hers.", ["result"]],
  ]));

test("whoever compares, waits or loses weight has not said that they want to feel better", () => {
  for (const text of [
    "Would it be better if I lost weight?",
    "Would it be better for me to wait?",
    "Is it better to have both done?",
    "Is a private hospital better?",
    "Is it worth waiting?",
    "Does losing weight improve the result?",
  ])
    assert.deepEqual(heard(text), [], text);
  holds([
    ["I just want to feel better.", ["better"]],
    ["Will I feel better afterwards?", ["better"]],
    ["Will it get better?", ["better"]],
  ]);
});

test("what somebody does every week matters to them, when the message is about them", () => {
  holds([
    ["I'm asking for our neighbour, Mr Aziz. He prays five times a day and his knee is bone on bone.", ["kneel"]],
    ["It's for my mum. She gardens every weekend.", ["kneel"]],
    ["It's for my dad, his hip. He walks the dog every morning.", ["walk"]],
    ["I'm a nurse and my patient asks if she can garden again after a TKR.", ["kneel"]],
    ["My patient wants to know whether he can climb stairs after his THR.", ["stairs"]],
  ]);
  for (const text of ["He goes to the hospital every week. It's my knee.", "The vicar prays for me every Sunday."])
    assert.deepEqual(heard(text), [], text);
});

test("whoever answers the box with what they do, and not a word more, doesn't want to lose it", () => {
  holds([
    ["I play golf with my friends", ["walk"]],
    ["I kneel down to work in my garden", ["kneel"]],
    ["We walk round the lake with the dog", ["walk"]],
    ["I climb the stairs to my flat", ["stairs"]],
    ["I sing in the church choir", ["(I sing in the church choir)"]],
    ["I go to the pub with my mates", ["(I go to the pub with my mates)"]],
  ]);
  for (const text of [
    "I sleep in the chair most of the time",
    "I take the minibus to town",
    "I have a dog and two cats",
    "I play golf with my friends. How long does the operation take?",
  ])
    assert.deepEqual(heard(text), [], text);
});

test("to get up again after kneeling is one wish", () =>
  holds([
    ["Kneel on the carpet with the baby and get up again.", ["kneel"]],
    ["get up off the floor", ["kneel"]],
    ["getting up on my own again", ["stand"]],
    ["Kneel in church, and get up from my chair.", ["kneel", "stand"]],
  ]));

test("a wish is heard by how it is said, also when no list has a word for it", () => {
  holds([
    ["I'd love to sing in the choir again.", ["(sing in the choir again)"]],
    ["climb a gate", ["(climb a gate)"]],
    ["Mostly I want to be able to look after myself.", ["(Mostly I want to be able to look after myself)"]],
  ]);
  for (const text of [
    "I don't know if I can go through with it.",
    "I want to know what happens in the operation.",
    "I want to get it over with.",
  ])
    assert.deepEqual(heard(text), [], text);
});

test("how somebody wants to feel names nothing that they would do, and is about before and after only with 'again'", () =>
  holds([
    ["I would like to feel like myself.", []],
    ["I want to feel like myself again.", ["better"]],
  ]));

test("a finder reads strictly until the page has fetched what reads the visitor's own words, and a desk's always does", () => {
  const strict = new Words(catalogue),
    slip = "I can't wlak teh dog with my nee";
  assert.deepEqual([strict.match(slip, "knee").goals, strict.jointIn(slip)], [[], null]);
  assert.deepEqual(
    [finder.match(slip, "knee").goals.map(({ question }) => question), finder.jointIn(slip)],
    [["knee-walk"], "knee"],
  );
});

test("whoever sends their words before it has come still gets it all: goals and joint are read once it is there", async () => {
  const { agents, visit } = await openPage({ none: true });
  assert.equal(visit.finder.openly, null);
  await agents.send("I can't wlak teh dog with my nee");
  assert.deepEqual([visit.joint, visit.goals.map(({ question }) => question)], ["knee", ["knee-walk"]]);
});

test("what others write is read by the strict lists: nobody there can take a wrong guess off again", () => {
  const asked = (text) => finder.readRequest(text, "knee").asked;
  assert.deepEqual(
    [heard("I'd like to walk without a stick."), asked("walk without a stick")],
    [["walk", "limp"], ["knee-walk"]],
  );
  // Whoever asks one of our desks about singing hears what the desk is for, and no figure on walking.
  assert.deepEqual(
    [heard("I love singing in a choir."), finder.readRequest("singing in a choir", "knee").unasked],
    [["(I love singing in a choir)"], []],
  );
  // In doubt a stranger's sentence is about our field, and is struck out.
  assert.deepEqual(
    [heard("The blood is not going to the bone."), asked("Your blood needs no tablets.")],
    [[], ["knee-bleeding"]],
  );
});

test("whoever tells of a job they have now has it on their mind", () => {
  holds([
    ["I'm a 62-year-old nurse and I stand for 12 hours.", ["work"]],
    ["I need a new knee. I'm a carpet layer.", ["work"]],
    ["My turn now, 61, plumber", ["work"]],
  ]);
  holds([
    ["I was a nurse for 40 years.", []],
    ["I'm a nurse, and I'm asking for my mother. She can't manage the stairs.", ["stairs"]],
  ]);
});

test("a job counts also when they tell it without the name of a trade", () => {
  for (const text of [
    "I drive a dumper on nights.",
    "We fit bathrooms, me and my brother.",
    "I shear sheep.",
    "He's in the merchant navy.",
    "I do the late shift on Sundays.",
    "26 years on the docks.",
    "we lamb 400 ewes in March",
    "They laid me off.",
    "I only get paid when I'm there.",
    "my supervisor says light duties",
    "I've got a fish stall.",
    "Our business needs me on the ladder.",
    "it was half pay from week four",
  ])
    assert.ok(
      finder.openly.match(text, "knee").goals.some(({ question }) => question === "knee-work"),
      text,
    );
  for (const text of [
    "I do my own hair.",
    "The bus drives me mad.",
    "I drive to my sister's.",
    "I did 30 years on the railway.",
    "A man who fits kitchens told me about it.",
    "My wife is a nurse and says wait.",
    "My boss is 60 and has a bad hip.",
    "How long until I can drive a van?",
  ])
    assert.ok(!finder.openly.match(text, "knee").goals.some(({ question }) => question === "knee-work"), text);
});

test("slips and words written by ear are read, and a word that is right stays as it is", () =>
  holds([
    ["I can't wlak teh dog", ["walk"]],
    ["mi cyaan walk far", ["walk"]],
    ["Our daughter's wedding is in June.", []], // no weeding
  ]));

test("the joint is the one they come with", () => {
  for (const [text, joint] of [
    ["with my hop I can't stand for long", "hip"],
    ["there is an ache in the groin", "hip"],
    ["nothing, my knees are fine", null],
    ["my neighbour did both knees and is dancing", null],
    ["my knee is fine, it's the hip", "hip"],
  ])
    assert.equal(finder.jointIn(text), joint, text);
});

test("while somebody still writes it practises, a little at a time, and hears the same afterwards", () => {
  const texts = openHalf()
      .slice(0, 40)
      .map(({ text }) => text),
    hears = () => texts.map((text) => [finder.openly.match(text, "hip"), finder.openly.askedFor(text)]);
  const before = hears(),
    took = [];
  const pieces = finder.openly.practise();
  for (let isDone = false; !isDone;)
    took.push(
      cost(() => {
        isDone = pieces.next().done;
      }),
    );
  assert.ok(
    took.length > 50 && Math.max(...took) < 250,
    `${took.length} pieces, the longest takes ${Math.round(Math.max(...took))} ms`,
  );
  assert.deepEqual(hears(), before);
});

test("what is left of that when the message comes is done in short pieces, and the page has its turn in between", async () => {
  await getReady(finder); // the patterns of the files that are here
  const done = [],
    openly = {
      *practise() {
        for (const piece of ["one", "two", "three"]) {
          const from = performance.now();
          while (performance.now() - from < 25);
          done.push(piece);
          yield;
        }
      },
    };
  const ready = getReady({ openly });
  assert.deepEqual(done, ["one"]);
  await ready;
  assert.deepEqual(done, ["one", "two", "three"]);
  await getReady({ openly });
  assert.equal(done.length, 3, "nothing is done twice");
});

// The box takes 2,000 letters, and these are 4,000. On a quiet computer none of them takes more than 50 ms. It was the same
// for every word of the rules on 24 December 2026. Without what is remembered of a sentence, "because" over and over took
// more than a second. The limit here allows for a slow computer.
test("however strange a message is, the page doesn't stand still", () => {
  const ordinary = openHalf()
      .map(({ text }) => text)
      .join(" "),
    strange = [ordinary, ordinary.replace(/[.!?\n]/g, " ")];
  for (const piece of ["a", "knee", "\u819D", "' ", "she is is ", "my husband is so so "])
    strange.push(piece.repeat(4000));
  for (const word of [
    "because",
    "and",
    "knee",
    "granddaughter",
    "her",
    "again",
    "it.",
    "teacher and",
    "my mum's",
    "to my uncle and he",
  ])
    strange.push(`${word} `.repeat(1000));
  strange.push(`I miss him ${"who so ".repeat(400)}α`);
  for (const text of strange.map((long) => long.slice(0, 4000)))
    for (const does of ["match", "jointIn", "tellsAGoal", "tellsOfAJob", "askedFor", "mayAskFor"]) {
      const took = [1, 2, 3].map(() => {
        finder.openly.askedFor("knee"); // it remembers the last text
        return cost(() => finder.openly[does](text, does === "tellsOfAJob" ? text : "knee"));
      });
      assert.ok(Math.min(...took) < 250, `${does} takes ${Math.round(Math.min(...took))} ms for ${text.slice(0, 40)}`);
    }
});

test("going to bed, or getting up for the toilet, is no pain at night", () => {
  for (const [text, goals] of [
    ["All he wants is to get up to his own bed at night", ["stairs"]],
    ["I want to get up to my own bed at night", ["stairs"]],
    ["I want to go up to bed at night", ["stairs"]],
    ["I want to get into bed at night", []],
    ["I want to climb into my own bed at night", []],
    ["I'd like to get to bed at night without my daughter", []],
    ["I want to get in bed at night by myself", []],
    ["I want to get up at night to go to the toilet", []],
    ["I want to be able to get up in the night for a wee", []],
    ["I want to get up in the night to the loo", []],
    ["I want to go into my bed at night", []],
    ["I want to get back into bed at night", []],
    ["I want to go up to bed", ["stairs"]],
  ])
    assert.deepEqual(
      heard(text).filter((goal) => !goal.startsWith("(")),
      goals,
      text,
    );
  for (const text of [
    "My knee hurts when I get into bed at night",
    "I get into bed at night and the pain starts",
    "I go up to bed at night and can't sleep",
    "It wakes me when I get up in the night to the toilet",
    "My knee is worse when I get into bed at night",
    "I can't get comfortable when I get into bed at night",
    "I want to sleep through the night",
    "I'm so tired by evening I just want to go to bed and not think about my knee",
    "I want to get into bed and sleep all night",
    "The pain in bed at night",
    "I'm up half the night with it",
    "I can't turn over in bed at night",
  ])
    assert.ok(heard(text).includes("night"), text);
});

test("how far they want to walk is heard with a typing mistake in 'without stopping'", () => {
  for (const text of [
    "walk to the shops wihtout stoping",
    "walk to the shops without stoping",
    "walk to the shops wihtout stopping",
    "walk to the shops without stopping",
    "I want to walk to the shop without stoping",
    "walk to the shops without stopping for a rest",
    "walk to the shops without a stop",
  ])
    assert.deepEqual(heard(text).sort(), ["shop", "walk"], text);
  for (const text of ["walk to the shops", "walk to the shops on my own", "I want to walk to the shops again"])
    assert.deepEqual(heard(text), ["shop"], text);
});
