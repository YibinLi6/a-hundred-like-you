// "Mum can't get her socks on": who it is about, and the page's sentences for somebody else.

import assert from "node:assert/strict";
import test, { after } from "node:test";
import { Count } from "../../shared/count/count.js";
import { sayAnswer } from "../../shared/count/say.js";
import * as sentences from "../../shared/count/sentences.js";
import { inEnglish, speak, t } from "../../shared/ui/translate.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { cost } from "../agents/helpers/cost.mjs";
import { load } from "../agents/helpers/source.mjs";
import { close } from "../agents/helpers/web.mjs";
import { World } from "../count/world.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { hearing } from "../visit/helpers/understanding.mjs";

after(close);

const { asMe, forWhom, fromMe, peopleLikeTheirs, SAY, smooth } = await load("sites/main/js/page/wording.js");
const { mayBeFor, THEM, whose } = await load("sites/main/js/page/whose.js");
const { askedFor, mayAskFor } = await load("sites/main/js/openly/whose.js");
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));

/** Everybody in the word of the visitor, never in one that we would choose. */
const ABOUT = {
  mum: [
    "Mum can't get her socks on",
    "My mum can't get her socks on.",
    "my mum cant put socks on",
    "It's for my mum. She wants to kneel in church",
    "I want my mum to be able to walk to church again",
    "I'm worried about my mum. She can't get up from a chair",
    "Can my mum kneel after a new knee?",
    "Mum has a bad hip and wants to walk to the shops",
    "My 82-year-old mum can’t climb the stairs",
    "mum, 82, can't do her shopping",
    "My mum had a fall and now she can't kneel",
    "My mum lives with me and can't climb the stairs",
    "My mum is 82. Getting her socks on is hard.",
    "for my mum: walking and stairs",
    "I'd like to know whether my mum could walk again",
    "Mum can't get up the stairs to my flat",
    "my mums knee is bad, stairs",
    "I look after my mum, she can't put her socks on",
    "Mum still wants to garden",
    "Mum needs me to put her socks on. She wants to do it herself",
    "My mum (82) can't sleep because of her hip",
    "How would my mum manage the stairs?",
    "Hi, my mum had a hip operation planned and she wants to dance",
    "Mum's hip hurts at night",
    "Will a new knee help my mum? She can't manage the stairs",
    "Mum can't get her socks on or do her own shopping any more. Will a new hip change that?",
    "Mum lives alone and wants to do her own shopping",
    "I am asking on behalf of my mum. Kneeling in church",
    "we want mum to be able to garden",
    "How would mum manage?",
    "Could a new hip help my mum to sleep? She is in pain every night",
  ],
  mom: ["My mom wants to garden again", "mom can't put her socks on"],
  mother: ["mother cannot climb the stairs", "I'm asking for my mother, who can't put her socks on"],
  dad: [
    "my dad's knee is bad, he wants to walk to the shops",
    "Dad needs a new hip",
    "I would like my dad to walk without a stick",
  ],
  father: ["My father would like to sleep through the night"],
  husband: ["my husband struggles with stairs", "My husband's hip keeps him awake"],
  wife: [
    "My wife has pain in her hip at night",
    "My wife has trouble sleeping because of her hip",
    "My wife needs a new hip, I will look after her",
    "My wife can't kneel any more. I'll be looking after her.",
  ],
  partner: ["My partner wants to walk the dog again"],
  gran: ["Gran wants to play with the kids on the floor"],
  nan: ["my nan is 82 and can't walk far"],
  grandad: ["Grandad can't kneel"],
  sister: ["My sister is waiting for a knee operation. She wants to dance again"],
  brother: ["my brother limps"],
  friend: ["A friend of mine can't sleep because of her hip", "My friend needs a new knee"],
  neighbour: ["my neighbour can't do her shopping any more"],
  neighbor: ["My neighbor can't do her shopping"],
  "mother-in-law": ["my mother-in-law can't climb stairs", "My mother in law wants to garden"],
  // Nobody has said who it is, or the page has no word for it.
  [THEM]: [
    "Jo can't kneel at the altar rail any more, it's her knee",
    "She refuses to use the stick and her hip is worse every week",
    "It's for one of my clients. Getting him on and off the bus takes two of us",
    "A lady of 88 I look after has stopped going to bingo",
    "he used to be first up the hill, now his knee won't let him",
  ],
};
/** What people tell of somebody else says "I" and "my" as well: whoever helps, pays, drives and worries. */
const TOLD_BY_OTHERS = {
  dad: [
    "I do Dad's garden now because he can't get up again once he's down there",
    "Dad's 81. I bought him a chair for the shower and he won't sit in it",
    "I drive my dad to the club on Fridays, he can't get out of the car without me",
  ],
  wife: ["the wife can't get in the bath. I've put a rail up, she wants her bath back not a rail"],
  mum: ["I live in Leeds and mum is in Cork. Her knee is so bad she's stopped going to Mass"],
  husband: ["my husband's 74 and he can't stand long enough to shave. I hold on to him"],
  // "He" is not whoever was named last, and what an uncle went through does not make it about him.
  father: [
    "Please it is my father in Ibadan. He fears the hospital since what happened to my uncle there, and I want him to walk to the mosque again",
  ],
  mother: ["My mother is 79 and lives in Kisii. We have been told a price for both knees"],
  // Whoever is a relative of a relative has no word of their own in it.
  "mother-in-law": ["My wife's mum can't get up from the floor after her prayers"],
  [THEM]: [
    "It's not for me, it's for Graeme. He puts his sock on with the barbecue tongs",
    "My nanay will not sit down at Mass and she needs to",
    "The kids want their nan to come down on the carpet, but she can't get up again",
    "My friend's dad can't walk to the match any more",
    "He's in the kitchen with the radio on. The match is 71 steps up and he won't have it that it's the hip",
  ],
};
/** Two people and two pairs of knees, or somebody else and the visitor: nobody can tell whom it is about. */
const OPEN = {
  mum: [
    "I want to be able to look after my mum, she can't get out of bed",
    "Look after my mum, she can't get out of bed",
    "My mum can't get her socks on and neither can I",
  ],
  // After an operation, or with a bad hip that nobody mended?
  neighbour: ["My neighbour still limps after two years"],
  husband: ["My husband has to do the shopping", "My husband doesn't drive. Getting to the shops by bus"],
  wife: ["My wife can't sleep because of my snoring"],
  dad: ["Dad is on his own and I am four hours away. He says he is managing"],
  brother: ["My brother drives a lorry and has had his knee done. How long before he can climb up into the cab?"],
  // The page has no word for a boss, a daughter-in-law or a woman who is only mentioned.
  // A "her" that nobody explains is somebody. Notes on a third person can be about whoever writes, and a daughter can need a new hip.
  [THEM]: [
    "My boss's hip. Is she really off for six weeks?",
    "What should my daughter-in-law not do after a hip operation?",
    "How do I persuade her to have it done",
    "My dance partner is rehearsing with a woman of 31 until I'm back. New hip",
    "F 74, both knees. Wants to go back to bowls",
    "Male, 68, left hip, wants to play golf again",
    "What can a man of 80 expect after a new hip?",
    "Lady of 84 on her own, 3 steps up to the door, wants to get out again",
    "My daughter needs a new hip at 34",
    "My cousin can't kneel any more",
    "Mum and dad can't walk far",
    "My mum and my dad both need new knees",
    "Jan has dementia. Now it's the knee, and I am afraid the anaesthetic takes more of her from me",
  ],
};
/** The visitor's own knee, or it can be. */
const OWN = [
  "My husband will help me, I want to kneel",
  "I want to kneel in my garden again",
  "kneel in my garden again",
  "sleep through the night",
  "I want to walk my daughter down the aisle",
  "I want to dance with my wife again",
  "dance with my wife",
  "My wife says I snore; I can't sleep because of my hip",
  "My mum had a new knee and it went badly. I want to walk without pain",
  "I can't keep up with my husband on walks",
  "My wife has to put my socks on",
  "My husband has to do the shopping",
  "My husband wants me to walk with him",
  "My friend had a new hip and is walking again. I would love to",
  "dance at my granddaughter's wedding",
  "My wife and I want to go dancing",
  "My husband died, and I live alone. I can't do my shopping",
  "go for walks with my partner",
  "visit my sister, she lives up three flights of stairs",
  "I want to be able to look after my mum, she can't get out of bed",
  "carry my mum's shopping",
  "My mum needs me, so I have to be able to lift her",
  "My husband can't help me. I want to climb stairs",
  "My friend can kneel, I can't",
  "Mum and dad can't walk far",
  "My mum and my dad both need new knees",
  "Look after my mum, she can't get out of bed",
  "I want to help my husband in the garden",
  "keep up with my husband",
  "cook for my husband again",
  "Get my own socks on. My wife is fed up with doing it",
  "I live alone and want to kneel",
  "Mi mamá no puede ponerse los calcetines",
  "Meine Mutter kann nicht mehr knien",
  "I want to walk to my mum's house",
  "walk to my mum's",
  "",
  "My mum can't get her socks on and neither can I",
  "Mum used to garden and I want to garden too",
  "lift my mum",
  "play with my grandchildren on the floor",
  "My partner needs me to be mobile",
  "My husband doesn't drive. Getting to the shops by bus",
  "My wife is going to help. Stairs.",
  "My friend told me it hurts for months",
  "My husband is a great help. Kneeling",
  "I live with my husband. He can't lift me",
  "A friend had it done and can't kneel. Will I be able to?",
  "I'm 71 and live alone. I want to kneel in my garden again and sleep through the night. Is a new knee worth it?",
  "I'd love to dance at my granddaughter's wedding in June. They say I need a new hip.",
  "My wife can't sleep because of my snoring",
  "walk with my wife who can't walk fast",
  "Walk to the pub with my brother",
  "keep my mum company",
  "be there for my mum",
  "for my husband I want to be able to cook",
  "my friends all dance",
  "sit in the cinema with my sister",
  "The surgeon says he won't do it before the spring",
  "The dog needs his walk",
  "My husband died in May. He used to do the garden",
  "My son is 45 and can't live alone since his dad died. Who will have him for six weeks? He won't stop at my brother's",
  "Dad built the cabin. It's 41 steps down to the lake",
];

