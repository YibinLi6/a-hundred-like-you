// What the visitor taps, what is counted for it, and what stands on the page and on the sheet.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { catalogue, dice, load, openVisit, PUBLISHED, tapAll } from "./helpers/world.mjs";

const { learnEnglish } = await load("sites/main/js/life.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { readyQuestions } = await load("sites/main/js/sheet-questions.js");
const KNEE =
  "I'm 71 and live alone. I want to kneel in my garden again and sleep through the night. Is a new knee worth it?";

async function withGoals(words = KNEE, options = {}) {
  const world = await openVisit({ words: [words], ...options });
  world.visit.matchWords();
  for (const { id } of world.visit.goals) world.visit.keep(id);
  return world;
}

test("only what a kept goal needs is asked, in a kind order, with the reason", async () => {
  const { visit } = await openVisit({ words: [KNEE] });
  visit.matchWords();
  assert.deepEqual(visit.toAsk(), [], "nothing is asked before a goal is kept");
  visit.keep("g1");
  const asked = visit.toAsk();
  assert.deepEqual(
    asked.map(({ name }) => name),
    ["now:knee-kneel", "disability", "sex"],
  );
  for (const { ask, answers, why } of asked) {
    assert.ok(ask.length > 10);
    assert.ok(answers.length >= 2);
    assert.match(why, /Your answers about yourself never leave this page\.$/);
    assert.ok(answers.every(({ value }) => value !== "?"));
  }
  visit.keep("g2");
  assert.equal(new Set(visit.toAsk().map(({ name }) => name)).size, visit.toAsk().length, "nothing is asked twice");
});

test("a tap has to be one of the answers", async () => {
  const { visit } = await withGoals();
  assert.throws(() => visit.tap("now:knee-kneel", "9"), RangeError);
  assert.throws(() => visit.tap("shoe size", "8"), RangeError);
  assert.throws(() => visit.tap("constructor", "x"), RangeError);
  assert.throws(() => visit.skip("weather"), RangeError);
  visit.tap("disability", "yes");
  assert.equal(visit.tapped("disability"), "yes");
  visit.skip("sex");
  assert.equal(visit.tapped("sex"), null);
  assert.ok(!visit.toAsk().some(({ name }) => name === "disability" || name === "sex"));
  visit.untap("disability");
  assert.equal(visit.tapped("disability"), undefined);
  assert.ok(visit.toAsk().some(({ name }) => name === "disability"));
});

test("people like the visitor are counted once every question is answered, everyone at any time", async () => {
  const { visit } = await withGoals();
  assert.deepEqual(await visit.answer("knee-kneel"), { missing: ["now:knee-kneel", "disability", "sex"] });
  assert.equal(visit.shown("knee-kneel"), null);
  await visit.answer("knee-kneel", { group: "everyone" });
  assert.equal(visit.shown("knee-kneel").group, "everyone");
  tapAll(visit);
  const answer = await visit.answer("knee-kneel", { group: "like_me" });
  const shown = visit.shown("knee-kneel");
  assert.deepEqual([shown.group, shown.step], ["like_me", answer.chosen]);
  assert.ok(answer.steps[answer.chosen].people < answer.everyone.people);
  await assert.rejects(visit.answer("knee-fly"), /There is no question knee-fly/);
});

test("a skipped question is left out of the match", async () => {
  const { visit } = await withGoals();
  for (const { name } of visit.toAsk()) visit.skip(name);
  await visit.answer("knee-kneel");
  const { step, group, asked } = visit.shown("knee-kneel");
  assert.deepEqual([step, group, asked], ["everyone", "everyone", "like_me"]);
});

test("with too few people like the visitor, everyone's figure stands and the page can tell", async () => {
  const { visit } = await withGoals(KNEE, { most: 2 });
  tapAll(visit);
  await visit.answer("knee-kneel");
  const { step, group, asked } = visit.shown("knee-kneel");
  assert.deepEqual([step, group, asked], ["everyone", "everyone", "like_me"]);
  const numbers = visit.numbers();
  assert.equal(numbers["count:knee-kneel"], numbers["everyone:knee-kneel"]);
});

test("the visitor can widen the group, and the choice stays over a new count", async () => {
  const { visit } = await withGoals();
  tapAll(visit);
  await visit.answer("knee-kneel");
  visit.choose("knee-kneel", 0);
  await visit.answer("knee-kneel");
  assert.equal(visit.shown("knee-kneel").step, 0);
  visit.choose("knee-kneel", "everyone");
  await visit.answer("knee-kneel");
  assert.equal(visit.shown("knee-kneel").group, "everyone");
  visit.tap("sex", "man");
  assert.equal(visit.shown("knee-kneel"), null, "a new tap makes the old answer wrong");
  assert.throws(() => visit.choose("knee-kneel", 0), /Count this question first/);
});

test("a narrower group that the visitor chose stays on the page as long as the same people are in it", async () => {
  const { visit, count } = await withGoals(KNEE, { most: 16 });
  tapAll(visit);
  const { steps, chosen } = await visit.answer("knee-kneel"),
    narrow = steps.length - 1,
    figure = () => visit.numbers()["count:knee-kneel"];
  assert.ok(narrow > chosen && steps[narrow].people < 100);
  const ours = figure();
  visit.choose("knee-kneel", narrow);
  const theirs = figure();
  assert.notEqual(theirs, ours);
  for (const group of [null, "like_me"]) {
    // the next question in the chat is about the same figure
    await visit.answer("knee-kneel", { group });
    assert.deepEqual([visit.shown("knee-kneel").step, figure()], [narrow, theirs]);
  }
  const { visit: later } = await openVisit({ most: 16 });
  await later.restore(JSON.parse(JSON.stringify(visit.snapshot())));
  await later.answer("knee-kneel");
  assert.equal(later.shown("knee-kneel").step, narrow, "after a reload, too");

  // Without one of the regions there are fewer, or it has no such group at all.
  const { answer } = count;
  for (const left of [
    (all) => all.map((step, i) => (i === narrow ? { ...step, people: step.people - 9 } : step)),
    (all) => all.slice(0, narrow),
  ]) {
    visit.choose("knee-kneel", narrow);
    count.answer = (...asked) => {
      const all = answer.apply(count, asked);
      return { ...all, steps: left(all.steps) };
    };
    await visit.answer("knee-kneel");
    assert.deepEqual([visit.shown("knee-kneel").step, figure()], [chosen, ours]);
    count.answer = answer;
    await visit.answer("knee-kneel");
  }
});

test("the numbers behind the references read the way the page says them", async () => {
  const { visit } = await withGoals();
  tapAll(visit);
  const { everyone, steps, chosen } = await visit.answer("knee-kneel");
  const numbers = visit.numbers();
  const { "count:knee-kneel": count, "everyone:knee-kneel": all, "people:knee-kneel": people } = numbers;
  assert.deepEqual(
    [count, all, people],
    [
      String(Math.round(steps[chosen].share * 100)),
      String(Math.round(everyone.share * 100)),
      steps[chosen].people.toLocaleString("en-GB"),
    ],
  );
  // The others, and how it was next to before the operation: each time a hundred in all.
  const sum = (...kinds) => kinds.reduce((so, kind) => so + (Number(numbers[`${kind}:knee-kneel`]) || 0), 0);
  assert.equal(sum("count", "partly", "rest"), 100);
  assert.equal(sum("better", "same", "worse"), 100);
});

test("cards come from the desk that owns them, and only as it published them", async () => {
  const { visit } = await withGoals();
  const { shown, refused } = await visit.showCards(["E07", "e7", "E99", "nonsense", "H03"]);
  assert.deepEqual(shown, ["E07", "H03"]);
  assert.deepEqual(
    refused.map(({ ref }) => ref),
    ["E99", "nonsense"],
  );
  assert.deepEqual(
    visit.cards.map(({ ref, desk, goal }) => [ref, desk, goal]),
    [
      ["E07", "evidence", "g1"],
      ["H03", "recovery", null],
    ],
  );
  assert.deepEqual(visit.references(), ["E07", "H03"]);

  const address = "http://localhost/evidence/cards.json";
  const published = PUBLISHED.get(address);
  const changed = published.replace("helped people kneel", "cures everybody");
  PUBLISHED.set(address, changed);
  try {
    const other = await withGoals();
    assert.deepEqual((await other.visit.showCards(["E07"])).shown, [], "a changed file shows nothing");
  } finally {
    PUBLISHED.set(address, published);
  }

  // Unless we have put it online, with a new epoch.json, since the page was opened.
  const EPOCH = "http://localhost/epoch.json",
    epoch = PUBLISHED.get(EPOCH),
    open = await withGoals();
  const sha256 = (text) => createHash("sha256").update(text).digest("hex");
  PUBLISHED.set(address, changed);
  PUBLISHED.set(EPOCH, epoch.replace(sha256(published), sha256(changed)));
  try {
    assert.deepEqual((await open.visit.showCards(["E07"])).shown, ["E07"]);
    assert.match(JSON.stringify(open.visit.cards), /cures everybody/);
  } finally {
    PUBLISHED.set(address, published).set(EPOCH, epoch);
  }
});

test("what the cards say in another language comes from their desk, too, and only as it published it", async () => {
  const cards = JSON.parse(PUBLISHED.get("http://localhost/evidence/cards.json")),
    { title, says } = [cards].flat()[0];
  const address = "http://localhost/evidence/cards.es.json",
    EPOCH = "http://localhost/epoch.json",
    epoch = PUBLISHED.get(EPOCH);
  const sentences = says.match(/[^.?]+[.?]/g).map((sentence) => sentence.trim()),
    theirs = sentences.map((_, i) => `Frase ${i + 1}.`);
  const file = JSON.stringify({ [title]: "Una clase", [says]: theirs.join(" ") });
  assert.ok(sentences.length > 1);
  PUBLISHED.set(address, file);
  PUBLISHED.set(
    EPOCH,
    JSON.stringify({
      ...JSON.parse(epoch),
      "cards.es": { evidence: { url: address, sha256: createHash("sha256").update(file).digest("hex") } },
    }),
  );
  try {
    const { partners } = await withGoals();
    assert.deepEqual(await partners.translated("evidence", "es"), {
      [title]: "Una clase",
      [says]: theirs.join(" "),
      ...Object.fromEntries(sentences.map((sentence, i) => [sentence, theirs[i]])),
    });
    assert.deepEqual(
      [await partners.translated("evidence", "zh"), await partners.translated("recovery", "es")],
      [null, null],
      "nobody has sent these",
    );
    PUBLISHED.set(address, file.replace("Una clase", "Lo cura todo"));
    await assert.rejects((await withGoals()).partners.translated("evidence", "es"), /not the ones the desk published/);
  } finally {
    PUBLISHED.delete(address);
    PUBLISHED.set(EPOCH, epoch);
  }
});

test("a hospital's figure stands next to England's, also when too few answered there", async () => {
  const { visit } = await withGoals(),
    everyone = ["everyone:knee-kneel", "everyone:knee-kneel:partly", "everyone:knee-kneel:rest"];
  assert.equal(await visit.showHospital("RRF:knee-kneel"), null, "no hospital was chosen");
  visit.setHospital("RRF");
  assert.equal(await visit.showHospital("RVR:knee-kneel"), null, "that is another one");
  assert.equal(await visit.showHospital("RRF:knee-fly"), null);
  const figure = await visit.showHospital("RRF:knee-kneel");
  assert.equal(figure.ok, true);
  assert.ok(figure.england.people > 0);
  assert.deepEqual(Object.keys(visit.numbers()).sort(), [
    "RRF:knee-kneel",
    "RRF:knee-kneel:high",
    "RRF:knee-kneel:low",
    "RRF:knee-kneel:usual",
    ...everyone,
  ]);

  visit.setHospital("NT423");
  assert.deepEqual(visit.figures, [], "the other hospital's figure is gone");
  const few = await visit.showHospital("NT423:knee-kneel");
  assert.equal(few.figure, null);
  assert.deepEqual(Object.keys(visit.numbers()), everyone);

  visit.setHospital("RTD");
  assert.equal((await visit.showHospital("RTD:knee-kneel")).ok, false);
  assert.deepEqual(visit.figures, [], "a desk that can't be read shows nothing");
  assert.throws(() => visit.setHospital("XXX"), /There is no desk for XXX/);
});

test("a hospital's figure says so when nobody can tell what would be usual there", async () => {
  const { visit, count } = await withGoals();
  const english = sentencesIn("en");
  const question = visit.questions.get("knee-kneel");
  visit.setHospital("RRF");
  assert.match(
    english.atHospital(question, await visit.showHospital("RRF:knee-kneel")),
    /\[RRF:knee-kneel:usual\] of 100 would be usual for people who started out alike/,
  );
  for (const reply of [
    { ok: false, reason: "changed" },
    { ok: false, reason: "late" },
    { ok: true, figure: null, notCompared: "No other hospital is like it." },
  ]) {
    count.usual = async () => reply;
    visit.setHospital(null);
    visit.setHospital("RRF");
    const figure = await visit.showHospital("RRF:knee-kneel");
    assert.equal(figure.usual, null, reply.reason);
    assert.ok(english.atHospital(question, figure).endsWith(english.noUsual), reply.reason);
    assert.ok(!Object.keys(visit.numbers()).some((ref) => /:(?:usual|low|high)$/.test(ref)));
  }
});

test("the whole visit survives a reload", async () => {
  const { visit } = await withGoals();
  tapAll(visit, dice(3));
  await visit.answer("knee-kneel");
  visit.choose("knee-kneel", 0);
  await visit.showCards(["E07", "H03"]);
  visit.setHospital("RRF");
  await visit.showHospital("RRF:knee-kneel");
  await visit.writeSheet({
    language: "en",
    questions: [{ source: "g1", ask: "Which kind of new knee makes kneeling more likely?" }],
  });
  visit.addToSheet("H03");
  visit.go("answer", "knee-kneel");
  const kept = JSON.parse(JSON.stringify(visit.snapshot()));

  const { visit: later } = await openVisit();
  await later.restore(kept);
  await later.answer("knee-kneel");
  for (const what of ["words", "goals", "scene", "question", "joint", "sheet"])
    assert.deepEqual(later[what], visit[what], what);
  assert.deepEqual(later.numbers(), visit.numbers());
  assert.deepEqual(
    later.cards.map(({ ref }) => ref),
    ["E07", "H03"],
  );
  assert.equal(later.hospital.code, "RRF");
  assert.deepEqual(JSON.parse(JSON.stringify(later.snapshot())), kept);
});

test("a snapshot from an older page brings nothing in that does not exist", async () => {
  const { visit } = await openVisit();
  await visit.restore({
    words: ["hello"],
    joint: "knee",
    goals: [
      { id: "g3", quote: "fly", question: "knee-fly", closest: [], state: "kept" },
      { id: "g4", quote: null, question: "knee-kneel", closest: [], state: "kept" },
    ],
    taps: [
      ["disability", "purple"],
      ["shoe", "1"],
      ["sex", "woman"],
    ],
    cards: ["E98"],
    hospital: "ZZZ",
    figures: ["ZZZ:knee-kneel"],
    scene: "moon",
    question: "knee-fly",
  });
  assert.deepEqual(
    visit.goals.map(({ id }) => id),
    ["g4"],
  );
  assert.deepEqual(
    [visit.tapped("disability"), visit.tapped("sex"), visit.hospital, visit.scene, visit.question],
    [undefined, "woman", null, "arrive", null],
  );
  assert.equal(visit.add("knee-pain").id, "g5", "new goals get new names");
});

// --- The sheet ------------------------------------------------------------------------------------

test("the sheet has at most three questions for each goal, best first, and the rest is on offer", async () => {
  const { visit } = await withGoals(
    "With my new knee I want to climb down the stairs, sleep at night and do my own shopping. I live alone.",
  );
  await visit.showCards(["E11", "E14", "E19", "H02", "H03", "H05", "H14"]);
  visit.setHospital("RRF");
  await visit.showHospital("RRF:knee-stairs");
  visit.draftSheet();
  const { questions, more, language, by } = visit.sheet;
  assert.deepEqual([language, by], ["en", "page"]);
  assert.ok(questions.length <= 9);
  for (const goal of visit.goals) {
    const kinds = questions.filter((question) => question.goal === goal.id).map(({ kind }) => kind);
    assert.ok(kinds.length <= 3, goal.quote);
    assert.equal(kinds[0], "goal");
    assert.equal(new Set(kinds).size, kinds.length, "one of each kind");
  }
  assert.ok(questions.every(({ ask }) => ask.length > 10));
  assert.ok(!more.some(({ id }) => questions.some((question) => question.id === id)));

  const [first] = more;
  if (first) {
    visit.addToSheet(first.id);
    assert.ok(visit.sheet.questions.some(({ id }) => id === first.id));
  }
  visit.takeOffSheet("g1");
  assert.ok(!visit.sheet.questions.some(({ id }) => id === "g1"));
  assert.ok(visit.sheet.more.some(({ id }) => id === "g1"));
  visit.draftSheet();
  assert.ok(!visit.sheet.questions.some(({ id }) => id === "g1"), "what they took off stays off");
});

test("of the advice that is for no goal, the question about what the visitor told comes first", async () => {
  const advice = JSON.parse(read("sites/recovery/cards.json"))
    .filter(({ goals }) => goals.length === 0)
    .map((card) => ({ ...card, desk: "recovery" }));
  const about = (title) => advice.find((card) => card.title.startsWith(title)).ref;
  const [alone, helping] = [about("If you live alone"), about("For the carer")];
  // Who asks for somebody else may help them. "I will be helping at home" is no question of those who are helped.
  const forOthers = [
    ["My mum lives alone and can't get her socks on. It's her hip.", alone],
    ["I look after my dad. He can't put his socks on. It's his hip.", helping],
    ["My wife can't kneel any more. I will be looking after her.", helping],
  ];
  const forMe = [
    ["I live on my own. I want to kneel again.", alone],
    ["I live alone, but my daughter will help me. I want to kneel again.", alone],
    ["My husband will help me. I want to kneel again.", null],
  ];
  for (const [words, first] of [...forOthers, ...forMe]) {
    const { visit } = await withGoals(words),
      isHelper = forOthers.some(([theirs]) => theirs === words);
    await learnEnglish(visit.finder); // it knows whose hip or knee it is
    for (const cards of [advice, advice.toReversed()]) {
      const asked = readyQuestions({ goals: visit.goals, cards, figures: [], finder: visit.finder, told: visit.text })
        .filter(({ kind }) => kind === "weeks")
        .map(({ source }) => source);
      if (first) assert.equal(asked[0], first, words);
      assert.deepEqual(
        asked.toSorted(),
        advice
          .map(({ ref }) => ref)
          .filter((ref) => isHelper || ref !== helping)
          .toSorted(),
        words,
      );
    }
  }
});

test("whoever tells of a partial new knee gets no question about a full one for the surgeon", async () => {
  const cards = JSON.parse(read("sites/evidence/cards.json")).map((card) => ({ ...card, desk: "evidence" }));
  const aboutKneeling = async (words) => {
    const { visit } = await withGoals(words);
    return readyQuestions({ goals: visit.goals, cards, figures: [], finder: visit.finder, told: visit.text })
      .filter(({ kind }) => kind === "evidence")
      .map(({ source }) => source);
  };
  assert.ok((await aboutKneeling("I'm having a new knee. I want to kneel in my garden again.")).includes("E02"));
  assert.ok(
    (await aboutKneeling("Is a half knee better? I want to kneel in my garden again.")).includes("E02"),
    "asking about one tells nothing",
  );
  for (const words of [
    "I'm having a partial knee replacement. I want to kneel in my garden again.",
    "They only replaced half my knee. I want to kneel again.",
  ]) {
    const asked = await aboutKneeling(words);
    assert.ok(asked.includes("E01") && !asked.includes("E02"), `${words}: ${asked}`);
  }
});

test("what an agent writes for the sheet is checked", async () => {
  const { visit } = await withGoals();
  const { accepted, refused } = await visit.writeSheet({
    language: "en",
    questions: [
      { source: "g1", ask: "Which kind of new knee makes kneeling more likely for me?" },
      { source: "g2", ask: "Is it true that 80% of people sleep better?" },
      { source: "g7", ask: "What about swimming?" },
      { source: "g1", ask: "A second one for the same goal?" },
      null,
    ],
  });
  assert.deepEqual(
    accepted.map(({ source, goal }) => [source, goal]),
    [["count:knee-kneel", "g1"]],
  );
  assert.deepEqual(
    refused.map(({ why }) => why.split(/[.:]/)[0]),
    [
      "Leave out numbers and shares",
      "The source is not on the page",
      "There is a question for this source already",
      "The source is not on the page",
    ],
  );
  assert.equal(visit.sheet.by, "agent");
  const own = visit.sheet.questions.find(({ id }) => id === "g2");
  assert.equal(own.ask, "What could make this more or less likely for me?", "the page's own question stands in");
  assert.deepEqual(
    (
      await visit.writeSheet({
        language: "en",
        questions: [{ source: "g1", ask: "I want to kneel in my garden again?" }],
      })
    ).accepted[0].ask,
    "What could make this more or less likely for me?",
    "the visitor's sentence is no question",
  );
});

test("a sheet in another language has the English next to it", async () => {
  const { visit } = await withGoals("Quiero volver a bajar las escaleras sin miedo. Me van a operar de la rodilla.");
  await visit.showCards(["E14"]);
  await visit.writeSheet({
    language: "es",
    questions: [{ source: "g1", ask: "¿Qué puede hacer más probable que baje bien las escaleras?" }],
  });
  const { language, questions, more } = visit.sheet;
  assert.equal(language, "es");
  assert.deepEqual(
    questions.map(({ ask, askEn }) => [ask, askEn]),
    [
      [
        "¿Qué puede hacer más probable que baje bien las escaleras?",
        "What could make this more or less likely for me?",
      ],
    ],
  );
  assert.ok(
    more.some(({ id }) => id === "E14"),
    "what is only there in English waits",
  );
});

// What Llama 3.2 3B wrote for a visitor in Spanish. Hardly any of it is a question.
const MOTHER =
  "Mi madre tiene 74 años. Quiere volver a ponerse los calcetines sola y hacer la compra. Le van a operar de la cadera.";
const LLAMA = [
  { source: "g1", ask: "Quizús para la cita" },
  { source: "g2", ask: "Mí madre tiene 74 | What could make this more or less likely for me?" },
  { source: "E11", ask: "Cómo pude hacer para que no me vaya a complicar la cirugía de la cadera" },
  { source: "E14", ask: "¿Quién buscará la causa si me sigue doliendo la cadera nueva?" },
];

test("what a small model garbles never gets on the sheet: a goal has a question of ours in ten languages", async () => {
  await learn("es");
  const { askGoal } = sentencesIn("es");
  const { visit } = await withGoals(MOTHER);
  await visit.showCards(["E11", "E14"]);
  for (const language of ["es", "en", "Spanish", undefined]) {
    await visit.writeSheet({ language, questions: LLAMA });
    const { questions, more, language: written } = visit.sheet;
    assert.equal(written, "es", `the model said ${language}`);
    const asks = Object.fromEntries(questions.map(({ id, ask }) => [id, ask]));
    assert.deepEqual(
      [asks.g1, asks.g2, asks.E14],
      [askGoal, askGoal, "¿Quién buscará la causa si me sigue doliendo la cadera nueva?"],
    );
    assert.ok(!asks.E11 && more.some(({ id }) => id === "E11"), "no question of ours, so it waits");
    assert.ok(questions.every(({ askEn }) => /\?$/.test(askEn)));
  }
  const { visit: later } = await openVisit();
  await later.restore(visit.snapshot());
  assert.deepEqual(later.sheet, visit.sheet, "the same after a reload");
});

test("the sheet is in the visitor's language, or in the one they asked for", async () => {
  const { visit } = await withGoals();
  await learn("es");
  assert.ok(
    (
      await visit.writeSheet({
        language: "es",
        questions: [{ source: "g1", ask: "What makes kneeling more likely for me?" }],
      })
    ).accepted.length,
  );
  assert.equal(visit.sheet.language, "en", "a small model copied the example");
  await visit.writeSheet({
    language: "es",
    questions: [{ source: "g1", ask: "¿Qué puede hacer más probable que me arrodille en el jardín?" }],
  });
  assert.equal(visit.sheet.language, "es", "for somebody who does not read English");
});

test("a sheet has nothing from another website that nobody has asked", async () => {
  const { visit } = await withGoals(),
    theirs = () => visit.sheet.questions.filter(({ kind }) => kind !== "goal").map(({ source }) => source);
  visit.draftSheet();
  assert.deepEqual([visit.cards, theirs()], [[], []]);
  await visit.showCards(["E07"]);
  visit.draftSheet();
  assert.deepEqual(theirs(), ["E07"], "and what was asked for is on it");
});

test("the question of the card that came for an answer is on the sheet, until the visitor takes it off", async () => {
  const { visit } = await withGoals("I live alone, and I want to kneel in my garden again."),
    isOn = (id) => visit.sheet.questions.some((question) => question.id === id);
  const [alone, stairs] = ["H03", "H05"];
  await visit.showCards([alone, stairs]);
  visit.draftSheet();
  assert.deepEqual([isOn(alone), isOn(stairs)], [true, false], "one piece of advice that is for no goal");

  visit.bringToSheet(stairs);
  visit.draftSheet();
  assert.deepEqual([isOn(alone), isOn(stairs)], [true, true]);

  visit.takeOffSheet(stairs);
  visit.bringToSheet(stairs); // as whenever they come to the sheet again
  visit.draftSheet();
  assert.equal(isOn(stairs), false);
});

test("every question of the catalogue can be asked, tapped and counted", async () => {
  for (const { id } of catalogue.questions) {
    const { visit } = await openVisit();
    visit.add(id);
    tapAll(visit, dice(id.length));
    const answer = await visit.answer(id);
    assert.ok(answer.everyone.people > 0, id);
    assert.match(visit.numbers()[`count:${id}`], /^(?:\d+|fewer than 1|more than 99)$/, id);
  }
});
