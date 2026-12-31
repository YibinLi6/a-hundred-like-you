// Nobody gets a letter they haven't asked for. The page asks what somebody wants to do again, and many answer with a story.
// What they only tell leads to no letter, and what they ask does. Whoever has a trouble now hears whom to call.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { close, model, openPage } from "../agents/helpers/web.mjs";
import { openHalf } from "./helpers/understanding.mjs";
import { load, openVisit } from "./helpers/world.mjs";

const { hasBeenDone, learnLife, lifeIn } = await load("sites/main/js/life.js");
const { requestForDesk } = await load("sites/main/js/requests.js");
const { sentencesIn } = await load("sites/main/js/sentences.js");
const { isInTrouble } = await load("sites/main/js/told-and-asked.js");
const { fromItsStart, toItsEnd } = await load("sites/main/js/proposal.js");
const { isPersonal } = await load("shared/agents/personal.js");
const { topicsIn } = await load("shared/agents/topics.js");
after(close);

const requestsOf = (page) => page.asked.map(({ request }) => request);
const kindOf = (none) => (none ? "without an AI" : "with one");

// --- Right after the first words -----------------------------------------------------------------------

const ONLY_TOLD = [
  "I want to get back to my rowing club. I live on my own and the scar took months to close.",
  "I'd love to climb the lighthouse steps with my niece. My tablets make me queasy.",
  "I want to kneel at the altar rail again. My bedroom is on the second floor and I still drive a van.",
  "What I'd give anything for is weeding my beans on my knees. Could that happen again?",
  "I want to walk my sister's greyhound. Is it realistic?",
  "Quiero volver a arrodillarme en la iglesia. Vivo sola y duermo mal.",
  "Ich möchte wieder im Garten knien. Ich wohne allein und schlafe schlecht.",
  "我想再跪下来种菜。我一个人住，晚上睡不好。",
  "Quiero volver a bailar. ¿Es realista?",
  "Je voudrais jardiner à genoux. C'est réaliste ?",
  "Ich möchte wieder tanzen. Ist das realistisch?",
  "Vorrei tornare a inginocchiarmi. È realistico?",
  "Quero voltar a ajoelhar-me. É realista?",
  "Chcę znowu klękać w ogrodzie. Czy to realne?",
  "Vreau să îngenunchez din nou. Este realist?",
  "Yine diz çökmek istiyorum. Bu gerçekçi mi?",
  "我想再跪下。现实吗？",
];
const ASKED = [
  ["I want to kneel at the altar rail again. When can I drive my van?", "driving"],
  ["I'd love to go ballroom dancing again, just wondering how soon people get back in the pool", "swimming"],
  ["I want to climb the lighthouse steps again. What I wonder is when I can fly to my son", "flying"],
  ["Quiero volver a arrodillarme en la iglesia. ¿Cuándo puedo conducir?", "driving"],
  ["Ich möchte wieder im Garten knien. Wann darf ich Auto fahren?", "driving"],
  ["Je voudrais jardiner à genoux. Quand pourrai-je conduire ?", "driving"],
  ["Vorrei tornare a inginocchiarmi in giardino. Quando posso guidare?", "driving"],
  ["Quero voltar a ajoelhar-me na igreja. Quando posso conduzir?", "driving"],
  ["Chcę znowu klękać w ogrodzie. Kiedy mogę prowadzić samochód?", "driving"],
  ["Vreau să îngenunchez din nou la biserică. Când pot conduce?", "driving"],
  ["Yine diz çökmek istiyorum. Ne zaman araba kullanabilirim?", "driving"],
  ["我想再跪下来种菜。我什么时候能开车？", "driving"],
];
// Stories and lists without a question. All of them name something that a desk has a card on.
const NO_LETTER = [
  "I've got my life back. Just home from ten days in Lisbon and I could stroll round the old town all afternoon without sitting down once.",
  "Wanted my independence back. Have just come home from Wales. Could wander about the castle all day without a rest",
  "Is wonderful. Has given me my walks back. Was able to go round the market for three hours without stopping",
  "Must have: gardening, stairs, driving. Would be nice: swimming, a cycle holiday.",
  "What matters most: my allotment, sleeping through. Can wait: skiing, long drives",
  "Goals: 1. stairs 2. driving 3. sleeping on my side",
  "just want to garden, drive to my sister's and sleep on my side without waking up at night",
  "Just want to go back to work, do the stairs and sit through a film without shifting about at night",
  "I want to dance, get in the bath and lie in bed without groaning at night",
  "The stiffness in my hip is dreadful these days. I want to swim and drive my camper van again",
  "My knee is awful now. I'd like to get back to work and ride my bike",
  "The cut stayed open for two months and oozed all that time but now I'm back at the pottery",
  "It clicked and it swelled for the best part of a year and I nearly gave up but I'm back teaching my dance class",
  "Muss: Treppen, Auto fahren. Wäre schön: Schwimmen, Radtouren",
  "La cicatriz tardó meses en cerrar y supuraba pero ahora estoy otra vez en el huerto",
  "La cicatrice a coulé pendant des semaines mais maintenant je suis de retour au jardin",
];
const { sentencesOf } = await load("shared/agents/caption.js");
const { visitActions } = await load("sites/main/js/actions.js");
const { toolsWanted } = await load("sites/main/js/route/last-message.js");
const { inHalves, isInTroubleToday } = await load("sites/main/js/told-and-asked.js");
const { learnEnglish } = await load("sites/main/js/life.js");
async function wantedFor(words) {
  const { visit } = await openVisit({ words: [words] });
  await learnEnglish(visit.finder);
  await learnLife(visit.finder, words);
  const atOnce = toolsWanted(visit);
  visitActions(visit)
    .find(({ name }) => name === "propose_goals")
    .execute({ joint: "not said", goals: [], unasked: [], also: [] });
  return { tools: [...new Set([...atOnce, ...toolsWanted(visit)])], visit }; // some go out only once the goals are on the page
}