/** Whoever asks for themselves names others, too: whoever they love, look after, or have seen go through it. The page may ask them, and no more. */
const NAMES_SOMEBODY = [
  "I'd give anything to waltz with my husband once more, he was a lovely dancer",
  "Take my wife out on the tandem again, she misses it",
  "My son gets married in the spring and I want to dance at the party with him",
  "My wife wants to go on a cruise. Knee's shot",
  "My wife wants her husband back. Knee",
  // Who they are: "a woman of 69" can be the one who writes.
  "Woman of 69, left knee. I want to kneel at the allotment again",
  "Man 74, stiff hip, can't reach his own socks",
  "Retired lady of 77, bad hip, want to walk to the shops",
  "65F, right hip, is running realistic?",
  "Mum of two, 45, bad hip. Lift the kids",
  "Nan, 71, both knees",
  "Husband, father, 72, both hips",
  "Nan here, 74, both knees. I'd like to get on the carpet with the little ones",
  "Dad here, 68, bad hip, back on the bike",
  "Sandra's husband. 70. Golf",
  // Whom they look after.
  "My wife can't be left on her own, so I've put it off twice",
  "I keep putting it off because of my husband",
  "Can my son stay with me after the operation?",
  "Can my grandchildren visit after the operation?",
  "My mum is 91 and can't be left alone. If I have this knee done who sits with her?",
  "I have to lift my mother out of bed, she can't stand. Hip is on its way out",
  "My mother is 88 and there's only me. They want me in for the hip in June",
  "I'm a carer and I can't kneel down to do her shoes any more",
  "I'm the carer for my mum and my own knees have gone",
  "I look after my wife, she has MS. I need to climb our stairs without pain",
  "I'm looking after my husband and the stairs are killing me",
  "I'm worried about my wife if I have to go in",
  // Who helps them.
  "It's my son who cuts the grass now, I can't push the mower",
  "It's my husband that does my shoes, I can't bend down",
  "Will my husband have to do my socks for me?",
  "Does my wife have to be at home when I come out?",
  "My husband can't cook and I'm on crutches in March",
  "Wives and husbands: mine carries me up the stairs, he can't do that forever",
  // Who has been through it, and what others say.
  "My brother's hip operation went wrong. I'm afraid of mine",
  "My sister had both hers done and says it's marvellous. I'm next",
  "My mate had his done, he's up ladders again",
  "Mum's hips went at 60 and now mine",
  "My wife says I walk like a duck",
  "Asking for a friend: when can I ride a motorbike again?",
  "The dog can't have his long walk any more. Left hip",
  "My brother has the same job and his knees are fine",
  "My sister is over the moon with her new knee. Tell me more",
  "One of my ladies had it done last year and she's walking miles. I'm next",
  "My gran is 95 and never had a day's illness",
  "My sister limps since hers and tells me don't",
  "My dad has a new hip and he's like a teenager. Worth it at 70?",
  "My mother in law can't kneel after hers and she's younger than me",
  "After seeing my dad's knee I'm frightened to go through with it",
  "My father left it too late and can't get out of his chair now. Is 58 too soon?",
  "Dad's hip went septic, so I'm in no hurry",
  "The lady of 90 next door still kneels to weed. Why can't I?",
  "Mum gave up the farm because of her hips. Don't want to go the same way",
  "My mother is 92 and still gets down on her knees to pray. Why can't I?",
  "The step into my sister's bath is too high, she's 70 and hops in like a frog. Left hip",
  "Mum always said her knees told the weather. Mine just hurt",
  "One of my adult beginners has had both knees done and she is up on the climbing wall",
  "My friend had hers in May and she's dancing. Will it work for me?",
  "Did I go back to work too soon? Priya's off with her back as well",
  "My sister regrets hers",
  "My mother never walked again after hers",
  "Our Keith's had both his done and he walks worse than before",
  "My aunt never came round from hers",
  "My friend says women do worse than men. Is that true?",
  "My brother says don't do it",
  "Six weeks off work, he said. Is that all?",
  "A new one lasts fifteen years, she told me. And then?",
  "While I'm laid up who looks after him?",
  "Everybody in there was somebodys grandad",
  // A new one, this one, and what they would see.
  "I've got one new one and they want to do the other",
  "My boy laughs at how I walk. This knee can't press the pedal any more",
  "Watch my grandson play from the side of the pitch and not from the car",
  "I am ninety-one and my son says leave it alone",
  // What they call themselves, and whom they speak to.
  "I'm the dad who can't play football",
  "Am I the only gran who can't get down on the floor?",
  "This grandma can't kneel",
  "Mother, 44, hip dysplasia. Running after toddlers",
  "Father of the groom wants to dance, right hip",
  "Mam, is it possible to sit on the floor after a knee operation?",
  "My friend, how long does it take to kneel again?",
  "It's hard for me to type, sorry. Stairs",
  // What somebody beside them wants, says or needs.
  "It's my husband really, he wants me to get it done",
  "The kids want grandma to come to the trampoline park",
  "My physio told me it would be good for me to write down what matters. Stairs, sleep",
  "My husband walks ahead now. He used to hold my hand",
  "It's my wife, she nags me about it",
  "My mother is 91 and I do everything for her",
  "I'm her carer. Who looks after her while I'm in hospital?",
  "My husband needs constant care, I'm the one with the hip",
  "Can my mother visit every day?",
  "Can my dad take over the farm for six weeks?",
  "My father needs his son back in the shop",
  "He says he will mind the children, but he can't do plaits",
  "My partner is having a big party in May, hip",
  // Both of them.
  "My husband and I both have bad knees. We want to walk the coast path",
  "My wife has the knee, I have the hip",
  "My parents, both over 80, his hip and her knee",
  "For me and my wife. Knees",
  "Mum's hip and dad's knees, both on the list",
];
/** And whoever asks for somebody else is still heard at once. */
const STILL_THEIRS = {
  husband: ["My husband won't ask so I will. It's his knees", "Can my husband be left alone at night after his hip?"],
  wife: [
    "When will she be able to drive? My wife is having her hip done",
    "My wife fell on the ice on Sunday. It's her hip",
    "My wife wants to walk to church again",
    "My wife is 80 and they want to operate on her knee",
  ],
  mum: [
    "My mother is 86 and we live two hours away. Mum won't have help with the stairs",
    "Mum's knee. My sister thinks she's too old for it",
    "My mum has a new hip and can't get her socks on",
    "Mum needs help with the stairs",
  ],
  father: ["My father has written it all out for me to type"],
  dad: ["It's my dad who can't walk", "Dad has a knee like a football and can't get to the allotment"],
  brother: ["My brother won't admit it but his knee is finished"],
  neighbour: ["How do you persuade somebody to have the operation? Neighbour, left hip, lives alone"],
  friend: ["Looking for some advice about my friend Colin, he had both knees done and he just sits there"],
  aunt: ["My aunt is 77 and lives alone. New knee in May. Who helps?"],
  gran: ["My gran fell and broke her hip, she's 91"],
  nan: ["the waiting list is 3 yrs and nans 84"],
  [THEM]: [
    "We live in the house with a gentleman of 91 and he can't get up the stairs",
    "The auld fella can't get up the stairs, his knee is bad",
    "I live in with a gentleman of 91 and he can't get up the stairs to his own bed",
    "It's my neighbour's lad I'm asking for, his hip is finished at 30",
    "Our Keith can't walk to the shop any more",
  ],
};
/** Somebody else, but nobody whom the page may call the visitor's own grandmother, dad or sister. */
const NOT_THEIR_OWN = [
  "Mrs Kaur next door is like a grandmother to me, she can't climb the steps",
  "Jean is a grandmother and she can't lift the baby",
  "My dad's mate can't get to the bowls any more",
  "My sister's boyfriend can't play football with that knee",
  "The kids' grandma can't get down on the floor any more",
  "auntie pearl next door cant get up her steps",
  "A lady at my mum's care home can't walk",
  "My dad's dog can't walk far either",
];

