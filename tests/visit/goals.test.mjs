// What the visitor said, and the goals it leads to: from what small models really proposed, and
// from key words alone. A card may only ever show words the visitor typed.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { FIRST_MESSAGES } from "../live/visits.mjs";
import { catalogue, dice, load, openVisit } from "./helpers/world.mjs";

const { isBackground } = await load("shared/agents/background.js");
const { learnEnglish } = await load("sites/main/js/life.js");

const KNEE =
  "I'm 71 and live alone. I want to kneel in my garden again and sleep through the night. Is a new knee worth it?";
const MUM = "Mum can't get her socks on or do her own shopping any more. Will a new hip change that?";
const SPANISH = "Quiero volver a bajar las escaleras sin miedo. Me van a operar de la rodilla.";
const DANCE = "I'd love to dance at my granddaughter's wedding in June. They say I need a new hip.";

const GOALS = {
  [KNEE]: ["knee-kneel", "knee-night"],
  [MUM]: ["hip-shop", "hip-socks"],
  [SPANISH]: ["knee-stairs"],
  [DANCE]: [],
};

// What Qwen 3.5 4B, Llama 3.2 3B and Ministral 3 3B answered to these four messages.
const PROPOSED = [
  [
    "Qwen",
    KNEE,
    {
      joint: "knee",
      goals: [
        { quote: "I want to kneel in my garden again", question: "knee-kneel" },
        { quote: "sleep through the night", question: "knee-night" },
      ],
      unasked: [],
    },
  ],
  [
    "Qwen",
    MUM,
    {
      joint: "hip",
      goals: [
        { quote: "Mum can't get her socks on", question: "hip-socks" },
        { quote: "do her own shopping", question: "hip-shop" },
      ],
    },
  ],
  ["Qwen", SPANISH, { joint: "knee", goals: [{ quote: "bajar las escaleras", question: "knee-stairs" }] }],
  [
    "Qwen, two ids for one wish",
    DANCE,
    {
      joint: "hip",
      goals: [
        { quote: "dance", question: "hip-walk" },
        { quote: "dance", question: "hip-work" },
      ],
    },
  ],
  [
    "Qwen, the operation as a goal",
    DANCE,
    {
      joint: "hip",
      goals: [
        { quote: "dance at my granddaughter's wedding", question: "hip-work" },
        { quote: "need a new hip", question: "hip-pain" },
      ],
    },
  ],
  [
    "Llama, the id with its name",
    KNEE,
    {
      joint: "knee",
      goals: [
        { quote: "kneel in my garden again", question: "knee-kneel = Kneel down and get up again;" },
        { quote: "sleep through the night", question: "knee-night = Sleep without pain;" },
      ],
      unasked: [
        {
          quote: "Is a new knee worth it?",
          closest: ["knee-pain = Have little or no pain in the knee;", "knee-giveway = Trust my knee not to give way;"],
        },
      ],
    },
  ],
  [
    "Llama, two ids in one field",
    MUM,
    {
      joint: "hip",
      goals: [
        { quote: "Mum can", question: "hip-socks = Put on my own socks or tights; hip-shop = Do my own shopping;" },
      ],
    },
  ],
  [
    "Llama, a quote that says nothing",
    MUM,
    {
      joint: "hip",
      goals: [
        { quote: "Mum can", question: "hip-socks" },
        { quote: "Mum can", question: "hip-shop" },
      ],
      unasked: [{ quote: "Mum can", closest: ["hip-transport", "hip-wash", "hip-shop"] }],
    },
  ],
  [
    "Llama, the operation as a wish",
    SPANISH,
    {
      joint: "knee",
      goals: [{ quote: "bajar las escaleras", question: "knee-stairs" }],
      unasked: [{ quote: "Me van a operar de la rodilla", closest: ["knee-pain", "knee-night"] }],
    },
  ],
  [
    'Llama, only "I"',
    DANCE,
    {
      joint: "hip",
      goals: [{ quote: "I", question: "hip-pain" }],
      unasked: [{ quote: "I", closest: ["hip-sudden", "hip-night"] }],
    },
  ],
  [
    "Ministral, the list's words as a quote",
    KNEE,
    {
      joint: "knee",
      goals: [
        { quote: "Kneel down and get up again in my garden", question: "knee-kneel" },
        { quote: "Sleep without pain", question: "knee-night" },
      ],
      unasked: [{ quote: "Is a new knee worth it?", closest: ["knee-pain"] }],
    },
  ],
  [
    "Ministral, its own full stops",
    MUM,
    {
      joint: "hip",
      goals: [
        { quote: "Mum can't get her socks on.", question: "hip-socks" },
        { quote: "Mum can't do her own shopping any more.", question: "hip-shop" },
      ],
    },
  ],
  [
    "Ministral",
    SPANISH,
    { joint: "knee", goals: [{ quote: "Bajar las escaleras sin miedo", question: "knee-stairs" }] },
  ],
  [
    "Ministral, dancing as walking",
    DANCE,
    {
      joint: "hip",
      goals: [{ quote: "I'd love to dance at my granddaughter's wedding in June.", question: "hip-walk" }],
      unasked: [{ quote: "They say I need a new hip.", closest: ["hip-pain", "hip-sudden"] }],
    },
  ],
  ["nothing at all", KNEE, {}],
  ["nothing at all, in Spanish", SPANISH, {}],
  [
    "nonsense",
    KNEE,
    { joint: "elbow", goals: [{ quote: "win the lottery", question: "knee-fly" }, "x", null, 5], unasked: "no" },
  ],
];

