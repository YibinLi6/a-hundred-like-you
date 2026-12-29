// A first message that holds a goal and a question about something else: "Can I get back to my allotment? Also, who
// pays for this page?" The goal goes on the page, and the question gets its answer, too. Whole turns with the real
// desks. The AI is a stand-in.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load, read } from "./helpers/source.mjs";
import { close, model, openPage } from "./helpers/web.mjs";
import { gate } from "../page/helpers/model.mjs";

const { sentencesIn } = await load("sites/main/js/sentences.js"),
  { inBrief } = await load("shared/agents/turn.js");
after(close);

const goalsOf = (visit) => visit.goals.map(({ question }) => question);
const requestsOf = (page) => page.asked.map(({ request }) => request);
const wordsOf = (parts) => parts.map(({ type, text }) => (type === "struck" ? `~~${text}~~` : text)).join("");
/** What the AI was sent about these words, one entry for each call. */
const callsAbout = (words) => model.askedAbout(words).map(({ messages }) => messages);

test("the visitor who asked who pays hears it, after the goal and with one call", async () => {
  const page = await openPage(),
    words = "im 71, my left knee is shot. can i get back to my allotment? also whats it cost to run you and who pays";
  const { text } = await page.said(words);
  assert.deepEqual(goalsOf(page.visit), ["knee-kneel"]);
  assert.match(
    text,
    /^I heard "can i get back to my allotment"\. This page costs you nothing, and neither does this AI: it runs at Cloudflare on our account\./,
  );
  assert.equal(callsAbout("get back to my allotment").length, 1);
});

// [the message, its goals, the sentence of ours that answers the rest]
const BY_THE_PAGE = {
  en: [
    ["I want to kneel in my garden again with my bad knee. Who runs this page?", ["knee-kneel"], "whoseIsIt"],
    ["My hip keeps me awake at night. Is this the NHS?", ["hip-night"], "whoseIsIt"],
    ["I'd love to walk the dog again, it's my hip. Where do your numbers come from?", ["hip-walk"], "whereFrom"],
    ["I just want one night's sleep without my knee waking me. Do you keep what I type?", ["knee-night"], "whoSees"],
    ["I want to sleep through the night again. It's my hip. Are you a real person?", ["hip-night"], "whoAmI"],
    ["I want to walk to the shops again with my knee, and is it safe at 82?", ["knee-shop"], "nobodyCounted"],
    ["I want to garden again, my knee is worn out. Could I die in the operation?", ["knee-kneel"], "nobodyCounted"],
    ["I can't put my socks on because of my hip. Should I have the operation?", ["hip-socks"], "choice"],
  ],
  es: [
    [
      "Quiero volver a dormir del tirón, la cadera me despierta. ¿Esta página es de la sanidad pública?",
      ["hip-night"],
      "whoseIsIt",
    ],
  ],
  fr: [["Je voudrais m'agenouiller à nouveau. Est-ce que mes réponses restent privées ?", ["knee-kneel"], "whoSees"]],
  de: [
    [
      "Ich möchte wieder knien, mein Knie ist kaputt. Ist die Operation mit 82 sicher?",
      ["knee-kneel"],
      "nobodyCounted",
    ],
  ],
  it: [
    [
      "Vorrei tornare a inginocchiarmi in chiesa, è il ginocchio. L'operazione è sicura a 82 anni?",
      ["knee-kneel"],
      "nobodyCounted",
    ],
  ],
  pt: [
    [
      "Queria voltar a ajoelhar-me no jardim, é o joelho. A operação é segura aos 82 anos?",
      ["knee-kneel"],
      "nobodyCounted",
    ],
  ],
  pl: [
    [
      "Chcę znowu klękać w kościele, to kolano. Czy operacja jest bezpieczna w wieku 82 lat?",
      ["knee-kneel"],
      "nobodyCounted",
    ],
  ],
  ro: [
    [
      "Vreau să pot îngenunchea din nou în grădină, e genunchiul. Este sigură operația la 82 de ani?",
      ["knee-kneel"],
      "nobodyCounted",
    ],
  ],
  tr: [
    [
      "Bahçede yeniden diz çökmek istiyorum, dizim kötü. 82 yaşında ameliyat güvenli mi?",
      ["knee-kneel"],
      "nobodyCounted",
    ],
  ],
  zh: [["我想再跪下来种菜，膝盖不好。这个网站是谁做的？", ["knee-kneel"], "whoseIsIt"]],
};

