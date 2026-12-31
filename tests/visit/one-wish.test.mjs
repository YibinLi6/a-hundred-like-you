// "I want to kneel down to work in my garden" is one wish. Heard as two, it brings a second scene and more questions that
// nobody asked for. "Go back to work and kneel" is two, and stays two.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { learnEnglish, lifeIn } = await load("sites/main/js/life.js");

const FINDERS = new Map(
  await Promise.all(
    ["en", "es", "zh", "fr", "de", "it", "pt", "pl", "ro", "tr"].map(async (language) => {
      const words = Object.assign(new Words(catalogue), { language });
      if (language === "en") await learnEnglish(words);
      return [language, words];
    }),
  ),
);
const goalsIn = (language, text) =>
  FINDERS.get(language)
    .match(text, "knee")
    .goals.map(({ question }) => question.replace("knee-", ""));
const holds = (goals, sentences) => {
  for (const [language, texts] of Object.entries(sentences))
    for (const text of texts) assert.deepEqual(goalsIn(language, text).sort(), [...goals].sort(), text);
};

test("whoever kneels to work in the garden wants to kneel", () =>
  holds(["kneel"], {
    en: [
      "I want to kneel to work in my garden",
      "I want to kneel down to work in my garden again",
      "I would like to kneel at my work bench",
      "I'd love to work on my allotment again",
      "Kneel in my pew",
      "Kneel on my prayer mat",
      "I'd like to kneel to do my own front step",
      "I can't kneel to clean the bath",
      "I want to kneel so that I can play with my grandson on the floor",
    ],
    es: [
      "Quiero volver a arrodillarme para trabajar en el huerto",
      "Me gustaría trabajar en mi jardín otra vez",
      "Quiero arrodillarme para jugar con mis nietos",
      "Quiero arrodillarme para rezar",
    ],
    zh: [
      "跪下来干活",
      "我想跪下来在花园里干活",
      "想重新在花园里跪下来干活",
      "我想在菜地里干活",
      "我想跪下来祷告",
      "我想跪下来陪孙子玩",
    ],
    fr: ["Je veux m'agenouiller pour travailler dans mon jardin", "J'aimerais travailler dans mon potager"],
    de: [
      "Ich möchte wieder knien, um im Garten zu arbeiten",
      "Ich möchte mich hinknien und im Garten arbeiten",
      "Die Arbeit im Garten fehlt mir",
    ],
    it: ["Voglio inginocchiarmi per lavorare in giardino", "Vorrei lavorare nel mio orto"],
    pt: ["Quero ajoelhar-me para trabalhar no jardim", "Queria voltar a trabalhar na minha horta"],
    pl: ["Chcę klękać, żeby pracować w ogrodzie"],
    ro: ["Vreau să îngenunchez ca să lucrez în grădină"],
    tr: ["Bahçede çalışmak istiyorum"],
  }));

test("where somebody walks or climbs to is no second goal: the garden, a church, a grandchild, their bed", () => {
  holds(["walk"], {
    en: [
      "I want to walk to my allotment",
      "I want to walk to the park with my grandchildren",
      "I'd like to walk to church to pray",
    ],
    es: ["Quiero caminar hasta mi huerto", "Quiero andar hasta la iglesia para rezar"],
    zh: ["我想走路去菜园", "我想走到公园陪孙子"],
    fr: ["Je veux marcher jusqu'au potager"],
    pt: ["Quero caminhar até à horta"],
    ro: ["Vreau să merg până la grădină"],
  });
  holds(["stairs"], {
    en: [
      "I want to climb the stairs to my garden",
      "I want to walk up the stairs",
      "I want to climb the stairs to sleep in my own bed",
      "I want to climb the stairs to read to my grandchildren",
    ],
    es: ["Quiero subir las escaleras para ir a mi huerto", "Quiero subir la escalera para dormir en mi cama"],
    zh: ["我想上楼去花园", "我想上楼睡觉"],
    fr: ["Je veux monter l'escalier jusqu'au jardin"],
    pl: ["Chcę wchodzić po schodach do ogrodu"],
  });
});

