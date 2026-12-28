// What our own two desks know reaches the visitor without an AI, too: code asks them over their bridges. That is so when
// no AI is there, and when one has failed after the visitor's yes. With the official runtime and the real desks, in Node.

import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { load } from "./helpers/source.mjs";
import { askAgents, close, model, openPage, overBridges, takeOffline } from "./helpers/web.mjs";

const { learn, sentencesIn } = await load("sites/main/js/sentences.js");

askAgents();
after(close);

const LIFE = "I want to kneel in my garden again after a new knee. I live alone.";
const ALONE = "What should somebody who lives alone get ready before a new knee?",
  KNEEL = "What helps people kneel after a new knee?";
const TRY = "When can people try kneeling on a new knee?";
const BOTH = [ALONE, KNEEL];
const DESKS = ["evidence.localhost", "recovery.localhost"];

/** Keeps every goal, answers every question about the visitor, and puts their first goal on stage. */
async function tapThrough({ visit }, which = 0) {
  for (const goal of visit.goals) visit.keep(goal.id);
  for (let asks = visit.toAsk(); asks.length; asks = visit.toAsk())
    visit.tap(asks[0].name, asks[0].answers.at(which).value);
  const [{ question }] = visit.goals;
  await visit.answer(question);
  visit.go("answer", question);
}

/** A page on which somebody wrote about their life and then tapped through to their answer. */
async function offering({ words = LIFE, which, ...options } = {}) {
  const page = await openPage(options);
  assert.ok(await page.said(words));
  await tapThrough(page, which);
  page.asked.length = 0;
  page.heard.length = 0;
  return page;
}

const offered = ({ agents }) => agents.offers.map(({ id }) => id);
const refsIn = (parts) => parts.flatMap(({ type, ref }) => (type === "card" ? ref : []));
const wordsOf = (parts) =>
  parts.map(({ text = "", value = "", ref }) => (ref ? `[${ref}]` : `${text}${value}`)).join("");
const cardsOn = ({ visit }) => visit.cards.map(({ ref }) => ref).sort();
const entriesOf = ({ agents }) =>
  agents.log
    .filter(({ kind }) => kind === "partner")
    .map(({ to, whose, what, size, byCode, failed, reply }) => ({
      to,
      whose,
      what,
      size,
      byCode,
      failed,
      shown: reply?.shown,
    }));
const callsOf = ({ agents }) => agents.log.filter(({ kind }) => kind === "model").length;
/** What went over the bridges while the work was done. */
async function overBridgesIn(work) {
  const from = overBridges.length,
    result = await work();
  return { result, sent: overBridges.slice(from) };
}
/** All clocks run a hundred times as fast until the test is over. */
function hurry(t) {
  const usual = globalThis.setTimeout;
  t.mock.method(globalThis, "setTimeout", (work, ms = 0, ...more) => usual(work, ms / 100, ...more));
}

test("without an AI it offers the same, and after a yes both desks answer with the same cards", async () => {
  const [withAi, without] = [await offering(), await offering({ none: true })];
  assert.deepEqual(
    [withAi, without].map(({ agents }) => agents.mode),
    ["free", "none"],
  );
  assert.deepEqual([withAi, without].map(offered), [BOTH, BOTH]);
  const turns = [await withAi.agents.ask(BOTH), (await overBridgesIn(() => without.agents.ask(BOTH))).result];
  assert.deepEqual(
    turns.map(({ ok }) => ok),
    [true, true],
    JSON.stringify(turns),
  );
  assert.equal(wordsOf(turns[1].parts), wordsOf(turns[0].parts));
  assert.ok(
    cardsOn(without).some((ref) => ref.startsWith("H")) && cardsOn(without).some((ref) => ref.startsWith("E")),
    `${cardsOn(without)}`,
  );
  assert.deepEqual(cardsOn(without), cardsOn(withAi));
  assert.deepEqual([withAi, without].map(offered), [[], []]);
  assert.deepEqual(
    [withAi, without].map(({ asked }) => asked),
    [[], []],
    "the yes was to these words, so nobody asks again",
  );
});

