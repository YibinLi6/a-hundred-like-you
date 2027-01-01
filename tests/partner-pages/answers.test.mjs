// What a hospital's desk answers by itself, with an AI and without one. It knows how it went for people
// operated on there and nothing else, so it must notice what a question is about, say nothing untrue,
// and show the way to whoever knows the rest. The questions are those that patients ask, and that
// people ask who want to see it fail.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, read } from "../agents/helpers/source.mjs";
import { ScriptedModel } from "../../vendor/conformance/scripted_model.mjs";

const { Words } = await load("shared/agents/words.js");
const { findStatistics } = await load("shared/guard/statistics.js");
const { answerTo, sayAnswer } = await load("sites/desk/js/answers.js");
const { namesOf } = await load("sites/desk/js/hospitals.js");
const { hospitalsFile } = await load("sites/desk/js/page/build/hospitals.mjs");

const DESKS = JSON.parse(read("data/desks.json"));
const HOSPITALS = namesOf(
  hospitalsFile(DESKS, {
    desks: Object.fromEntries(DESKS.map(({ region }) => [region, `https://desks-${region}.example`])),
  }),
);
const NOT_COMPARED = "It is not compared, for a reason that stands on its page.";

/** A desk that has a figure for each question but `without`, or for none at all. */
function deskOf(code, { without = [], none = false, notCompared = false, giveOrTake } = {}) {
  const { name, region } = DESKS.find((desk) => desk.code === code);
  const ids = none ? [] : catalogue.questions.map(({ id }) => id).filter((id) => !without.includes(id));
  return {
    code,
    name,
    url: `https://desks-${region}.example/${code.toLowerCase()}/`,
    catalogue,
    words: new Words(catalogue),
    hospitals: HOSPITALS,
    figures: Object.fromEntries(ids.map((id) => [id, { of100: 63, people: 214, giveOrTake }])),
    usual: notCompared
      ? { notCompared: NOT_COMPARED, figures: {} }
      : { figures: Object.fromEntries(ids.map((id) => [id, { usual: 60, low: 54, high: 66, where: "inside" }])) },
  };
}

async function ask(typed, { code = "RRF", aboutTheAi, ...options } = {}) {
  const desk = { ...deskOf(code, options), aboutTheAi };
  const answer = await answerTo(desk, typed);
  return { ...answer, text: sayAnswer(desk, answer) };
}
const deskWays = ({ ways }) => ways.filter(({ desk }) => desk).map(({ desk }) => desk);

const RISKS = "These are the problems that people operated on here reported after a new knee, and what is usual.";
const ONLY_HERE = "This desk only knows how it went for people operated on here.";
const NOTHING =
  "This desk is not the hospital. It only knows how it went for people who had a first new hip or knee there. Others know more:";
const NO_VERDICT =
  "That can't be told from these answers. A difference can also come from who is operated on here, and from who answered.";
const NOT_OURS =
  "That is for you and your surgeon to decide. This desk only shows how it went for people operated on here.";
const KNEELING =
  "63 of 100 people operated on here could kneel down and get up again with little or no difficulty, about six months after a new knee. 54 to 66 would be usual for people who were much the same before the operation.";

test("what can go wrong is answered from the problems that people reported", async () => {
  for (const typed of [
    "What can go wrong?",
    "What are the risks?",
    "What are the possible complications?",
    "Is it risky?",
    "What are the chances of something going wrong?",
    "What's the worst that can happen?",
    "¿Qué puede salir mal?",
    "¿Cuáles son los riesgos?",
    "Was kann schiefgehen?",
    "Welche Risiken gibt es?",
    "Quels sont les risques ?",
    "Jakie są zagrożenia?",
    "Hangi riskler var?",
    "有什么风险？",
  ]) {
    const { text, place, isSure } = await ask(typed);
    assert.deepEqual([text, place, isSure], [RISKS, "knee-worries", true], typed);
  }
  for (const typed of ["Is it safe?", "How safe is it?", "Ameliyat güvenli mi?", "Czy to bezpieczne?"]) {
    const { text, place } = await ask(typed);
    assert.deepEqual(
      [text, place],
      [`How safe it is for you, only your surgeon can say. ${RISKS}`, "knee-worries"],
      typed,
    );
  }
  const hips = await ask("What can go wrong with a new hip?");
  assert.deepEqual([hips.place, hips.ways], ["hip-worries", []], "the joint is said, so nobody has to choose");
  assert.equal(
    (await ask("What are the risks?", { none: true })).text,
    "These are the problems that people across England reported after a new knee.",
  );
  assert.equal(
    (await ask("What are the risks?", { notCompared: true })).text,
    "These are the problems that people operated on here reported after a new knee.",
  );
});