const LONG = FIRST_MESSAGES.find(({ name }) => name === "long and rambling").steps[0].say;
// What Llama 3.2 3B made of a long message: it reports whatever it does not know what to do with.
const STORIES = [
  {
    joint: "knee",
    goals: [
      { quote: "Well where do I start. My husband passed two years ago and I", question: "knee-work" },
      { quote: "The doctor says it", question: "knee-pain" },
      { quote: "I used to manage the whole common", question: "knee-stand" },
      { quote: "I go up on my bottom some nights", question: "knee-stairs" },
      { quote: "But then our neighbour was in agony for months", question: "knee-readmitted" },
      { quote: "I", question: "knee-again" },
      { quote: "Anyway I", question: "knee-giveway" },
      { quote: "My sister had hers done and says it was the best thing she ever did", question: "hip-result" },
    ],
    unasked: [
      { quote: "My husband passed two years ago and I", closest: ["knee-again", "knee-readmitted", "knee-again"] },
      { quote: "The doctor says it", closest: ["knee-pain", "knee-work", "knee-work"] },
      { quote: "I used to manage the whole common", closest: ["knee-stand", "knee-stairs", "knee-stand"] },
      { quote: "I go up on my bottom some nights", closest: ["knee-stairs", "knee-stairs", "knee-stairs"] },
    ],
  },
  {
    goals: [
      { quote: "Well where do I start.", question: "knee-work" },
      { quote: "My husband passed two years ago.", question: "hip-pain" },
      { quote: "I used to manage the whole common, now I", question: "knee-stairs" },
      { quote: "My sister had hers done and says it was the", question: "hip-pain" },
      { quote: "But then our neighbour was in agony for months.", question: "knee-readmitted" },
      { quote: "Anyway I", question: "knee-transport" },
      { quote: "I don", question: "knee-wash" },
      { quote: "I go up on my bottom some nights.", question: "knee-stand" },
    ],
    unasked: [
      { quote: "I don", closest: ["knee-transport"] },
      { quote: "The doctor says it", closest: ["knee-kneel"] },
      { quote: "Now I", closest: ["knee-stand"] },
      { quote: "I", closest: ["knee-wash"] },
    ],
  },
  {
    joint: "knee",
    goals: [],
    unasked: [
      { quote: "I used to manage the whole common", closest: ["knee-work"] },
      { quote: "I go up on my bottom some nights", closest: ["knee-limp"] },
      { quote: "I don", closest: ["knee-transport"] },
      { quote: "I don", closest: ["knee-wash"] },
    ],
  },
];

