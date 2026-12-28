// Which question does a request ask? Taking the wrong one gives a true figure about something else,
// and nobody would notice. "Walk down the stairs" was once answered with how many can walk.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { askedIn } = await load("sites/main/bridge/asked.js");
const words = new Words(catalogue);

/**
 * "~stairs, night" for the questions a request asks about. A "~" marks those that people were asked a
 * little differently, and "near" stands before the closest ones to what nobody was asked about.
 */
function read(request, joint) {
  const { asked, nearly, near } = askedIn(request, joint, words);
  const kinds = (ids) => ids.map((id) => id.replace(`${joint}-`, nearly.includes(id) ? "~" : "")).join(", ");
  return [kinds(asked), near.length ? `near ${kinds(near)}` : ""].filter(Boolean).join(", ");
}

const SAID = {
  knee: {
    "How many women like her can kneel afterwards?": "kneel",
    "How many people can kneel down and get up again after a new knee?": "kneel",
    "How many kneel and stand up again after a new knee?": "kneel",
    "Can people get down on their knees after a knee replacement?": "kneel",
    "How many can garden again after a new knee?": "~kneel",
    "How many can get down on the floor with the grandchildren after a new knee?": "~kneel",
    "How many people still have pain after a new knee?": "pain",
    "Will my knee still hurt six months after the operation?": "pain",
    "How many live without pain after a knee replacement?": "pain",
    "How many people still need painkillers half a year after a new knee?": "~pain",
    "How many can sleep through the night after a new knee?": "night",
    "How many people sleep without pain in the knee after a new knee?": "night",
    "How many still have pain at night after a new knee?": "night",
    "How many are still woken by their knee after the operation?": "night",
    "How many can wash and dry themselves after a new knee?": "wash",
    "How many can have a shower on their own after a new knee?": "wash",
    "How many can get in and out of a car after a new knee?": "transport",
    "How many can use the bus again after a new knee?": "transport",
    "How many can walk for more than a quarter of an hour after a new knee?": "walk",
    "How many can walk a mile after a new knee?": "walk",
    "How many can walk up to a mile after a new knee?": "walk",
    "How many can walk up a hill again after a new knee?": "~walk",
    "How far can people walk after a new knee?": "walk",
    "How many people walk without pain after a new knee?": "walk",
    "How many can keep going for half an hour after a new knee?": "walk",
    "How many people could join our walks again after a new knee?": "walk",
    "How many can stand up from a chair after a new knee?": "stand",
    "How many can do their usual work and housework with little or no pain after a new knee?": "work",
    "How many people with severe pain can walk down the stairs after a new knee?": "stairs",
    "How many are left with a lot of pain after a new knee?": "pain",
    "How many are pain-free after a new knee?": "pain",
    "How many can get up from the sofa without pain after a new knee?": "stand",
    "How many still limp after a new knee?": "limp",
    "How many walk without a limp after a new knee?": "limp",
    "How many can do their housework after a new knee?": "work",
    "How many people could do their usual work again after a new knee?": "work",
    "Of people who were self-employed, how many could do their work again after a new knee?": "work",
    "How many people are back at their job after a new knee?": "~work",
    "How many can trust the knee again after a new knee?": "giveway",
    "How often does a new knee give way?": "giveway",
    "How many can do their own shopping after a new knee?": "shop",
    "How many can walk down the stairs after a new knee?": "stairs",
    "How many people can climb stairs without pain after a new knee?": "~stairs",
    "How many go up and down the stairs easily after a new knee?": "stairs",
    "How many can walk up a flight of stairs after a new knee?": "~stairs",
    "How many can get upstairs to bed after a new knee?": "~stairs",
    "How many people feel better after a new knee?": "better",
    "How many are pleased with the result of a new knee?": "result",
    "How many people regret having a new knee?": "~result",
    "How many need another operation on the same knee?": "again",
    "How many have to have the knee done again?": "again",
    "How many people had to go back into hospital after a new knee?": "readmitted",
    "How many have an infection after a new knee?": "~wound",
    "How many had bleeding after a new knee?": "bleeding",
  },
  hip: {
    "How many people can put on their own socks after a new hip?": "socks",
    "How many can tie their shoelaces again after a new hip?": "~socks",
    "How many can get dressed on their own after a new hip?": "~socks",
    "How many can climb the stairs after a new hip?": "stairs",
    "How many still have sudden sharp pains after a new hip?": "sudden",
    "How many sleep on that side again after a new hip?": "~night",
    "How many can do the household shopping on their own after a new hip?": "shop",
    "What share of people had no pain after a new hip?": "pain",
    "Does anyone know if people limp after a new hip?": "limp",
    "What are the chances of walking the dog again after a new hip?": "walk",
  },
};