for (const none of [false, true]) {
  test(`what the page knows it says after the goal, ${none ? "without an AI" : "with one call to the AI"}`, async () => {
    for (const [language, messages] of Object.entries(BY_THE_PAGE)) {
      for (const [words, goals, name] of messages) {
        const page = await openPage({ none }),
          { text } = await page.said(words),
          say = sentencesIn(language);
        assert.deepEqual(goalsOf(page.visit), goals, words);
        if (name === "choice") {
          assert.ok(text.startsWith(say.choice), `${words}\n${text}`);
          assert.ok(!none || text.includes(say.noAi.split(/(?<=[.。])\s*/)[0]), text);
          continue;
        }
        const [first] = say[name].split(/(?<=[.。])\s*/);
        assert.ok(text.includes(first) && !text.startsWith(first), `${words}\n${text}`);
        if (none) assert.ok(text.startsWith(say.noAi.split(/(?<=[.。])\s*/)[0]), text);
        assert.deepEqual(page.asked, [], "nobody else is asked");
      }
    }
  });
}

test("whether to have it is answered first, and how it was found last, when the goal finder was too slow", async () => {
  const words = "My hip is so stiff that I can't put my socks on. Should I have the operation?",
    slow = gate(),
    page = await openPage();
  model.when(words, ({ tools }) =>
    tools.includes("goal_finder")
      ? { tool: "goal_finder", input: { request: "Find the goals." } }
      : tools.includes("website_propose_goals") && slow.step(),
  );
  const { text } = await page.said(words);
  slow.open();
  assert.deepEqual(goalsOf(page.visit), ["hip-socks"]);
  assert.match(
    text,
    /^Whether to have it is for you and your surgeon to decide\. I heard "[^"]*my socks on"\. I went by key words, because the AI is slow right now\.$/,
  );
});

test("an AI that is too slow hides neither what the visitor has to answer nor what they were told besides", async () => {
  for (const [words, expected] of [
    [
      "I want to kneel again.",
      /^I heard "kneel again"\. Is it about your knee or your hip\? I went by key words, because the AI is slow right now\.$/,
    ],
    // Three sentences are enough. Then nobody hears why it went that way.
    [
      "I want to kneel again. Who runs this page?",
      /^I heard "kneel again"\. This is not the NHS: .+ It counts answers that patients gave the NHS, and it sells nothing\.$/,
    ],
    [
      "I want to kneel again. Should I have the operation?",
      /^Whether to have it is for you and your surgeon to decide\. I heard "[^"]*kneel again"\. Is it about your knee or your hip\?$/,
    ],
  ]) {
    const slow = gate(),
      page = await openPage();
    model.when(words, ({ tools }) =>
      tools.includes("goal_finder")
        ? { tool: "goal_finder", input: { request: "Find the goals." } }
        : tools.includes("website_propose_goals") && slow.step(),
    );
    const { text } = await page.said(words);
    slow.open();
    assert.match(text, expected, words);
  }
});

test("after two short reports there is room for how they came about, but not next to a stranger's words", () => {
  const slow = { text: "I went by key words.", isLast: true },
    [goal, desk] = [{ text: "I heard A." }, { text: "The desk says B." }];
  assert.equal(inBrief({ told: [slow, goal, desk] }).text, "I heard A. The desk says B. I went by key words.");
  assert.equal(inBrief({ told: [slow, goal, { ...desk, isTheirs: true }] }).text, "I heard A. The desk says B.");
});

test("without an AI, whoever asks whether to have it and one thing more gets both answers", async () => {
  const page = await openPage({ none: true }),
    { text } = await page.said("I want to kneel again. Should I have the operation, and who pays for this?");
  assert.deepEqual(goalsOf(page.visit), ["knee-kneel"]);
  assert.match(
    text,
    /^Whether to have it is for you and your surgeon to decide\. No AI here, .*This page costs you nothing/,
  );
});