const heard = (visit) =>
  visit.goals
    .filter((goal) => goal.question)
    .map((goal) => goal.question)
    .sort();

for (const [who, words, proposal] of PROPOSED) {
  test(`${who}: "${words.slice(0, 32)}…" leads to the right cards`, async () => {
    const { visit } = await openVisit({ words: [words] });
    const { accepted } = visit.propose(proposal);
    assert.deepEqual(heard(visit), GOALS[words]);
    assert.equal(visit.joint, words === MUM || words === DANCE ? "hip" : "knee");
    for (const { quote } of accepted) assert.ok(words.includes(quote), `"${quote}" is what they typed`);
    const never = visit.goals.filter((goal) => !goal.question);
    assert.equal(never.length, words === DANCE ? 1 : 0, "only dancing was never asked about");
    if (words === DANCE) assert.deepEqual([never[0].quote.includes("dance"), never[0].closest[0]], [true, "hip-walk"]);
    assert.equal(visit.scene, "heard");
  });
}

test("somebody's story is nothing that nobody was asked about", async () => {
  for (const proposal of STORIES) {
    const { visit } = await openVisit({ words: [LONG] });
    visit.propose(proposal);
    assert.deepEqual(
      visit.goals.filter((goal) => !goal.question).map((goal) => goal.quote),
      [],
    );
    for (const question of ["knee-walk", "knee-stairs"]) assert.ok(heard(visit).includes(question), question);
  }
});

test("in another language, the clause that names the goal is the quote", async () => {
  // Llama 3.2 3B
  const { visit } = await openVisit({
    words: [
      "Mi madre tiene 74 años. Quiere volver a ponerse los calcetines sola y hacer la compra. Le van a operar de la cadera.",
    ],
  });
  visit.propose({
    joint: "hip",
    goals: [
      { quote: "Mi madre tiene 74", question: "hip-socks" },
      { quote: "sola y hacer la compra", question: "hip-shop" },
    ],
    unasked: [],
  });
  const quotes = Object.fromEntries(visit.goals.map(({ question, quote }) => [question, quote]));
  assert.match(quotes["hip-socks"], /calcetines/);
  assert.match(quotes["hip-shop"], /compra/);
});

// Many families write in two languages at once.
const FIRST = JSON.parse(read("tests/agents/fixtures/first-messages.json")); // { language: [[the message, its goals]] }
test("a wish in another language than the rest of the message is heard, and nothing else is", async () => {
  for (const [words, goals] of Object.values(FIRST).flat()) {
    const [joint] = goals[0].split("-"),
      { visit } = await openVisit({
        words: [`I want to walk to the shops with my friends again after my new ${joint}. ${words}`],
      });
    await learnEnglish(visit.finder);
    visit.setJoint(joint);
    visit.matchWords();
    assert.deepEqual(heard(visit), [...new Set([...goals, `${joint}-shop`])].sort(), words);
  }
});

test("such a wish stays when the AI finds it, with their own words", async () => {
  for (const [words, quote] of [
    ["Mi madre quiere arrodillarse en la iglesia.", "arrodillarse en la iglesia"],
    ["Annem diz çökmek istiyor.", "diz çökmek"],
    ["我妈妈想跪下来种花。", "跪下来种花"],
  ]) {
    const { visit } = await openVisit({ words: [`I want to sleep through the night after my new knee. ${words}`] });
    visit.propose({ joint: "knee", goals: [{ quote, question: "knee-kneel" }] });
    assert.deepEqual(
      visit.goals.map((goal) => [goal.question, goal.quote]),
      [
        ["knee-kneel", quote],
        ["knee-night", "sleep through the night after my new knee"],
      ],
    );
  }
});