test("the words of a goal say whose it is, and in doubt it is the visitor's", () => {
  for (const [person, texts] of [ABOUT, TOLD_BY_OTHERS, STILL_THEIRS].flatMap(Object.entries))
    for (const text of texts) assert.equal(askedFor(text), person, text);
  for (const text of [...OWN, ...NAMES_SOMEBODY]) assert.equal(askedFor(text), null, text);
  for (const text of NOT_THEIR_OWN)
    assert.ok(
      [askedFor(text), mayAskFor(text)].every((person) => person === null || person === THEM),
      `${text}: ${askedFor(text)}, ${mayAskFor(text)}`,
    );
});

test("where the words leave it open, the page can ask, and it doesn't ask whoever has said it", () => {
  for (const [person, texts] of Object.entries(OPEN))
    for (const text of texts) assert.deepEqual([askedFor(text), mayAskFor(text)], [null, person], text);
  const open = new Set(Object.values(OPEN).flat()),
    clear = [...OWN, ...[ABOUT, TOLD_BY_OTHERS, STILL_THEIRS].flatMap(Object.values).flat()].filter(
      (text) => !open.has(text),
    );
  for (const text of clear) assert.equal(mayAskFor(text), null, text);
});

/** Their age, their joint and one wish, about themselves. "Mam" is "I have" in Polish. */
const ELSEWHERE = [
  ["Tengo 71 años, me duele la rodilla y quiero volver a caminar por la playa", "knee", "walk"],
  ["J'ai 70 ans, j'ai mal à la hanche et je voudrais dormir la nuit", "hip", "night"],
  ["Ich bin 72, meine Hüfte tut weh und ich möchte wieder mit meinem Partner 10 Kilometer wandern", "hip", "walk"],
  ["Ho 69 anni, mi fa male il ginocchio e vorrei tornare a salire le scale", "knee", "stairs"],
  ["Tenho 74 anos, dói-me o joelho e queria voltar a andar sem bengala", "knee", "walk"],
  ["Boli mnie kolano, mam 68 lat. Chcę znowu klękać w kościele", "knee", "kneel"],
  ["Am 70 de ani, mă doare genunchiul și vreau să urc din nou scările", "knee", "stairs"],
  ["72 yaşındayım, dizim ağrıyor, yine merdiven çıkmak istiyorum", "knee", "stairs"],
  ["我今年七十岁，膝盖疼，想再去公园散步", "knee", "walk"],
];
/** So few words that nobody can tell the language. */
const FEW_WORDS = [
  "Mam 72 lata",
  "Mam, niestety, chore biodro",
  "72 Jahre, wandern mit Partner",
  "Oma 82",
  "gran dolor",
  "do domu",
  "die Mama liegt im Bad",
];

