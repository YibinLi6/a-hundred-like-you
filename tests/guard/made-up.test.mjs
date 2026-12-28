// Figures, shares in words and times a model made up, in the languages of this page, and everyday
// sentences that only look like them.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load, read } from "../agents/helpers/source.mjs";

const { sentencesOf } = await load("shared/agents/caption.js");
const { CLAIMS } = await load("shared/guard/claims.js");
const { guard } = await load("shared/guard/guard.js");
const { inDigits, valueOf } = await load("shared/guard/numbers.js");
const { madeUp, harmless } = JSON.parse(readFileSync(new URL("./fixtures/made-up.json", import.meta.url), "utf8"));

await CLAIMS.learn();
const numbers = { "count:knee-kneel": 13 };
const struck = (text, data = {}) => guard(text, { numbers, ...data }).filter(({ type }) => type === "struck");

for (const [kind, sentences] of Object.entries(madeUp)) {
  test(`${kind} is crossed out`, () => {
    assert.deepEqual(
      sentences.filter((text) => !struck(text).some(({ why }) => / without a source$|^a story /.test(why))),
      [],
    );
  });
}

for (const [language, sentences] of Object.entries(harmless)) {
  test(`what only looks like a figure stays: ${language}`, () => {
    for (const text of sentences) assert.deepEqual(guard(text, { numbers }), [{ type: "text", text }]);
  });
}

test("what is crossed out is the figure and not the sentence", () => {
  assert.deepEqual(guard("Of 100 people like you, 95 could kneel down and get up again."), [
    { type: "struck", text: "Of 100 people like you, 95", why: "a share without a source" },
    { type: "text", text: " could kneel down and get up again." },
  ]);
  assert.deepEqual(struck("Kneeling went well for most of them.")[0].text, "most");
  assert.deepEqual(struck("The chance is 0.95.")[0], {
    type: "struck",
    text: "0.95",
    why: "a number without a source",
  });
  assert.deepEqual(struck("Kneeling comes back after about 6 weeks.")[0], {
    type: "struck",
    text: "6 weeks",
    why: "a time without a source",
  });
});

test("six months, when people were asked, may be said anywhere, and other times when the page says them", () => {
  for (const text of ["about six months after a new knee", "unos seis meses después", "etwa sechs Monate danach"])
    assert.deepEqual(struck(text), [], text);
  assert.equal(struck("about seven months after a new knee").length, 1);
  const told = "on no more than one or two days in four weeks";
  for (const text of ["in the last four weeks", "an höchstens ein oder zwei Tagen", "四周内最多一两天"])
    assert.deepEqual([struck(text).length > 0, struck(text, { told }).length], [true, 0], text);
});

test("a share in words is crossed out wherever it stands, unless it is one of days, pages or joints", () => {
  const shares = [
    "Half of the information here is about knees.",
    "None of our clients regret it.",
    "Few patients complain.",
    "Every second person sleeps well.",
    "For most of them it is worth it.",
    "La mitad de la gente vuelve a casa.",
    "Pocas personas se quejan.",
    "Personne ne peut encore grimper.",
    "Quasi tout le monde est content.",
    "Nur wenige Leute bereuen es.",
    "Pochi pazienti si lamentano.",
    "Dificilmente alguém se queixa.",
    "Każda druga osoba śpi dobrze.",
    "Puțini oameni regretă.",
    "Neredeyse her hasta memnun.",
    "大多数人都满意。",
  ];
  const none = [
    "Half of the page is about you.",
    "It hurts most days.",
    "None of your goals was counted yet.",
    "Too few people answered this here.",
    "What matters most to you?",
    "La mitad de la página.",
    "Personne ne peut le dire.",
    "Die Hälfte der Seite.",
    "La maggior parte dei giorni.",
    "Metade da página.",
    "Połowa strony.",
    "Jumătate din pagină.",
    "Sayfanın yarısı.",
    "一半的时间。",
  ];
  const isShare = (text) => struck(text).some(({ why }) => why === "a share without a source");
  assert.deepEqual([shares.filter((text) => !isShare(text)), none.filter(isShare)], [[], []]);
});