test("two goals in one quote get their own words each", async () => {
  const cases = [
    [
      MUM,
      ["Mum can't get her socks on or do her own shopping any more", "hip-socks"],
      ["do her own shopping any more", "hip-shop"],
      ["Mum can't get her socks on", "do her own shopping any more"],
    ],
    [
      "Quiere volver a ponerse los calcetines sola y hacer la compra. Le van a operar de la cadera.",
      ["Quiere volver a ponerse los calcetines sola y hacer la compra", "hip-socks"],
      ["volver a ponerse los calcetines sola y hacer la compra", "hip-shop"],
      ["Quiere volver a ponerse los calcetines sola", "hacer la compra"],
    ],
    [
      "I want to kneel in my garden again. I have a bad knee.",
      ["I want to kneel in my garden again. I have a bad knee.", "knee-kneel"],
      [],
      ["kneel in my garden again"],
    ],
  ];
  for (const [words, one, other, quotes] of cases) {
    const { visit } = await openVisit({ words: [words] });
    visit.propose({
      goals: [one, other].filter(([quote]) => quote).map(([quote, question]) => ({ quote, question })),
      unasked: [],
    });
    assert.deepEqual(visit.goals.map(({ quote }) => quote).sort(), quotes.sort());
  }
});

test("the operation is never a goal, and neither are somebody's age and home", async () => {
  const offered = "I'm 71 and I live alone. They've offered me a new knee. Will I kneel in my garden again?";
  const background = [
    { quote: "offered me a new knee", question: "knee-better" },
    { quote: "They've offered me a new knee", question: "knee-again" },
    { quote: "I'm 71 and I live alone", question: "knee-wash" },
    { quote: "a new knee", question: "" },
  ];
  for (const goals of [background, [...background, { quote: "kneel in my garden again", question: "knee-kneel" }]]) {
    const { visit } = await openVisit({ words: [offered] });
    visit.propose({
      joint: "knee",
      goals,
      unasked: background.map(({ quote }) => ({ quote, closest: ["knee-walk"] })),
    });
    assert.deepEqual(
      visit.goals.map(({ question }) => question),
      ["knee-kneel"],
      "the kneeling is found all the same",
    );
  }
  // Llama 3.2 3B
  const { visit } = await openVisit({
    words: [
      "Mi madre tiene 74 años. Quiere volver a ponerse los calcetines sola y hacer la compra. Le van a operar de la cadera.",
    ],
  });
  visit.propose({
    goals: [{ quote: "Mi madre tiene 74                    ", question: "knee-wash" }],
    unasked: [
      { quote: "Quiere volver a ponerse los calcetines sola y hacer la compra.", closest: ["knee-wash", "knee-stand"] },
    ],
  });
  assert.deepEqual(heard(visit), ["hip-shop", "hip-socks"]);
});

test("nothing bleeds when somebody only swears", async () => {
  for (const [words, quote, expected] of [
    [
      "This bleeding hip is killing me on the stairs. I want to walk to the match again.",
      "This bleeding hip",
      ["hip-stairs", "hip-walk"],
    ],
    ["My bloody knee! I want to kneel in church again.", "My bloody knee", ["knee-kneel"]],
    [
      "Since the operation my bleeding knee soaks every dressing.",
      "my bleeding knee soaks every dressing",
      ["knee-bleeding"],
    ],
  ]) {
    const joint = quote.includes("hip") ? "hip" : "knee",
      { visit } = await openVisit({ words: [words] });
    visit.propose({
      joint,
      goals: [{ quote, question: `${joint}-bleeding` }],
      unasked: [{ quote, closest: [`${joint}-pain`] }],
    }); // as Gemma 4 26B has done it
    assert.deepEqual(heard(visit), expected, words);
  }
});