test("a story or a list without a question brings no letter", async () => {
  for (const words of NO_LETTER) assert.deepEqual((await wantedFor(words)).tools, [], words);
});

test("nor do real first messages without a question, alone or two in one, unless a trouble of today is all they tell", async () => {
  const asks = (text) => /[?？]/.test(text) || sentencesOf(text).some((one) => inHalves(one)[1]);
  const told = openHalf()
      .map(({ text }) => text)
      .filter((text) => !asks(text)),
    pairs = told.flatMap((one, i) =>
      told
        .filter((_, j) => i !== j && (i * 31 + j) % 11 === 0)
        .map((other) => `${one.replace(/([^.!])\s*$/, "$1.")} ${other}`),
    );
  assert.ok(told.length > 100 && pairs.length > 1000);
  for (const words of [...told, ...pairs]) {
    const { tools, visit } = await wantedFor(words);
    if (tools.length) assert.ok(isInTroubleToday(visit.finder, words) && !visit.finder.asks("wish", words), words);
  }
});

test("a trouble of today alone does, whatever they say of before", async () => {
  for (const words of [
    "Ten days after my new knee my shin is numb all down one side",
    "The scar itches. It has been like that since Friday.",
    "It keeps clicking. I had it done in June.",
    "My scar wept for weeks but now it's hot and red",
    "I had a bad infection but now I'm back in hospital",
  ]) {
    assert.deepEqual((await wantedFor(words)).tools, ["recovery"], words);
  }
});

test("whoever leaves out the question mark still asks", async () => {
  for (const words of [
    "does ice help",
    "do my tablets matter before it",
    "is gardening ok after 6 weeks",
    "my op is in June do I need a raised toilet seat",
    "will rowing hurt it",
    "crutches",
  ])
    assert.equal((await wantedFor(words)).tools.length, 1, words);
});

for (const none of [true, false]) {
  test(`what somebody only tells next to a wish leads to no letter, ${kindOf(none)}`, async () => {
    for (const words of ONLY_TOLD) {
      const page = await openPage({ none });
      await page.said(words);
      assert.deepEqual(requestsOf(page), [], words);
      assert.ok(page.visit.goals.length > 0, `the wish is on the page: ${words}`);
    }
  });

  test(`what they ask next to it does, and the letter is about that, ${kindOf(none)}`, async () => {
    for (const [words, topic] of ASKED) {
      const page = await openPage({ none });
      await page.said(words);
      const [letter, ...others] = requestsOf(page);
      assert.ok(letter && topicsIn(letter).includes(topic), `${words}\n  -> ${letter}`);
      assert.deepEqual(others, []);
    }
  });
}

