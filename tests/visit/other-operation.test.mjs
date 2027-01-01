// "What are my odds of kneeling after a shoulder replacement?" gets no figure for a new knee. Whoever had another operation
// earlier and asks about their knee gets what everybody gets.

import assert from "node:assert/strict";
import { test } from "node:test";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load } from "./helpers/world.mjs";

const { sentencesOf } = await load("shared/agents/caption.js");
const { startsWithGoals } = await load("sites/main/js/route/goals-first.js");
const { comparisonAsked } = await load("sites/main/js/route/figures.js");
const named = ["count:knee-kneel"];
const A_FIGURE = /\[\w+:[a-z-]+\]/;

const ON_ANOTHER = [
  ["en", "what are my odds of kneeling after a shoulder replacement"],
  ["en", "How many people can kneel after ankle surgery?"],
  ["en", "How many can climb stairs after a hysterectomy?"],
  ["en", "What are the chances of sleeping better after a back operation?"],
  ["en", "how many of 100 have less pain after a hernia operation"],
  ["en", "Will I be able to walk further after cataract surgery?"],
  ["en", "What are my chances with a heart bypass?"],
  ["en", "Do men kneel better than women after a shoulder replacement?"],
  ["de", "Wie viele können nach einer Schulteroperation wieder knien?"],
  ["it", "Quante persone riescono a inginocchiarsi dopo un'operazione alla spalla?"],
  ["pt", "Quantas pessoas conseguem ajoelhar-se depois de uma operação ao ombro?"],
  ["pl", "Ile osób może klękać po operacji barku?"],
  ["tr", "Omuz ameliyatından sonra kaç kişi diz çökebiliyor?"],
  ["zh", "做了肩关节置换手术以后，有多少人能跪下？"],
  ["es", "¿Cuántas personas pueden arrodillarse después de una operación de hombro?"],
  ["fr", "Combien de personnes peuvent s'agenouiller après une opération de l'épaule ?"],
  ["ro", "Câți oameni pot îngenunchea după o operație la umăr?"],
];
const THEY_HAD_ONE = [
  ["en", "I had a shoulder replacement in 2020, can I kneel after this one"],
  ["en", "since my back operation I can't bend, what about gardening"],
  ["en", "I had my shoulder done last year. How many can kneel?"],
  ["en", "How many can kneel after a new knee if they had back surgery?"],
  ["en", "My ankle operation went badly. What are my odds of kneeling?"],
  ["en", "What are my odds of kneeling?"],
  ["de", "Seit meiner Rückenoperation kann ich mich nicht bücken. Wie viele können wieder knien?"],
  ["es", "Me operaron del hombro en 2019. ¿Cuántas personas pueden arrodillarse?"],
  ["fr", "J'ai eu une opération de l'épaule. Combien de personnes peuvent s'agenouiller ?"],
  ["it", "Ho avuto un'operazione alla spalla. Quante persone riescono a inginocchiarsi?"],
  ["pt", "Fiz uma operação ao ombro. Quantas pessoas conseguem ajoelhar-se?"],
  ["pl", "Miałam operację barku. Ile osób może klękać?"],
  ["ro", "Am avut o operație la umăr. Câți oameni pot îngenunchea?"],
  ["tr", "Omuz ameliyatı oldum. Kaç kişi diz çökebiliyor?"],
  ["zh", "我以前做过肩膀手术。有多少人能跪下？"],
];

test("whoever asks for a figure after another operation hears whom our figures are about", async () => {
  for (const [lang, text] of ON_ANOTHER)
    for (const hasFigure of [true, false]) {
      const { visit, said, say } = await asking(text, { hasFigure, wish: WISHES[lang] });
      // To "Will I …?" as somebody's first words the guide answers, who is told the same: see page-state.js.
      if (hasFigure || said) assert.equal(said, sentencesOf(say.whatThisIs)[0], text);
      assert.equal(comparisonAsked(visit, named), null, text);
      assert.equal(startsWithGoals(visit), false, text);
    }
});

test("whoever had another operation earlier, and asks about their knee, gets our figure as before", async () => {
  for (const [lang, text] of THEY_HAD_ONE) {
    const { said } = await asking(text, { wish: WISHES[lang] });
    assert.match(said, A_FIGURE, text);
  }
});
