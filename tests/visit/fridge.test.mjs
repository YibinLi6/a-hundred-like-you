// The page for the fridge without a screen: the words that go out, what may be sown, which line stands in which
// month, and what somebody can write to get the page.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inEnglish, speak } from "../../shared/ui/translate.js";
import { catalogue, read } from "../agents/helpers/source.mjs";
import { load, openVisit } from "./helpers/world.mjs";

const { fridgeAnswer, opensFridge } = await load("sites/main/js/fridge-asks.js");
const { isForNow, knownOf, requestFor, ROWS, rowsOf, sayPlants, sowingAfter } =
  await load("sites/main/js/fridge-plan.js");
const { KINDS, learnLife } = await load("sites/main/js/life.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { plantsIn, readList } = await load("sites/main/js/sow-clock.js");
const { AT_ONE_TIME, fittingLines, MOST } = await load("shared/agents/plan.js");
const { Words } = await load("shared/agents/words.js");

const RECORDED = JSON.parse(read("tests/agents/fixtures/sow-clock-catalogue.json"));
const linesOf = (desk) =>
  JSON.parse(read(`sites/${desk}/plan.json`)).lines.map((line) => ({
    ...line,
    who: desk,
    id: `${line.ref} ${line.when} ${line.do.en}`,
  }));
const all = [...linesOf("recovery"), ...linesOf("evidence")];
const GARDEN = { id: "garden", who: "garden", text: "After the last frost, sow beans." },
  COUNT = { id: "count", who: "hospitals", text: "12 of 100" };

async function fitting(request) {
  const words = new Words(catalogue);
  await words.learn(request);
  return fittingLines(all, words, request);
}

test("the request is a sentence about somebody, and nothing in it is in the visitor's own words", () => {
  const request = requestFor({ joint: "knee", life: ["alone", "upstairs"], goals: ["knee-kneel", "knee-night"] });
  assert.equal(
    inEnglish(request),
    "What should somebody do before and after a new knee, month by month? They live alone and have to use stairs. They want to kneel and to sleep at night.",
  );
  assert.equal(
    inEnglish(requestFor({ joint: "hip" })),
    "What should somebody do before and after a new hip, month by month?",
  );
  assert.equal(
    inEnglish(requestFor({ joint: "knee", life: ["upstairs"], goals: ["knee-stairs"] })),
    "What should somebody do before and after a new knee, month by month? They want to use the stairs.",
    "nobody needs the stairs twice",
  );
});

test("whoever has no stairs at home gets no line on them, unless they tell of some or want to climb them", async () => {
  const [NONE, COUNTED, ABOUT_MUM] = [
    { question: "stairs", state: "no" },
    { question: "knee-stairs", quote: null, by: "agent" },
    "My mum is 82. Can she still climb stairs after it?",
  ];
  for (const [told, { asks, goal }, out] of [
    // They ask about stairs. Then the page shows a number, and has the goal for it. Nobody knows yet whether they have any.
    [ABOUT_MUM, {}, "They live alone and have to use stairs. They want to kneel."],
    [ABOUT_MUM, { goal: COUNTED }, "They live alone. They want to kneel and to use the stairs."],
    [
      ABOUT_MUM,
      { goal: COUNTED, asks: { question: "job", state: "no" } },
      "They live alone. They want to kneel and to use the stairs.",
    ],
    // There are none: they have answered the desk so, or written it.
    [ABOUT_MUM, { asks: NONE }, "They live alone. They want to kneel."],
    [ABOUT_MUM, { asks: NONE, goal: COUNTED }, "They live alone. They want to kneel."],
    [`There are no stairs at home. ${ABOUT_MUM}`, { goal: COUNTED }, "They live alone. They want to kneel."],
    // But these are theirs, whatever they have answered.
    ["My bed is upstairs.", { asks: NONE }, "They live alone and have to use stairs. They want to kneel."],
    [
      "The stairs are hard for me.",
      { asks: NONE, goal: { ...COUNTED, quote: "The stairs are hard for me" } },
      "They live alone. They want to kneel and to use the stairs.",
    ],
    ["", { asks: NONE, goal: { ...COUNTED, by: "tap" } }, "They live alone. They want to kneel and to use the stairs."],
  ]) {
    const { visit } = await openVisit({ words: [`I live alone. My knee hurts. ${told}`] });
    await learnLife(visit.finder, visit.text);
    const request = inEnglish(
      requestFor({
        joint: "knee",
        ...knownOf(visit, [{ question: "knee-kneel", quote: null, by: "tap" }, ...(goal ? [goal] : [])], asks),
      }),
    );
    assert.equal(request, `What should somebody do before and after a new knee, month by month? ${out}`, told);
    const lines = rowsOf({ month: 1, lines: await fitting(request), count: COUNT }).flatMap((row) => row.lines);
    // Without the line on stairs there is one fewer: the time before the operation is full, so nothing moves up.
    const stairs = /stairs/.test(out);
    assert.deepEqual([lines.length, lines.some(({ ref }) => ref === "H08")], [stairs ? MOST : MOST - 1, stairs], told);
  }
});

test("a yes to what our recovery desk asked back counts like something they wrote", async () => {
  const words =
    "I live alone. I want to kneel in my garden again and sleep through the night. Is a new knee right for me?";
  const { visit } = await openVisit({ words: [words] });
  await learnLife(visit.finder, visit.text);
  const ask = (asks) =>
    inEnglish(requestFor({ joint: "knee", ...knownOf(visit, [{ question: "knee-kneel", by: "tap" }], asks) }));
  const start = "What should somebody do before and after a new knee, month by month? They live alone";
  for (const [question, out, ref] of [
    ["stairs", " and have to use stairs", "H08"],
    ["job", " and have to go back to work", "H20"],
    ["driving", " and have to drive", "H19"],
    ["home", " and have help at home", "H05"],
  ]) {
    const request = ask({ question, state: "yes" });
    assert.equal(request, `${start}${out}. They want to kneel.`);
    assert.ok(
      (await fitting(request)).some((line) => line.ref === ref),
      `${question}: the desk has a line for it`,
    );
    for (const state of ["open", "asked", "sent", "no", "kept"])
      assert.equal(ask({ question, state }), `${start}. They want to kneel.`, `${question}, ${state}`);
  }
  assert.ok(
    (await fitting(ask({ question: "stairs", state: "yes" }))).some(
      ({ do: { en } }) => en === "Stairs: good leg up first, new knee down first.",
    ),
  );
});

test("a desk understands everything that can stand in a request", async () => {
  // About a chair the cards have a line for hips alone. What they say for everybody is also for whoever wants something else.
  const nothing = new Set(["knee-stand"]),
    base = {
      knee: await fitting("What should somebody do before and after a new knee?"),
      hip: await fitting("What should somebody do before and after a new hip?"),
    };
  const own = async (request, joint) =>
    (await fitting(inEnglish(request))).filter((line) => !base[joint].includes(line)).length;
  for (const { id, joint } of catalogue.questions) {
    const words = inEnglish(requestFor({ joint, goals: [id] }));
    if (words.includes("They want"))
      assert.equal((await own(requestFor({ joint, goals: [id] }), joint)) > 0, !nothing.has(id), words);
  }
  for (const kind of KINDS) {
    const words = inEnglish(requestFor({ joint: "knee", life: [kind] }));
    if (words.includes("They")) assert.ok((await own(requestFor({ joint: "knee", life: [kind] }), "knee")) > 0, words);
  }
});

test("of Sow Clock's list three plants stand on the page, for the month in which they may kneel again", () => {
  const plants = readList(RECORDED),
    said = (month) => inEnglish(sayPlants(plants, month).text);
  assert.equal(said(2), "After the last frost, sow beans, sunflowers and basil.");
  assert.equal(said(3), "Before the last frost, sow peas, carrots and lettuce.", "in the next April");
  assert.equal(said(1), "Before the last frost, sow peas, carrots and lettuce.");
  assert.equal(said(9), "Before the last frost, sow peas, carrots and lettuce.", "in the next April");
  assert.equal(said(undefined), "In May, sow beans, sunflowers and basil.");
  assert.equal(
    sayPlants(
      plants.filter(({ weeks }) => weeks[0] > 0),
      1,
    ),
    null,
    "nothing to sow is no line",
  );
  assert.equal(sayPlants([], 3), null);
});

test("they sow in the first April or May in which they may kneel again", () => {
  const monthOf = (month) => ((month - 1 + sowingAfter(month)) % 12) + 1;
  assert.deepEqual(
    [...Array(12).keys()].map((i) => sowingAfter(i + 1)),
    [3, 3, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4],
  );
  for (let month = 1; month <= 12; month += 1)
    assert.ok([4, 5, 6].includes(monthOf(month)), `operation in month ${month}`);
});

test("after an operation in September the sowing stands in April, in a row of its own behind March", async () => {
  const rows = rowsOf({
    month: 9,
    lines: await fitting("What should somebody do after a new knee? They want to kneel."),
    garden: GARDEN,
    count: COUNT,
  });
  assert.deepEqual(
    rows.map(({ when, month }) => [when, month]),
    [
      ["before", 8],
      ["first 2 weeks", 9],
      ["weeks 2 to 6", 10],
      ["weeks 6 to 12", 11],
      ["3 months", 12],
      ["6 months", 3],
      ["sowing", 4],
    ],
  );
  assert.deepEqual(
    rows.at(-1).lines.map(({ id }) => id),
    ["garden"],
  );
  assert.deepEqual(
    rows.at(-2).lines.map(({ id }) => id),
    ["count"],
  );
});

/** What the line of their list says, and behind a stroke what ours right below it does. */
const saidOf = ({ text, ours }) => [text, ours].filter(Boolean).map(inEnglish).join(" | ");

test("with sunflowers asked, an operation in February has them in May beside the kneeling", async () => {
  const lines = await fitting("What should somebody do after a new knee? They want to kneel."),
    plants = readList(RECORDED),
    asked = plantsIn(["sunflowers"]);
  const rows = (month) => {
    const said = sayPlants(plants, month, asked),
      garden = { ...GARDEN, text: inEnglish(said.text), after: said.after, ours: said.ours && { id: "ours" } };
    return rowsOf({ month, lines, garden, count: COUNT }).map((row) => [
      row.month,
      row.lines
        .filter(({ id, ref }) => ["garden", "ours"].includes(id) || ref === "H21")
        .map(({ id, ref }) => ref ?? id),
    ]);
  };
  const filled = (month) => rows(month).filter(([, ids]) => ids.length > 0);
  assert.deepEqual(filled(2), [[5, ["H21", "garden", "ours"]]]);
  assert.equal(
    saidOf(sayPlants(plants, 2, asked)),
    "Within 2 weeks after the last frost, sow sunflowers. | Have somebody there who can do it if you can't kneel yet.",
    "three months after it they can try, and not everybody can",
  );
  assert.deepEqual(
    filled(3),
    [
      [5, ["garden", "ours"]],
      [6, ["H21"]],
    ],
    "what this page says to it is a line of its own",
  );
  assert.equal(
    saidOf(sayPlants(plants, 3, asked)),
    "Within 2 weeks after the last frost, sow sunflowers. | It's too early for you to kneel, so let somebody else do it.",
  );
  assert.deepEqual(filled(5), [
    [5, ["garden", "ours"]],
    [8, ["H21"]],
  ]);
  assert.deepEqual(
    filled(6),
    [
      [9, ["H21"]],
      [5, ["garden", "ours"]],
    ],
    "eleven months later, in a row of its own",
  );
  assert.equal(
    saidOf(sayPlants(plants, null, asked)),
    "In May, within 2 weeks after the last frost, sow sunflowers. | In the first 3 months after the operation, let somebody else do it.",
  );
  assert.equal(
    saidOf(sayPlants(plants, 2, plantsIn(["peas"]))),
    "Before the last frost, sow peas. | It's too early for you to kneel, so let somebody else do it.",
  );
});

test("after an operation in March and with no plant named they kneel in June and sow in April, in a row of its own", async () => {
  const lines = await fitting("What should somebody do after a new knee? They want to kneel.");
  const rows = rowsOf({ month: 3, lines, garden: GARDEN, count: COUNT });
  assert.deepEqual(
    rows.map(({ when }) => when),
    [...ROWS.map(([when]) => when), "sowing"],
  );
  assert.equal(rows.at(-1).month, 4);
});

test("never more than ten lines, and whoever has something for them has a place", async () => {
  const lines = await fitting(
    "What should somebody do before and after a new knee? They live alone, have to use stairs, can't take some painkillers, have to drive and have to go back to work. They want to kneel, to sleep at night, to walk further, to wash and to do the shopping.",
  );
  const rows = rowsOf({ month: 9, lines, garden: GARDEN, count: COUNT }),
    kept = rows.flatMap((row) => row.lines);
  assert.ok(lines.length > MOST);
  assert.equal(kept.length, MOST);
  assert.deepEqual([...new Set(kept.map(({ who }) => who))].sort(), ["evidence", "garden", "hospitals", "recovery"]);
  for (const row of rows) assert.ok(row.lines.length <= AT_ONE_TIME, row.when);
  assert.deepEqual(
    rowsOf({ month: 9, lines: [], garden: null, count: null }).flatMap((row) => row.lines),
    [],
  );
});

// What somebody wants to do again brings many lines, and a gardener gets one more. The hospital looks at the knee only once.
test("whatever else there is, the check-up stands on the page, and nothing is sown in its place", async () => {
  const isCheckUp = ({ text, do: words }) => /check-up/.test(words?.en ?? text ?? "");
  const pairs = (list) => list.flatMap((one, i) => [[one], ...list.slice(i + 1).map((other) => [one, other])]);
  for (const joint of ["knee", "hip"]) {
    const goals = catalogue.questions.filter((question) => question.joint === joint).map(({ id }) => id);
    for (const some of [[], ...pairs(goals)])
      for (const life of [[], KINDS.slice(0, 2), KINDS]) {
        const lines = await fitting(inEnglish(requestFor({ joint, life, goals: some })));
        for (const month of [null, 3, 9])
          for (const garden of [null, GARDEN]) {
            const rows = rowsOf({ month, lines, garden, count: COUNT }),
              shown = rows.flatMap((row) => row.lines);
            assert.equal(shown.filter(isCheckUp).length, 1, `${some} ${life} ${month} ${garden?.id}`);
            assert.equal(
              shown.some(({ id }) => id === GARDEN.id),
              garden !== null,
            );
            assert.ok(shown.length <= MOST);
            // The research desk is faster this time. The recovery desk's place is kept, and its first line is the check-up.
            const early = rowsOf({
              month,
              lines: lines.filter(({ who }) => who === "evidence"),
              garden,
              late: new Set(["recovery", "hospitals"]),
            }).flatMap((row) => row.lines);
            const there = new Set(early.map(({ id }) => id));
            assert.ok(
              rowsOf({ month, lines, garden, count: COUNT, there })
                .flatMap((row) => row.lines)
                .some(isCheckUp),
              `late: ${some} ${life} ${month}`,
            );
          }
      }
  }
});

test("whoever answers late finds a place, and no line goes off the page for it", async () => {
  const mixed = (all) =>
    all.length < 2
      ? [all]
      : all.flatMap((one) => mixed(all.filter((other) => other !== one)).map((others) => [one, ...others]));
  const ORDERS = mixed(["recovery", "evidence", "garden", "hospitals"]);
  for (const request of [
    "What should somebody do after a new knee? They want to kneel.",
    "What should somebody do before and after a new knee? They live alone, have to use stairs, have to drive and have to go back to work. They want to kneel, to sleep at night and to walk further.",
  ]) {
    const lines = await fitting(request);
    for (const month of [null, 3, 9])
      for (const order of ORDERS) {
        const come = [];
        let there = [];
        for (const who of order) {
          come.push(who);
          const rows = rowsOf({
            month,
            lines: lines.filter((line) => come.includes(line.who)),
            garden: come.includes("garden") ? GARDEN : null,
            count: come.includes("hospitals") ? COUNT : null,
            late: new Set(order.filter((one) => !come.includes(one))),
            there: new Set(there),
          });
          const now = rows.flatMap((row) => row.lines),
            said = `${request} ${month} ${come}`;
          // What is only for free room can't have a place yet while the other desk may still need it.
          const waits =
            !(come.includes("recovery") && come.includes("evidence")) &&
            lines.some((line) => line.who === who) &&
            lines.every((line) => line.who !== who || line.last);
          assert.ok(
            waits !== now.some((line) => line.who === who),
            `${said}: ${waits ? "this had to wait" : "no place for whoever came last"}`,
          );
          assert.deepEqual(
            now.filter(({ id }) => there.includes(id)).map(({ id }) => id),
            there,
            `${said}: a line had to move`,
          );
          assert.ok(
            now.length <= MOST && rows.every((row) => row.lines.length <= AT_ONE_TIME + 1),
            `${said}: ${now.length} lines`,
          );
          there = now.map(({ id }) => id);
        }
        // A line that is only for free room, such as the one on exercises, would have taken the place of the one on pain relief.
        const atOnce = new Set(
          rowsOf({ month, lines, garden: GARDEN, count: COUNT })
            .flatMap((row) => row.lines)
            .map(({ id }) => id),
        );
        assert.deepEqual(
          lines.filter(({ id, last }) => last && there.includes(id) && !atOnce.has(id)).map(({ do: { en } }) => en),
          [],
          `${request} ${month} ${order}: these had to wait`,
        );
      }
  }
});

test("when the month before the operation is over, what to do before it is for now", () => {
  const today = new Date(2026, 11, 24);
  assert.deepEqual(
    [
      [2026, 12],
      [2027, 1],
      [2027, 2],
      [2027, 11],
    ].map(([year, month]) => isForNow({ year, month }, today)),
    [true, false, false, false],
  );
  assert.equal(isForNow({ year: 2027, month: 1 }, new Date(2027, 0, 3)), true);
});

const PAGE_FOR = {
  en: [
    "make me a page for the fridge",
    "Can you make me a page for the fridge?",
    "Something to put on the fridge please",
    "a list for my fridge",
    "What do I have to do, and when?",
    "Hi, what do I need to do and when do I need to do it?",
    "What should I do before and after, month by month?",
    "Could mum have something for her fridge?",
  ],
  es: [
    "Hágame una hoja para la nevera",
    "Quiero algo para poner en la nevera",
    "una lista para el frigorífico",
    "¿Qué tengo que hacer y cuándo?",
    "Hola, ¿qué hay que hacer, mes a mes?",
  ],
  zh: [
    "给我做一张贴在冰箱上的纸",
    "我想要一张贴冰箱的清单",
    "我什么时候该做什么？",
    "每个月要做什么？",
    "給我一張貼在冰箱上的紙",
  ],
};

for (const [code, messages] of Object.entries(PAGE_FOR)) {
  test(`${code}: whoever writes for the page gets it, in their language and without an AI`, async () => {
    for (const words of messages) {
      const { visit } = await openVisit({ words: [words] });
      const says = knownAnswer(visit, { named: [], askedAt: new Set() });
      assert.ok(opensFridge(says), `${words} -> ${says}`);
      assert.match(
        says,
        {
          en: /^Here is the page for your fridge\./,
          es: /^Aquí tiene la página para la nevera\./,
          zh: /^这是贴在冰箱上的那一页。/,
        }[code],
      );
    }
  });
}

test("other questions about a time, and other words about a fridge, don't open the page", () => {
  for (const words of [
    "I can't get things out of the bottom of the fridge",
    "I can't walk to the fridge without pain",
    "I want to kneel to clean the fridge",
    "What do I do when my knee swells?",
    "What do I do and when do I call the doctor?",
    "When can I drive?",
    "What do people do when they can't sleep?",
    "What can I do about the pain month after month?",
    "No llego a las cosas de la nevera",
    "¿Qué hago cuando se me hincha la rodilla?",
    "¿Cuándo puedo conducir?",
    "¿Qué hago y cuándo llamo al médico?",
    "我够不到冰箱里的东西",
    "我膝盖肿了该怎么办？",
    "我什么时候可以开车？",
    "膝盖肿的时候该做什么？",
  ])
    assert.equal(fridgeAnswer(words), null, words);
});

test("a wish that comes with it is heard first", async () => {
  const { visit } = await openVisit({ words: ["I want to kneel in my garden again, and a page for the fridge"] });
  assert.ok(!opensFridge(knownAnswer(visit, { named: [], askedAt: new Set() })));
});

test("the request says the same in every language of the page", async () => {
  const request = requestFor({ joint: "knee", life: ["alone"], goals: ["knee-kneel"] }),
    english = inEnglish(request);
  for (const code of ["es", "zh"]) {
    const { default: page } = await load(`sites/main/js/page/languages/${code}.js`);
    speak({ code, ...page });
    assert.notEqual(String(request), english);
    assert.equal(inEnglish(request), english, "what goes out stays as it is");
  }
  speak(undefined);
});

test("who asked about certain plants finds these on the page, if they can be sown then", () => {
  const plants = readList(RECORDED),
    said = (month, ...texts) => inEnglish(sayPlants(plants, month, plantsIn(texts)).text);
  assert.equal(said(2, "When can I plant sunflowers?"), "Within 2 weeks after the last frost, sow sunflowers.");
  assert.equal(
    said(2, "When can I plant basil and sunflowers?"),
    "Within 2 weeks after the last frost, sow sunflowers and basil.",
  );
  for (const asked of ["¿Cuándo puedo sembrar girasoles?", "我什么时候可以种向日葵？", "Wann säe ich Sonnenblumen?"])
    assert.equal(said(2, asked), "Within 2 weeks after the last frost, sow sunflowers.", asked);
  const all = "After the last frost, sow beans, sunflowers and basil.";
  assert.equal(said(2, "What could I sow?"), all);
  assert.match(said(2, "When can I plant peas?"), /^Before the last frost, sow peas\.$/, "in their own month");
  assert.equal(said(2, "Can I plant sweet peas and runner beans?"), all, "other plants with alike names");
});
