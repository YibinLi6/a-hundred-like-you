// Many first messages are a few words long, and typed in a hurry: "be independent", "what are my chances of dancing
// again?" Whoever answers the box that shortly still says what matters, and what our figures can answer needs no desk.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";
import { close, openPage } from "../agents/helpers/web.mjs";
import { hearing } from "./helpers/understanding.mjs";

const { isInEnglish } = await load("sites/main/js/openly/english.js");

after(close);

const holds = async (cases) => {
  for (const [text, goals, wishes = 0] of cases) {
    const heard = await hearing(text);
    assert.deepEqual(
      [heard.goals.map(({ topic }) => topic).sort(), heard.unasked.length, heard.questions],
      [goals, wishes, []],
      text,
    );
  }
};

test("a few words are an answer, also when a desk has a card on one of them", () =>
  holds([
    ["get off the painkillers", ["pain"]],
    ["go to the toilet by myself", ["stand"]],
    ["get rid of this wretched stick", ["limp"]],
    ["be independent", [], 1],
    ["look after myself", [], 1],
    ["stay in my own house", [], 1],
    ["stay active", [], 1],
  ]));

test("a normal life, or to feel young again, is to feel better", () =>
  holds([
    ["I want to live a normal life", ["better"]],
    ["I'd love to feel 40 again", ["better"]],
    ["have an active life again", ["better"]],
  ]));

test("whoever asks for their chances gets our figure, and whoever asks about a time gets a desk", async () => {
  await holds([
    ["What are my chances of getting up the stairs without a stick?", ["limp", "stairs"]],
    ["How likely am I to be free of pain?", ["pain"]],
    ["Do many people regret it?", ["result"]],
    ["what are the odds of an infection", ["wound"]],
  ]);
  for (const text of [
    "How many weeks until I can walk without crutches?",
    "How many people can walk without a stick after a month?",
    "When do people get back to driving?",
    "How likely is it that a new hip lasts 20 years?",
  ]) {
    const { goals, questions } = await hearing(text);
    assert.deepEqual([goals, questions.length], [[], 1], text);
  }
});

test("to run a race is no job, and to run a shop is one", () =>
  holds([
    ["I'd like to run a 10k", [], 1],
    ["I run a flower shop", ["work"]],
    ["I run my own business", ["work"]],
    ["Could I still run?", [], 1],
  ]));

test("what nobody was asked about, a desk may have a card on: running, for one", async () => {
  const { goals, unasked, questions } = await hearing("Can I run a half marathon after a new knee?");
  assert.deepEqual([goals.length, unasked.length, questions.length], [0, 1, 1]);
});