const BACKGROUND = {
  en: [
    "They've offered me a new knee",
    "I'm on the waiting list for a new hip",
    "My surgeon suggested a total knee replacement",
    "My mum is 78",
  ],
  es: [
    "Me han ofrecido una rodilla nueva",
    "Estoy en lista de espera para una cadera nueva",
    "Tengo 71 años y vivo sola",
  ],
  fr: ["On m'a proposé un nouveau genou", "On va me mettre une nouvelle hanche", "J'ai 71 ans et je vis seule"],
  de: ["Man hat mir ein neues Knie angeboten", "Ich stehe auf der Warteliste", "Ich bin 71 und lebe allein"],
  it: ["Mi hanno offerto un ginocchio nuovo", "Mi devono mettere una protesi all'anca", "Mia madre ha 78 anni"],
  pt: ["Ofereceram-me um joelho novo", "Vou ser operada à anca", "Tenho 71 anos e vivo sozinha"],
  pl: ["Zaproponowano mi nowe kolano", "Czekam na operację biodra", "Mam 71 lat i mieszkam sama"],
  ro: ["Mi s-a propus un genunchi nou", "Mă operez la șold", "Am 71 de ani și locuiesc singură"],
  tr: ["Bana yeni bir diz önerdiler", "Kalça ameliyatı olacağım", "Annem 78 yaşında"],
  zh: ["他们建议我换新膝盖", "我要做髋关节手术", "我71岁，一个人住"],
};
test("such background is told in all ten languages, and no wish is taken for it", () => {
  assert.deepEqual(
    Object.values(BACKGROUND)
      .flat()
      .filter((quote) => !isBackground(quote)),
    [],
  );
  const wishes = [
    "get out more",
    "live without pain",
    "see my friends",
    "look after my husband",
    "vivir sin dolor",
    "marcher sans canne",
    "im Garten arbeiten",
    "ballare",
    "caminhar na praia",
    "klęczeć w kościele",
    "să merg fără baston",
    "diz çökmek",
    "自己穿袜子",
    "再也不痛",
  ];
  assert.deepEqual(wishes.filter(isBackground), []);
});

test("a wish we know no words for is kept, however long the message is", async () => {
  for (const [words, quote] of [
    ["My left hip is bad. I want to play the church organ again. My husband is the vicar.", "play the church organ"],
    ["I'm 80. Playing the organ is my life. The pedals are the trouble with this hip.", "Playing the organ"],
    ["Playing the organ", "Playing the organ"],
  ]) {
    const { visit } = await openVisit({ words: [words] });
    visit.setJoint("hip");
    visit.propose({ joint: "hip", goals: [], unasked: [{ quote, closest: ["hip-work"] }] });
    assert.ok(
      visit.goals.some((goal) => !goal.question && goal.quote === quote),
      words,
    );
  }
});

for (const [words, expected] of Object.entries(GOALS)) {
  test(`without an AI "${words.slice(0, 32)}…" leads to the same goals`, async () => {
    const { visit } = await openVisit({ words: [words] });
    const { understood, say } = visit.matchWords();
    assert.equal(understood, true);
    assert.equal(say, null);
    assert.deepEqual(heard(visit), expected);
    for (const { quote } of visit.goals) assert.ok(words.includes(quote));
  });
}

test("what it did not understand it says so", async () => {
  for (const [words, why] of [
    ["The weather is lovely today.", "no-match"],
    ["Minä haluan taas kävellä metsässä koirani kanssa joka aamu.", null],
  ]) {
    const { visit } = await openVisit({ words: [words] });
    const result = visit.matchWords();
    assert.equal(result.understood, false, words);
    assert.match(result.say, /Please tap what matters to you/);
    if (why) assert.equal(result.why, why);
    assert.deepEqual(visit.goals, []);
  }
});

