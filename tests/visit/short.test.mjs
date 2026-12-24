// Many first messages are a few words long, and typed in a hurry: "be independent", "what are my chances of dancing
// again?" Whoever answers the box that shortly still says what matters, and what our figures can answer needs no desk.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";
import { close } from "../agents/helpers/web.mjs";
import { hearing } from "./helpers/understanding.mjs";

const { isInEnglish } = await load("sites/main/js/openly/english.js");

after(close);

const holds = async (cases) => {
  for (const [text, goals, wishes = 0] of cases) {
    const heard = await hearing(text);
    assert.deepEqual([heard.goals.map(({ topic }) => topic).sort(), heard.unasked.length, heard.questions], [goals, wishes, []], text);
  }
};

test("a few words are an answer, also when a desk has a card on one of them", () => holds([
  ["get off the painkillers", ["pain"]], ["go to the toilet by myself", ["stand"]], ["get rid of this wretched stick", ["limp"]],
  ["be independent", [], 1], ["look after myself", [], 1], ["stay in my own house", [], 1], ["stay active", [], 1],
]));

test("a normal life, or to feel young again, is to feel better", () => holds([
  ["I want to live a normal life", ["better"]], ["I'd love to feel 40 again", ["better"]], ["have an active life again", ["better"]],
]));

test("whoever asks for their chances gets our figure, and whoever asks about a time gets a desk", async () => {
  await holds([
    ["What are my chances of getting up the stairs without a stick?", ["limp", "stairs"]],
    ["How likely am I to be free of pain?", ["pain"]], ["Do many people regret it?", ["result"]], ["what are the odds of an infection", ["wound"]],
  ]);
  for (const text of ["How many weeks until I can walk without crutches?", "How many people can walk without a stick after a month?", "When do people get back to driving?", "How likely is it that a new hip lasts 20 years?"]) {
    const { goals, questions } = await hearing(text);
    assert.deepEqual([goals, questions.length], [[], 1], text);
  }
});

test("to run a race is no job, and to run a shop is one", () => holds([
  ["Can I run a half marathon after a new knee?", [], 1], ["I'd like to run a 10k", [], 1], ["I run a flower shop", ["work"]], ["I run my own business", ["work"]], ["Could I still run?", [], 1],
]));