test("what can go wrong is told with our figures, and whoever fears to end up worse hears how many did", async () => {
  for (const [words, figure] of [
    ["My knee stops me kneeling at church. What can go wrong?", /\[everyone:knee-wound\]/],
    ["I'd love to kneel to pray again, but could I end up worse than now?", /\[everyone:knee-better\]|worse/],
  ]) {
    for (const none of [false, true]) {
      const page = await openPage({ none }),
        { text } = await page.said(words);
      assert.deepEqual(goalsOf(page.visit), ["knee-kneel"]);
      assert.match(text, figure);
      assert.deepEqual(page.asked, []);
    }
  }
});

// [the message, its goals, what the desk is asked]. The desk doesn't hear of the goal.
const FOR_A_DESK = [
  [
    "Stairs are agony with my knee. When can I drive again?",
    ["knee-pain", "knee-stairs"],
    "New knee: When can I drive again?",
  ],
  [
    "I want to walk the dog, it's my hip. What helps with the pain before the operation?",
    ["hip-walk"],
    "New hip: What helps with the pain before the operation?",
  ],
  [
    "I want to kneel again, it's my knee. How long does it last?",
    ["knee-kneel"],
    "New knee: How many years does a new joint last?",
  ],
  [
    "I want to put my own socks on again after my hip is done, and when can I have a bath?",
    ["hip-socks", "hip-wash"],
    "New hip: when can I have a bath?",
  ],
  [
    "Ma hanche me réveille toutes les nuits. Quand est-ce que je pourrai reconduire ?",
    ["hip-night"],
    "Prothèse de hanche : Quand est-ce que je pourrai reconduire ?",
  ],
  ["Chcę znowu klękać. Ile lat wytrzymuje endoproteza?", ["knee-kneel"], null],
  ["膝盖疼得爬不了楼梯。手术后多久能开车？", ["knee-stairs", "knee-pain"], null],
];
for (const none of [false, true]) {
  test(`a desk gets the question alone, and the goal is on the page, ${none ? "without an AI" : "with an AI"}`, async () => {
    for (const [words, goals, request] of FOR_A_DESK) {
      const page = await openPage({ none });
      await page.said(words);
      assert.deepEqual(goalsOf(page.visit).sort(), [...goals].sort(), words);
      assert.equal(page.asked.length, 1, words);
      if (request) assert.deepEqual(requestsOf(page), [request]);
      else assert.ok(!requestsOf(page)[0].includes(words.split(/[.。]/)[0]), requestsOf(page)[0]);
    }
  });
}

// These questions hold a wish, too, and they ask when or whether they may. [the message, how many goals it holds]
const MAY_THEY = [
  ["I'd like to get back to dancing and to sleep through. Can I lie on my side after two weeks?", 2],
  ["I want to sleep through again. When can I kneel?", 2],
  ["Quiero volver a bailar y dormir bien. ¿Puedo dormir de lado a las dos semanas?", 2],
  ["我想再跳舞，也想睡好觉。两个星期后可以侧睡吗？", 2],
  ["Je veux de nouveau monter les escaliers. Quand est-ce que je pourrai m'agenouiller ?", 2],
  ["Ich will wieder durchschlafen. Wann kann ich wieder knien?", 2],
];
for (const none of [false, true]) {
  test(`the wishes are on the page, and then their question goes to the desk, ${none ? "without an AI" : "with an AI"}`, async () => {
    for (const [words, goals] of MAY_THEY) {
      const page = await openPage({ none });
      await page.said(words);
      assert.deepEqual([page.visit.goals.length, page.asked.length], [goals, 1], words);
    }
  });
}

test("a question that says nothing of its own goes to the desk with what it is about", async () => {
  const page = await openPage(),
    words = "I can't sleep because of my hip. What can I do about it?";
  await page.said(words);
  assert.deepEqual([goalsOf(page.visit), requestsOf(page)], [["hip-night"], [words]]);
});

test("the goal finder is not shown the question", async () => {
  const page = await openPage();
  await page.said("I'd like to garden with my grandson, it's my knee. Who runs this website?");
  const [finder, ...more] = callsAbout("garden with my grandson");
  assert.equal(more.length, 0);
  assert.ok(!JSON.stringify(finder).includes("Who runs this website"));
});

// --- Whether to have it ---------------------------------------------------------------------------------------