test("whoever writes in another language of their own age, joint and wish is not taken for their mam", async () => {
  for (const [text, joint, topic] of ELSEWHERE) {
    const heard = await hearing(text);
    assert.deepEqual(
      [heard.whose, heard.mayBeFor, heard.joint, heard.goals.some((goal) => goal.topic === topic)],
      [null, null, joint, true],
      text,
    );
  }
  for (const text of FEW_WORDS) assert.deepEqual([askedFor(text), mayAskFor(text)], [null, null], text);
  for (const text of ["Mam 72, bad hips", "Mam. Stairs"]) assert.equal(askedFor(text), "mam", text);
});

test("long messages are read at once, whatever is in them", () => {
  for (const piece of [
    "my mum, my mum's ",
    "Mum can't and ",
    "I want my mum to ",
    "my 82 year old dear poor ",
    "and because so ",
    "to my uncle and he ",
    "she him her his ",
  ]) {
    const took = cost(() => askedFor(piece.repeat(400)));
    assert.ok(took < 300, `${piece}: ${Math.round(took)} ms`);
  }
});

test("only what belongs to a goal counts, and the visitor has the last word", () => {
  const finder = { english: true, openly: { askedFor, mayAskFor } };
  const visit = (words, quotes, state = "kept") => ({
    words,
    goals: quotes.map((quote) => ({ quote, state })),
    finder,
  });
  assert.equal(whose({ visit: visit(["Mum can't get her socks on"], ["get her socks on"]) }), "mum");
  assert.equal(whose({ visit: visit(["Mum can't get her socks on"], ["get her socks on"]), forMe: true }), null);
  assert.equal(
    whose({ visit: visit(["It's about my mum.", "She can't get her socks on"], ["get her socks on"]) }),
    "mum",
    "said before the goal",
  );
  assert.equal(
    whose({ visit: visit(["kneel in my garden", "Can my mum help me after the operation?"], ["kneel in my garden"]) }),
    null,
    "asked later, about something else",
  );
  assert.equal(whose({ visit: visit([], []) }), null);
  const open = visit(["Mum can't get her socks on and neither can I"], ["get her socks on"]);
  assert.deepEqual(
    [whose({ visit: open }), mayBeFor({ visit: open })],
    [null, "mum"],
    "nobody is taken for their mum before they say so",
  );
  assert.equal(whose({ visit: open, forThem: "mum" }), "mum");
  assert.equal(whose({ visit: open, forMe: true }), null);
  assert.equal(
    whose({ visit: visit(["Dad can't kneel"], ["kneel"]), forThem: "mum" }),
    "dad",
    "what they write later says it better than a tap from before",
  );
});