test("two wishes stay two, and a job and the housework are wishes of their own", () => {
  holds(["kneel", "work"], {
    en: [
      "I want to go back to work and to kneel again",
      "I want to go back to work and kneel in the garden",
      "I need to kneel for my work",
      "I'm a tiler, I have to kneel at work",
      "I want to do the housework and kneel",
    ],
    es: ["Quiero volver a trabajar y arrodillarme otra vez", "Tengo que arrodillarme en el trabajo"],
    zh: ["我想回去工作，还想跪下来", "我工作时要跪着"],
    fr: ["Je veux reprendre le travail et m'agenouiller"],
    de: ["Ich möchte wieder arbeiten gehen und knien können"],
    it: ["Voglio tornare al lavoro e inginocchiarmi"],
    pt: ["Quero voltar ao trabalho e ajoelhar-me"],
    pl: ["Chcę wrócić do pracy i klękać"],
    ro: ["Vreau să mă întorc la muncă și să îngenunchez"],
  });
  holds(["kneel", "night"], {
    zh: ["我一个人住，想重新在花园里跪下来干活，也想晚上能睡个整觉。"],
    en: ["I want to kneel to work in my garden and to sleep through the night"],
  });
});

test("whoever walks to the shops wants to do the shopping, unless they say how far, or walk for its own sake, too", () => {
  holds(["shop"], {
    en: [
      "I want to walk to the shops",
      "I can't walk to the corner shop any more",
      "I'd like to walk to Tesco and carry my bags home",
      "I want to walk as far as the shops",
    ],
    es: ["Quiero ir andando a la tienda", "Quiero caminar hasta el supermercado"],
    zh: ["我想走路去超市", "我想走路去买菜"],
    fr: ["Je veux marcher jusqu'au magasin"],
    de: ["Ich möchte wieder zu Fuß einkaufen gehen"],
    it: ["Vorrei andare a piedi al mercato"],
    pt: ["Quero caminhar até ao supermercado"],
    pl: ["Chcę chodzić do sklepu"],
    ro: ["Vreau să merg pe jos la magazin"],
    tr: ["Markete yürümek istiyorum"],
  });
  holds(["shop", "walk"], {
    en: [
      "I want to walk to the shops, it's a mile",
      "I want to walk to the shops without stopping",
      "I want to walk to the shops and in the hills",
      "I want to walk and do my own shopping",
      "I want to walk the dog to the shop",
    ],
    es: ["Quiero ir andando a la tienda, son dos kilómetros", "Quiero caminar y hacer la compra"],
    zh: ["我想走路去超市，有两公里", "想走远一点，也想自己买菜"],
    de: ["Ich möchte spazieren gehen und einkaufen"],
    pl: ["Chcę chodzić na spacery i na zakupy"],
  });
});

test("whoever works in their own garden doesn't tell of a job", () => {
  assert.deepEqual(
    ["I want to work in my garden again", "I work in a garden centre"].map((text) => [
      ...lifeIn(FINDERS.get("en"), text).keys(),
    ]),
    [[], ["works"]],
  );
});