test("a quote that nobody typed is refused, with a reason an agent can act on", async () => {
  const { visit } = await openVisit({ words: ["I want to kneel again, and my knee hurts at night."] });
  const { accepted, refused } = visit.propose({
    joint: "knee",
    goals: [
      { quote: "kneel again", question: "knee-kneel" },
      { quote: "ride my motorbike to Spain", question: "knee-transport" },
    ],
  });
  assert.deepEqual(
    accepted.map(({ question }) => question),
    ["knee-kneel", "knee-night"],
    "the night was plain to see",
  );
  assert.deepEqual(refused, [
    { quote: "ride my motorbike to Spain", why: "The visitor did not write that. Copy their own words." },
  ]);
});

test("whatever a model quotes, the cards show the visitor's words", async () => {
  const words =
    "I'm 68. I'd like to walk the dog for an hour, sit on the floor with my grandchildren, and get up from the sofa without pushing. The nights are bad, and I can't kneel to light the fire.";
  const pieces = words.split(/\s+/);
  const next = dice(7);
  const ids = catalogue.questions.map((question) => question.id);
  for (let i = 0; i < 400; i += 1) {
    const { visit } = await openVisit({ words: [words] });
    const quote = () => {
      const from = next(pieces.length - 2);
      const stretch = pieces
        .slice(from, from + 1 + next(9))
        .flatMap((word) => [[word], [word.toUpperCase()], [word], [], [word, "really"], ["your"]][next(6)]);
      return stretch.join(" ");
    };
    visit.propose({
      joint: ["knee", "hip", "not said"][next(3)],
      goals: Array.from({ length: next(5) }, () => ({ quote: quote(), question: ids[next(ids.length)] })),
      unasked: Array.from({ length: next(3) }, () => ({ quote: quote(), closest: [ids[next(ids.length)]] })),
    });
    const goals = visit.goals;
    for (const goal of goals) assert.ok(words.includes(goal.quote), `"${goal.quote}"`);
    const joints = goals
      .flatMap((goal) => [goal.question, ...goal.closest])
      .filter(Boolean)
      .map((id) => id.split("-")[0]);
    assert.ok(new Set(joints).size <= 1, "the questions are about one joint");
    assert.equal(
      new Set(goals.map((goal) => goal.question).filter(Boolean)).size,
      goals.filter((goal) => goal.question).length,
      "no question twice",
    );
    assert.ok(goals.length <= 6);
  }
});

test("a question for the other joint moves to the visitor's own", async () => {
  const { visit } = await openVisit({ words: ["I need a new hip. I want to climb the stairs and kneel in church."] });
  visit.propose({
    joint: "knee",
    goals: [
      { quote: "climb the stairs", question: "knee-stairs" },
      { quote: "kneel in church", question: "knee-kneel" },
    ],
  });
  assert.deepEqual(
    visit.goals.map(({ question, closest }) => [question, closest]),
    [
      ["hip-stairs", []],
      [null, ["hip-socks", "hip-stand"]],
    ],
  );
});

test("somebody who says only later which joint it is gets the question for it", async () => {
  const { visit } = await openVisit({ words: ["Mum can't get her socks on"] });
  visit.matchWords();
  const asked = () => visit.goals.map(({ question, closest }) => [question, closest]);
  assert.deepEqual(asked(), [[null, ["knee-wash"]]], "nobody with a new knee was asked about socks");
  visit.setJoint("hip");
  assert.deepEqual(asked(), [["hip-socks", []]]);
  visit.setJoint("knee");
  assert.deepEqual(asked(), [[null, ["knee-wash"]]]);
});

test("the joint can be corrected by a tap, and then a knee in a story doesn't change it", async () => {
  const { visit } = await openVisit({ words: ["I want to kneel in my garden and climb the stairs with my new knee."] });
  visit.matchWords();
  assert.deepEqual(heard(visit), ["knee-kneel", "knee-stairs"]);
  visit.setJoint("hip");
  assert.deepEqual(
    visit.goals.map((goal) => goal.question),
    [null, "hip-stairs"],
    "nobody with a new hip was asked about kneeling",
  );
  visit.say("My mum's knee took a year");
  assert.equal(visit.joint, "hip");
  assert.throws(() => visit.setJoint("elbow"), /knee or hip/);
});