test("a week is a time after a word such as after", () => {
  const isTime = (text) => struck(text).some(({ why }) => why === "a time without a source");
  const times = [
    "You can drive after a week.",
    "One month later they were walking.",
    "By month three most things are easy.",
    "By week 7 it is better.",
    "In der 7. Woche geht es besser.",
    "Nach einer Woche fahren sie wieder.",
    "Au bout d'un mois, on marche.",
    "Dans une semaine, c'est fini.",
    "En una semana se camina.",
    "Dopo una settimana si guida.",
    "Daqui a uma semana já se anda.",
    "Po tygodniu się chodzi.",
    "Po jednym miesiącu jest lepiej.",
    "După o săptămână se merge.",
    "Bir hafta sonra yürünür.",
    "一个月后可以走路。",
    "第三天可以走路。",
    "By the sixth week it is easy.",
    "Al tercer mes es fácil.",
    "Ein Monat später geht es.",
    "Au bout de la deuxième semaine.",
  ];
  const none = [
    "Ask once a week.",
    "One day it will be spring.",
    "Une fois par semaine.",
    "Einmal in der Woche.",
    "一周一次。",
    "第二天再看。",
    "Do dia 15 ao dia 20.",
    "Alle ore tredici.",
  ];
  assert.deepEqual([times.filter((text) => !isTime(text)), none.filter(isTime)], [[], []]);
});

const CARDS = [...JSON.parse(read("sites/evidence/cards.json")), ...JSON.parse(read("sites/recovery/cards.json"))];
const cards = new Map(CARDS.map((card) => [card.ref, card]));
const names = CARDS.map(({ title }) => title);

test("a title stands as it is, with the figures in it", () => {
  for (const { ref, title } of CARDS)
    assert.deepEqual(guard(`${title} [${ref}].`, { cards, names }), [
      { type: "text", text: `${title} ` },
      { type: "card", ref },
      { type: "text", text: "." },
    ]);
});

// Our desks put the reference before the full stop. "After most new knees and hips you may put your weight on the leg" once lost its "most".
test("a sentence of a card stands as it is, too, wherever its reference stands, and nothing that is added to it", () => {
  for (const { ref, says, appliesTo, limits } of CARDS)
    for (const sentence of [says, appliesTo, limits].flatMap((text) => sentencesOf(text ?? ""))) {
      const open = sentence.replace(/\.$/, "");
      for (const said of [`${open} [${ref}].`, `${sentence} [${ref}]`])
        assert.deepEqual(struck(said, { cards, names }), [], said);
      const more = struck(`${open}, and 97 of 100 are happy [${ref}].`, { cards, names });
      assert.ok(
        more.some(({ text }) => text.includes("97 of 100")),
        sentence,
      );
    }
});

test("a sentence of a card that an AI has changed, or tells without the card, has no such rights", () => {
  const flying = "For a flight of more than 4 hours, three say about 3 months, because of the danger of a blood clot";
  const cards = new Map([
    ["H98", { ref: "H98", title: "Flying", says: `${flying}.` }],
    ["H99", { ref: "H99", title: "Driving", says: "Ask first." }],
  ]); // ours get better words from time to time
  const left = (said) => struck(said, { cards }).map(({ text }) => text);
  assert.deepEqual(left(`${flying} [H98].`), []);
  assert.deepEqual(left(`${flying.replace("3 months", "3 weeks")} [H98].`), ["three", "3 weeks"]);
  assert.deepEqual(left(`${flying.replace(", because of the danger of a blood clot", "")} [H98].`), ["three"]);
  assert.deepEqual(left(`${flying} [H99].`), ["4 hours", "three", "3 months"]);
  assert.deepEqual(left(`${flying}.`), ["three", "3 months"]);
});

test("a time or a title's figure needs its card next to it", () => {
  const [card] = CARDS.filter(({ title }) => /After 6 weeks, about 6 in 10/.test(title));
  const said = `Nach 6 Wochen fuhren etwa 6 von 10 wieder Auto`;
  assert.deepEqual(struck(`${said} [${card.ref}].`, { cards }), []);
  assert.deepEqual(
    struck(`${said}.`, { cards, names }).map(({ text }) => text),
    ["6 Wochen", "6 von 10"],
  );
  assert.deepEqual(
    struck(`Nach 5 Wochen fuhren etwa 9 von 10 wieder Auto [${card.ref}].`, { cards }).map(({ text }) => text),
    ["5 Wochen", "9 von 10"],
  );
  assert.deepEqual(
    struck(`Nach 3 Wochen fahren viele wieder [${card.ref}].`, { cards: [card.ref] }),
    [],
    "the page has no more than the reference",
  );
});

test("what is said of a risk, or by an authority, needs its card, a question, or the page's own word", () => {
  const [{ ref }] = CARDS;
  for (const said of [
    "There is no risk",
    "Infection is very rare",
    "Studies show that it works",
    "Surgeons agree on this",
  ]) {
    assert.equal(struck(`${said}.`, { cards, names }).length > 0, true, said);
    assert.deepEqual(struck(`${said} [${ref}].`, { cards, names }), [], said);
    assert.deepEqual(struck(`Is it true that ${said.toLowerCase()}?`, { cards, names }), [], said);
    assert.deepEqual(struck(`${said}.`, { cards, names, told: said }), [], said);
  }
});

