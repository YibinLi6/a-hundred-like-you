// Somebody asks a hospital's desk about some of its people: women, people with a disability, people
// over 80. Its figure is for everybody and must never look like the answer. These tests are about what
// code decides and says then. How it looks, and what is sent, is tested in the browser.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { aboutSome, WHY } = await load("sites/desk/js/about-some.js");
const { sayTogether } = await load("sites/desk/js/together.js");

const question = (id) => catalogue.questions.find((one) => one.id === id);
/** What a desk knows: a large one has a figure for every question, a small one has none. */
const desk = ({ figures = true } = {}) => ({
  words: new Words(catalogue),
  catalogue,
  name: "Wrightington, Wigan and Leigh Teaching Hospitals NHS Foundation Trust",
  figures: figures ? Object.fromEntries(catalogue.questions.map(({ id }) => [id, { of100: 50, people: 500 }])) : {},
});
/** What the desk makes of a text, once it has the words of its language, as on the page. */
async function planOf(text, options) {
  const here = desk(options);
  await here.words.learn(text);
  return aboutSome(here, text);
}

const HERE = "This figure is for everybody operated on here.";
const NO_AGES = "No desk counts by age. Below its figure, A Hundred Like You shows what it was at four ages.";
const NOT_ASKED = "The forms don't ask about that, so no desk can count it.";

test("the sentence before the question is true at every hospital", () => {
  assert.equal(
    WHY,
    "At most hospitals too few people are like that to say it without giving somebody away, so no desk does. All of them together can.",
  );
});

test("a question about some of the people is worded for all desks together", async () => {
  const kneel = "could kneel down and get up again, about six months after a new knee?";
  for (const [typed, asked] of Object.entries({
    "How many women with a disability could kneel?": `How many women with a disability ${kneel}`,
    "how many disabled men can kneel": `How many men with a disability ${kneel}`,
    "Can my wife kneel again after a new knee?": `How many women ${kneel}`,
    "Do women kneel better than men?": `How many women ${kneel}`,
    "How many people who could not kneel before could kneel after?":
      "How many people who could not kneel down and get up again before the operation could do it, about six months after a new knee?",
    "I can't kneel at all now. How many could kneel afterwards?":
      "How many people who could not kneel down and get up again before the operation could do it, about six months after a new knee?",
    "How many people with a disability could put on their own socks?":
      "How many people with a disability could put on their own socks, stockings or tights, about six months after a new hip?",
    "How many people with anxiety could sleep without pain after a new hip?":
      "How many people who felt anxious or low before the operation had no hip pain in bed at night, or only on one or two nights in four weeks, about six months after a new hip?",
    "How many diabetics could climb the stairs after a new hip?":
      "How many people with one other health condition could climb a flight of stairs, about six months after a new hip?",
    "Wie viele Frauen mit Behinderung konnten knien?": `How many women with a disability ${kneel}`,
    "¿Cuántas mujeres con discapacidad podían arrodillarse?": `How many women with a disability ${kneel}`,
    "Combien de femmes handicapées pouvaient s'agenouiller ?": `How many women with a disability ${kneel}`,
    "有多少残疾女性能跪下？": `How many women with a disability ${kneel}`,
  })) {
    const plan = await planOf(typed);
    assert.equal(plan?.ask?.text, asked, typed);
    assert.equal(plan.shown[0], plan.ask.question.id, typed);
    assert.equal(plan.say, "", typed);
  }
});

test("nothing that somebody wrote about themselves or others goes into it", async () => {
  const typed = "My mother Mary is 82, disabled and can't kneel. Will she be able to?";
  const { ask, left } = await planOf(typed);
  assert.equal(
    ask.text,
    "How many women with a disability who could not kneel down and get up again before the operation could do it, about six months after a new knee?",
  );
  assert.deepEqual(left, [NO_AGES]);
});

test("where nobody can count it, the desk says so and asks nobody", async () => {
  for (const [typed, said] of Object.entries({
    "I'm 74. Will I be able to kneel?": `${HERE} ${NO_AGES}`,
    "How many people over 80 could do their own shopping?": `${HERE} ${NO_AGES}`,
    "80岁以上的人能爬楼梯吗？": `${HERE} ${NO_AGES}`,
    "How many overweight people could walk?": `${HERE} ${NOT_ASKED}`,
    "How many smokers had trouble with the wound?": `${HERE} ${NOT_ASKED}`,
    "Could men do their shopping after a new hip?": `${HERE} For this, no desk counts being a woman or a man. These said more about how it went: how it was before, a disability and other illnesses.`,
    "How did people like me get on with stairs?": `${HERE} To see it for people like you, tap what you can do now on A Hundred Like You. What you tap never leaves your browser.`,
  })) {
    const plan = await planOf(typed);
    assert.equal(plan?.say, said, typed);
    assert.equal(plan.ask, null, typed);
  }
  const { say } = await planOf("I'm 74. Will I be able to kneel?", { figures: false });
  assert.ok(
    say.startsWith("This figure is for everybody across England. "),
    "the page of a small hospital shows England's figures",
  );
});

test("which illness somebody has is not counted, and the answer says so", async () => {
  const { ask, left } = await planOf("How many diabetics could climb the stairs after a new hip?");
  assert.deepEqual(ask.facts, { conditions: "1" });
  assert.deepEqual(left, ["The desks count how many other illnesses people have, not which."]);
});