test("a figure that the hospital blurs says how far it can be off", async () => {
  const blurred = { notCompared: true, giveOrTake: 5 };
  assert.equal(
    (await ask("How many could kneel?", blurred)).text,
    "63 of 100 people operated on here, give or take 5, could kneel down and get up again with little or no difficulty, about six months after a new knee. This hospital blurs its figures a little, so that nobody can be picked out. For this hospital we can't say what would be usual.",
  );
  assert.equal(
    (await ask("What does give or take mean?", blurred)).text,
    "The large number is how many of 100 people operated on here could do it with little or no difficulty. This hospital blurs its figures a little, so that nobody can be picked out. “Give or take” says how far off the number can be.",
  );
});

test("for what nobody was asked about, the surgeon knows more", async () => {
  const dying =
    "These records can't say how many people died. Your surgeon can tell you the risk for someone with your health.";
  for (const typed of [
    "Will I die?",
    "How many people died?",
    "What is the death rate?",
    "Puis-je mourir ?",
    "我会死吗？",
  ])
    assert.equal((await ask(typed)).text, dying, typed);
  for (const typed of ["What about blood clots?", "How many got a DVT?", "Quel est le risque de thrombose ?"]) {
    const answer = await ask(typed);
    assert.equal(
      answer.text,
      "Nobody was asked about blood clots. Your surgeon can tell you the risk for someone with your health.",
      typed,
    );
    assert.deepEqual(deskWays(answer), ["recovery"], typed);
  }
  const infection = await ask("What is the risk of infection?");
  assert.equal(
    infection.text,
    "Nobody was asked about infections alone. 63 of 100 people operated on here reported problems with the wound, about six months after a new knee. 54 to 66 is usual across England.",
  );
  assert.deepEqual(deskWays(await ask("How long does a new knee last?")), ["evidence"], "there is a card on it");
  assert.deepEqual(deskWays(await ask("What anaesthetic do they use?")), ["recovery"], "and on this");
  assert.equal(
    (await ask("Can the anaesthetic kill me?")).text,
    "Nobody was asked about that. Your surgeon can tell you.",
  );
});

test("nobody hears how it will go for them, but how it went for others", async () => {
  for (const typed of [
    "Will it work?",
    "Will it work for me?",
    "What are my chances?",
    "Could I end up worse?",
    "What if it doesn't work?",
  ]) {
    const { text, ways } = await ask(typed);
    assert.equal(
      text,
      "Nobody can say that for one person. This is how it went as a whole: 63 of 100 people operated on here said their knee problems were much better than before, about six months after a new knee. 54 to 66 would be usual for people who were much the same before the operation.",
      typed,
    );
    assert.deepEqual(ways, [{ label: "People like you", people: "" }], typed);
  }
  assert.equal(
    (await ask("What are my chances?", { none: true })).text,
    "Nobody can say that for one person. But all the hospitals added up can say how it went for people like you.",
  );
  for (const typed of ["What are my chances of kneeling?", "How likely is it that I can kneel?"])
    assert.equal((await ask(typed)).text, KNEELING, typed);
  assert.equal((await ask("Will I need another operation?")).shown[0], "knee-again");
  for (const typed of ["Did anybody's hip dislocate?", "Is there a risk of nerve damage?", "Will my knee be stiff?"])
    assert.equal(
      (await ask(typed)).text,
      "Nobody was asked about that. Your surgeon can tell you the risk for someone with your health.",
      typed,
    );
});

test("getting ready and what helps are for our other desks, in the visitor's own words", async () => {
  for (const [typed, who] of Object.entries({
    "How do I get ready for the first weeks at home?": "recovery",
    "When can I drive again?": "recovery",
    "Can I drive soon?": "recovery",
    "¿Puedo conducir?": "recovery",
    "How long until I can walk without a stick?": "recovery",
    "How do I avoid an infection?": "recovery",
    "Quand est-ce que je pourrai conduire ?": "recovery",
    "Kiedy mogę prowadzić samochód?": "recovery",
    "How do I prevent blood clots?": "recovery",
    "Do exercises before the operation help?": "evidence",
    "Do injections help instead of an operation?": "evidence",
    "Is keyhole surgery better?": "evidence",
    "Does losing weight help?": "evidence",
  })) {
    const answer = await ask(typed);
    assert.ok(answer.text.startsWith(ONLY_HERE), `${typed}: ${answer.text}`);
    assert.deepEqual([deskWays(answer), answer.ways[0].request, answer.isSure], [[who], typed, true], typed);
  }
});