test('"did anybody else get that" asks about the trouble before it, and "who else gets my answers" about this page', async () => {
  const [one, other] = [await openPage({ none: true }), await openPage({ none: true })];
  await one.said("A year on, my shin is still numb on one side. Did anyone else get that?");
  assert.deepEqual(
    requestsOf(one).map((letter) => topicsIn(letter).includes("numb skin")),
    [true],
  );
  await other.said("Does anyone else get my answers?");
  assert.deepEqual(requestsOf(other), []);
});

test("a trouble without any wish keeps its letter", async () => {
  const page = await openPage({ none: true });
  await page.said("My new hip is three weeks old and the skin beside it has no feeling at all.");
  assert.equal(page.asked.length, 1);
});

// --- Whom to call ----------------------------------------------------------------------------------------

const { whomToCall } = sentencesIn("en");
for (const none of [true, false]) {
  test(`whoever tells of a trouble next to a wish, and gets no letter, hears whom to call, ${kindOf(none)}`, async () => {
    for (const words of [
      "I want to get back to my rowing club. My ankle is still very swollen.",
      "I had my knee done in May and I want to go dancing. It clicks whenever I stand up.",
    ]) {
      const page = await openPage({ none }),
        { text, parts } = await page.said(words);
      assert.deepEqual(requestsOf(page), [], words);
      assert.ok(text.endsWith(whomToCall), `${words}\n  -> ${text}`);
      assert.ok(
        parts
          .map((part) => part.text)
          .join("")
          .endsWith(whomToCall),
        "and the page shows it",
      );
      assert.ok(
        parts.every(({ type }) => type !== "struck"),
        "the guard leaves it alone",
      );
    }
  });
  test(`nobody else hears it, ${kindOf(none)}`, async () => {
    for (const words of [
      "I want to get back to my rowing club.",
      "I want to kneel at the altar rail again. My scar healed nicely years ago.",
    ]) {
      const { text } = await (await openPage({ none })).said(words);
      assert.ok(!text.includes(whomToCall), `${words}\n  -> ${text}`);
    }
  });
}

test("it is said in the visitor's language", async () => {
  for (const [code, words] of [
    ["es", "Quiero volver a bailar. Tengo la pierna hinchada."],
    ["de", "Ich möchte wieder tanzen. Mein Bein ist geschwollen."],
    ["zh", "我想再跳舞。我的腿肿了。"],
  ]) {
    const { text } = await (await openPage({ none: true })).said(words);
    assert.ok(/999.*111/s.test(text), `${words}\n  -> ${text}`);
    assert.ok(text.includes(sentencesIn(code).whomToCall) || !text.includes(whomToCall), text);
  }
});

async function finderFor(words) {
  const { visit } = await openVisit({ words: [words] });
  await learnLife(visit.finder, words);
  return visit.finder;
}
test("a trouble that is long over is none, and one that may go on is", async () => {
  for (const [words, isNow] of [
    ["The scar oozes.", true],
    ["My shin went numb after the operation and it still is.", true],
    ["It was infected in 2019 and now it weeps again.", true],
    ["Can't put any weight on it since Sunday.", true],
    ["The swelling has gone down completely.", false],
    ["The wound was infected twelve years ago.", false],
    [`The wound got infected in ${new Date().getFullYear()}.`, true],
    ["The wound got infected in 2019.", false],
    ["No swelling, no bruising, I can't complain.", false],
    ["I want the swelling to go.", false],
    ["I want to dance again.", false],
  ])
    assert.equal(isInTrouble(await finderFor(words), words), isNow, words);
});

test("a clot is a trouble, and what somebody takes against one is none", async () => {
  for (const [words, isOne] of [
    ["I have a blood clot in my leg", true],
    ["They found a DVT last night", true],
    ["Tengo un trombo en la pierna", true],
    ["J'ai une phlébite", true],
    ["Ich habe eine Thrombose", true],
    ["Ho una trombosi", true],
    ["Tenho um coágulo na perna", true],
    ["Mam zakrzep w nodze", true],
    ["Am un cheag la picior", true],
    ["Bacağımda pıhtı var", true],
    ["我腿上有血栓", true],
    ["I am 78 and I take warfarin", false],
    ["I'm on blood thinners since my stroke", false],
    ["They gave me injections for 28 days", false],
    ["I wear the white stockings", false],
    ["Me han puesto heparina", false],
    ["Ich nehme Marcumar", false],
    ["Biorę Xarelto", false],
    ["我在吃华法林", false],
  ])
    assert.equal(isInTrouble(await finderFor(words), words), isOne, words);
});