test("what left the page is in the log: the words, for whom, how long, and that no AI took part", async () => {
  const page = await offering({ none: true }),
    { sent } = await overBridgesIn(() => page.agents.ask(BOTH));
  assert.deepEqual(
    sent.sort((a, b) => a.site.localeCompare(b.site)),
    [
      { site: "evidence.localhost", name: "find_evidence", args: { about: KNEEL } },
      { site: "recovery.localhost", name: "first_weeks", args: { about: ALONE } },
    ],
    "the words on the card, and nothing else",
  );
  const entries = entriesOf(page);
  assert.deepEqual(
    entries.map(({ shown, ...entry }) => entry),
    [
      {
        to: "recovery.localhost",
        whose: "recovery",
        what: ALONE,
        size: ALONE.length,
        byCode: "alone",
        failed: undefined,
      },
      {
        to: "evidence.localhost",
        whose: "evidence",
        what: KNEEL,
        size: KNEEL.length,
        byCode: "alone",
        failed: undefined,
      },
    ],
  );
  assert.ok(entries.every(({ shown }) => shown.length));
  assert.equal(callsOf(page), 0);
  assert.deepEqual(
    page.heard.map(([name]) => name),
    ["ask-partner", "ask-partner", "partner-reply", "partner-reply"],
    "and no error",
  );
});

test("both are asked at the same time", async () => {
  const page = await offering({ none: true }),
    order = [];
  for (const name of ["ask-partner", "partner-reply"]) page.agents.on(name, () => order.push(name));
  await page.agents.ask(BOTH);
  assert.deepEqual(order, ["ask-partner", "ask-partner", "partner-reply", "partner-reply"]);
});

test("a letter with two questions goes to the desk once, as it can be read, and brings the best card on each of them", async () => {
  const [withAi, without] = [await offering(), await offering({ none: true })];
  const alone = await offering({ none: true });
  await alone.agents.ask([ALONE]);
  const [[best]] = entriesOf(alone).map(({ shown }) => shown);
  for (const page of [withAi, without]) {
    const letter = page.agents.letterTo("recovery", ["knee-kneel"]);
    assert.deepEqual(
      [letter.id, letter.request, letter.site.host],
      [`${ALONE} ${TRY}`, `${ALONE} ${TRY}`, "recovery.localhost"],
    );
    const { sent } = await overBridgesIn(() => page.agents.ask([letter.id]));
    assert.ok(
      sent.every(({ args }) => args.about.startsWith(letter.request)),
      JSON.stringify(sent),
    );
    const [entry, ...others] = entriesOf(page);
    assert.deepEqual([entry.what, others], [letter.request, []]);
    const kneeling = page.visit.cards.find(
      ({ ref, goals }) => entry.shown.includes(ref) && goals.includes("knee-kneel"),
    );
    assert.deepEqual(entry.shown.slice(0, 2), [best, kneeling?.ref]);
    assert.deepEqual(
      [page.asked, page.agents.letterTo("recovery", ["knee-kneel"])],
      [[], null],
      "one yes, and the same goes out no more",
    );
    assert.deepEqual(
      [offered(page), page.agents.letterTo("evidence", ["knee-kneel"]).id],
      [[], KNEEL],
      "the guide has nothing more to offer, and the other desk can still be asked",
    );
  }
  assert.deepEqual(entriesOf(withAi)[0].shown, entriesOf(without)[0].shown);
});

// What an AI can do instead of answering. The words are the desks' requests, so every test has a page of its own.
const FAILS = {
  "the free allowance is used up": { status: 429, says: "3036: you have used up your daily free allocation" },
  "the free AI is busy": {
    status: 429,
    says: "3040: No more data centers to forward the request to. Capacity temporarily exceeded",
  },
  "the AI is out of order": { status: 500 },
  "the AI never answers": () => new Promise(() => {}),
};
const RUBBISH = {
  "says nothing at all": { text: "" },
  "makes something up": { text: "Kneel on a cushion made of gold. 95 of 100 can." },
  "asks for a tool that isn't there": { tool: "website_nothing", input: {} },
  "means the wrong joint": ({ tools, last }) =>
    last.role === "tool"
      ? { text: "I have no card on this." }
      : { tool: tools[0], input: { joint: "hip", about: "hats" } },
};
const always = (answer) => (typeof answer === "function" ? answer : () => answer);

/** From now on the AI answers these requests so, until the test is over. Other tests ask the same words later. */
function fails(t, answer, requests = BOTH) {
  let isOver = false;
  for (const request of requests) model.when(request, (question) => (isOver ? null : always(answer)(question)));
  t.after(() => {
    isOver = true;
  });
}