test("six goals are enough, one is never there twice, and a dropped one stays away", async () => {
  const { visit } = await openVisit({
    words: [
      "With my new knee I want to kneel, walk, climb down the stairs, sleep at night, do my shopping, drive my car, get out of the chair and stop limping.",
    ],
  });
  visit.matchWords();
  assert.equal(visit.goals.length, 6);
  const again = visit.propose({ goals: [{ quote: "kneel", question: "knee-kneel" }] });
  assert.equal(visit.goals.length, 6);
  assert.equal(again.accepted[0].question, "knee-kneel");
  const { id } = visit.goals.find((goal) => goal.question === "knee-kneel");
  visit.drop(id);
  const { refused } = visit.propose({ goals: [{ quote: "kneel", question: "knee-kneel" }] });
  assert.equal(refused[0].why, "The visitor dropped this one.");
  assert.equal(visit.goals.find((goal) => goal.id === id).state, "dropped");
});

test("a tapped question is a kept goal, and gets the visitor's words when they come", async () => {
  const { visit } = await openVisit();
  const goal = visit.add("knee-kneel");
  assert.deepEqual([goal.state, goal.by, goal.quote, visit.joint], ["kept", "tap", null, "knee"]);
  visit.say("I want to kneel in my garden");
  visit.propose({ goals: [{ quote: "kneel in my garden", question: "knee-kneel" }] });
  assert.equal(visit.goals.length, 1);
  assert.equal(visit.goals[0].quote, "kneel in my garden");
  assert.throws(() => visit.add("knee-fly"), /There is no question knee-fly/);
  assert.throws(() => visit.keep("g99"), /There is no goal g99/);
});

test("a pasted key is not kept, and neither is an empty message", async () => {
  const { visit } = await openVisit();
  assert.equal(visit.say(`my key is sk-${"Ab3".repeat(12)}`), false);
  assert.equal(visit.say("   "), false);
  assert.equal(visit.say(null), false);
  assert.deepEqual(visit.words, []);
  assert.equal(visit.text, "");
});

test("what stood last can be reworded or taken out", async () => {
  const { visit } = await openVisit({ words: ["one", "two and three"] });
  visit.reword("two");
  assert.deepEqual(visit.words, ["one", "two"]);
  visit.reword("");
  assert.deepEqual(visit.words, ["one"]);
});

test("a message that is for people goes with everything that was heard in it, and nothing else does", async () => {
  const { visit } = await openVisit({ words: ["I want to climb the stairs again. It's my knee."] });
  visit.matchWords();
  visit.add("knee-pain");
  visit.say(
    "I give my cat away on Friday. I want to sleep through the night once more, and then nothing hurts any more.",
  );
  visit.propose({
    goals: [
      { quote: "nothing hurts any more", question: "knee-pain" },
      { quote: "sleep through the night once more", question: "knee-night" },
    ],
  });
  const goals = () => visit.goals.map(({ question, quote }) => [question, quote]);
  assert.deepEqual(goals().slice(1), [
    ["knee-pain", "nothing hurts any more"],
    ["knee-night", "sleep through the night once more"],
  ]);
  visit.takeBack();
  assert.deepEqual(
    goals(),
    [
      ["knee-stairs", "climb the stairs again"],
      ["knee-pain", null],
    ],
    "a tapped one stays, without their words",
  );
  assert.deepEqual(visit.words, ["I want to climb the stairs again. It's my knee."]);
});