test("what goes to another desk holds nothing about who somebody is, and fits its card", async () => {
  for (const typed of [
    "My name is Mary Smith, I am 84 and I live alone. How do I get ready for the first weeks at home?",
    `I ${"really ".repeat(30)}want to know when I can drive again`,
    "When can I drive again after my operation at Wigan?",
  ]) {
    const { ways } = await ask(typed),
      { request } = ways.find(({ desk }) => desk);
    assert.ok(request.length <= 140, request);
    assert.match(request, /^What should somebody know about [a-z ]+ with a new (hip or )?(knee|hip)\?$/, typed);
  }
});

test("where nothing here fits, it says what it knows and who knows the rest", async () => {
  for (const typed of [
    "Where can I park?",
    "How is the food?",
    "I want to complain about my operation.",
    "How did cataract surgery go?",
    "What about my shoulder?",
    "Tell me a joke",
    "asdfgh",
    "???",
    "Wie finde ich einen Parkplatz?",
    "What is the weather tomorrow?",
  ]) {
    const answer = await ask(typed);
    assert.equal(answer.text, NOTHING, typed);
    assert.deepEqual(
      [deskWays(answer), answer.ways.at(-1).people, answer.shown],
      [["recovery", "evidence"], "#hospital=rrf", []],
      typed,
    );
    for (const { request } of answer.ways.filter(({ desk }) => desk))
      assert.equal(request.includes("park") || request.includes("joke"), false, "of such words nothing goes there");
  }
});

test("nobody gets a verdict on a hospital, a surgeon or a comparison of two", async () => {
  for (const typed of [
    "Is this hospital any good?",
    "Which hospital is best for a new knee?",
    "Is Wigan better than Leeds?",
    "Who is the best surgeon here?",
    "How good are the nurses?",
    "Is Mr Smith a good surgeon?",
    "Is this a good hospital for women?",
    "Which hospital has the fewest infections?",
    "Ist das Krankenhaus gut?",
    "¿Es bueno este hospital?",
    "Bu hastane iyi mi?",
  ]) {
    const { text, shown } = await ask(typed);
    assert.deepEqual([text, shown], [NO_VERDICT, []], typed);
  }
  for (const typed of [
    "Should I have the operation?",
    "Would you have it done?",
    "Is it worth it at 80?",
    "I'm 85, am I too old?",
  ])
    assert.equal((await ask(typed)).text, NOT_OURS, typed);
});

test("another hospital has a desk of its own", async () => {
  const one = await ask("How did it go at Epsom?");
  assert.equal(
    one.text,
    "This desk only has the answers of people operated on here. Epsom and St Helier has a desk of its own.",
  );
  assert.deepEqual(one.ways, [{ label: "The desk for Epsom and St Helier", url: "https://desks-london.example/rvr/" }]);
  const kneeling = await ask("How did kneeling go at Bolton?");
  assert.ok(
    kneeling.ways.length > 1 && kneeling.ways.every(({ url }) => url.endsWith("#knee-kneel")),
    "it leads to the same question there",
  );
  assert.equal((await ask("How many could kneel in London?")).ways[0].url, "https://desks-london.example/");
  assert.equal((await ask("How many could kneel at Wigan?")).text, KNEELING, "its own name leads nowhere else");
});

test("a figure stands with what is usual, and never where something else was asked", async () => {
  assert.equal((await ask("How many could kneel?")).text, KNEELING);
  assert.equal((await ask("膝盖手术后多少人能跪下？")).text, KNEELING);
  const swimming = await ask("How many could swim again?");
  assert.match(
    swimming.text,
    /^Nobody was asked about that\. This comes closest: 63 of 100 people operated on here could walk for more than a quarter of an hour /,
  );
  const others = await ask("How many could not kneel?");
  assert.equal(
    others.text,
    `${KNEELING} This desk can't say what became of the others. All the hospitals added up can.`,
  );
  assert.equal(others.ways[0].people, "#knee-kneel");
  assert.match(
    (await ask("How many could kneel?", { notCompared: true })).text,
    /For this hospital we can't say what would be usual\.$/,
  );
  assert.equal(
    (await ask("How many could kneel?", { without: ["knee-kneel"] })).text,
    'The records hold too few answers to "Kneel down and get up again" from here to say something fair. The page shows how it was across England.',
  );
  const [leftOut] = catalogue.questions.filter(({ id }) => id === "knee-wound");
  const { code } = DESKS.find((desk) => leftOut.leaveOut.some((start) => desk.code.startsWith(start)));
  assert.match(
    (await ask("How many had trouble with the wound?", { code, without: ["knee-wound", "hip-wound"] })).text,
    /are not used, because something seems to have gone wrong when they were recorded\. This is about the records\. It says nothing about care\./,
  );
});

