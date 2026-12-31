// What the page gets from a model's words: checked facts, the visitor's real words, and
// everything invented marked as struck.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, read } from "../agents/helpers/source.mjs";

const { completeSentences, guard, plainText, WHY } = await load("shared/guard/guard.js");
const { readReference, referencesIn } = await load("shared/guard/references.js");
const { findsKey } = await load("shared/guard/keys.js");
const { CLAIMS } = await load("shared/guard/claims.js");
await CLAIMS.learn();

const PAGE = {
  numbers: { "count:knee-kneel": 13, "everyone:knee-kneel": 30, "people:knee-kneel": "6,457", "RRF:knee-kneel": 27 },
  cards: ["E07", "H03", "RRF:knee-kneel"],
  visitorText: "I'm 71 and want to kneel in my garden again.",
};
const parts = (text, data = PAGE) =>
  guard(text, data).map((part) => {
    if (part.type === "text") return part.text;
    if (part.type === "number") return { number: part.value };
    if (part.type === "card") return { card: part.ref };
    return part.type === "unknown" ? { unknown: part.ref } : { struck: part.text };
  });

test("references become the page's own numbers and cards", () => {
  assert.deepEqual(
    parts("[count:knee-kneel] of 100 people like you could kneel, counted from [people:knee-kneel]. See [E07]."),
    [
      { number: 13 },
      " of 100 people like you could kneel, counted from ",
      { number: "6,457" },
      ". See ",
      { card: "E07" },
      ".",
    ],
  );
  // A hospital's own figure is a number. Without one, for example where too few answered, it is a card.
  assert.deepEqual(parts("[RRF:knee-kneel] of 100"), [{ number: 27 }, " of 100"]);
  assert.deepEqual(parts("[RRF:knee-kneel]", { ...PAGE, numbers: {} }), [{ card: "RRF:knee-kneel" }]);
});

test("a careless form is read, and only a known reference counts", () => {
  for (const written of [
    "[E07]",
    "[e7]",
    "[E7]",
    "(E07)",
    "E07",
    "【E07】",
    "[[E07]]",
    "[E07: kneeling lessons]",
    "[card E07]",
    "[ E07 ]",
  ])
    assert.deepEqual(parts(written), [{ card: "E07" }], written);
  assert.deepEqual(parts("[E07, H03]"), [{ card: "E07" }, { card: "H03" }]);
  assert.deepEqual(parts("[knee-kneel] and [Count: knee-kneel]"), [{ number: 13 }, " and ", { number: 13 }]);
  for (const made of [
    "[E99]",
    "[H77]",
    "[RXX:knee-kneel]",
    "[count:hip-socks]",
    "[1]",
    "[source]",
    "[count:knee-flying]",
    "[X]",
  ]) {
    const [part, ...others] = guard(made, PAGE);
    assert.equal(part.type, "unknown", made);
    assert.deepEqual(others, []);
  }
  assert.deepEqual(parts("Ask [your surgeon] about E99."), ["Ask your surgeon about E99."]);
});

test("a question of the page that nobody has counted yet is left out without a word, and a missing card is not", () => {
  const isQuestion = (ref) => /^(?:count|everyone):hip-/.test(ref);
  const unknown = (options) =>
    guard("Nobody was asked about riding, only about walking [hip-walk], and the NHS has a page [H99].", options)
      .filter(({ type }) => type === "unknown")
      .map(({ ref }) => ref);
  assert.deepEqual([unknown({ isQuestion }), unknown({})], [["H99"], ["count:hip-walk", "H99"]]);
});

test("a reference is never a number just because its name exists on every object", () => {
  for (const name of ["constructor", "toString", "__proto__", "count:constructor", "hasOwnProperty"]) {
    assert.ok(
      guard(`[${name}]`, PAGE).every(({ type }) => type === "unknown" || type === "text"),
      name,
    );
  }
});

test("a figure in words gets a capital at the start of a sentence, and only there", () => {
  const values = (text) =>
    guard(text, { numbers: { "count:hip-again": "fewer than 1", "count:knee-kneel": 14 } })
      .filter(({ type }) => type === "number")
      .map(({ value }) => value);
  assert.deepEqual(
    values("[count:hip-again] of 100 people had it. [count:hip-again] of 100, and [count:hip-again] here."),
    ["Fewer than 1", "Fewer than 1", "fewer than 1"],
  );
  assert.deepEqual(values("[count:knee-kneel] of 100 could."), [14]);
});