// What nobody wishes for, and the same with something that makes it a wish.
const NO_WISH = {
  en: [
    ["I don't need to kneel", "I can already climb stairs"],
    ["I need to kneel", "I can already climb stairs, but only with pain"],
  ],
  es: [
    ["No necesito arrodillarme", "Ya puedo subir las escaleras"],
    ["Ya no puedo arrodillarme", "Ya puedo subir las escaleras pero con dolor"],
  ],
  fr: [
    ["Je n'ai pas besoin de m'agenouiller", "J'arrive déjà à monter les escaliers"],
    ["Je ne peux plus m'agenouiller", "Je peux déjà monter les escaliers mais lentement"],
  ],
  de: [
    ["Ich muss nicht knien", "Ich kann schon wieder Treppen steigen"],
    ["Ich kann schon lange nicht mehr knien", "Ich kann nicht knien"],
  ],
  it: [
    ["Non ho bisogno di inginocchiarmi", "Riesco già a salire le scale"],
    ["Non riesco a inginocchiarmi", "Posso già salire le scale ma piano"],
  ],
  pt: [
    ["Não preciso de me ajoelhar", "Já consigo subir as escadas"],
    ["Já não consigo ajoelhar", "Já consigo subir as escadas mas com dor"],
  ],
  pl: [
    ["Nie muszę klękać", "Już mogę wchodzić po schodach"],
    ["Już nie mogę klękać", "Mogę już tylko powoli wchodzić po schodach"],
  ],
  ro: [
    ["Nu am nevoie să îngenunchez", "Pot deja să urc scările"],
    ["Nu mai pot să îngenunchez", "Pot deja să urc scările dar cu durere"],
  ],
  tr: [
    ["Diz çökmem gerekmiyor", "Zaten merdiven çıkabiliyorum"],
    ["Diz çökemiyorum", "Merdiven çıkmam gerekiyor"],
  ],
  zh: [
    ["我不需要跪", "我现在就能爬楼梯"],
    ["我不能跪", "我想不用拐杖走路"],
  ],
};
test("what somebody doesn't need, or can do already, is no goal of theirs, also when an AI says so", async () => {
  const { openVisit } = await import("./helpers/world.mjs"),
    wrong = [];
  for (const [code, [none, some]] of Object.entries(NO_WISH))
    for (const [texts, isWish] of [
      [none, false],
      [some, true],
    ])
      for (const text of texts) {
        const { visit } = await openVisit({ words: [text] });
        visit.finder.language = code;
        const { ids } = visit.finder.questionsIn(text, "knee", code);
        if (!ids.length) wrong.push(`${code}: no word is known in "${text}"`);
        visit.propose({ joint: "knee", goals: ids.map((question) => ({ quote: text, question })), unasked: [] });
        if (visit.goals.length > 0 !== isWish) wrong.push(`${code}: ${text}`);
      }
  assert.deepEqual(wrong, []);
});

/** What an AI proposes besides the first goal, and whether that is a wish of its own. */
const BESIDES = [
  ["I'd love to get down on the floor and up again with my little grandson", "up again with my little grandson", false],
  ["I can't kneel down, I want that back", "I want that back", false],
  ["I can't kneel down. I miss it so much", "I miss it so much", false],
  ["I can't kneel. I never learned to drive, my son takes me.", "I never learned to drive", false],
  ["I can't kneel. I never learned to swim, and I'd love to now.", "I never learned to swim", true],
  ["I want to kneel and do the haka with my grandson", "do the haka with my grandson", true],
  ["I can't kneel down. I want that saddle back", "I want that saddle back", true],
  ["No puedo arrodillarme. Quiero eso de vuelta", "Quiero eso de vuelta", false],
  ["Je ne peux plus m'agenouiller. Ça me manque", "Ça me manque", false],
  ["Ich kann nicht mehr knien. Das will ich wieder", "Das will ich wieder", false],
  ["Non riesco a inginocchiarmi. Mi manca", "Mi manca", false],
  ["Já não consigo ajoelhar-me. Quero isso de volta", "Quero isso de volta", false],
  ["Nie mogę klękać. Brakuje mi tego", "Brakuje mi tego", false],
  ["Nu mai pot să îngenunchez. Vreau asta înapoi", "Vreau asta înapoi", false],
  ["Diz çökemiyorum. Bunu geri istiyorum", "Bunu geri istiyorum", false],
  ["我跪不下去了，我想找回这个", "我想找回这个", false],
];
test("what only points to a wish, or goes on with it, is no second one, and neither is what they never did", async () => {
  const { openVisit } = await import("./helpers/world.mjs");
  for (const [words, quote, isOne] of BESIDES) {
    const { visit } = await openVisit({ words: [words] });
    await visit.finder.learn(words);
    visit.matchWords();
    assert.equal(visit.goals[0]?.question, "knee-kneel", words);
    const before = visit.goals.length,
      first = [{ quote: visit.goals[0].quote, question: "knee-kneel" }];
    visit.propose({ joint: "knee", goals: first, unasked: [{ quote, closest: ["knee-walk"] }] });
    assert.equal(visit.goals.length > 1, isOne, `${words} (${before}): ${visit.goals.map((goal) => goal.quote)}`);
  }
});