/** The same sentence about the visitor again. */
const backTo = (text, person) =>
  text
    .replaceAll(`Your ${person} can`, "You can")
    .replaceAll(`Your ${person} has`, "You have")
    .replaceAll(`your ${person}`, "you");

/** Every sentence for every question, with every answer that somebody can give. */
function* everythingSaid(count) {
  for (const question of catalogue.questions) {
    const every = question.traits.reduce(
      (all, trait) =>
        all.flatMap((about) => catalogue.traits[trait].bins.map((value) => ({ ...about, [trait]: value }))),
      [{}],
    );
    for (const about of every) {
      const answer = count.answer(question.id, about);
      for (const chosen of ["everyone", ...answer.steps.keys()])
        yield {
          id: question.id,
          said: sayAnswer(question, { ...answer, chosen }),
          onPage: sentences.sayAnswer(question, { ...answer, chosen }),
        };
    }
  }
}

test(
  "every sentence about people like the visitor can be about people like their mum",
  { skip: NEEDS_DATA },
  async () => {
    const world = await World.open(),
      count = await Count.open({ base: "http://main.test/", fetch: world.fetch });
    await Promise.all(catalogue.questions.map(({ id }) => count.table(id)));
    const texts = (said) =>
      Object.values(said).flatMap((part) =>
        typeof part === "string" ? [part] : Array.isArray(part) ? part.map((one) => one.text ?? one) : [],
      );
    const seen = new Set();
    for (const { id, said, onPage } of everythingSaid(count)) {
      assert.deepEqual(forWhom(said, null), said);
      const { fromParts, ...asText } = said; // the page has them in the sentence itself
      for (const change of [forWhom, asMe]) {
        const { among, ...page } = inEnglish(change(onPage, "mum")),
          { of, ...text } = change(asText, "mum");
        assert.deepEqual(page, text, id);
        assert.equal(among, `${text.number} ${of}`, id);
      }
      const about = texts(forWhom(said, "mum")),
        before = texts(said);
      assert.equal(about.length, before.length);
      about.forEach((text, i) => {
        if (seen.has(text)) return;
        seen.add(text);
        assert.equal(backTo(text, "mum"), before[i], id);
        // "if you count those who ..." speaks to nobody in particular, and stays as it is.
        assert.doesNotMatch(text.replaceAll("you said", "").replaceAll("if you count", ""), /\byou\b/i, id);
        assert.doesNotMatch(text, /\b(?:he|she|him|her|his|hers)\b|mum (?:have|are|do)\b/i, id);
        const mine = asMe(before[i], "mum"),
          me = asMe(before[i]);
        assert.doesNotMatch(`${mine} ${me}`.replaceAll("if you count", ""), /\byour?\b/i, id);
        assert.doesNotMatch(mine, /\bme\b|\bI (?!said)/, id);
        assert.doesNotMatch(`${text} ${mine} ${me}`, /\blike (?:you|I) said\b/, id);
        const [theirs, onSheet] = [forWhom, asMe].map((change) => change(before[i], THEM));
        assert.doesNotMatch(
          `${theirs} ${onSheet}`,
          /\b(?:your|my) them\b|\bthem(?:'s| (?:can|has|have|is))\b|\bthey (?:has|is)\b/i,
          id,
        );
      });
    }
    assert.ok(
      [...seen].some((text) =>
        /^Your mum can do this now\. Afterwards, \d+ of 100 people like your mum could not/.test(text),
      ),
    );
    assert.ok([...seen].some((text) => /^Your mum has little or no trouble with this now\./.test(text)));
    assert.ok(seen.size > 2000);
    assert.equal(
      forWhom("You can do this now. Afterwards, 12 of 100 people like you could not.", THEM),
      "They can do this now. Afterwards, 12 of 100 people like them could not.",
    );
    assert.equal(
      forWhom("You have little or no trouble with this now.", THEM),
      "They have little or no trouble with this now.",
    );
  },
);

test("the questions for the surgeon can be about somebody else", async () => {
  const [evidence, recovery] = await Promise.all(
    ["evidence", "recovery"].map((site) => readJson(inRoot("sites", site, "cards.json"))),
  );
  const asks = [...evidence, ...recovery].map(({ ask }) => ask).filter(Boolean);
  assert.ok(asks.length >= 40);
  for (const ask of [...asks, inEnglish(SAY.risks), inEnglish(SAY.forecast)]) {
    assert.equal(fromMe(ask, null), ask);
    const theirs = fromMe(ask, "mum");
    if (/I will be helping/.test(ask)) assert.equal(theirs, ask, "the card for whoever helps is about the visitor");
    else
      assert.doesNotMatch(
        theirs,
        /\b(?:I|me|my(?! mum)|mine|I'm)\b|(?<!(?:can|could|should|will|does|may|must) my )mum (?:have|am|do|want|live|limp|get)\b/i,
        ask,
      );
    assert.match(theirs, /^[A-Z]/, ask);
  }
  assert.equal(
    fromMe("Which exercises matter most for what I want to do, and whom can I call if I get stuck?", "mum"),
    "Which exercises matter most for what my mum wants to do, and whom can my mum call if my mum gets stuck?",
  );
  assert.equal(
    fromMe("Which movements should I avoid with my new hip, for how long, and why?", "mum"),
    "Which movements should my mum avoid with the new hip, for how long, and why?",
  );
  assert.equal(
    fromMe("I live alone. My stairs are steep, and my own bed is upstairs.", "dad"),
    "My dad lives alone. The stairs are steep, and my dad's own bed is upstairs.",
  );
  assert.equal(
    fromMe("I said: “walk my dog”. Is that realistic for me, and when?", "dad"),
    "I said: “walk my dog”. Is that realistic for my dad, and when?",
  );
  assert.equal(fromMe("For my appointment", "mother-in-law"), "For my mother-in-law's appointment");
  assert.equal(fromMe("Can my mum kneel?", "mum"), "Can my mum kneel?", "what is about them already stays");
  for (const ask of asks)
    assert.doesNotMatch(
      fromMe(ask, THEM),
      /\bmy them\b|\bthem's\b|\bif them\b|\bthey (?:has|is|wants|needs|lives)\b/i,
      ask,
    );
  assert.equal(
    fromMe("Which exercises matter most for what I want to do, and whom can I call if I get stuck?", THEM),
    "Which exercises matter most for what they want to do, and whom can they call if they get stuck?",
  );
  assert.equal(
    fromMe("I live alone. My stairs are steep, and my own bed is upstairs.", THEM),
    "They live alone. The stairs are steep, and their own bed is upstairs.",
  );
  assert.equal(fromMe("My knee", THEM), "Their knee");
  assert.equal(inEnglish(smooth(t`Tap what your ${t(THEM)} wants to do again`)), "Tap what they want to do again");
});

const { default: spanish } = await load("sites/main/js/page/languages/es.js");
const { default: chinese } = await load("sites/main/js/page/languages/zh.js");
/** What the guide says, for somebody who asks for their dad. [What it was, what it becomes] */
const LIKE_THEIRS = {
  en: [
    ["Of 100 people like you aged 80 or over, 38 could.", "Of 100 people like your dad aged 80 or over, 38 could."],
    [
      "45 of 100 people like you could. Of all people like you, it was 28.",
      "45 of 100 people like your dad could. Of all people like your dad, it was 28.",
    ],
    [
      "Among people otherwise like you, 22 of 100 women could.",
      "Among people otherwise like your dad, 22 of 100 women could.",
    ],
    [
      "Too few people started out like you to say something fair.",
      "Too few people started out like your dad to say something fair.",
    ],
    [
      "For people like you it was much the same as for everyone.",
      "For people like your dad it was much the same as for everyone.",
    ],
    ["Men like you did as well.", "Men like your dad did as well."],
    [
      "You wrote “people like you”. How many people like you could?",
      "You wrote “people like you”. How many people like your dad could?",
    ],
  ],
  es: [
    [
      "45 de cada 100 personas que estaban como usted antes de la operación podían.",
      "45 de cada 100 personas que estaban como su papá antes de la operación podían.",
    ],
    [
      "De cada 100 personas de 80 años o más que estaban como usted antes de la operación, 38.",
      "De cada 100 personas de 80 años o más que estaban como su papá antes de la operación, 38.",
    ],
    [
      "Entre las personas que en todo lo demás estaban como usted antes de la operación, 22.",
      "Entre las personas que en todo lo demás estaban como su papá antes de la operación, 22.",
    ],
    ["¿Cuántas personas como usted podían?", "¿Cuántas personas como su papá podían?"],
  ],
  zh: [
    ["手术前情况和您相近的人里，每100人中有45人能。", "手术前情况和您爸爸相近的人里，每100人中有45人能。"],
    ["手术前其他方面和您相近的人里，有22人。", "手术前其他方面和您爸爸相近的人里，有22人。"],
    ["100个像您这样的人中，有45人。", "100个像您爸爸这样的人中，有45人。"],
  ],
};
const STAYS = {
  en: [
    "Would you like to see how it went for others?",
    "The page shows what you said about people. You can tap it.",
    "People like you said before could kneel.",
    "People like you and your dad often ask that.",
    "People like you who care for somebody can ask the recovery desk.",
    "That is how it went for others, not what will happen to you.",
    "Would you like people to help?",
    "I have counted it again for everyone who has just one thing in common with you.",
    "About one in four people told the NHS how it went.",
    "If you like, people at the desk can help you.",
  ],
  es: [
    "Como usted dijo, muchas personas preguntan eso.",
    "Las personas, como usted, preguntan mucho.",
    "¿Quiere usted ver cómo les fue a otras personas?",
    "Las personas no siempre caminan como usted espera.",
    "La página habla con personas y con usted.",
  ],
  zh: [
    "这由您和您的外科医生决定。",
    "每次只看在某一方面和您相同的人。",
    "AI会读您写的内容和您清单上的目标。",
    "我想和您说一件事。",
    "像您说的，很多人都能走路。",
  ],
};

test("the guide says people like their dad, as the page does, and every other you speaks to the visitor", () => {
  for (const [code, language] of [["en"], ["es", spanish], ["zh", chinese]]) {
    speak(language && { code, ...language });
    try {
      for (const [said, theirs] of LIKE_THEIRS[code]) {
        assert.equal(peopleLikeTheirs(said, "dad"), theirs);
        assert.equal(peopleLikeTheirs(said, null), said, "whoever asks for themselves");
      }
      for (const said of STAYS[code]) assert.equal(peopleLikeTheirs(said, "dad"), said);
    } finally {
      speak();
    }
  }
  const [said] = LIKE_THEIRS.es[0];
  assert.equal(peopleLikeTheirs(said, "dad"), said, "while the page speaks another language");
  assert.equal(peopleLikeTheirs("Of 100 people like you, 12 could.", "her"), "Of 100 people like her, 12 could.");
  assert.equal(peopleLikeTheirs("Of 100 people like you, 12 could.", THEM), "Of 100 people like them, 12 could.");
});