// Nobody can say that but them and their surgeon, so such a question neither goes to a desk nor hides the goal before it.
const FIRST = JSON.parse(read("tests/agents/fixtures/first-messages.json")); // { language: [[the message, its goals]] }
const WORTH_IT = [
  ["I live alone. I want to kneel in my garden again. Is it worth it?", ["knee-kneel"]],
  ["I want to kneel again, is it worth having my knee done?", ["knee-kneel"]],
  ["Is a new knee worth it if I want to kneel in my garden again?", ["knee-kneel"]],
  ["I can't get up the stairs with this knee any more. Is it worth it at 82?", ["knee-stairs"]],
  ["Would a new hip let me tie my shoes again?", ["hip-socks"]],
];
for (const none of [false, true]) {
  test(`whoever asks whether it is worth it has their goals on the page, and no desk is asked, ${none ? "without an AI" : "with one call to the AI"}`, async () => {
    for (const [words, goals] of [...Object.values(FIRST).flat(), ...WORTH_IT]) {
      const page = await openPage({ none }),
        before = model.askedAbout("").length;
      await page.said(words);
      assert.deepEqual(goalsOf(page.visit).sort(), goals, words);
      assert.deepEqual([requestsOf(page), model.askedAbout("").length - before], [[], none ? 0 : 1], words);
    }
  });
}

test("but whether something else is worth it a desk can tell", async () => {
  for (const words of [
    "Is physiotherapy worth it?",
    "Is it worth learning to kneel after a new knee?",
    "Is it worth getting fit before the operation?",
  ]) {
    const page = await openPage();
    await page.said(words);
    assert.equal(page.asked.length, 1, words);
  }
});

// --- A wish that is put as a question ---------------------------------------------------------------------------

// "Will I ever kneel again?" is what they want before it is a question. So an agent hears it, as it hears every other
// first message, and the figure stands right behind what it heard. But "How many people like me can kneel again?" asks
// for the figure and for nothing else.
const WISHES = [
  ["Will I ever kneel again with a new knee?", "knee-kneel"],
  ["Can I climb the stairs again after a new hip?", "hip-stairs"],
  ["Will my mum be able to climb stairs again with a new hip? She lives alone.", "hip-stairs"],
  ["¿Podré volver a bajar las escaleras con una rodilla nueva?", "knee-stairs"],
  ["换了膝盖以后，我还能跪下来种花吗？", "knee-kneel"],
  ["Est-ce que je pourrai de nouveau m'agenouiller avec un nouveau genou ?", "knee-kneel"],
  ["Potrò inginocchiarmi di nuovo con un ginocchio nuovo?", "knee-kneel"],
  ["Vou conseguir ajoelhar-me outra vez com um joelho novo?", "knee-kneel"],
  ["O să mai pot îngenunchea cu un genunchi nou?", "knee-kneel"],
  ["Werde ich mit einem neuen Knie wieder knien können?", "knee-kneel"],
  ["Czy będę mogła znowu klękać z nowym kolanem?", "knee-kneel"],
  ["Yeni bir dizle yine diz çökebilecek miyim?", "knee-kneel"],
];
for (const none of [false, true]) {
  test(`a first message such as "Will I kneel again?" puts the goal on the page and says how many can, ${none ? "without an AI" : "after one call to the AI"}`, async () => {
    for (const [words, goal] of WISHES) {
      const page = await openPage({ none }),
        before = model.askedAbout("").length,
        { text } = await page.said(words);
      assert.deepEqual(
        [goalsOf(page.visit), requestsOf(page), model.askedAbout("").length - before],
        [[goal], [], none ? 0 : 1],
        words,
      );
      assert.match(text, new RegExp(`\\[everyone:${goal}\\]`), words);
    }
  });
}

const HOW_MANY = [
  "How many people like me can kneel again?",
  "¿Cuántas personas como yo pueden volver a arrodillarse?",
  "像我这样的人有多少能再跪下？",
  "Combien de personnes comme moi peuvent de nouveau s'agenouiller ?",
  "Quante persone come me riescono di nuovo a inginocchiarsi?",
  "Quantas pessoas como eu conseguem ajoelhar-se outra vez?",
  "Câți oameni ca mine pot să îngenuncheze din nou?",
  "Wie viele Menschen wie ich können wieder knien?",
  "Ile osób takich jak ja może znowu klękać?",
  "Benim gibi kaç kişi yine diz çökebiliyor?",
];
test("whoever asks how many can has the figure at once, and no AI is asked", async () => {
  for (const words of HOW_MANY) {
    const page = await openPage(),
      before = model.askedAbout("").length,
      { text } = await page.said(words);
    assert.deepEqual(
      [goalsOf(page.visit), requestsOf(page), model.askedAbout("").length - before],
      [["knee-kneel"], [], 0],
      words,
    );
    assert.match(text, /\[everyone:knee-kneel\]/, words);
  }
});

