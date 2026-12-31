// What the guide asks the evidence desk and the recovery desk.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit } from "./helpers/world.mjs";

const { requestForDesk, tellsHowTheyAre } = await load("sites/main/js/requests.js");
const { learn } = await load("sites/main/js/sentences.js");
const { learnAsks } = await load("shared/agents/asks.js");
const { allTopics, learnTopics, topicsIn } = await load("shared/agents/topics.js");
for (const code of ["es", "fr", "zh"]) await learn(code);
await Promise.all([learnAsks(), learnTopics()]);

const KNEE = "I want to kneel in my garden again. It's my knee.";

async function asked(words, desk, { first = KNEE, request = "" } = {}) {
  const { visit } = await openVisit({ words: first ? [first] : [] });
  visit.matchWords();
  visit.say(words);
  return requestForDesk(visit, desk, request);
}

test("a desk gets the visitor's own words, with the joint in front", async () => {
  assert.equal(
    await asked("What do I need ready at home?  I live on my own", "recovery"),
    "New knee: What do I need ready at home? I live on my own",
  );
  assert.equal(
    await asked("Is it safe to kneel on a new knee? My friend was told never to.", "recovery"),
    "Is it safe to kneel on a new knee? My friend was told never to.",
    "they name it themselves",
  );
  assert.equal(
    await asked("Which exercises help?", "evidence", { first: null }),
    "Which exercises help?",
    "nobody has said which joint",
  );
  assert.equal(
    await asked("¿Cuándo puedo volver a conducir?", "recovery", {
      first: "Quiero volver a arrodillarme en el huerto. Me operan de la rodilla.",
    }),
    "Prótesis de rodilla: ¿Cuándo puedo volver a conducir?",
  );
});

test("a letter that tells how somebody is, or names a sign of danger, comes with what can't wait, and no other does", async () => {
  const tells = async (words, desk = "recovery", first = KNEE) => {
    const { visit } = await openVisit({ words: first ? [first, words] : [words] });
    visit.matchWords();
    return tellsHowTheyAre(visit, requestForDesk(visit, desk));
  };
  for (const words of [
    "My scar smells",
    "There's a funny smell from under the plaster",
    "I went all wobbly in the kitchen just now",
    "My leg is swollen",
    "Should my calf be sore as well?",
    "Is it normal to be out of breath after a new knee?",
  ])
    assert.equal(await tells(words), true, words);
  assert.equal(
    await tells("Mrs Prentice came home last week and her wound still leaks."),
    true,
    "code words this one, and it is about a wound",
  );
  for (const words of [
    "When can I drive again?",
    "What do I need ready at home?",
    "Which exercises help?",
    "Is a raised toilet seat worth it?",
  ])
    assert.equal(await tells(words), false, words);
  assert.equal(
    await tells(
      "El vendaje huele raro",
      "recovery",
      "Quiero volver a arrodillarme en el huerto. Me operan de la rodilla.",
    ),
    true,
  );
  assert.equal(
    await tells(
      "¿Cuándo puedo volver a conducir?",
      "recovery",
      "Quiero volver a arrodillarme en el huerto. Me operan de la rodilla.",
    ),
    false,
  );
});

test("the joint in front is set as the language sets it", async () => {
  assert.equal(
    await asked("Quand pourrai-je conduire ?", "recovery", {
      first: "Je veux dormir. C'est mon genou, je vais avoir une prothèse.",
    }),
    "Prothèse du genou : Quand pourrai-je conduire ?",
  );
  assert.equal(
    await asked("什么时候可以开车？", "recovery", { first: "我想在花园里跪下来种花。我要换膝关节。" }),
    "换膝关节：什么时候可以开车？",
  );
});

test("what they mean goes along when their words don't name it", async () => {
  assert.equal(await asked("What helps?", "evidence"), "New knee, kneel down and get up again: What helps?");
  const spanish = { first: "Quiero volver a arrodillarme en el huerto. Me operan de la rodilla." };
  assert.equal(
    await asked("¿Qué es lo que más ayuda?", "evidence", spanish),
    "Prótesis de rodilla, quiero volver a arrodillarme en el huerto: ¿Qué es lo que más ayuda?",
    "in the middle of a line, and so with a small letter",
  );
  assert.equal(
    await asked("什么最有帮助？", "evidence", { first: "我想在花园里跪下来种花。我要换膝关节。" }),
    "换膝关节，我想在花园里跪下来种花：什么最有帮助？",
  );
});