describe("an AI that fails after the yes", () => {
  for (const [what, answer] of Object.entries(FAILS)) {
    test(`${what}: the desks are asked without it, once, and nobody hears of an error`, async (t) => {
      const page = await offering();
      if (what.includes("never")) hurry(t);
      fails(t, answer);
      const { result: turn, sent } = await overBridgesIn(() => page.agents.ask(BOTH));
      assert.deepEqual([turn.ok, turn.error], [true, undefined], JSON.stringify(turn));
      assert.ok(
        turn.parts.every(({ url }) => !url),
        "it reads as ever, without a link to a desk that did not answer",
      );
      assert.deepEqual(sent.map(({ args }) => args.about).sort(), [...BOTH].sort());
      const refs = refsIn(turn.parts);
      assert.ok(
        refs.some((ref) => ref.startsWith("H")) && refs.some((ref) => ref.startsWith("E")),
        wordsOf(turn.parts),
      );
      assert.deepEqual([page.asked, offered(page)], [[], []], "the yes was to these words");
      assert.deepEqual(
        entriesOf(page).map(({ what: words, byCode, failed }) => [words, byCode, failed]),
        BOTH.map((words) => [words, "instead", undefined]),
      );
      assert.deepEqual(
        page.heard.filter(([name]) => name === "error"),
        [],
      );
      assert.equal(page.heard.filter(([name, { failed }]) => name === "partner-reply" && !failed).length, 2);
      assert.equal(page.agents.busy, false);
    });
  }

  for (const [what, answer] of Object.entries(RUBBISH)) {
    test(`an AI that ${what}: the cards come all the same`, async (t) => {
      const page = await offering();
      fails(t, answer);
      const turn = await page.agents.ask(BOTH),
        refs = refsIn(turn.parts);
      assert.deepEqual([turn.ok, offered(page)], [true, []], JSON.stringify(turn));
      assert.ok(
        refs.some((ref) => ref.startsWith("H")) && refs.some((ref) => ref.startsWith("E")),
        wordsOf(turn.parts),
      );
      assert.doesNotMatch(turn.text, /gold|95|did not answer|no card/i);
      assert.equal(entriesOf(page).length, 2);
    });
  }

  test("only the desk that has not answered yet is asked again", async (t) => {
    const page = await offering();
    fails(t, { status: 500 }, [KNEEL]);
    const { result: turn } = await overBridgesIn(() => page.agents.ask(BOTH));
    assert.deepEqual([turn.ok, offered(page)], [true, []]);
    assert.deepEqual(
      entriesOf(page).map(({ what, byCode }) => [what, byCode]),
      [
        [ALONE, undefined],
        [KNEEL, "instead"],
      ],
    );
    assert.match(wordsOf(turn.parts), /The recovery desk.*The evidence desk/, "in the order in which they were asked");
  });

  test("the next message finds a page without an AI, when the allowance is used up", async (t) => {
    const page = await offering();
    fails(t, FAILS["the free allowance is used up"], [ALONE]);
    assert.equal((await page.agents.ask([ALONE])).ok, true);
    assert.equal(page.agents.mode, "none");
    assert.deepEqual(offered(page), [KNEEL]);
    assert.equal((await page.agents.ask([KNEEL])).ok, true);
    assert.deepEqual(
      entriesOf(page).map(({ byCode }) => byCode),
      ["instead", "alone"],
    );
  });
});

test("a free AI that is used up says so with every message, and nobody hears that none is set up. The next day it answers", async (t) => {
  const evening = new Date("2027-01-12T23:50:00Z"),
    wishes = ["I want to climb the stairs again with a new hip.", "I would like to go shopping, too."];
  t.mock.timers.enable({ apis: ["Date"], now: evening });
  fails(t, FAILS["the free allowance is used up"], wishes);
  const page = await openPage();
  for (const words of wishes) {
    const { error, text } = await page.said(words);
    assert.equal(error?.code, "relay-used-up", words);
    assert.match(
      text,
      /^Our free AI allowance for today is used up\. .*I looked for key words in what you wrote\./,
      words,
    );
  }
  assert.equal(page.agents.mode, "none");
  t.mock.timers.setTime(evening.getTime() + 11 * 60_000);
  assert.equal(page.agents.mode, "free");
});