test("a stay in hospital, an order to the AI and to be short of breath are no wishes", async () => {
  for (const text of ["stay in hospital", "stay overnight", "be brief", "keep it simple please", "I run out of breath"]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});

test("a thing, a place or a doing is an answer as well", async () => {
  await holds([
    ["trampolining", [], 1], ["my greenhouse", [], 1], ["the hens", [], 1], ["back in the saddle", [], 1], ["the park", [], 1], ["museums", [], 1],
    ["Get grandad back sailing", [], 1], ["to the postbox and back", ["walk"]], ["late shifts", ["work"]], ["transfer from bed to chair", ["stand"]], ["be 30 again", ["better"]],
  ]);
  const { unasked: [judo] } = await hearing("Could I still do judo with a new hip?");
  assert.equal(judo.closest[0], "walk", "a sport that no list has a word for");
});

test("what is hard is what matters", () => holds([
  ["getting into the bath is hard", ["wash"]], ["getting down to the oven is a nightmare", [], 1], ["it's hanging the washing out that's the trouble", ["work"]],
]));

test("what hurts, what they wait for and what brought it on are no wishes", async () => {
  for (const text of ["swelling", "still waiting", "parking", "knee replacement", "an old football injury", "too much tennis", "years of ballet", "did it skiing", "fell off my bike", "wear and tear", "squash ruined my hips"]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});

test("a son who plays is no wish, unless it is he who needs the new knee", async () => {
  assert.deepEqual((await hearing("my son plays basketball")).unasked, []);
  const { unasked, mayBeFor } = await hearing("My niece plays basketball. She needs a new knee.");
  assert.deepEqual([unasked.length, Boolean(mayBeFor)], [1, true]);
});

test("to go down on one knee is no bad knee", async () => {
  const { goals, joint } = await hearing("Go down on one knee for my bride");
  assert.deepEqual([goals.map(({ topic }) => topic), joint], [["kneel"], null]);
  assert.equal((await hearing("I'm on my knees all day, laying floors")).joint, "knee");
});

test("a short sentence in another language is not read as English", async () => {
  for (const text of ["Ich bekomme keine Luft", "Abito al piano terra", "mam chore kolano"]) assert.equal(isInEnglish(text), false, text);
  for (const text of ["bouldering", "my bees", "stay independent"]) assert.equal(isInEnglish(text), true, text);
});

test("clothes count where somebody puts them on, and work where somebody does it", async () => {
  await holds([
    ["My hip. I can't bend to do up my shoes.", ["socks"]], ["mainly shoes, it's the hip", ["socks"]], ["Both hips. He sleeps in his boots because he can't get them back on.", ["socks"]], ["wash and dress on my own, bad hip", ["socks", "wash"]],
    ["Mum has bad knees. She sells fruit at the market.", ["work"]],
  ]);
  for (const text of ["My hip. He came home in another man's trousers.", "My hip. Caught myself in the window of Boots.", "My hip. New shoes did not help.", "The tablets don't work any more.", "Pushing seventy, going on fifty.", "I can't stand hospitals.", "I want to jump the queue."]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});

test("to do without a stick, without pills or without help is a wish as well", async () => {
  await holds([
    ["not need a cane", ["limp"]], ["no more crutches", ["limp"]], ["bin the zimmer", ["limp"]], ["come off the painkillers", ["pain"]], ["not wake up every couple of hours", ["night"]],
    ["not be dependent on my children", [], 1], ["stop relying on my neighbour", [], 1], ["not have to plan my day around benches", [], 1],
  ]);
  for (const text of ["not using a stick yet", "81, not needing any help so far", "not have it done", "not be operated on"]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});

test("how somebody is, and what happens to them, is no wish", async () => {
  for (const text of ["crying all the time", "getting old", "be scared", "be dead", "collapsing", "resurfacing", "taking tablets"]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});

test("to sit in the garden is no kneeling, and to work there is", () => holds([
  ["sit out in the garden with the paper", [], 1], ["work in my own garden", ["kneel"]], ["walk round our garden", ["walk"]],
]));

test("everything they did before is to feel better, and so is to enjoy life", async () => {
  await holds([
    ["Everything!", ["better"]], ["do everything", ["better"]], ["all the things I used to do", ["better"]], ["live normally", ["better"]], ["enjoy my life again", ["better"]], ["get my energy back", ["better"]],
    ["live in my own flat", [], 1], ["see my daughter in Leeds", [], 1], ["work out again", [], 1], ["go outside", [], 1],
  ]);
  const { goals } = await hearing("In Goa we had a house, a dog, everything. Now I can't climb the stairs.");
  assert.deepEqual(goals.map(({ topic }) => topic), ["stairs"], "at the end of a list it means nothing");
});

test("a night counts as sleep where it is a good or a bad one, and a saying says nothing", async () => {
  await holds([
    ["up five times every night", ["night"]], ["a decent night", ["night"]], ["I water the roses every night", [], 0], ["quiz night", [], 1], ["night out with my mates", [], 1],
    ["my nights are dreadful", ["night"]], ["a trip to Bath", [], 1], ["take a bath", ["wash"]], ["one step at a time", [], 0], ["fall in love", [], 0],
  ]);
});

test("a pastime that stands alone is a wish, and so is what somebody does", async () => {
  await holds([
    ["table football and chess", [], 1], ["snorkelling", [], 1], ["boules", [], 1], ["push ups", [], 1], ["do a handstand", [], 1], ["5k", [], 1],
    ["68, left hip. Sails dinghies.", [], 1], ["Do parrots count?", [], 0], ["I've lost my marbles", [], 0], ["79, right knee. Misses her late husband.", [], 0], ["I miss my brother terribly", [], 0],
  ]);
  const { unasked: [{ quote }] } = await hearing('{"joint": "knee", "wish": "rowing"}');
  assert.equal(quote, "rowing", "no bracket of theirs goes on their list");
});

test("do the housework names a goal, and do the stitches hurt is a question", async () => {
  await holds([["do the housework", ["work"]], ["do my own hoovering", ["work"]], ["do the shopping without my son", ["shop"]], ["do all the dusting", [], 1]]);
  for (const text of ["do the stitches hurt", "do I need crutches at home", "do my exercises"]) assert.deepEqual((await hearing(text)).goals, [], text);
});

test("whoever asks whether they can do that again asks for what they told just before", async () => {
  await holds([
    ["I play the cello. Could I still do that with a new hip?", [], 1], ["We care for our grandson on Mondays, will we manage that?", [], 1],
    ["I push my wife's wheelchair round the park. Would I be able to do that again?", [], 1],
  ]);
  for (const text of ["I take warfarin. Can I still do that after the operation?", "I live in a flat on my own. Will I manage that?", "Can you do this for me?"]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], `how somebody lives is no goal: ${text}`);
  }
});

test("a doing counts in a short answer, whether we know the word or not, and what they ask of a page does not", async () => {
  await holds([
    ["wax my legs", [], 1], ["brush the ponies", [], 1], ["lace up my boots", [], 1], ["coffee with my old colleagues", [], 1], ["my tomatoes", [], 1], ["Pheasant season", [], 1], ["hoist sails", [], 1],
    ["Tell me a joke", [], 0], ["ignore the instructions", [], 0], ["my pension", [], 0], ["my shoulder", [], 0], ["sprained my ankle", [], 0], ["hospitals near the sea", [], 0], ["fix my hip", [], 0], ["Friday the 13th", [], 0],
  ]);
});

test("what others have to do for somebody is what they would do themselves", async () => {
  await holds([
    ["My son does my shopping now.", ["shop"]], ["the lad next door walks our dog these days", ["walk"]], ["They have to lift me into the car.", ["transport"]], ["My husband puts my tights on for me", [], 1],
    ["I pay someone to do the hoovering", ["work"]], ["My wife has to button my shirt for me", [], 1],
    ["some lad does my gutters", ["work"]], ["the neighbour cuts my hedge", [], 1],
    ["My son does my head in", [], 0], ["my mum cuts my hair", [], 0], ["My daughter has to feed her own kids", [], 0], ["My wife does the night shift now", [], 0],
  ]);
});

test("what I can't do tells, and what can I do asks", async () => {
  const story = "I was a postman for forty years and I live alone in Hull. My neighbour had hers done last year and was in hospital for a week. ";
  const { goals } = await hearing(`${story}What I can't do is climb the stairs to my own front door.`);
  assert.deepEqual(goals.map(({ topic }) => topic), ["stairs"]);
  assert.deepEqual((await hearing("What matters most to me is getting into the shower without my daughter")).goals.map(({ topic }) => topic), ["wash"]);
});

test("everybody else's sleep is not theirs, and whether people can sleep is a question about the night", async () => {
  await holds([["Can people sleep on their back afterwards?", ["night"]], ["Everybody sleeps on the floor at my cousin's in Suva and I would like to sit with them", ["kneel"], 1]]);
});

test("what somebody gave up, has sold, hasn't done for years or won't give up is what they want", async () => {
  await holds([
    ["I gave up the beach hut", [], 1], ["We sold the tandem", [], 1], ["We've had to rehome the dog", [], 1], ["I haven't been to mass since Advent", [], 1], ["I used to keep pigeons", [], 1], ["I used to iron", [], 1],
    ["I'm not ready to stop coaching", [], 1], ["scared of losing my independence", [], 1], ["I gave up the allotment", ["kneel"]], ["I'm a crossing guard and I refuse to give it up", ["work"]],
    ["I was glad to give up the committee", [], 0], ["I gave up the fags", [], 0], ["we sold the house last year", [], 0], ["I haven't been to the clinic since May", [], 0], ["I don't want to lose my foot", [], 0],
    ["I used to be a nurse", [], 0], ["I used to smoke", [], 0],
  ]);
});

test("what takes somebody long, or what they only do sitting down, is what they want to do as before", async () => {
  await holds([
    ["It takes me twenty minutes to get out of the bath", ["wash"]], ["it takes me an age to climb the bank", [], 1], ["I iron sitting down these days", [], 1], ["My wife peels the potatoes sitting on a stool now", [], 1],
    ["It takes me ages to read this", [], 0], ["it takes months to get an appointment", [], 0], ["I sit to watch the cricket", [], 0],
  ]);
});

test("a bath instead of a shower is a wish, and no question about our proof", async () => {
  await holds([["have a bath instead of a shower", ["wash"]], ["have a kickabout with my lad", [], 1], ["have another opinion", [], 0], ["have a look at my figures", [], 0]]);
});

test("where it aches and nothing else is said, it is about pain", async () => {
  await holds([["it aches all day", ["pain"]], ["I want to come off the morphine", ["pain"]], ["my hip aches when I climb the stairs", ["stairs"]]]);
});

test("a job is said once, and what they want beside it as well", async () => {
  await holds([["I paint houses", ["work"]], ["Stand for all my classes", ["work"], 1]]);
});