test("what the AI passed over is found by our words, and what it has read is left to it", async () => {
  const heardOf = async (words, proposal) => {
    const { visit } = await openVisit({ words: [words] });
    await learnEnglish(visit.finder); // as the page does when somebody begins to write
    visit.propose({ goals: [], unasked: [], ...proposal });
    return visit.goals.map(({ quote, question, closest, by }) => [question ?? closest, quote, by]);
  };
  const STAIRS =
    "I want to climb the stairs without holding on, get my socks on and go dancing with my sister. It's for a new hip.";
  assert.deepEqual(
    await heardOf(STAIRS, {
      joint: "hip",
      goals: [{ quote: "climb the stairs without holding on", question: "hip-stairs" }],
    }),
    [
      ["hip-stairs", "climb the stairs without holding on", "agent"],
      ["hip-socks", "get my socks on", "words"],
      [["hip-walk", "hip-stand"], "go dancing with my sister", "words"],
    ],
  );
  // A small model says that nobody was asked, though the question it calls the closest is the one.
  const SLEEP = { quote: "sleep through again", question: "knee-night" };
  assert.deepEqual(
    await heardOf("My knee gives out on the wet path and I want to sleep through again.", {
      joint: "knee",
      goals: [SLEEP],
      unasked: [{ quote: "the wet path", closest: ["knee-giveway"] }],
    }),
    [
      ["knee-night", "sleep through again", "agent"],
      ["knee-giveway", "My knee gives out on the wet path", "agent"],
    ],
  );
  // "The garden" may be about kneeling. That counts only where the AI has not said what the words are about.
  const GARDEN = "I miss the garden. I want to sleep through again.",
    read = { quote: "I miss the garden", closest: ["knee-work"] };
  assert.deepEqual(
    (await heardOf(GARDEN, { joint: "knee", goals: [SLEEP] })).map(([question]) => question),
    ["knee-night", "knee-kneel"],
  );
  assert.deepEqual(
    (await heardOf(GARDEN, { joint: "knee", goals: [SLEEP], unasked: [read] })).map(([question]) => question),
    ["knee-night", ["knee-work"]],
  );
});

test("the AI is taken at its word for what somebody wants to do in words that we don't know, and not for a worry", async () => {
  const heardOf = async (words, goals) => {
    const { visit } = await openVisit({ words: [words] });
    visit.propose({ joint: "knee", goals, unasked: [] });
    return visit.goals.map(({ quote, question, closest }) => [question ?? closest, quote]);
  };
  // Gemma 4 26B knows what a tuk-tuk and a Biedronka are.
  const TUK = "I want to hop on a tuk-tuk again",
    SHOP = "My knee is like a balloon after ten minutes in Biedronka";
  assert.deepEqual(await heardOf(`${TUK}. It's my knee.`, [{ quote: TUK, question: "knee-transport" }]), [
    ["knee-transport", TUK],
  ]);
  assert.deepEqual(
    await heardOf(`${SHOP}. All I want is to play with the cat.`, [{ quote: SHOP, question: "knee-shop" }]).then(
      ([first]) => first,
    ),
    ["knee-shop", SHOP],
  );
  // Small models take the date of the operation for a question about its result, and a story for a goal.
  assert.deepEqual(
    (
      await heardOf("My knee is done in March. I want to climb the stairs.", [
        { quote: "My knee is done in March", question: "knee-result" },
      ])
    ).map(([question]) => question),
    ["knee-stairs"],
  );
  assert.deepEqual(
    (
      await heardOf("Our neighbour took months to get over it. I want to climb the stairs.", [
        { quote: "Our neighbour took months to get over it", question: "knee-walk" },
      ])
    ).map(([question]) => question),
    ["knee-stairs"],
  );
});

test("everything the page has to redraw is announced", async () => {
  const { visit } = await openVisit();
  const heardOf = [];
  visit.on("change", ({ what }) => heardOf.push(what));
  visit.say(KNEE);
  visit.matchWords();
  visit.keep("g1");
  visit.drop("g2");
  visit.go("about", "knee-kneel");
  assert.deepEqual(heardOf, ["words", "joint", "goals", "scene", "goals", "goals", "scene"]);
  assert.throws(() => visit.go("nowhere"), /There is no scene nowhere/);
});