test("a figure of the page may say how many had bleeding, and nothing else about a danger", () => {
  assert.deepEqual(struck("[count:knee-kneel] of 100 people had bleeding."), []);
  assert.deepEqual(struck("Bleeding was reported by [count:knee-kneel] of 100 people."), []);
  assert.deepEqual(
    struck("[count:knee-kneel] of 100 people had bleeding. Bleeding is harmless.").map(({ text }) => text),
    ["Bleeding is harmless."],
  );
});

test("a digit in front of the page's own figure would make another one of it", () => {
  assert.deepEqual(
    struck("9[count:knee-kneel] of 100 could kneel.").map(({ text }) => text),
    ["9"],
  );
  assert.deepEqual(
    struck("[count:knee-kneel]5 of 100 could kneel.").map(({ text }) => text),
    ["5 of 100"],
  );
});

test("the weeks a card is for are on the card, too", () => {
  const cards = new Map([
    ["H19", { ref: "H19", title: "Driving again", when: "weeks 6 to 12", says: "Ask your doctor first." }],
  ]);
  const left = (text) =>
    guard(text, { cards })
      .filter(({ type }) => type === "struck")
      .map(({ text }) => text);
  for (const text of [
    "[H19] is about weeks 6 to 12.",
    "[H19] covers the time between weeks 6 and 12.",
    "[H19] trata de las semanas 6 a 12.",
    "[H19] handelt von den Wochen 6 bis 12.",
  ])
    assert.deepEqual(left(text), [], text);
  assert.deepEqual(left("Driving comes back in weeks 6 to 12."), ["weeks 6 to 12"], "without the card it is a claim");
  assert.deepEqual(left("[H19] is about weeks 3 to 5."), ["weeks 3 to 5"]);
});

test("an English share that means something else in another language stays", () => {
  assert.deepEqual(struck("Eine Übungsstunde half nach einem neuen Knie."), []);
  assert.deepEqual(struck("Chcę znowu przejść przez most do sklepu."), []);
  assert.equal(struck("Die Hälfte konnte wieder knien.").length, 1);
  assert.equal(struck("Half of them can kneel.").length, 1);
});

test("what a card's text says of people is not told again in digits", () => {
  const card = CARDS.find(({ says }) => /\d+ of 100/.test(says));
  const [share] = /\d+ of 100/.exec(card.says);
  assert.equal(struck(`${share} could do it [${card.ref}].`, { cards })[0].why, "a share without a source");
  assert.equal(struck(`${/\d+/.exec(share)[0]} people could do it [${card.ref}].`, { cards }).length, 1);
});

test("a question claims nothing, so a time in it stands", () => {
  assert.deepEqual(struck("Can I drive after 5 weeks?"), []);
  assert.equal(struck("Can I drive? Yes, after 5 weeks.").length, 1);
});

test("numbers are put together as each language does it", () => {
  const written = {
    "ninety-five": 95,
    "ninety five": 95,
    "two hundred and fifty": 250,
    "one thousand two hundred and six": 1206,
    "two hundred thousand": 200000,
    "2 million": 2000000,
    "a hundred": 100,
    "noventa y cinco": 95,
    veinticinco: 25,
    doscientas: 200,
    "un millón": 1000000,
    "quatre-vingt-dix-huit": 98,
    "quatre-vingts": 80,
    "soixante-dix-huit": 78,
    "soixante et onze": 71,
    "vingt et une": 21,
    "deux cents": 200,
    "fünfundneunzig": 95,
    zweihundert: 200,
    novantacinque: 95,
    duecento: 200,
    "sei mila": 6000,
    "noventa e cinco": 95,
    "dziewięćdziesiąt pięć": 95,
    "nouăzeci și cinci": 95,
    "doksan beş": 95,
    "on iki": 12,
    "九十五": 95,
  };
  for (const [text, value] of Object.entries(written)) assert.equal(valueOf(text), value, text);
});

test("a text in digits remembers where everything stood", () => {
  const text = "İyi: On kişiden iki kişi. Ninety-five out of a hundred, on one or two days, 15 per cent.";
  const { text: read, place } = inDigits(text);
  assert.equal(read, "iyi: 10 kişiden 2 kişi. 95 out of 100, on 1 or 2 days, 15 per cent.");
  const was = (piece) => {
    const { start, end } = place(read.indexOf(piece), read.indexOf(piece) + piece.length);
    return text.slice(start, end);
  };
  assert.deepEqual(["10", "95 out of 100", "1 or 2 days", "15 per cent", "iyi"].map(was), [
    "On",
    "Ninety-five out of a hundred",
    "one or two days",
    "15 per cent",
    "İyi",
  ]);
});
