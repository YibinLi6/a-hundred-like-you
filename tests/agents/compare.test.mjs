// "Why is mine so much lower?", from the message to the answer: whole turns of the guide with a stand-in for the AI,
// and without one. The visitor reads their own figures, and an AI never does.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "./helpers/source.mjs";
import { close, model, openPage } from "./helpers/web.mjs";
import { tapAll } from "../visit/helpers/world.mjs";

const { OTHER_PEOPLE } = await load("sites/main/js/action-list.js");
const { visitActions } = await load("sites/main/js/actions.js");
after(close);

const HERS = { "now:knee-kneel": "0", disability: "yes", sex: "woman" },
  HIS = { "now:knee-kneel": "3", disability: "no", sex: "man" };

/** A visit with the figure for kneeling on the page, for somebody who told `taps` about themselves. */
async function withFigure(taps = HERS, options = {}) {
  const page = await openPage(options),
    { visit } = page;
  visit.say("I want to kneel in my garden again after my new knee.");
  visit.matchWords();
  visit.add("knee-kneel");
  for (const { name } of visit.toAsk()) visit.tap(name, taps[name]);
  await visitActions(visit)
    .find(({ name }) => name === "show_answer")
    .execute({ question: "knee-kneel" });
  return page;
}
/** What the visitor reads, with each figure in its place, ~~ ~~ around what is crossed out and [ ] where a figure is missing. */
const read = ({ parts }) =>
  parts
    .map(({ type, text, value, ref }) => (type === "struck" ? `~~${text}~~` : (value ?? text ?? `[${ref}]`)))
    .join("");
const ofTheAi = (words) => JSON.stringify(model.askedAbout(words));

const WHY = "Why is mine so much lower than everyone's?";