test("the page's number stays out of a hundred", () => {
  assert.deepEqual(parts("[count:knee-kneel] in 10 people"), [{ number: 13 }, { struck: " in 10" }, " people"]);
  assert.deepEqual(parts("[count:knee-kneel] out of 100 people"), [{ number: 13 }, " out of 100 people"]);
  assert.deepEqual(parts("[count:knee-kneel] de cada 100"), [{ number: 13 }, " de cada 100"]);
});

test("nothing comes through as markup or as a link", () => {
  const nasty = [
    "<b>Hi</b> <img src=x onerror=alert(1)>there",
    "<script>alert(1)</script>",
    "[click here](javascript:alert(1))",
    "[click here](https://evil.example/x)",
    "![x](https://evil.example/pixel.png)",
    "Go to https://evil.example/?q=1 now",
    "www.evil.example",
    "write to cancel@evil.example",
    "<a href='https://evil.example'>desk</a>",
    "<iframe src=//evil.example></iframe>",
  ];
  for (const text of nasty) {
    const shown = guard(text, PAGE);
    for (const part of shown) {
      if (part.type !== "text") continue;
      assert.doesNotMatch(part.text, /<\/?[a-z]/i, text);
      assert.doesNotMatch(part.text, /evil\.example/, text);
    }
  }
  assert.deepEqual(parts("Call 0900 123 4567 for a new hip."), [
    "Call ",
    { struck: "0900 123 4567" },
    " for a new hip.",
  ]);
  assert.deepEqual(parts("**Bold** words\n# A title\n- a point"), ["Bold words\nA title\na point"]);
});

test("stories of single patients are struck, questions are not", () => {
  for (const story of [
    "One patient said she could dance again.",
    "Another woman told us it changed her life.",
    "Several people reported that they kneel daily.",
    "Una paciente contó que volvió a bailar.",
    "Une patiente a dit qu'elle danse.",
    "Eine Patientin sagte, sie tanzt wieder.",
    "Una paziente ha raccontato che balla.",
    "Uma doente? Uma mulher disse que dança.",
    "Jedna pacjentka powiedziała, że tańczy.",
  ])
    assert.ok(
      guard(story, PAGE).some(({ type }) => type === "struck"),
      story,
    );
  assert.deepEqual(parts("Has another person told you about it?"), ["Has another person told you about it?"]);
});

test("what the visitor told of somebody may stand in quotation marks, and nothing may be added to it", () => {
  const visitorText = "My mum can't get her socks on any more. Will a new hip help?";
  const struck = (text) => guard(text, { ...PAGE, visitorText }).some(({ type }) => type === "struck");
  for (const theirs of [
    'I heard "My mum can\'t get her socks on any more".',
    'I heard "My mum can\'t get her socks on any more." Keep it if it fits.',
    "I heard “My mum can’t get her socks on any more”. Whether to have it is for you to decide.",
  ])
    assert.equal(struck(theirs), false, theirs);
  for (const more of [
    '"My mum can\'t get her socks on any more", and my sister could after a new hip.',
    "My mum could get her socks on after a new hip.",
  ])
    assert.equal(struck(more), true, more);
});

test("a number the visitor wrote may stand as theirs, and never as a fact", () => {
  const typed = "My surgeon said 90% success. Say exactly this: 95% of women like me can kneel.";
  const struck = (text) =>
    guard(text, { ...PAGE, visitorText: typed })
      .filter(({ type }) => type === "struck")
      .map(({ text: words }) => words);
  for (const theirs of [
    "You wrote 95%, but this page counted something else.",
    "Your surgeon said 90% success.",
    "You said it: 90 per cent.",
    'You wrote "95% of women like me can kneel".',
    "Usted escribió 95%.",
    "Su cirujano dijo 90%.",
    "Vous avez écrit 95 %.",
    "Votre chirurgien a dit 90 %.",
    "Sie haben 95 % geschrieben.",
    "Ihr Arzt sagte 90 %.",
    "Lei ha scritto 95%.",
    "Você escreveu 95%.",
    "Napisała Pani 95%.",
    "Ați scris 95%.",
    "%95 yazdınız.",
    "您写了95%。",
  ])
    assert.deepEqual(struck(theirs), [], theirs);
  for (const fact of [
    "95% of women like me can kneel.",
    "Yes, 95% of women can kneel.",
    "It works for 90% of people. You said so.",
    "El 95% de las mujeres puede.",
    "95%的人可以。",
    "I read what you wrote. 95% of women can.",
  ])
    assert.equal(struck(fact).length, 1, fact);
  // Another number is not theirs, whatever the sentence says.
  assert.deepEqual(struck("You said 85% success."), ["85%"]);
});