test("how it went overall for some of the people leads to things that can be asked", async () => {
  for (const typed of [
    "How did it go for women?",
    "Did women do better than men?",
    "¿Cómo les fue a las mujeres?",
    "How did disabled people get on after a new hip?",
  ]) {
    const { ask, say, ways } = await planOf(typed);
    assert.equal(ask, null, typed);
    assert.equal(
      say,
      "This is how it went overall, for everybody operated on here. About people like that, ask one thing at a time.",
      typed,
    );
    assert.ok(ways.length > 0 && ways.length <= 3, typed);
  }
});

test("whatever the desk offers to ask can be asked", async () => {
  for (const typed of [
    "How many women with a disability could kneel?",
    "How many diabetics could climb the stairs?",
    "How did it go for women?",
    "How did disabled people do?",
  ]) {
    const { ways, more } = await planOf(typed);
    for (const { label, text } of [...ways, ...more]) {
      const next = await planOf(text);
      assert.equal(next?.ask?.text, text, `${typed} > ${label}`);
      assert.ok(Object.keys(next.ask.facts).length > 0, text);
    }
  }
});

test("there is something new to ask until everything has been asked", async () => {
  const labels = async (typed) => {
    const { ways, more } = await planOf(typed);
    return [ways, more].map((all) => all.map(({ label }) => label));
  };
  assert.deepEqual(await labels("How many women could kneel?"), [
    ["The same for men"],
    ["How many women with a disability could kneel down and get up again?"],
  ]);
  const [ways, more] = await labels("How many women with a disability could kneel?");
  assert.deepEqual(ways, ["The same for men"]);
  assert.equal(
    more[0],
    "How many people with a disability had no knee pain in bed at night, or only on one or two nights in four weeks?",
  );
  assert.ok(
    more.includes("How many people with a disability could walk down a flight of stairs?") &&
      !more.some((label) => /kneel/.test(label)),
    more.join("\n"),
  );
  // How somebody could kneel before says nothing about the people who ask about the stairs.
  assert.deepEqual(await labels("I can't kneel at all now. How many could kneel afterwards?"), [[], []]);
  // Somebody who goes on and on comes to an end, and is never sent round in a circle.
  const told = new Set();
  for (let typed = "How many women could kneel?"; typed;) {
    const { ask, ways: next, more: rest } = await planOf(typed);
    assert.ok(!told.has(ask.text), `asked twice: ${ask.text}`);
    told.add(ask.text);
    typed = [...next, ...rest].find(({ text }) => !told.has(text))?.text;
  }
  assert.ok(told.size > 10, [...told].join("\n"));
});

test("a question about everybody or about something else is none of these", async () => {
  for (const typed of [
    "How many could kneel?",
    "How did kneeling go?",
    "How did it go for people with a new hip?",
    "Who runs this desk?",
    "How old are the people?",
    "How many disabled women could dance again?",
    "",
  ]) {
    assert.equal(await planOf(typed), null, typed);
  }
});

/** Women with a disability, as all desks answered on 23 December 2026. */
const ANSWER = {
  question: question("knee-kneel"),
  group: { disability: "yes", sex: "woman" },
  of100: 17,
  others: [36, 47],
  people: 15039,
  range: [16, 18],
  everyone: 30,
  next: [{ group: { now: "0", disability: "yes", sex: "woman" }, of100: 12 }],
  desks: 256,
  missing: 0,
  isWider: false,
};

test("the answer says how many could, what became of the others, and who counted it for whom", () => {
  const { caption, whom, others, counted, everyone, wider, missing, next } = sayTogether(ANSWER);
  assert.equal(
    caption,
    "All 256 desks together: 17 of 100 women with a disability could kneel down and get up again with little or no difficulty. 36 more could, but with more difficulty; 47 could not. They counted it because this desk asked, for about six months after a new knee.",
  );
  assert.equal(whom, "Women with a disability");
  assert.deepEqual(others, ["36 more could, but with more difficulty.", "47 could not."]);
  assert.equal(
    counted,
    "All 256 desks counted this together from 15,039 people, because this one asked. Counted in another year, the figure would most likely be between 16 and 18.",
  );
  assert.equal(everyone, "Of everyone who had a new knee, it was 30 of 100.");
  assert.deepEqual(next, [
    "For women with a disability who could not kneel down and get up again before the operation, it was 12 of 100.",
  ]);
  assert.deepEqual([wider, missing], ["", ""]);
});

test("a group that is wider than asked, a region that is left out and a figure under 1 are said", () => {
  const said = sayTogether({ ...ANSWER, desks: 228, missing: 1, isWider: true, of100: 0, others: [53, 47] });
  assert.match(said.caption, /^228 desks together: fewer than 1 of 100 women with a disability could kneel/);
  assert.equal(said.missing, "One region is left out.");
  assert.equal(
    said.wider,
    "Even in all of England too few people were like that in everything, so this is a wider group.",
  );
  assert.equal(sayTogether({ ...ANSWER, missing: 2 }).missing, "2 regions are left out.");
});

test("for every question the answer is made of whole sentences", () => {
  for (const one of catalogue.questions) {
    const parts = one.others.map(() => 10),
      { caption } = sayTogether({
        ...ANSWER,
        question: one,
        group: {},
        next: [],
        of100: 100 - 10 * parts.length,
        others: parts,
      });
    const sentences = caption.split(/(?<=[.!?]) /);
    assert.equal(sentences.length, 3, caption);
    for (const sentence of sentences) assert.match(sentence, /^[A-Z0-9][^{}]*[^ .]\.$/, caption);
    assert.doesNotMatch(caption, /undefined|null|NaN| {2}/, caption);
  }
});