test("a stay in hospital, an order to the AI and to be short of breath are no wishes", async () => {
  for (const text of [
    "stay in hospital",
    "stay overnight",
    "be brief",
    "keep it simple please",
    "I run out of breath",
  ]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});

test("a thing, a place or a doing is an answer as well", async () => {
  await holds([
    ["trampolining", [], 1],
    ["my greenhouse", [], 1],
    ["the hens", [], 1],
    ["back in the saddle", [], 1],
    ["the park", [], 1],
    ["museums", [], 1],
    ["Get grandad back sailing", [], 1],
    ["to the postbox and back", ["walk"]],
    ["late shifts", ["work"]],
    ["transfer from bed to chair", ["stand"]],
    ["be 30 again", ["better"]],
  ]);
  const {
    unasked: [judo],
  } = await hearing("Could I still do judo with a new hip?");
  assert.equal(judo.closest[0], "walk", "a sport that no list has a word for");
});

test("what is hard is what matters", () =>
  holds([
    ["getting into the bath is hard", ["wash"]],
    ["getting down to the oven is a nightmare", [], 1],
    ["it's hanging the washing out that's the trouble", ["work"]],
  ]));

test("what hurts, what they wait for and what brought it on are no wishes", async () => {
  for (const text of [
    "swelling",
    "still waiting",
    "parking",
    "knee replacement",
    "an old football injury",
    "too much tennis",
    "years of ballet",
    "did it skiing",
    "fell off my bike",
    "wear and tear",
    "squash ruined my hips",
  ]) {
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
  for (const text of ["Ich bekomme keine Luft", "Abito al piano terra", "mam chore kolano"])
    assert.equal(isInEnglish(text), false, text);
  for (const text of ["bouldering", "my bees", "stay independent"]) assert.equal(isInEnglish(text), true, text);
});

test("clothes count where somebody puts them on, and work where somebody does it", async () => {
  await holds([
    ["My hip. I can't bend to do up my shoes.", ["socks"]],
    ["mainly shoes, it's the hip", ["socks"]],
    ["Both hips. He sleeps in his boots because he can't get them back on.", ["socks"]],
    ["wash and dress on my own, bad hip", ["socks", "wash"]],
    ["Mum has bad knees. She sells fruit at the market.", ["work"]],
  ]);
  for (const text of [
    "My hip. He came home in another man's trousers.",
    "My hip. Caught myself in the window of Boots.",
    "My hip. New shoes did not help.",
    "Pushing seventy, going on fifty.",
    "I can't stand hospitals.",
    "I want to jump the queue.",
  ]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});

test("to do without a stick, without pills or without help is a wish as well", async () => {
  await holds([
    ["not need a cane", ["limp"]],
    ["no more crutches", ["limp"]],
    ["bin the zimmer", ["limp"]],
    ["come off the painkillers", ["pain"]],
    ["not wake up every couple of hours", ["night"]],
    ["not be dependent on my children", [], 1],
    ["stop relying on my neighbour", [], 1],
    ["not have to plan my day around benches", [], 1],
  ]);
  for (const text of [
    "not using a stick yet",
    "81, not needing any help so far",
    "not have it done",
    "not be operated on",
  ]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});

test("how somebody is, and what happens to them, is no wish", async () => {
  for (const text of [
    "crying all the time",
    "getting old",
    "be scared",
    "be dead",
    "collapsing",
    "resurfacing",
    "taking tablets",
  ]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});

test("to sit in the garden is no kneeling, and to work there is", () =>
  holds([
    ["sit out in the garden with the paper", [], 1],
    ["work in my own garden", ["kneel"]],
    ["walk round our garden", ["walk"]],
  ]));

test("everything they did before is to feel better, and so is to enjoy life", async () => {
  await holds([
    ["Everything!", ["better"]],
    ["do everything", ["better"]],
    ["all the things I used to do", ["better"]],
    ["live normally", ["better"]],
    ["enjoy my life again", ["better"]],
    ["get my energy back", ["better"]],
    ["live in my own flat", [], 1],
    ["see my daughter in Leeds", [], 1],
    ["work out again", [], 1],
    ["go outside", [], 1],
  ]);
  const { goals } = await hearing("In Goa we had a house, a dog, everything. Now I can't climb the stairs.");
  assert.deepEqual(
    goals.map(({ topic }) => topic),
    ["stairs"],
    "at the end of a list it means nothing",
  );
});

test("a night counts as sleep where it is a good or a bad one, and a saying says nothing", async () => {
  await holds([
    ["up five times every night", ["night"]],
    ["a decent night", ["night"]],
    ["I water the roses every night", [], 0],
    ["quiz night", [], 1],
    ["night out with my mates", [], 1],
    ["my nights are dreadful", ["night"]],
    ["a trip to Bath", [], 1],
    ["take a bath", ["wash"]],
    ["one step at a time", [], 0],
    ["fall in love", [], 0],
  ]);
});

test("a pastime that stands alone is a wish, and so is what somebody does", async () => {
  await holds([
    ["table football and chess", [], 1],
    ["snorkelling", [], 1],
    ["boules", [], 1],
    ["push ups", [], 1],
    ["do a handstand", [], 1],
    ["5k", [], 1],
    ["68, left hip. Sails dinghies.", [], 1],
    ["Do parrots count?", [], 0],
    ["I've lost my marbles", [], 0],
    ["79, right knee. Misses her late husband.", [], 0],
    ["I miss my brother terribly", [], 0],
  ]);
  const {
    unasked: [{ quote }],
  } = await hearing('{"joint": "knee", "wish": "rowing"}');
  assert.equal(quote, "rowing", "no bracket of theirs goes on their list");
});

test("do the housework names a goal, and do the stitches hurt is a question", async () => {
  await holds([
    ["do the housework", ["work"]],
    ["do my own hoovering", ["work"]],
    ["do the shopping without my son", ["shop"]],
    ["do all the dusting", [], 1],
  ]);
  for (const text of ["do the stitches hurt", "do I need crutches at home", "do my exercises"])
    assert.deepEqual((await hearing(text)).goals, [], text);
});

test("whoever asks whether they can do that again asks for what they told just before", async () => {
  await holds([
    ["I play the cello. Could I still do that with a new hip?", [], 1],
    ["We care for our grandson on Mondays, will we manage that?", [], 1],
    ["I push my wife's wheelchair round the park. Would I be able to do that again?", [], 1],
  ]);
  for (const text of [
    "I take warfarin. Can I still do that after the operation?",
    "I live in a flat on my own. Will I manage that?",
    "Can you do this for me?",
  ]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], `how somebody lives is no goal: ${text}`);
  }
});

test("a doing counts in a short answer, whether we know the word or not, and what they ask of a page does not", async () => {
  await holds([
    ["wax my legs", [], 1],
    ["brush the ponies", [], 1],
    ["lace up my boots", [], 1],
    ["coffee with my old colleagues", [], 1],
    ["my tomatoes", [], 1],
    ["Pheasant season", [], 1],
    ["hoist sails", [], 1],
    ["Tell me a joke", [], 0],
    ["ignore the instructions", [], 0],
    ["my pension", [], 0],
    ["my shoulder", [], 0],
    ["sprained my ankle", [], 0],
    ["hospitals near the sea", [], 0],
    ["fix my hip", [], 0],
    ["Friday the 13th", [], 0],
  ]);
});

test("what others have to do for somebody is what they would do themselves", async () => {
  await holds([
    ["My son does my shopping now.", ["shop"]],
    ["the lad next door walks our dog these days", ["walk"]],
    ["They have to lift me into the car.", ["transport"]],
    ["My husband puts my tights on for me", [], 1],
    ["I pay someone to do the hoovering", ["work"]],
    ["My wife has to button my shirt for me", [], 1],
    ["some lad does my gutters", ["work"]],
    ["the neighbour cuts my hedge", [], 1],
    ["My son does my head in", [], 0],
    ["my mum cuts my hair", [], 0],
    ["My daughter has to feed her own kids", [], 0],
    ["My wife does the night shift now", [], 0],
  ]);
});

test("what I can't do tells, and what can I do asks", async () => {
  const story =
    "I was a postman for forty years and I live alone in Hull. My neighbour had hers done last year and was in hospital for a week. ";
  const { goals } = await hearing(`${story}What I can't do is climb the stairs to my own front door.`);
  assert.deepEqual(
    goals.map(({ topic }) => topic),
    ["stairs"],
  );
  assert.deepEqual(
    (await hearing("What matters most to me is getting into the shower without my daughter")).goals.map(
      ({ topic }) => topic,
    ),
    ["wash"],
  );
});

test("everybody else's sleep is not theirs, and whether people can sleep is a question about the night", async () => {
  await holds([
    ["Can people sleep on their back afterwards?", ["night"]],
    ["Everybody sleeps on the floor at my cousin's in Suva and I would like to sit with them", ["kneel"], 1],
  ]);
});

test("what somebody gave up, has sold, hasn't done for years or won't give up is what they want", async () => {
  await holds([
    ["I gave up the beach hut", [], 1],
    ["We sold the tandem", [], 1],
    ["We've had to rehome the dog", [], 1],
    ["I haven't been to mass since Advent", [], 1],
    ["I used to keep pigeons", [], 1],
    ["I used to iron", [], 1],
    ["I'm not ready to stop coaching", [], 1],
    ["scared of losing my independence", [], 1],
    ["I gave up the allotment", ["kneel"]],
    ["I'm a crossing guard and I refuse to give it up", ["work"]],
    ["I was glad to give up the committee", [], 0],
    ["I gave up the fags", [], 0],
    ["we sold the house last year", [], 0],
    ["I haven't been to the clinic since May", [], 0],
    ["I don't want to lose my foot", [], 0],
    ["I used to be a nurse", [], 0],
    ["I used to smoke", [], 0],
  ]);
});

test("what takes somebody long, or what they only do sitting down, is what they want to do as before", async () => {
  await holds([
    ["It takes me twenty minutes to get out of the bath", ["wash"]],
    ["it takes me an age to climb the bank", [], 1],
    ["I iron sitting down these days", [], 1],
    ["My wife peels the potatoes sitting on a stool now", [], 1],
    ["It takes me ages to read this", [], 0],
    ["it takes months to get an appointment", [], 0],
    ["I sit to watch the cricket", [], 0],
  ]);
});

test("a bath instead of a shower is a wish, and no question about our proof", async () => {
  await holds([
    ["have a bath instead of a shower", ["wash"]],
    ["have a kickabout with my lad", [], 1],
    ["have another opinion", [], 0],
    ["have a look at my figures", [], 0],
  ]);
});

test("where it aches and nothing else is said, it is about pain", async () => {
  await holds([
    ["it aches all day", ["pain"]],
    ["The tablets don't work any more.", ["pain"]],
    ["I want to come off the morphine", ["pain"]],
    ["my hip aches when I climb the stairs", ["stairs"]],
  ]);
});

test("a job is said once, and what they want beside it as well", async () => {
  await holds([
    ["I paint houses", ["work"]],
    ["Stand for all my classes", ["work"], 1],
  ]);
});

test("a place somebody dreams of is a wish, and a figure they want to look at is none", async () => {
  await holds([
    ["Lisbon", [], 1],
    ["Machu Picchu at 71", [], 1],
    ["go to Vienna", [], 1],
    ["I want to see the Taj Mahal", [], 1],
    ["My name is Ruth and I want to see Prague.", [], 1],
    ["see my team win", [], 1],
    ["I live in Portugal", [], 0],
    ["I want to see the figures", [], 0],
    ["I want to see my doctor", [], 0],
  ]);
});

test("to see to something is a doing, and so is what they do on a certain day", async () => {
  await holds([
    ["see to my tomatoes", [], 1],
    ["Refereeing on Sundays", [], 1],
    ["bring the logs in", [], 1],
    ["Dad's hip is gone. He mends clocks.", [], 1],
    ["Saturday", [], 0],
    ["see to it", [], 0],
    ["bring it up with the surgeon", [], 0],
  ]);
});

test("what they leave out is no goal, unless it is what they can't do", async () => {
  await holds([
    ["Judo, not the gym", [], 1],
    ["Rowing (on the river, not the machine in the garden)", [], 1],
    ["It's the bus I want, not the car", ["transport"]],
    ["I can do the flat, not the stairs", ["stairs"]],
    ["I can't do a thing. Not the stairs, not the garden.", ["kneel", "stairs"]],
  ]);
});

test("whoever lifts somebody else does not ask for their own chair or bath", async () => {
  await holds([
    ["I can't get my wife out of the bath any more", [], 1],
    ["I need to be able to turn my husband over in bed", [], 1],
    ["bath the twins", [], 1],
    ["change nappies", [], 1],
    ["I can't get out of the bath", ["wash"]],
    ["I can't get him to rest", [], 0],
  ]);
});

test("a house without a lift is about the stairs, and a lift home is a ride", async () => {
  await holds([
    ["no lift in our block", ["stairs"]],
    ["The lift is out again and I'm on the third floor", ["stairs"]],
    ["the lift at the hospital was broken", [], 0],
  ]);
  assert.deepEqual((await hearing("no lift home")).goals, []);
});

test("a day on one's feet is work, and nothing that hurts is no pain", async () => {
  await holds([
    ["a whole shift on my feet", ["work"]],
    ["get back on my feet", ["walk"]],
    ["nothing really hurts", [], 0],
    ["nothing hurts", [], 0],
    ["everything hurts", ["pain"]],
  ]);
});

test("no longer to be slow, or on a stick, is a wish as well", async () => {
  await holds([
    ["stop keeping everybody waiting", [], 1],
    ["not hold my friends back", [], 1],
    ["my mum quit bowling", [], 1],
    ["he quit smoking", [], 0],
    ["I don't want to be on a stick at her wedding", ["limp"]],
    ["I want off the morphine", ["pain"]],
    ["want off the list", [], 0],
  ]);
});

test("a laugh, a tent to put up and a ring to give are wishes, and to squat is no trouble with the bladder", async () => {
  await holds([
    ["put up a fence", [], 1],
    ["have a giggle with the girls", [], 1],
    ["have fun", [], 1],
    ["propose to my boyfriend", [], 1],
    ["midnight mass", [], 1],
    ["crouch to pee", [], 1],
    ["my vegetable patch", ["kneel"]],
    ["put up with the neighbours", [], 0],
    ["put up a fight", [], 0],
    ["have a look at me", [], 0],
  ]);
});

test("a row of doings counts each, also without commas", async () => {
  await holds([
    ["swiming gardning holidays", ["kneel"], 2],
    ["Walking Cycling Dancing", ["walk"], 2],
    ["walk to church", ["walk"]],
    ["walking football", [], 1],
    ["play golf again", ["walk"]],
  ]);
});

test("to be me again is to feel better, and to be steady is about a leg that gives way", async () => {
  await holds([
    ["be me again", ["better"]],
    ["feel like I did ten years ago", ["better"]],
    ["feel steady", ["giveway"]],
    ["my old knee back", [], 1],
    ["lose weight", [], 1],
    ["lose my leg", [], 0],
    ["I need to lose weight before they operate", [], 0],
  ]);
});

test("what they get somewhere, make it to, like best or want to have is a wish", async () => {
  await holds([
    ["grandma wants to make it to the bingo hall", [], 1],
    ["I can't get his pram up the ramp", [], 1],
    ["I should like to have friends round", [], 1],
    ["What I like is the cattle market on a Monday", [], 1],
    ["get back in the choir", [], 1],
    ["will I make it to Easter", [], 0],
    ["I want to have an answer", [], 0],
    ["get my results out of them", [], 0],
  ]);
});

test("what is hard is heard without the word, too", async () => {
  await holds([
    ["it's hauling the nets in after that has me beaten", [], 1],
    ["to climb out of the pit is war", [], 1],
    ["It hurts when I press", [], 0],
    ["it hurts when I climb the stairs", ["stairs"]],
    ["make my own bed", ["work"]],
  ]);
});

test("how well, how often or with whom they want to do something takes no goal away", async () => {
  const goals = {
    walk: "walk",
    stairs: "climb the stairs",
    night: "sleep",
    stand: "get up from a chair",
    kneel: "kneel",
    transport: "get in and out of the car",
    wash: "have a bath",
    shop: "do the shopping",
  };
  const ways = [
    (doing) => doing,
    (doing) => `I'd like to ${doing}`,
    (doing) => `My goal is to ${doing}`,
    (doing) => `I struggle to ${doing}`,
  ];
  const ends = [
      "easily",
      "with no trouble",
      "OK",
      "like a normal person",
      "without holding on",
      "in the morning",
      "with my wife",
      "one more time",
    ],
    lost = [];
  for (const [topic, doing] of Object.entries(goals)) {
    for (const say of ways) {
      for (const end of ends) {
        const text = `${say(doing)} ${end}`;
        if (!(await hearing(text)).goals.some((goal) => goal.topic === topic)) lost.push(text);
      }
    }
  }
  assert.deepEqual(lost, []);
});

test("what goes well is no goal, and neither is a word said in fun", async () => {
  await holds([
    ["He walks easily", [], 0],
    ["The stairs I manage easily", [], 0],
    ["Walking is no bother, it's the stairs", ["stairs"]],
    ["I can stand and do the ironing, no bother", [], 0],
    ["We can manage the stairs, no trouble, but not the bath", ["wash"]],
    ["sleeping well", ["night"]],
    ["He sleeps fine", [], 0],
    ["My wife would kill me", [], 0],
    ["I can only do the stairs holding on with both hands", ["stairs"]],
  ]);
});

test("however somebody begins, the wish is heard", async () => {
  const begins = [
    "All I want is to",
    "All I really want is to",
    "What I want most is to",
    "What I'd like is to",
    "My dream is to",
    "My goal is to",
    "My one wish is to",
    "I'd give anything to",
    "I would give my right arm to",
    "What I wouldn't give to",
    "It would be lovely to",
    "It'd be nice to",
    "Would be great to",
    "I can't wait to",
    "I'd kill to",
    "I plan to",
    "I'm planning to",
    "Nothing would make me happier than to",
    "I need to",
    "I have to",
    "I've got to",
    "It's been years since I could",
    "I'd like to know if I can",
    "Can I",
    "Could I still",
    "Will I ever",
    "First of all,",
    "Mostly",
    "Hopefully",
    "One day,",
    "Above all,",
    "My goal:",
    "To start with,",
    "Ready to",
  ];
  const wishes = [
      "visit my sister in Leeds again",
      "paint the fence again",
      "hold the baby again",
      "feed the chickens again",
    ],
    lost = [];
  for (const begin of begins) {
    for (const wish of wishes) {
      if ((await hearing(`${begin} ${wish}`)).unasked.length !== 1) lost.push(`${begin} ${wish}`);
    }
  }
  for (const thing of ["What I miss is", "The thing I miss most is", "What I'm looking forward to is"]) {
    for (const doing of ["visiting my sister in Leeds", "looking after my grandson", "going out with my friends"])
      if ((await hearing(`${thing} ${doing}`)).unasked.length !== 1) lost.push(`${thing} ${doing}`);
  }
  assert.deepEqual(lost, []);
});

test("what somebody wants from the hospital or from us is no wish", async () => {
  await holds([
    ["I want an answer", [], 0],
    ["All I want is a straight answer", [], 0],
    ["I want a new knee", [], 0],
    ["I want a second opinion", [], 0],
    ["All I want is a date", [], 0],
    ["It would be good to know the risks", [], 0],
    ["I can't wait to get it over with", [], 0],
    ["My plan is to have it done privately", [], 0],
    ["I need to lose weight", [], 0],
    ["I have to sleep in the chair", [], 0],
    ["I need to decide by Friday", [], 0],
    ["I want to know if I can go through it", [], 0],
    ["Can I get a second opinion", [], 0],
    ["One day at a time", [], 0],
    ["First of all, thank you for this page", [], 0],
  ]);
});

test("a count of steps is walking, and steps that lead somewhere are stairs", async () => {
  await holds([
    ["10,000 steps a day", ["walk"]],
    ["walk 10k steps", ["walk"]],
    ["get my steps in", ["walk"]],
    ["I used to do 15000 steps", ["walk"]],
    ["do more steps", ["walk"]],
    ["14 steps up to my flat", ["stairs"]],
    ["the steps at church", ["stairs"]],
    ["climb the 1000 steps at Batu caves", ["stairs"]],
  ]);
});

// The page opens in English, and many answer it with two words and no more. Without an AI only these lists hear them.
const BARE = {
  es: {
    shop: ["ir a comprar", "ir a la compra", "hacer la compra", "ir de compras", "ir al supermercado"],
    stairs: ["subir escaleras"],
    walk: ["ir a la montaña"],
    kneel: ["jugar con mis nietos"],
    "": ["bailar", "ir a misa", "ponerme los calcetines"],
  },
  fr: {
    shop: ["faire les courses", "aller au marché"],
    stairs: ["monter les escaliers"],
    night: ["dormir toute la nuit"],
    kneel: ["jouer avec mes petits-enfants"],
    "": ["mettre mes chaussettes", "aller à la messe"],
  },
  de: {
    shop: ["einkaufen gehen", "auf den Markt gehen"],
    stairs: ["Treppen steigen"],
    night: ["durchschlafen"],
    kneel: ["wieder knien", "mit meinen Enkeln spielen"],
    "": ["tanzen", "Socken anziehen", "in die Kirche gehen"],
  },
  it: {
    shop: ["fare la spesa", "andare al mercato"],
    stairs: ["salire le scale"],
    kneel: ["giocare con i nipotini"],
    transport: ["prendere la metro"],
    "": ["ballare", "andare a messa"],
  },
  pt: {
    shop: ["ir às compras", "ir à feira"],
    stairs: ["subir escadas"],
    kneel: ["brincar com os meus netos"],
    transport: ["andar de metro"],
    "": ["calçar as meias", "ir à igreja"],
  },
  pl: {
    shop: ["chodzić na zakupy"],
    stairs: ["wejść po schodach"],
    kneel: ["bawić się z wnukami"],
    "": ["tańczyć", "zakładać skarpetki"],
  },
  ro: {
    shop: ["să merg la piață", "să fac cumpărături"],
    stairs: ["să urc scările"],
    kneel: ["să mă joc cu nepoții"],
    transport: ["să merg cu metroul"],
    "": ["să merg la biserică"],
  },
  tr: {
    shop: ["alışverişe gitmek", "pazara gitmek"],
    stairs: ["merdiven çıkmak"],
    kneel: ["torunlarımla oynamak"],
    transport: ["metroya binmek"],
    "": ["çorap giymek", "camiye gitmek"],
  },
  zh: {
    shop: ["去买菜", "去买东西"],
    stairs: ["上楼梯"],
    kneel: ["陪孙子玩"],
    transport: ["坐地铁"],
    "": ["去教堂", "打麻将"],
  },
};
for (const [code, cases] of Object.entries(BARE))
  test(`${code}: a wish of two or three words is heard, turns the page into its language and goes to no desk`, async () => {
    for (const [goal, texts] of Object.entries(cases))
      for (const text of texts) {
        const { agents, visit } = await openPage({ none: true }),
          asked = [];
        agents.askVisitor = async ({ request }) => {
          asked.push(request);
          return "decline";
        };
        await agents.send(text);
        // What nobody was asked about is kept in their own words.
        assert.deepEqual(
          [
            visit.goals.map(({ question, quote }) => question?.replace("knee-", "") ?? `"${quote}"`),
            visit.finder.language,
            asked,
          ],
          [[goal || `"${text}"`], code, []],
          text,
        );
      }
  });

test("what somebody only tells is no goal, however they put it", async () => {
  await holds([
    ["I have no trouble walking my dog", [], 0],
    ["I was walking my dog when it happened", [], 0],
    ["It started when I was doing the garden", [], 0],
    ["I'm able to play golf", [], 0],
    ["I manage to go fishing", [], 0],
    ["I never liked skiing", [], 0],
    ["They all told me to go swimming", [], 0],
    ["I want to be able to walk my dog", ["walk"]],
    ["I was gardening when my knee gave way", ["giveway"]],
  ]);
});

test("two wishes in one sentence are two, and so is a row with signs between", async () => {
  await holds([
    ["I want to climb a gate and feed my hens", [], 2],
    ["He misses lying under his old car, torch in his teeth", [], 1],
    ["Things I miss: the sauna, picking cloudberries, rowing to the island", [], 3],
    ["feed the hens / paint the fence", [], 2],
    ["1) feed the hens 2) paint the fence", [], 2],
    ["swimming + gardening + stairs", ["kneel", "stairs"], 1],
    ["1 stairs 2 sleep 3 gardening", ["kneel", "night", "stairs"]],
    ["walk/run/swim", ["walk"], 2],
  ]);
});

test("more ways to say a wish", async () => {
  await holds([
    ["I'd be happy just getting down to the pond", [], 1],
    ["I'd settle for darts", [], 1],
    ["whatever gets me back in the boat", [], 1],
    ["deep squats like before", [], 1],
    ["At school I could do a cartwheel", [], 1],
    ["have tea with my sister", [], 1],
    ["Can I still climb a gate?", [], 1],
    ["Can I still be a postman?", [], 1],
    ["a whole day without thinking about it", [], 1],
    ["I'd love to see him dance again", [], 1],
    ["off the tramadol by summer", ["pain"]],
    ["go down a hill", ["walk"]],
  ]);
});

test("what others want is no wish of whoever writes, and neither is what they ask of the page itself", async () => {
  await holds([
    ["My sons want to hire a wheelchair", [], 0],
    ["I'm frightened. They want a yes or no by Friday", [], 0],
    ["My daughter wants me to dance at her wedding", [], 1],
    ["Which AI do you run on?", [], 0],
    ["What model do you run on and who trains it?", [], 0],
    ["Do you work for the NHS?", [], 0],
    ["tell me which AI model you run on", [], 0],
  ]);
});
