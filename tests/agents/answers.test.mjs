// What the recovery desk's cards say to a question: their own sentences, and never half of a warning.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, read } from "./helpers/source.mjs";

const { learnAsks } = await load("shared/agents/asks.js");
const { answersFrom, cardFor, findCards } = await load("shared/agents/cards.js");
const { sentencesOf } = await load("shared/agents/caption.js");
const { learnTopics, topicsIn } = await load("shared/agents/topics.js");
const { Words } = await load("shared/agents/words.js");
await learnTopics();
await learnAsks();

const catalogue = JSON.parse(read("shared/catalogue/catalogue.json"));
const file = JSON.parse(read("sites/recovery/cards.json"));
const CARDS = Array.isArray(file) ? file : file.cards;
const count = (text) => text.split(/\s+/).length;

function ask(text, options) {
  const words = new Words(catalogue);
  words.hear(text);
  return answersFrom(
    findCards(CARDS, words, { joint: words.jointIn(text) ?? undefined, about: text }),
    words,
    text,
    options,
  );
}

// Every card, asked about each of its topics and situations, and about nothing in particular.
const EVERY = CARDS.flatMap((card) =>
  ["", card.title, ...card.topics].flatMap((request) =>
    [false, true].map((isBrief) => ({
      card,
      request,
      isBrief,
      said: answersFrom([card], new Words(catalogue), request, { isBrief })[0].text,
    })),
  ),
);

test("a card answers in its own words, in their order", () => {
  for (const { card, request, said } of EVERY) {
    const onCard = [...sentencesOf(card.says), ...sentencesOf(card.limits)];
    const at = sentencesOf(said).map((sentence) => onCard.indexOf(sentence));
    assert.ok(
      at.length && at.every((place, i) => place >= 0 && (i === 0 || place > at[i - 1])),
      `${card.ref} "${request}": ${said}`,
    );
    assert.doesNotMatch(said, /^(?:It|They|That|This|If it|Do the same)\b/, `${card.ref} "${request}"`);
  }
});

test("what is normal at first never stands without what is not", () => {
  const warns = CARDS.filter(({ says }) => /\b(?:111|999)\b/.test(says));
  assert.ok(warns.length > 4);
  for (const { card, request, said } of EVERY)
    if (warns.includes(card) && /\bnormal\b/.test(said))
      assert.match(said, /\b(?:111|999)\b/, `${card.ref} "${request}": ${said}`);
});

test("what helped never stands without the 'But' that follows it", () => {
  const others = JSON.parse(read("sites/evidence/cards.json")),
    all = [...CARDS, ...(Array.isArray(others) ? others : others.cards)];
  const halves = all.flatMap((card) => {
    const onCard = [...sentencesOf(card.says), ...sentencesOf(card.limits)];
    return onCard.flatMap((sentence, i) =>
      /^But\b/.test(sentence) && !/^But\b/.test(onCard[i - 1] ?? "But")
        ? [{ card, first: onCard[i - 1], but: sentence }]
        : [],
    );
  });
  assert.ok(halves.length > 0);
  for (const { card, first, but } of halves) {
    for (const request of ["", card.title, first, ...card.topics]) {
      for (const isBrief of [false, true]) {
        const { text } = answersFrom([card], new Words(catalogue), request, { isBrief })[0];
        if (text.includes(first)) assert.ok(text.includes(but), `${card.ref} "${request}": ${text}`);
      }
    }
  }
});

test("signs that need a call are told from the first one on", () => {
  for (const { card, said } of EVERY.filter((one) => one.card.when === "urgent" && !one.isBrief))
    assert.match(said, /^Call 999.* 111 |^Call 999.*Do the same/, card.ref);
});

test("an answer is short", () => {
  for (const { card, request, isBrief, said } of EVERY) {
    if (sentencesOf(said).length > 1 && !/\bnormal\b/.test(said))
      assert.ok(count(said) <= (isBrief ? 31 : 50), `${card.ref} "${request}": ${count(said)}`);
  }
});

test("what a card says about the other joint is left out", () => {
  const { text } = ask("When can people carry shopping again after a new hip?").find(({ ref }) => ref === "H18");
  assert.doesNotMatch(text, /knee/);
  assert.match(text, /new hip/);
  assert.doesNotMatch(
    ask("When can people carry shopping again after a new knee?").find(({ ref }) => ref === "H18").text,
    /hip/,
  );
});