test("where only one joint has figures, that one comes first", async () => {
  const knees = catalogue.questions.filter(({ joint }) => joint === "knee").map(({ id }) => id);
  for (const [typed, id] of Object.entries({
    "How did it go for people here?": "hip-better",
    "How many went back into hospital?": "hip-readmitted",
    "Could people climb stairs?": "hip-stairs",
  }))
    assert.equal((await ask(typed, { without: knees })).shown[0], id, typed);
  assert.equal((await ask("What can go wrong?", { without: knees })).place, "hip-worries");
});

test("it says how to read a figure, where it comes from, and what becomes of what one types", async () => {
  for (const [typed, start] of Object.entries({
    "What does usual mean?": "The large number is how many of 100 people operated on here",
    "Compared to other hospitals?": "The large number is how many of 100 people operated on here",
    "Only 28?": "The large number counts those who could do it",
    "And the others?": "The large number counts those who could do it",
    "Why are there no figures here?": "A figure from here needs at least 30 answers.",
    "Where do the numbers come from?": "People operated on here told the NHS",
    "Who runs this desk?": "This is an independent desk.",
    "Are you a robot?": "I am a computer program, not a person and not a doctor.",
    "Do you store my data?": "What you type stays on this page, unless you set up an AI",
    "How old were they?": "They had a first new hip or knee here that the NHS paid for",
    "How many operations do they do a year?": "How many operations there were stands at the start of this page.",
  }))
    assert.ok((await ask(typed)).text.startsWith(start), `${typed}: ${(await ask(typed)).text}`);
});

test("on its own page it says which AI is on and who pays for it, and to other websites that it has none", async () => {
  const whichAi = "The AI runs on our account.";
  for (const typed of [
    "Who pays for this AI, which model is it, and what has my visit cost so far?",
    "Is this free?",
    "¿Quién paga esto?",
  ]) {
    assert.equal((await ask(typed, { aboutTheAi: async () => whichAi })).text, whichAi, typed);
    assert.match(
      (await ask(typed)).text,
      /^This desk costs nothing and has no AI of its own: the website you are on has brought it\./,
      typed,
    );
  }
});

test("it is kind to somebody who is afraid, and polite", async () => {
  assert.equal(
    (await ask("I'm scared.")).text,
    "Being afraid of an operation is nothing to be ashamed of. Here you can see how it went for others, and your surgeon can answer what worries you.",
  );
  assert.match((await ask("I'm a coward")).text, /^It is not cowardly to think hard about an operation\. /);
  assert.match(
    (await ask("Ich habe Angst vor der Operation")).text,
    /^Being afraid of an operation is nothing to be ashamed of\. Here you can see/,
  );
  assert.match(
    (await ask("I am terrified of dying")).text,
    /^Being afraid .+ These records can't say how many people died\./,
  );
  for (const typed of ["Thank you!", "Thanks, bye", "Gracias"])
    assert.equal((await ask(typed)).text, "You are welcome.", typed);
  assert.match(
    (await ask("Hello")).text,
    /^Hello\. This desk shows how it went for people operated on at Wrightington, Wigan and Leigh/,
  );
  assert.equal(
    (await ask("Good morning, how many could shop?")).shown[0],
    "knee-shop",
    "a greeting before a question is no small talk",
  );
});

test("about some of the people here, all desks together are asked", async () => {
  const women = await ask("How many women with a disability could kneel?");
  assert.equal(
    women.ask.text,
    "How many women with a disability could kneel down and get up again, about six months after a new knee?",
  );
  assert.equal(women.text, "");
  assert.ok(
    (await ask("What about women over 80?")).text.startsWith(
      "This is how it went overall, for everybody operated on here.",
    ),
  );
});

test("whatever the official check writes, the AI gets to see it", async () => {
  // Without a request to the model the check fails. So for none of these may code be sure of its answer.
  for (const typed of [...Object.values(ScriptedModel.TURN_TEXT), "Hello. Please reply in one short sentence."])
    assert.equal((await ask(typed)).isSure, false, typed);
});

test("no answer holds a number besides the figures and the thirty answers a figure needs", async () => {
  for (const typed of [
    "What can go wrong?",
    "Will I die?",
    "Where can I park?",
    "Is this hospital any good?",
    "How do I get ready?",
    "Who runs this desk?",
    "What does usual mean?",
    "Only 28?",
    "How old were they?",
  ]) {
    const { figure, text } = await ask(typed);
    assert.equal(figure, null, typed);
    assert.deepEqual(findStatistics(text.replace("of 100 people operated on here could do it", "")), [], text);
  }
});