for (const [joint, requests] of Object.entries(SAID)) {
  for (const [request, kind] of Object.entries(requests))
    test(`${kind}: ${request}`, () => assert.equal(read(request, joint), kind));
}

// The person's story is full of other activities.
const STORIES = {
  knee: {
    "My mum loves our walks and hates the stairs. How many people can kneel after a new knee?": "kneel",
    "He can't walk far now, so I wonder how many can sleep through the night after a new knee.": "night",
    "She can't kneel any more. How many women like her can do it again after a new knee?": "kneel",
    "She has trouble with the stairs. What happened to others like her after a new knee?": "stairs",
    "I'm a keen walker and join the group every week. Can people climb the stairs after a new knee?": "~stairs",
    "My knee hurts in bed every night. I live upstairs. How many can walk the dog again after a new knee?": "walk",
    "Pain gets in the way of her housework a great deal. How many can do it with hardly any pain after a new knee?":
      "work",
    "Hello, Ron here. I walk with a stick and my wife does the shopping. I wondered whether people can use the bus after a new knee.":
      "transport",
    "Will I be able to climb the stairs? I have a bad knee, and I can't sleep for the pain.": "~stairs",
    "I was told that the odds of pain are high. How many can kneel after a new knee?": "kneel",
  },
  hip: {
    "Dad can't get his socks on and it hurts at night. How many people like him can walk for half an hour after a new hip?":
      "walk",
    "I used to dance and swim. How many can put on their own shoes after a new hip?": "~socks",
  },
};

for (const [joint, requests] of Object.entries(STORIES)) {
  for (const [request, kind] of Object.entries(requests))
    test(`not the story: ${request}`, () => assert.equal(read(request, joint), kind));
}

// What other sites' agents make of it.
const SHORTENED = {
  knee: {
    "Share of women with a disability who can kneel after a knee replacement": "kneel",
    "Outcomes for climbing stairs after knee surgery, man, two other illnesses": "~stairs",
    "Statistics on pain after a knee replacement": "pain",
    "The visitor asks whether people can walk their dog after a new knee.": "walk",
    "Please tell me about sleeping after a knee replacement.": "night",
    "knee replacement, kneeling, woman, disability": "kneel",
  },
  hip: {
    "What are the outcomes for getting dressed after hip surgery?": "~socks",
    "Find out how many people can do their own shopping after a new hip.": "shop",
  },
};

for (const [joint, requests] of Object.entries(SHORTENED)) {
  for (const [request, kind] of Object.entries(requests))
    test(`shortened: ${request}`, () => assert.equal(read(request, joint), kind));
}

const SEVERAL = {
  knee: {
    "How many people can kneel and climb the stairs after a new knee?": "kneel, ~stairs",
    "How many can climb the stairs and kneel after a new knee?": "~stairs, kneel",
    "How many can kneel after a new knee? And can they climb the stairs?": "kneel, ~stairs",
    "How many can kneel and walk down the stairs with little or no pain after a new knee?": "kneel, stairs",
    "How many are pain-free and walk down the stairs after a new knee?": "pain, stairs",
    "How do people get on after a new knee with sleeping, shopping, walking and housework?": "night, shop, walk, work",
    "Will the pain go after a new knee, and will she sleep again?": "pain, night",
  },
  hip: {
    "How many can put on their socks and do their shopping after a new hip?": "socks, shop",
    "I need a new hip. Will the pain go, and can I put on my socks again?": "pain, socks",
  },
};

for (const [joint, requests] of Object.entries(SEVERAL)) {
  for (const [request, kinds] of Object.entries(requests))
    test(`several: ${request}`, () => assert.equal(read(request, joint), kinds));
}

// There is a figure close to these, but people were asked something a little different. On our own page
// visitors see which question was taken. Here only the reply can tell them.
const NEARLY = {
  knee: {
    "How many can play golf again after a new knee?": "~walk",
    "How many go hiking again after a new knee?": "~walk",
    "How many can walk without a stick after a new knee?": "~walk",
    "How many can walk down the stairs without a stick after a new knee?": "stairs",
    "How many can take the dog out again after a new knee?": "~walk",
    "How many can walk the dog and do some gardening after a new knee?": "walk, ~kneel",
    "How many can get up from the floor after a new knee?": "~kneel",
    "How many can get out of the bath after a new knee?": "~wash",
    "How many can go down on their knees to pray after a new knee?": "kneel",
  },
  hip: {
    "How many can walk down the stairs after a new hip?": "~stairs",
    "How many go up and down the stairs easily after a new hip?": "stairs",
    "How many can get up from the floor after a new hip?": "~stand",
    "How many can put on socks and shoes after a new hip?": "socks",
  },
};

for (const [joint, requests] of Object.entries(NEARLY)) {
  for (const [request, kinds] of Object.entries(requests))
    test(`close to it: ${request}`, () => assert.equal(read(request, joint), kinds));
}