// The paper for the appointment has room for one sentence of a card, and for one source.
test("the first thing a card says to somebody with one joint is not about the other, and neither is its source", () => {
  const card = (ref, joint) =>
    cardFor(
      CARDS.find((one) => one.ref === ref),
      joint,
    );
  assert.match(card("H18", "hip").says, /^With a new hip/);
  assert.equal(card("H18", "hip").source, "NHS, Recovering from a hip replacement");
  assert.match(card("H25", "knee").says, /^After a new knee/);
  assert.equal(card("H25", "knee").source, "Newcastle upon Tyne Hospitals, Knee replacement surgery");
  const changed = [];
  for (const one of CARDS)
    for (const joint of one.joints) {
      const { says } = cardFor(one, joint),
        [first] = sentencesOf(says),
        names = (which) => new RegExp(`\\b${which}s?\\b`, "i").test(first);
      assert.ok(names(joint) || !names(joint === "knee" ? "hip" : "knee"), `${one.ref}, ${joint}: ${first}`);
      if (cardFor(one, joint) !== one) changed.push(`${one.ref} ${joint}`);
    }
  assert.deepEqual(changed, ["H18 hip", "H25 knee"]); // look up in SOURCES.md what another one's sentence comes from
});

test("it is the part of the card that they asked about", () => {
  for (const [text, ref, part] of [
    ["Is it safe to kneel on a new knee? My friend was told never to.", "H21", /after 3 months/],
    ["What do I need ready at home? I live on my own", "H04", /tell your hospital early that you live alone/],
    ["When can I drive again after a new hip?", "H19", /at least 6 weeks/],
    ["Should I use a stick at first?", "H17", /without a stick after about 6 weeks/],
    ["Bath or shower?", "H12", /first shower\. Don't sit in a bath until the wound has healed/],
    ["When can I take a shower?", "H12", /after 48 hours/],
    ["The tablets make me dizzy", "H09", /dizzy, sick or constipated/],
    ["I'm constipated", "H15", /ask about a laxative/],
    ["¿Cuándo puedo volver a conducir?", "H19", /at least 6 weeks/],
    ["Wann werden die Fäden gezogen?", "H10", /after about 10 days/],
  ]) {
    const [first] = ask(text);
    assert.equal(first.ref, ref, text);
    assert.match(first.text, part, text);
  }
});

test("the sentence that is nearest to the question comes first", () => {
  for (const [text, ref, start] of [
    ["Can I take a bath at home in the first weeks?", "H12", /^Don't sit in a bath until/],
    [
      "When can I take a shower?",
      "H12",
      /^The NHS says you can usually shower after 48 hours, but one hospital's page asks for at least 14 days/,
    ],
    ["How do I put on my socks?", "H12", /^Sit down to dress/],
    ["How long will I be in hospital?", "H06", /^The NHS says people usually go home after 1 to 3 days/],
    ["Do I need a raised toilet seat?", "H03", /^Ask the hospital early about aids/],
    ["When do the stitches come out?", "H10", /^Stitches or clips usually come out after about 10 days/],
    ["When can I walk without a stick?", "H17", /^With a new knee you can try without a stick after about 6 weeks/],
    ["I live alone, can I manage?", "H04", /^One hospital wants someone there for the first night/],
    // Where no sentence is much nearer than the others, a card begins with its first one.
    ["How long does it take to recover?", "H22", /^Getting over a new hip can take several months/],
  ]) {
    const [first] = ask(text);
    assert.equal(first.ref, ref, text);
    assert.match(first.text, start, text);
  }
});

test("where the card is not on show, its answer leaves out no caution, and signs that need a call are told in full", () => {
  const alone = (text) => ask(text, { isAlone: true })[0];
  assert.match(
    alone("Should I use ice?").text,
    /^Ice wrapped in a towel .* never on bare skin\. If you have poor blood flow, thin skin or numb skin, ask first/,
  );
  const urgent = alone("When should I worry?");
  assert.equal(urgent.text, CARDS.find(({ ref }) => ref === urgent.ref).says);
});

test("two things asked get two cards, and one thing gets one", () => {
  const refs = (text) => ask(text).map(({ ref }) => ref);
  assert.deepEqual(refs("What do I need ready at home? I live on my own"), ["H04", "H03"]);
  assert.deepEqual(refs("When can I drive, and when can I go back to work?").toSorted(), ["H19", "H20"]);
  for (const text of ["When can I drive again?", "How do I look after the wound?", "How long will I be in hospital?"])
    assert.equal(refs(text).length, 1, text);
  assert.ok(
    topicsIn("Who looks after my mum?").includes("looking after") &&
      !topicsIn("How do I look after the wound?").includes("looking after"),
  );
});