test("a question that says what it is about goes without the goal, or a desk would answer that", async () => {
  for (const [words, desk, request, first = KNEE] of [
    ["What helps against constipation?", "recovery", "New knee: What helps against constipation?"],
    ["Does losing weight help?", "evidence", "New knee: Does losing weight help?"],
    ["What if I don't have the operation?", "evidence", "New knee: What if I don't have the operation?"],
    ["Can't I just take tablets instead?", "evidence", "New knee: Can't I just take tablets instead?"],
    ["When will my surgeon see me?", "recovery", "New knee: When will my surgeon see me?"],
    [
      "¿Cuándo me verá el cirujano?",
      "recovery",
      "Prótesis de rodilla: ¿Cuándo me verá el cirujano?",
      "Quiero volver a arrodillarme en el huerto. Me operan de la rodilla.",
    ],
    ["医生什么时候见我？", "recovery", "换膝关节：医生什么时候见我？", "我想在花园里跪下来种花。我要换膝关节。"],
    [
      "¿Qué ayuda contra el estreñimiento?",
      "recovery",
      "Prótesis de rodilla: ¿Qué ayuda contra el estreñimiento?",
      "Quiero volver a arrodillarme en el huerto. Me operan de la rodilla.",
    ],
    ["便秘怎么办？", "recovery", "换膝关节：便秘怎么办？", "我想在花园里跪下来种花。我要换膝关节。"],
  ])
    assert.equal(await asked(words, desk, { first }), request);
});

test("of two questions each desk gets its own", async () => {
  for (const [words, evidence, recovery] of [
    [
      "What helps with kneeling, and what do I need in the first weeks?",
      "New knee: What helps with kneeling?",
      "New knee: What do I need in the first weeks?",
    ],
    [
      "When can I drive again? And what helps with sleep and pain?",
      "New knee: And what helps with sleep and pain?",
      "New knee: When can I drive again?",
    ],
    [
      "I live alone. What do I need at home, and what helps with sleep?",
      "New knee: I live alone. What helps with sleep?",
      "New knee: I live alone. What do I need at home?",
    ],
    [
      "¿Qué ayuda para dormir y cuándo puedo conducir?",
      "Prótesis de rodilla: ¿Qué ayuda para dormir?",
      "Prótesis de rodilla: ¿Cuándo puedo conducir?",
    ],
    // A half that doesn't say what it is about needs the other one.
    [
      "What exercises help, and how often should I do them?",
      "New knee: What exercises help?",
      "New knee: What exercises help, and how often should I do them?",
    ],
  ]) {
    const first = words.startsWith("¿") ? "Quiero volver a arrodillarme en el huerto. Me operan de la rodilla." : KNEE;
    assert.deepEqual(
      [await asked(words, "evidence", { first }), await asked(words, "recovery", { first })],
      [evidence, recovery],
    );
  }
});

test("of a long message only the question goes", async () => {
  const story =
    "I have been putting this off for years because of my mother, who had a dreadful time with hers when I was a girl and never walked properly afterwards.";
  assert.equal(await asked(`${story} When can I drive again?`, "recovery"), "New knee: When can I drive again?");
});

test("whoever is named stays on the page", async () => {
  assert.equal(
    await asked("When can I drive again? I live in Leeds.", "recovery"),
    "New knee: When can I drive again?",
  );
  for (const words of ["Can Margaret drive after 6 weeks?", "Does Dr Smith say I can drive after 6 weeks?"]) {
    assert.equal(
      await asked(words, "recovery", { request: words }),
      "What should somebody know about driving with a new knee?",
      words,
    );
  }
  assert.equal(
    await asked("What helps Margaret?", "evidence", { request: "What helps Margaret after a new knee?" }),
    "What helps with daily life after a new knee?",
    "nor does a model's request with a name in it go",
  );
});

test("what the page asks in its own words reads as English, and the desk still knows the topic by it", async () => {
  for (const [topic, desk, request] of [
    ["which hospital", "evidence", "What helps with choosing a hospital for a new knee?"],
    ["without the operation", "evidence", "What helps with doing without the operation for a new knee?"],
    ["pass water", "recovery", "What should somebody know about passing water with a new knee?"],
    ["back to work", "recovery", "What should somebody know about going back to work with a new knee?"],
  ])
    assert.equal(await asked(`Can Margaret say more about ${topic}?`, desk), request);
  for (const topic of allTopics()) {
    for (const desk of ["evidence", "recovery"]) {
      const request = await asked(`Can Margaret say more about ${topic}?`, desk);
      assert.ok(!request.includes("Margaret") && topicsIn(request).includes(topic), `${topic}: ${request}`);
    }
  }
});

test("whoever had half the knee replaced asks as somebody with a partial new knee", async () => {
  const long =
    "A mí solo me cambiaron media rodilla, la parte de dentro. El fisio dice que en una sola clase me enseña a ponerme de rodillas. ¿Eso sirve o es por cobrar?";
  assert.equal(
    await asked(long, "evidence", { first: null }),
    "What helps with kneel down and get up again after a partial new knee?",
  );
});

test("a model's request goes when the words say too little", async () => {
  assert.equal(
    await asked("And for hips?", "evidence", { request: "What helps people kneel after a new hip?" }),
    "What helps people kneel after a new hip?",
  );
});

test("no request is longer than what the visitor can read at a glance", async () => {
  const long = `What helps with ${"a very long list of things that I would like to do again, such as ".repeat(4)}driving?`;
  assert.ok((await asked(long, "evidence", { request: long })).length <= 140);
});