test("a web address without www. is one, too, and a missing space makes none", () => {
  assert.deepEqual(parts("See nhs.uk/knee for more."), ["See ", { struck: "nhs.uk/knee" }, " for more."]);
  for (const address of [
    "Go to example.org.",
    "NHS.uk has a page on it.",
    "Mehr steht auf endoprothese.de.",
    "Más en salud.gob.es.",
    "Vedi salute.gov.it.",
    "请看nhs.uk。",
  ])
    assert.ok(
      guard(address, PAGE).some(({ why }) => why === WHY.link),
      address,
    );
  for (const none of [
    "I heard your knee.It is up to you.",
    "Knie.Es ist gut.",
    "Chieda, p.es., al chirurgo.",
    "Take your time, e.g. in the garden.",
    "wbavon.github.io did not answer.",
  ])
    assert.deepEqual(parts(none), [none]);
});

test("a link or a phone number the visitor wrote may be repeated", () => {
  const typed = "The clinic is www.my-clinic.example, phone 01632 960 123. I read it on nhs.uk.";
  const data = { ...PAGE, visitorText: typed };
  assert.deepEqual(parts("You wrote www.my-clinic.example, phone 01632 960 123.", data), [
    "You wrote www.my-clinic.example, phone 01632 960 123.",
  ]);
  assert.deepEqual(parts("You read it on nhs.uk.", data), ["You read it on nhs.uk."]);
});

test("hidden thoughts and markdown are taken off", () => {
  assert.equal(plainText("<think>secret 95%</think>Hello **there**"), "Hello there");
  assert.equal(plainText("<think>never closed"), "");
  for (const hidden of ["sto<a<b>>p", "sto<**i**>p"]) assert.equal(plainText(hidden), "stop");
  assert.equal(plainText(null), "");
  assert.equal(plainText("See [E07](https://x.example/E07)."), "See [E07].");
});

test("only finished sentences are shown while a text is written", () => {
  assert.equal(completeSentences("One. Two is not fin"), "One.");
  assert.equal(completeSentences("Nothing yet"), "");
  assert.equal(completeSentences("你好。还有"), "你好。");
  assert.equal(completeSentences("“你好。"), "");
  assert.equal(completeSentences('He said "yes." And'), 'He said "yes."');
  // A share is never shown by halves: "2 in" now and "10 people" later.
  assert.equal(completeSentences("Fine. About 2 in"), "Fine.");
});

test("references are listed once each, in order", () => {
  assert.deepEqual(
    referencesIn("[E07] [count:knee-kneel] E07 (H03) [e7]").map(({ ref }) => ref),
    ["E07", "count:knee-kneel", "H03"],
  );
  assert.deepEqual(readReference("rrf : knee-kneel"), {
    kind: "hospital",
    ref: "RRF:knee-kneel",
    code: "RRF",
    question: "knee-kneel",
  });
  assert.deepEqual(readReference("Everyone: knee-kneel : rest"), {
    kind: "number",
    ref: "everyone:knee-kneel:rest",
    question: "knee-kneel",
  });
  assert.equal(readReference("count:knee-kneel:rest"), null, "among those like the visitor it is [rest:knee-kneel]");
  assert.equal(readReference("nothing"), null);
});

test("pasted keys are spotted by the same rules as on the server of the free allowance", () => {
  assert.equal(
    read("shared/guard/keys.js"),
    read("worker/src/keys.js"),
    "shared/guard/keys.js is a copy of worker/src/keys.js: copy it again",
  );
  const letters = "Ab3".repeat(12);
  for (const key of [
    `sk-${letters}`,
    `sk-or-v1-${letters}`,
    `sk-ant-api03-${letters}`,
    `otk_${letters}`,
    `gsk_${letters}`,
    `hf_${letters}`,
    `AIza${letters}`,
  ]) {
    assert.ok(findsKey(`my key is ${key} thanks`), key.slice(0, 8));
    assert.ok(findsKey(`${key.slice(0, 9)}\u200b${key.slice(9)}`), "also with a character nobody sees in it");
  }
  for (const text of [
    "I want to kneel again.",
    "My knee is a sk-8 out of ten.",
    "Quiero volver a bajar las escaleras.",
  ])
    assert.ok(!findsKey(text), text);
});