test("why theirs is lower: they read the figures of what they have in common, at once and without an AI", async () => {
  const { said, visit } = await withFigure(),
    before = model.askedAbout(WHY).length;
  const turn = await said(WHY),
    text = read(turn);
  assert.match(
    text,
    /^(?:Of 100 people (?:who could not kneel down and get up again before the operation|with a disability)|Of 100 women|For people like you it was much the same|\d+ of 100 people like you could .* Chance alone could make that difference)/,
  );
  assert.match(text, /\d/);
  assert.doesNotMatch(text, /~~|\[|do not know|don't know/);
  assert.equal(model.askedAbout(WHY).length, before, "no request to a model");
  assert.deepEqual(visit.comparison.open, { question: "knee-kneel", by: "why" });
});

test("whoever asks whether they are too old hears that each age can be counted, unless a region is missing", async () => {
  const { said, visit } = await withFigure(),
    hears = async () => read(await said("Am I too old for it?"));
  assert.match(
    await hears(),
    /Most people who had a new knee were between 60 and 79, and this page can count the figure for each age\.$/,
  );
  visit.leftOutOf = () => ["London"];
  assert.match(await hears(), /Most people who had a new knee were between 60 and 79\.$/);
});

test("what the AI reads later about it is the same for two people who answered differently", async () => {
  const later = [];
  for (const [taps, words] of [
    [HERS, "Thanks. And something else, please."],
    [HIS, "Thanks. And something else, please."],
  ]) {
    const { said } = await withFigure(taps),
      before = model.askedAbout(words).length;
    const answers = [
      read(await said(WHY)),
      read(await said("Is it different for men?")),
      read(await said("And at 82?")),
    ];
    model.when(words, () => ({ text: "Of course. What is it?" }));
    await said(words);
    later.push({ answers, asked: JSON.stringify(model.askedAbout(words).slice(before)) });
  }
  const [hers, his] = later;
  assert.notDeepEqual(hers.answers, his.answers, "the page tells each of them their own");
  assert.equal(hers.asked, his.asked);
  assert.match(hers.asked, /I have counted it again for everyone who has just one thing in common with you/);
  assert.doesNotMatch(hers.asked, /before the operation, \[?\w/, "nor what differs most for them");
});

test("a message that is read again later still says the same", async () => {
  const page = await withFigure(),
    first = read(await page.said(WHY)),
    men = read(await page.said("Is it different for men?"));
  const { transcript } = page.agents,
    told = transcript.map((entry) => (entry.parts ? read(entry) : (entry.text ?? ""))).join("\n");
  assert.ok(told.includes(first), told);
  assert.ok(told.includes(men), told);
});

test("an AI that calls the tool by itself hears a sentence without a figure, and one with nonsense compares nothing", async () => {
  const nonsense = "the phases of the moon";
  for (const [i, by] of [...Object.keys(OTHER_PEOPLE), nonsense].entries()) {
    const words = `Hm, and what else have you got there, my dear number ${"x".repeat(i + 1)}?`,
      { said, visit } = await withFigure();
    model.when(words, ({ last, tools }) =>
      last.role !== "tool" && tools.includes("website_compare")
        ? { tool: "website_compare", input: { by, question: "knee-kneel" } }
        : { text: "That is all." },
    );
    const text = read(await said(words));
    assert.ok(text && !/~~|\[/.test(text), `${by}: ${text}`);
    assert.equal(Boolean(visit.comparison?.open), by !== nonsense, by);
    assert.doesNotMatch(ofTheAi(words), /of 100 (?:men|women), \d|\d of 100 (?:men|women)/i, by);
  }
});

for (const [name, options] of [
  ["without an AI", { none: true }],
  ["with one", {}],
]) {
  test(`${name}, plain words are answered by code: women and men, an age, a stick, lost hope`, async () => {
    const { said } = await withFigure(HERS, options);
    for (const [words, starts, ends] of [
      ["Only 12? Why so few?", /more could, but with more difficulty\./, /\.$/],
      [
        "Is it because I'm a woman?",
        /^(?:Among people otherwise like you, \d+ of 100 women could kneel .*, and \d+ of 100 men|Among everyone counted here, \d+ of 100 women could kneel .*, and \d+ of 100 men)\./,
        /(?:Nobody can say what caused the difference|That is hardly a difference)\.$/,
      ],
      [
        "Would it be better if I lost the stick?",
        /^Nobody here was asked whether they use a stick, but they were asked whether they have a disability\. Among (?:people otherwise like you|everyone counted here), \d+ of 100 people without a disability/,
        /not what would change for you\.$/,
      ],
      [
        "I'm 82, does that matter?",
        /^Of (?:100 people like you aged 80 or over, \d+|all people aged 80 or over, \d+ of 100) could kneel/,
        /\.$/,
      ],
      [
        "So it's hopeless for me?",
        /^\d+ of 100 people like you could kneel .* more could, but with more difficulty\./,
        /That is how it went for others, not what will happen to you\.$/,
      ],
    ]) {
      const text = read(await said(words)).replace(/^Our free AI .*?\. (?=\S)/, "");
      assert.match(text, starts, words);
      assert.match(text, ends, words);
      assert.doesNotMatch(text, /~~|\[|hopeless/, words);
    }
  });
}

test("a question about what nobody was asked, or about women over 80, is answered at once and brings no new goal", async () => {
  for (const [ask, answer] of [
    [
      "Would it be better if I lost weight?",
      /^The records behind these figures say nothing about people's weight\. Your surgeon or your GP is the one to ask\. For this question this page counts by how it was before the operation, having a disability or not, being a woman or a man and their age\.$/,
    ],
    [
      "Does my job matter?",
      /^The records behind these figures say nothing about the work people do or the money they have\. For this question this page counts by how it was before the operation, /,
    ],
    ["Would it be better if I lost the stick?", /Nobody here was asked whether they use a stick/],
    [
      "What about women over 80?",
      /^Of 100 women aged 80 or over, .+ Of everyone, it was \d+\.(?: That is hardly a difference\.| Chance alone could make that difference\.)?$/,
    ],
    ["Is it hopeless?", /That is how it went for others, not what will happen to you\.$/],
  ])
    for (const options of [{}, { none: true }]) {
      const { said, visit } = await withFigure(HERS, options),
        goals = visit.goals.map(({ question }) => question),
        before = model.askedAbout(ask).length;
      const text = read(await said(ask));
      assert.match(text, answer, JSON.stringify(options));
      assert.doesNotMatch(text, /~~|\[/);
      assert.deepEqual(
        visit.goals.map(({ question }) => question),
        goals,
        ask,
      );
      assert.equal(visit.scene, "answer");
      assert.equal(model.askedAbout(ask).length, before, "no request to a model");
    }
});

test("one that names another goal and a group turns the page to that goal and says what it can't be compared by", async () => {
  const { said, visit } = await withFigure(),
    text = read(await said("What about sleep for men?"));
  assert.match(
    text,
    /^I can't compare this by being a woman or a man, only by how it was before the operation, having a disability or not and their age\. .*\d+ of 100/,
  );
  assert.doesNotMatch(text, /~~|\[/);
  assert.equal(visit.question, "knee-night");
});

test("whoever asks whether others do better hears about the figure on the page, and not about who felt better", async () => {
  for (const options of [{}, { none: true }]) {
    const { said, visit } = await withFigure(HERS, options),
      goals = visit.goals.length;
    for (const [ask, by] of [
      ["Do blokes get on better with it than we do?", "sex"],
      ["Is it worse for older people?", "age"],
      ["Do people without a disability do better?", "disability"],
    ]) {
      const text = read(await said(ask));
      assert.match(text, /could kneel down and get up again/, ask);
      assert.deepEqual(
        [visit.question, visit.goals.length, visit.comparison.open.question, visit.comparison.open.by],
        ["knee-kneel", goals, "knee-kneel", by],
        ask,
      );
    }
  }
  // In a language in which only an AI understands the question, its tool does the same.
  const { said, visit } = await withFigure(),
    ask = "Und wie ist das bei Männern, geht es denen nach der Operation besser?";
  model.when(ask, ({ last, tools }) =>
    last.role !== "tool" && tools.includes("website_compare")
      ? { tool: "website_compare", input: { by: "women and men", question: "knee-kneel" } }
      : { text: "Das ist alles." },
  );
  assert.match(
    read(await said(ask)),
    /^Bei allen zusammen: \d+ von 100 Frauen konnten sich .* hinknien .* unter 100 Männern waren es \d+\.(?: Das ist kaum ein Unterschied\.)?$/,
  );
  assert.deepEqual([visit.question, visit.comparison.open.by], ["knee-kneel", "sex"]);
});

test("in a language without a file, the visitor hears that the figures are everyone's", async () => {
  const { said } = await withFigure();
  for (const [ask, by, english, theirs] of [
    [
      "А якою вона була в моєму віці, скажіть будь ласка?",
      "age",
      /^Among everyone counted here, \S+ of 100 people aged 60 to 69 could kneel /,
      (marks) =>
        `Серед усіх людей ${marks[0]} зі 100 людей віком від 60 до 69 років могли стати на коліна і знову підвестися без зусиль або з малими зусиллями, а від 70 до 79 років ${marks[1]} зі 100.`,
    ],
    [
      "А як це було у чоловіків, скажіть будь ласка?",
      "women and men",
      /^Among everyone counted here, \S+ of 100 women could kneel /,
      (marks) =>
        `Серед усіх людей ${marks[0]} зі 100 жінок могли стати на коліна і знову підвестися без зусиль або з малими зусиллями, і ${marks[1]} зі 100 чоловіків.`,
    ],
  ]) {
    model.when(ask, ({ last, tools }) =>
      last.role !== "tool" && tools.includes("website_compare")
        ? { tool: "website_compare", input: { by, question: "knee-kneel" } }
        : { text: "Це все." },
    );
    let asked = "";
    model.when("Translate this into Ukrainian", ({ last }) => {
      asked = last.content.split("\n\n").at(-1);
      return { text: theirs(asked.match(/\[[^\]]+\]/g)) };
    });
    const text = read(await said(ask));
    assert.match(asked, english);
    assert.match(text, /^Серед усіх людей /);
  }
});

test("while the page shows everyone because it hasn't asked yet, no figure is told as one of people like the visitor", async () => {
  const { said, visit } = await withFigure(),
    words = "Thanks. And something else, please.";
  await said("My mum is 82. Can she still climb stairs after it?"); // they have said something about themselves, but for kneeling
  assert.deepEqual([visit.question, visit.shown("knee-stairs").group], ["knee-stairs", "everyone"]);
  model.when(words, () => ({ text: "[count:knee-stairs] of 100 people like you could walk down a flight of stairs." }));
  const everyone = Math.round(visit.shown("knee-stairs").answer.everyone.share * 100);
  for (const asked of [words, "Is it hopeless?"])
    assert.match(
      read(await said(asked)),
      new RegExp(`^${everyone} of 100 people could walk down a flight of stairs `),
      asked,
    );
});

test("a part of the page keeps its whole name, also for whoever asks with nearly the same words", async () => {
  for (const [asked, name] of [
    ["How sure is that number? What is the confidence interval?", /under "How sure is this\?" on this page\.$/],
    ["¿Es fiable esa cifra? ¿Cuál es el intervalo de confianza?", /"¿Es fiable esta cifra\?" de esta página\.$/],
    ["这个数字可靠吗？置信区间是多少？", /“这个数字有多可靠”。$/],
  ]) {
    const { said } = await withFigure();
    assert.match(read(await said(asked)), name);
  }
});

test("before a figure is on the page, such words bring no comparison", async () => {
  const { said, visit } = await openPage({ none: true });
  await said("Why is it so much lower for me?");
  assert.equal(visit.comparison?.open ?? null, null);
  tapAll(visit);
});