// --- It has been done ------------------------------------------------------------------------------------

const DONE = [
  "It's day 16 since my new hip.",
  "I had my left knee done in October.",
  "Four months after my knee replacement I still limp.",
  "Mum had her hip replaced last week.",
  "Me operaron de la cadera hace un mes.",
  "J'ai été opérée du genou il y a trois semaines.",
  "Ich wurde vor zwei Wochen an der Hüfte operiert.",
  "Sono stata operata al ginocchio a giugno.",
  "Fui operada à anca há um mês.",
  "Miałam operację kolana w marcu.",
  "Am fost operată la șold acum două luni.",
  "İki hafta önce kalça ameliyatı oldum.",
  "我两周前做了髋关节置换。",
];
const NOT_DONE = [
  "I'm having my hip done in April.",
  "My neighbour had her hip done last year.",
  "I had my left hip done in 2020 and I'm waiting for the right.",
  "If I had it done now, could I sail by August?",
  "I haven't had it done yet.",
  "Me operan en abril.",
  "J'attends mon opération de la hanche.",
  "Ich werde im Juni operiert.",
  "Mi operano a maggio.",
  "Quero nadar depois da operação.",
  "Czekam na operację biodra.",
  "Vreau să înot după operație.",
  "Ameliyattan sonra yüzmek istiyorum.",
  "我下个月做髋关节手术。",
];
test("the page knows whether the operation has been, in ten languages", async () => {
  for (const [list, is] of [
    [DONE, true],
    [NOT_DONE, false],
  ])
    for (const words of list) assert.equal(hasBeenDone(await finderFor(words), words), is, words);
});

test("whoever tells of a new joint has had the operation, and who wants one or waits for it has not", async () => {
  for (const { done, not } of Object.values(JSON.parse(read("tests/visit/fixtures/new-joints.json"))))
    for (const [list, is] of [
      [done, true],
      [not, false],
    ])
      for (const words of list) assert.equal(hasBeenDone(await finderFor(words), words), is, words);
});

test("an AI may tick what the words rule out, and then it doesn't count", async () => {
  for (const [words, about, quote] of [
    ["Day 16 after my new hip. I sleep badly and it drags on.", "date of the operation", "Day 16 after my new hip"],
    [
      "I had my knee done in October. It has been a long road.",
      "long wait for the operation",
      "It has been a long road",
    ],
    ["I'm retired. I want to help the lads at the harbour.", "has a job", "help the lads at the harbour"],
    ["My husband does all the lifting for me.", "lives alone", "does all the lifting for me"],
  ])
    assert.deepEqual(
      [...lifeIn(await finderFor(words), words, [{ about, quote }]).keys()].filter((kind) =>
        ["waits", "planned", "works", "alone"].includes(kind),
      ),
      [],
      words,
    );
  const waits = "I was told April, but nobody has rung me.";
  assert.deepEqual(
    [
      ...lifeIn(await finderFor(waits), waits, [
        { about: "long wait for the operation", quote: "nobody has rung me" },
      ]).keys(),
    ],
    ["waits"],
    "what nothing speaks against does",
  );
});

// --- What the guide says -----------------------------------------------------------------------------------