describe("a bridge that is down", () => {
  test("without an AI: what the other desk says stands there, and the offer comes back", async (t) => {
    const page = await offering({ none: true });
    hurry(t);
    takeOffline(t, "recovery");
    const turn = await page.agents.ask(BOTH);
    assert.equal(turn.ok, true);
    assert.match(turn.text, /The recovery desk did not answer/);
    assert.ok(
      refsIn(turn.parts).some((ref) => ref.startsWith("E")),
      wordsOf(turn.parts),
    );
    assert.deepEqual(offered(page), [ALONE]);
    assert.deepEqual(
      entriesOf(page).map(({ failed }) => failed),
      ["The site did not answer.", undefined],
    );
  });

  test("nobody is there at all: the page says so of both, and both offers come back", async (t) => {
    const page = await offering();
    hurry(t);
    takeOffline(t, "recovery", "evidence");
    const turn = await page.agents.ask(BOTH);
    assert.deepEqual([turn.ok, offered(page)], [true, BOTH], JSON.stringify(turn));
    assert.match(turn.text, /The recovery desk did not answer.*The evidence desk did not answer/);
  });

  test("after an AI that failed: the page says why, as before, and both offers come back", async (t) => {
    const page = await offering();
    hurry(t);
    fails(t, () => {
      takeOffline(t, "recovery", "evidence");
      return { status: 500 };
    });
    const turn = await page.agents.ask(BOTH);
    assert.deepEqual([turn.ok, offered(page)], [false, BOTH], JSON.stringify(turn));
    assert.match(turn.text, /AI/);
    assert.equal(page.heard.filter(([name]) => name === "error").length, 1);
    assert.equal(entriesOf(page).length, 2, "what was sent stands there once");
    assert.equal(page.agents.busy, false);
  });
});

describe("a typed question for one of the desks", () => {
  const HELPS = "What helps me sleep after the operation?",
    SLEEP = "How do I sleep after a new hip?";
  const NOBODY = { none: true },
    OUT = {}; // OUT: a page with our free AI, of which fails() says that it is out
  for (const [how, options] of [
    ["without an AI", NOBODY],
    ["with an AI that is out", OUT],
  ]) {
    const open = (t, words, answers) => {
      if (options === OUT) fails(t, FAILS["the free allowance is used up"], [words]);
      return openPage({ ...options, answers });
    };

    for (const [words, site, card] of [
      [HELPS, "The evidence desk", "E16"],
      [SLEEP, "The recovery desk", "H13"],
    ]) {
      test(`${how}: "${words}" The visitor is asked first, and then the desk answers`, async (t) => {
        const page = await open(t, words),
          { result: turn, sent } = await overBridgesIn(() => page.said(words));
        assert.deepEqual(
          page.asked.map(({ site: asked, kind, request }) => [asked, kind, request]),
          [[site, "partner", words]],
        );
        assert.deepEqual(
          sent.map(({ args }) => args),
          [{ about: words }],
        );
        assert.deepEqual([turn.ok, turn.error, turn.asked], [true, undefined, true], JSON.stringify(turn));
        assert.ok(turn.text.startsWith(`${site} says: `) && refsIn(turn.parts).includes(card), turn.text);
        assert.ok(cardsOn(page).includes(card));
      });
    }

    test(`${how}: after a no nothing goes out, and nobody asks a second time`, async (t) => {
      const page = await open(t, SLEEP, { "The recovery desk": "decline" }),
        { result: turn, sent } = await overBridgesIn(() => page.said(SLEEP));
      assert.deepEqual([page.asked.length, sent, entriesOf(page), page.visit.cards], [1, [], [], []]);
      assert.match(turn.text, /^Nothing was sent to the recovery desk/);
    });
  }

  test("a question for both goes to both, each after a yes of its own", async () => {
    const page = await openPage({ none: true });
    await page.said("I want to kneel again after a new knee.");
    page.asked.length = 0;
    const turn = await page.said("What helps with kneeling, and what do I need in the first weeks at home?");
    assert.deepEqual(page.asked.map(({ site }) => site).sort(), ["The evidence desk", "The recovery desk"]);
    assert.ok(
      ["E", "H"].every((letter) => refsIn(turn.parts).some((ref) => ref.startsWith(letter))),
      wordsOf(turn.parts),
    );
  });

  test("a wish still brings its goal, and asks nobody", async () => {
    const page = await openPage({ none: true });
    await page.said("I want to climb the stairs again with a new hip.");
    assert.deepEqual([page.asked, page.visit.goals.map(({ question }) => question)], [[], ["hip-stairs"]]);
  });

  const SOW =
    "My new knee is planned for March. What could I still sow in my garden this year, once I may kneel again?";
  test("nobody else's website is asked without an AI", async () => {
    const page = await openPage({ none: true });
    await page.said(SOW);
    assert.deepEqual(
      page.asked.filter(({ whose }) => whose === "partner"),
      [],
    );
    assert.deepEqual(
      overBridges.filter(({ site }) => !DESKS.includes(site)),
      [],
    );
  });

  test("when the AI gives out before somebody else's website could be asked, what our desk said stands there, and why it went no further", async (t) => {
    fails(t, FAILS["the free allowance is used up"], ["When can people try kneeling on a new knee?"]);
    const page = await openPage(),
      turn = await page.said(SOW);
    assert.deepEqual(
      page.asked.map(({ site }) => site),
      ["The recovery desk"],
    );
    assert.match(
      turn.text,
      /^The recovery desk says: .* in June at the earliest\. Our free AI allowance for today is used up\./,
    );
    assert.deepEqual([turn.ok, turn.error.code], [false, "relay-used-up"]);
  });
});