const UNASKED = {
  knee: {
    "How many can dance again after a new knee?": "near walk, stand",
    "How many people go back to running after a new knee?": "near walk, limp",
    "How many can put on their own socks after a new knee?": "near wash",
    "How many can kneel and dance after a new knee?": "kneel, near walk, stand",
    "How many people die after a new knee?": "",
    "What should I know about a new knee?": "",
  },
  hip: {
    "How many can swim after a new hip?": "near walk",
    "How many can drive again after a new hip?": "near transport",
    "How many can kneel after a new hip?": "near socks, stand",
  },
};

for (const [joint, requests] of Object.entries(UNASKED)) {
  for (const [request, kinds] of Object.entries(requests))
    test(`nobody was asked: ${request}`, () => assert.equal(read(request, joint), kinds));
}

// People don't name a thing as our list does, and a word can mean something else beside another one.
const IN_OTHER_WORDS = {
  knee: {
    // On the floor
    "Can he get down on the carpet with the train set after a new knee?": "~kneel",
    "How many can sit on the rug with their grandson and get up again after a new knee?": "~kneel",
    "How many can crawl about after a toddler after a new knee?": "~kneel",
    "How many can swim front crawl after a new knee?": "near walk",
    "How many can get down on all fours after a new knee?": "~kneel",
    "How many can play with toy cars on the floor after a new knee?": "~kneel",
    "How many can kneel to put the train tracks together after a new knee?": "kneel",
    "How many trip on the carpet after a new knee?": "",
    "How many live on the ground floor after a new knee?": "",
    // In and out of a car, whatever it is called
    "Getting him in and out of my Corsa takes ten minutes. How many can do that easily after a new knee?": "transport",
    "How many can get in and out of a Fiesta after a new knee?": "transport",
    "How many can squeeze in and out of a small hatchback after a new knee?": "transport",
    "How many can get out of my Golf after a new knee?": "transport",
    "How many can play golf after a new knee?": "~walk",
    "How many can play in a golf competition after a new knee?": "~walk",
    "How many can get in and out of the shower after a new knee?": "wash",
    "How many can get in and out of a low sofa after a new knee?": "stand",
    "How many can get in and out of bed after a new knee?": "",
    "How many are in and out of the doctor's after a new knee?": "",
    "How many can walk to the bus stop after a new knee?": "walk",
    "How many can get to the bus stop after a new knee?": "walk",
    "How many can stand at the bus stop after a new knee?": "",
    "How many can take the train again after a new knee?": "transport",
    "How many can go on a coach trip after a new knee?": "transport",
    "How many can train for a race after a new knee?": "",
    // What is washed
    "How many can wash themselves after a new knee?": "wash",
    "How many can do the washing and ironing after a new knee?": "work",
    "How many can wash the car after a new knee?": "",
    "How many can manage the stairs to the basement laundry after a new knee?": "stairs",
    "The laundry is in the basement. How many can kneel after a new knee?": "kneel",
    // How long something takes
    "How many can keep going for ten minutes after a new knee?": "walk",
    "How many are stiff for half an hour in the morning after a new knee?": "",
    "How many can stand for half an hour after a new knee?": "",
  },
  hip: {
    "Do many people end up back on the ward after they've been sent home?": "readmitted",
    "I'm taking a week off work to look after her. Do many people end up back on the ward after they've been sent home?":
      "readmitted",
    "How many have to go back in after being sent home with a new hip?": "readmitted",
    "How many are in hospital again within a month of a new hip?": "readmitted",
    "How common are readmissions after a new hip?": "readmitted",
    "How many end up back in A&E after a new hip?": "~readmitted",
    "How many walk back to the ward after a new hip?": "walk",
    "How many are back in the saddle after a new hip?": "",
    "How many can get down on the carpet with the train set after a new hip?": "near socks, stand",
  },
};

for (const [joint, requests] of Object.entries(IN_OTHER_WORDS)) {
  for (const [request, kinds] of Object.entries(requests))
    test(`in other words: ${request}`, () => assert.equal(read(request, joint), kinds));
}

test("no name of a car is found in an everyday word of another language", () => {
  // "Van" is in every other sentence about an operation in Spanish, and in Dutch in every other sentence.
  for (const text of [
    "Me van a operar de la rodilla.",
    "¿Cuánto tiempo me van a tener ingresada?",
    "La corsa delle 11:00 arriva alle 12:20.",
    "Una fiesta con mis nietos",
    "Is dit de website van het ziekenhuis?",
    "2 van de 10 mensen",
    "Mijn rug doet pijn.",
  ]) {
    for (const joint of ["knee", "hip"])
      assert.deepEqual(
        words.match(text, joint).goals.map(({ question }) => question),
        [],
        text,
      );
  }
});