const SORE_TOO = [
  "My hip hurts too. Does that matter?",
  "También me duele la cadera. ¿Eso importa?",
  "我的髋也疼，有关系吗？",
  "Ma hanche me fait mal aussi. Est-ce que ça compte ?",
  "Mi fa male anche l'anca. Conta qualcosa?",
  "Também me dói a anca. Isso importa?",
  "Mă doare și șoldul. Contează?",
  "Meine Hüfte tut auch weh. Spielt das eine Rolle?",
  "Biodro też mnie boli. Czy to ma znaczenie?",
  "Kalçam da ağrıyor. Bunun bir önemi var mı?",
];
for (const none of [false, true]) {
  test(`"My hip hurts too. Does that matter?" as a first message goes to no desk, ${none ? "without an AI" : "after one call to the AI"}`, async () => {
    for (const words of SORE_TOO) {
      const page = await openPage({ none }),
        before = model.askedAbout("").length,
        { text } = await page.said(words);
      assert.deepEqual([requestsOf(page), model.askedAbout("").length - before], [[], none ? 0 : 1], words);
      assert.ok(text.includes(sentencesIn(page.visit.finder.language).otherJoint), `${words}\n  -> ${text}`);
    }
  });
}

test("being told never to kneel again is no wish, and the desk is asked", async () => {
  const page = await openPage();
  await page.said("I was told I'll never kneel again. Is that true?");
  assert.equal(page.asked.length, 1);
});

// --- What only an AI can answer --------------------------------------------------------------------------

test("a question nobody here has an answer to is put to the AI by itself, once the goal is there", async () => {
  const page = await openPage(),
    question = "Can I bring my parrot to the hospital?";
  model.when(question, ({ last, tools }) =>
    last.content === question && !tools.length
      ? { text: "Ask the ward first, because most hospitals let no pets in." }
      : null,
  );
  const { text } = await page.said(`I want to walk without a limp, it's my hip. ${question}`);
  assert.equal(text, 'I heard "walk without a limp". Ask the ward first, because most hospitals let no pets in.');
  assert.deepEqual(goalsOf(page.visit), ["hip-walk", "hip-limp"]);
  assert.equal(callsAbout(question).length, 1, "the goal finder did not see it");
});

test("what the AI makes up is struck there, too", async () => {
  const page = await openPage(),
    question = "Can I bring my hamster to the hospital?";
  model.when(question, () => ({ text: "Yes, 85% of hospitals allow it." }));
  const { parts } = await page.said(`I want to climb my stairs again, it's my knee. ${question}`);
  assert.match(wordsOf(parts), /^I heard "climb my stairs again"\. .*~~85%[^~]*~~/);
});

test("when the AI gives out before the question, the goal stays, and the page says that the question waits", async () => {
  const waits = "Without an AI I can't answer that. Please ask me again later.";
  const says = {
    ours: `Our free AI is not working just now. You can go on by tapping, or add your own key. ${waits}`,
    theirs: `I heard "climb my stairs again". ${waits}`,
  };
  for (const [whose, expected] of Object.entries(says)) {
    const page = await openPage({ own: whose === "theirs" }),
      question = `Can I bring my ${whose === "ours" ? "tortoise" : "ferret"} to the hospital?`;
    model.when(question, () => ({ status: 500, says: "Internal error" }));
    const { text } = await page.said(`I want to climb my stairs again, it's my knee. ${question}`);
    assert.deepEqual(goalsOf(page.visit), ["knee-stairs"]);
    assert.equal(text, expected);
  }
});

test("without an AI the page says so, and what to do", async () => {
  const page = await openPage({ none: true });
  const { text } = await page.said(
    "I want to climb my stairs again, it's my knee. Can I bring my goldfish to the hospital?",
  );
  assert.deepEqual(goalsOf(page.visit), ["knee-stairs"]);
  assert.equal(
    text,
    "No AI here, so I went by words I know. Please check. Without an AI I can't answer that. You can set one up, or go on by tapping.",
  );
});