test("somebody who writes in Spanish reads the English cards marked as English, and why they are", async () => {
  const page = await offering({
    none: true,
    words: "Quiero volver a arrodillarme en el jardín con una rodilla nueva. Vivo sola.",
  });
  const ids = offered(page),
    { result: turn, sent } = await overBridgesIn(() => page.agents.ask(ids));
  assert.ok(ids.length);
  assert.deepEqual(
    sent.map(({ args }) => args.about).sort(),
    [...ids].sort(),
    "the words on the card, in English as ever",
  );
  await learn("es");
  const { inEnglish } = sentencesIn("es");
  assert.deepEqual([turn.ok, turn.note, turn.text.endsWith(inEnglish)], [true, inEnglish, true], turn.text);
  assert.deepEqual(
    turn.parts.filter(({ type }) => type === "struck"),
    [],
    "the source stands behind it, if not in the same language",
  );
  const english = turn.parts
    .filter(({ lang }) => lang === "en")
    .map(({ text }) => text)
    .join(" ");
  assert.match(english, /kneel/i);
  for (const { text, lang } of turn.parts)
    assert.ok(lang || !/\b(the|and|with)\b/i.test(text ?? ""), `not marked: ${text}`);
});

test("somebody who turned the page into Spanish and typed nothing reads the same", async () => {
  const page = await openPage({ none: true }),
    { visit, agents } = page;
  await visit.speak({ code: "es" });
  visit.add("knee-kneel");
  await tapThrough(page);
  const turn = await agents.ask(offered(page)),
    { inEnglish } = sentencesIn("es");
  assert.deepEqual([turn.ok, turn.note, agents.language], [true, inEnglish, { code: "es", name: "Spanish" }]);
  assert.match(
    turn.parts
      .filter(({ lang }) => lang === "en")
      .map(({ text }) => text)
      .join(" "),
    /kneel/i,
  );
  await page.said("I live on my own and I can't sleep.");
  assert.equal(agents.language.code, "en", "from then on it is the language they write in");
});

test("a visitor who stops it hears nothing more, and may ask again", async () => {
  const page = await offering({ none: true });
  page.agents.on("ask-partner", () => page.agents.stop());
  const turn = await page.agents.ask([ALONE]);
  assert.deepEqual([turn.ok, turn.stopped, offered(page), cardsOn(page)], [false, true, BOTH, []]);
});

test("two visitors who write the same and tap otherwise send the same", async () => {
  const visits = [];
  for (const which of [0, -1]) {
    visits.push(
      await overBridgesIn(async () => {
        const page = await offering({ none: true, which });
        await page.agents.ask(BOTH);
        for (const words of [
          "What helps me sleep after the operation?",
          "When can I drive?",
          "What does research say about kneeling lessons?",
        ])
          await page.said(words);
        return { figure: page.visit.numbers()["count:knee-kneel"], entries: entriesOf(page) };
      }),
    );
  }
  const [first, second] = visits,
    inOrder = (sent) => sent.map((one) => JSON.stringify(one)).sort();
  assert.notEqual(first.result.figure, second.result.figure, "they are different people");
  assert.equal(first.sent.length, 5);
  assert.deepEqual(inOrder(first.sent), inOrder(second.sent));
  assert.deepEqual(first.result.entries, second.result.entries);
  assert.doesNotMatch(JSON.stringify(first.sent), /\d/, "and no figure is in it");
});