test("a story brings no figure, and a question does", async () => {
  const saysOne = async (words) => /\[everyone:/.test((await (await openPage({ none: true })).said(words)).text);
  for (const words of [
    "I had mine done last spring and it gets better every month. I want to go to the bowls club.",
    "Three years on, and before it my knee was so bad that I shuffled like an old man. I want to cycle again.",
    "It's my knee, and I can't get down the slope to the pond. Would I have to go to Leeds for it?",
  ])
    assert.equal(await saysOne(words), false, words);
  assert.equal(await saysOne("Will I ever kneel again with a new knee?"), true);
});

test("a quote begins where its clause does", () => {
  for (const [text, quote, whole] of [
    [
      "I had it done in March and there is a lot of stiffness at night",
      "of stiffness",
      "there is a lot of stiffness at night",
    ],
    ["I want to walk to the harbour with my niece", "to the harbour", "walk to the harbour with my niece"],
    [
      "I skip bowls because of the ache in my hip.",
      "of the ache in my hip",
      "I skip bowls because of the ache in my hip",
    ],
    ["Aches, of the worst kind", "of the worst kind", "the worst kind"],
    ["With my sister I used to row", "With my sister I used to row", "With my sister I used to row"],
    ["Estoy harta de dolor cuando ando", "de dolor", "Estoy harta de dolor cuando ando"],
  ])
    assert.equal(fromItsStart(quote, text), whole, text);
});

test("a quote runs on to the other half of the same thing, and never into another wish", async () => {
  const quoteOf = async (text, question) => {
    const { visit } = await openVisit({ words: [text] });
    await visit.finder.learn(text);
    const joint = question.split("-")[0];
    visit.setJoint(joint);
    visit.matchWords(text);
    return visit.goals.find((goal) => goal.question === question)?.quote;
  };
  for (const [question, text, whole] of [
    [
      "hip-socks",
      "I can't get my shoes and socks on any more, it's my hip",
      "I can't get my shoes and socks on any more",
    ],
    ["hip-socks", "I can't get my socks or tights on. It is my hip.", "I can't get my socks or tights on"],
    ["hip-socks", "I can't put my shoes, socks or trousers on, hip", "I can't put my shoes, socks or trousers on"],
    [
      "hip-wash",
      "I can't get into the bath and out of the bath, my hip",
      "I can't get into the bath and out of the bath",
    ],
    [
      "knee-stairs",
      "I can't get up the stairs and down the stairs. Knee",
      "I can't get up the stairs and down the stairs",
    ],
    ["knee-stairs", "I want to climb the stairs and sleep through, my knee", "climb the stairs"],
    ["hip-stairs", "I can't get up the stairs or into the bath, hip", "I can't get up the stairs"],
    ["hip-stand", "I can't get out of a chair and out of the car. My hip", "I can't get out of a chair"],
    ["hip-stairs", "I want to get up the stairs and dance, hip", "get up the stairs"],
  ])
    assert.equal(await quoteOf(text, question), whole, text);
  const never = () => false;
  assert.equal(toItsEnd("my shoes", "my shoes and socks in the garden", never), "my shoes");
  assert.equal(toItsEnd("my shoes", "my shoes\nand socks", never), "my shoes", "another message");
  assert.equal(toItsEnd("not there", "my shoes and socks", never), "not there");
  assert.equal(toItsEnd(null, "my shoes and socks", never), null);
});

// --- A letter that code words -------------------------------------------------------------------------------

test("it names two topics at most, none twice, and none that says nothing", async () => {
  const inOurs = async (words) => {
    const { visit } = await openVisit({ words: ["I want to kneel at the altar rail again. It's my knee."] });
    visit.matchWords();
    visit.scene = "answer";
    visit.say(words);
    return requestForDesk(visit, "recovery");
  };
  for (const [words, letter] of [
    [
      "Can Margaret say more about insomnia and sleeping?",
      "What should somebody know about sleeping badly with a new knee?",
    ],
    ["Can Margaret say more about recovery and stitches?", "What should somebody know about stitches with a new knee?"],
    [
      "Can Margaret say more about flying, driving, ice and stitches?",
      "What should somebody know about flying and driving with a new knee?",
    ],
    ["Can Margaret say more about her wound?", "What should somebody know about caring for the wound with a new knee?"],
  ])
    assert.equal(await inOurs(words), letter);
});

test("the scripted AI answers all of these with nothing of its own", () => assert.ok(model.askedAbout("").length > 0));

test("the joint is known by the letters that surgeons write, and nobody is called that", async () => {
  for (const [words, joint] of [
    ["Five weeks after my right TKA", "knee"],
    ["bilateral TKR in June", "knee"],
    ["had LTKR last month", "knee"],
    ["rtkr done", "knee"],
    ["BTKR for me", "knee"],
    ["I'm down for a UKR", "knee"],
    ["my uka", "knee"],
    ["PKR booked", "knee"],
    ["LTHR some years back", "hip"],
    ["my RTHR", "hip"],
    ["waiting on a thr", "hip"],
    ["My THA was in August", "hip"],
    ["J'ai eu une PTG en mai", "knee"],
    ["ma PTH gauche", "hip"],
    ["walk up tha hill", null],
  ]) {
    assert.equal((await finderFor(words)).jointIn(words) ?? null, joint, words);
    assert.equal(isPersonal(words, "en"), false, words);
  }
});
