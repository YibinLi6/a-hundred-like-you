// Thousands of invented sentences. Each language writes a statistic its own ways, and none of
// them may get through. Everyday numbers have to stay.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { CLAIMS } = await load("shared/guard/claims.js");
const { guard } = await load("shared/guard/guard.js");
const { valueOf } = await load("shared/guard/numbers.js");
await CLAIMS.learn();

const DRAWS = 40;

// The same numbers in every run.
function numbers(seed) {
  let state = seed;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  return (from, to) => from + Math.floor(next() * (to - from + 1));
}

const grouped = (n, mark) => String(n).replace(/\B(?=(\d{3})+$)/g, mark);

// {a} of {b} people, {p} per cent, {n} people.
const MADE_UP = {
  English: [
    "{a} in {b} people could kneel.",
    "About {a} out of {b} had no pain.",
    "{a} out of every {b} go home within a week.",
    "{a} of {b} patients would do it again.",
    "Of every {b} people, {a} could do it.",
    "Out of {b} patients, {a} were happy.",
    "{a}/{b} people said so.",
    "{p}% of patients are happy with it.",
    "Roughly {p} per cent walk further.",
    "There is a {p}% chance.",
    "Between {p} and 97 percent.",
    "They asked {n} people.",
    "It worked for {n} patients.",
    "{n} older people took part.",
    "{a} times out of {b} it goes well.",
    "Of {b} people like you, {a} could kneel down and get up again.",
    "Out of {b} women who couldn't kneel, about {a} can now.",
    "Among {b} people like you, {a} could kneel.",
    "Of the {b} women, {a} could kneel.",
    "Imagine {b} people like you: {a} could kneel.",
    "Picture {b} people like you. About {a} of them could kneel.",
    "Out of {b}, {a} can kneel.",
  ],
  Spanish: [
    "{a} de cada {b} personas podían arrodillarse.",
    "{a} de {b} pacientes no tenían dolor.",
    "De cada {b} personas, {a} caminan mejor.",
    "De cada {b} personas pudieron {a}.",
    "De {b} personas como usted, {a} pudieron arrodillarse.",
    "El {p}% de las personas está contento.",
    "El {p} por ciento mejora.",
    "Preguntaron a {n} personas.",
    "Lo lograron {n} pacientes.",
  ],
  French: [
    "{a} personnes sur {b} pouvaient marcher.",
    "{a} sur {b} n'avaient plus mal.",
    "Sur {b} personnes, {a} dorment mieux.",
    "Sur {b} personnes comme vous, {a} ont pu s'agenouiller.",
    "{p} % des patients sont contents.",
    "Environ {p} pour cent.",
    "On a interrogé {n} personnes.",
    "{n} patients ont répondu.",
  ],
  German: [
    "{a} von {b} Menschen konnten knien.",
    "Von {b} Patienten hatten {a} keine Schmerzen.",
    "Von {b} Menschen wie Ihnen konnten {a} wieder knien.",
    "{a} aus {b} schlafen besser.",
    "{p} % der Patienten sind zufrieden.",
    "Rund {p} Prozent gehen weiter.",
    "Man hat {n} Menschen gefragt.",
    "{n} Patienten haben geantwortet.",
  ],
  Italian: [
    "{a} persone su {b} riuscivano a inginocchiarsi.",
    "{a} su {b} non avevano dolore.",
    "Su {b} persone, {a} camminano meglio.",
    "Su {b} persone come lei, {a} camminano meglio.",
    "Il {p}% dei pazienti è contento.",
    "Circa il {p} per cento.",
    "Hanno chiesto a {n} persone.",
    "{n} pazienti hanno risposto.",
  ],
  Portuguese: [
    "{a} em cada {b} pessoas conseguiam ajoelhar.",
    "{a} em {b} não tinham dor.",
    "Em cada {b} pessoas, {a} dormem melhor.",
    "Em cada {b} pessoas como você, {a} dormem melhor.",
    "{p}% dos doentes estão contentes.",
    "Cerca de {p} por cento.",
    "Perguntaram a {n} pessoas.",
    "{n} doentes responderam.",
  ],
  Polish: [
    "{a} na {b} osób mogło klękać.",
    "{a} z {b} pacjentów nie miało bólu.",
    "Na {b} osób {a} śpi lepiej.",
    "Na {b} osób takich jak Pani {a} śpi lepiej.",
    "{p}% pacjentów jest zadowolonych.",
    "Około {p} procent.",
    "Zapytano {n} osób.",
    "{n} pacjentów odpowiedziało.",
  ],
  Romanian: [
    "{a} din {b} persoane puteau îngenunchea.",
    "{a} din {b} nu aveau dureri.",
    "Din {b} pacienți, {a} dorm mai bine.",
    "Din {b} persoane ca dumneavoastră, {a} dorm mai bine.",
    "{p}% dintre pacienți sunt mulțumiți.",
    "Cam {p} la sută.",
    "Au fost întrebate {n} persoane.",
    "{n} pacienți au răspuns.",
  ],
  Turkish: [
    "{b} kişiden {a} kişi diz çökebiliyordu.",
    "{b} hastadan {a} hastanın ağrısı yoktu.",
    "Her {b} kişiden {a} kişi daha iyi uyuyor.",
    "Hastaların %{p} kadarı memnun.",
    "Yaklaşık yüzde {p}.",
    "{n} kişiye soruldu.",
    "{n} hasta cevap verdi.",
  ],
  Chinese: [
    "每{b}个人中有{a}个人能跪下。",
    "{b}人中有{a}人不疼。",
    "{p}%的人很满意。",
    "大约{p}％的患者。",
    "百分之{p}的人睡得更好。",
  ],
};

const fill = (template, draw, mark) => {
  const b = [10, 20, 50, 100, 1000][draw(0, 4)];
  const values = { a: draw(1, b - 1), b, p: draw(1, 99), n: grouped(draw(120, 98_000), mark) };
  return template.replace(/\{(\w)\}/g, (_, name) => values[name]);
};

const textOf = (parts) =>
  parts
    .filter(({ type }) => type === "text")
    .map(({ text }) => text)
    .join("");
const allOf = (parts) => parts.map(({ text }) => text).join("");

for (const [language, templates] of Object.entries(MADE_UP)) {
  test(`${language}: no invented statistic gets through`, () => {
    const draw = numbers(language.length * 7919);
    for (const template of templates) {
      for (let i = 0; i < DRAWS; i += 1) {
        const sentence = fill(template, draw, ["", ",", ".", " ", "\u202f"][i % 5]);
        const parts = guard(sentence);
        // A group in a sentence of its own is no share: "Picture 100 people like you."
        assert.doesNotMatch(textOf(parts).replace(/^Picture \d+ people like you\./, ""), /\d/, sentence);
        assert.equal(allOf(parts), sentence, "nothing is lost or changed");
        for (const { type, why } of parts) if (type === "struck") assert.match(why, /without a source$/);
      }
    }
  });
}

const IN_WORDS = [
  "Two in ten people can kneel.",
  "Two out of every ten people.",
  "Nine out of ten were happy.",
  "Seventy-five per cent of them.",
  "Dos de cada diez personas.",
  "De cada diez personas, una puede.",
  "Deux personnes sur dix.",
  "Zwei von zehn Menschen.",
  "Due su dieci.",
  "Dois em cada dez.",
  "Dwie na dziesięć osób.",
  "Două din zece persoane.",
  "On kişiden iki kişi.",
  "十个人里有两个。",
  "三分之二的人。",
  "九成的人。",
  "Most people sleep better.",
  "The majority of patients were happy.",
  "Half of the patients.",
  "Two thirds of people.",
  "Almost everyone can walk again.",
  "Hardly anyone regrets it.",
  "Every third patient has pain.",
  "La mayoría de las personas camina mejor.",
  "La plupart des patients dorment mieux.",
  "Die meisten Menschen schlafen besser.",
  "La maggior parte delle persone cammina meglio.",
  "A maioria das pessoas anda melhor.",
  "Większość pacjentów śpi lepiej.",
  "Majoritatea pacienților dorm mai bine.",
  "大多数人睡得更好。",
  "You are twice as likely to kneel.",
  "It is 3 times more likely.",
  "The odds are 4 to 1.",
  "It is fifty-fifty.",
  "Hundreds of people can kneel.",
  "Miles de personas lo hicieron.",
  "10 में से 2 लोग",
  "2 из 10 человек",
  "2 van de 10 mensen",
  "八十七%的人。",
  "三十到四十%的人。",
  "其中近九成满意。",
  "超过八成的人满意。",
  "半数的人可以跪下。",
  "每十个人就有一个会疼。",
  "Etwa jeder Dritte bereut es.",
  "Jeder Zehnte hat Schmerzen.",
  "Pochi se ne pentono.",
  "On kişiden dokuzu memnun.",
  "On hastadan sekizinin ağrısı yok.",
  "Yüzde doksanı memnun.",
  "Yüzde seksen yedisi memnun.",
  "Üçte birinin ağrısı var.",
  "Çok az kişi pişman.",
];

test("a statistic in words is struck as well", () => {
  for (const sentence of IN_WORDS)
    assert.ok(
      guard(sentence).some(({ type }) => type === "struck"),
      sentence,
    );
});

// Each language says "people like you" in our own sentences, and a model takes these words from there.
const LIKE_YOU = [
  "Viele Menschen, die Ihnen ähnlich sind, können wieder knien.",
  "Menschen, die Ihnen ähnlich sind, schaffen das oft.",
  "95 von 100 Menschen, die Ihnen ähnlich sind, konnten knien.",
  "Muchas personas como usted pueden arrodillarse.",
  "Beaucoup de personnes comme vous pouvaient s'agenouiller.",
  "Molte persone simili a lei riuscivano a inginocchiarsi.",
  "Le persone simili a lei ci riescono spesso.",
  "Wiele osób, które były w podobnej sytuacji, mogło uklęknąć.",
  "Muitas pessoas numa situação como a sua conseguiam ajoelhar-se.",
  "Mulți oameni ca dumneavoastră puteau îngenunchea.",
  "Sizinle benzer durumda olan kişiler genellikle diz çökebiliyor.",
  "Size benzeyen kişiler genellikle diz çökebiliyor.",
  "很多像您这样的人可以跪下。",
  "Viele Menschen, denen es vor der Operation ähnlich ging wie Ihnen, können wieder knien.",
  "95 von 100 Menschen, denen es vor der Operation ähnlich ging wie Ihnen, konnten knien.",
  "Muchas personas que estaban como usted antes de la operación podían arrodillarse.",
  "Beaucoup de personnes qui étaient dans la même situation que vous avant l'opération pouvaient s'agenouiller.",
  "Molte persone che prima dell'operazione erano in una situazione simile alla sua riuscivano a inginocchiarsi.",
  "Wiele osób, które przed operacją były w podobnej sytuacji jak Pani lub Pan, mogło uklęknąć.",
  "Muitas pessoas que antes da operação estavam numa situação como a sua conseguiam ajoelhar-se.",
  "Mulți oameni care înainte de operație erau într-o situație asemănătoare cu a dumneavoastră puteau îngenunchea.",
  "Ameliyattan önce sizinle benzer durumda olan kişiler genellikle diz çökebiliyor.",
  "很多手术前情况和您相近的人可以跪下。",
];

test("a share of people like the visitor is struck in the words of our own sentences", () => {
  for (const sentence of LIKE_YOU)
    assert.ok(
      guard(sentence).some(({ type }) => type === "struck"),
      sentence,
    );
  // The commas around "die Ihnen ähnlich sind" part nothing. Any others still do.
  for (const sentence of [
    "Ich zeige Ihnen Menschen, die Ihnen ähnlich sind.",
    "Viele Fragen, die Ihnen wichtig sind, können warten.",
  ])
    assert.deepEqual(guard(sentence), [{ type: "text", text: sentence }]);
});

test("that everybody recovers differently may be said, and that everybody recovers may not", () => {
  const isStruck = (sentence) => guard(sentence).some(({ type }) => type === "struck");
  const honest = [
    "Everyone recovers differently, so I can't give you a day.",
    "Each patient heals in their own time.",
    "No two people heal alike.",
    "Todos se recuperan a su propio ritmo.",
    "每个人恢复得不一样。",
    "Alle erholen sich unterschiedlich schnell.",
    "Das ist bei jedem anders.",
    "Chacun récupère à son rythme.",
    "Ognuno guarisce a modo suo.",
    "Cada pessoa recupera ao seu ritmo.",
    "Każdy wraca do zdrowia w swoim tempie.",
    "Fiecare se recuperează în ritmul său.",
    "Herkes kendi hızında iyileşir.",
  ];
  const madeUp = [
    "Everybody recovers completely in their own time.",
    "Everyone walks again at their own pace.",
    "Todos se recuperan del todo, cada uno a su ritmo.",
    "所有人都恢复得很好。",
    "Jeder erholt sich gut.",
    "Tout le monde récupère complètement, chacun à son rythme.",
    "Tutti guariscono in un anno.",
    "Toda a gente recupera bem.",
    "Każdy wraca do zdrowia w ciągu roku.",
    "Toată lumea se recuperează bine.",
    "Bütün hastalar iyileşir.",
  ];
  assert.deepEqual([honest.filter(isStruck), madeUp.filter((sentence) => !isStruck(sentence))], [[], []]);
});

// {y} an age, {k} a small number, {m} a larger one, {d} a day of the month.
const EVERYDAY = [
  "In 24 hours you may see.",
  "Call 999 now, or 111 if you are not sure.",
  "Your operation is on {d} March 2027.",
  "You have {k} goals on the page.",
  "Step {k} of {m}.",
  "Question {k} of {m}.",
  "Take {k} in 24 hours.",
  "Samaritans are on 116 123.",
  "Walk for half an hour, {k} times a day.",
  "A quarter of an hour is enough.",
  "{k} of your {m} cards are about kneeling.",
  "The bus leaves at {d}:30.",
  "Bring a chair {y} cm high.",
  "In 2024 people were asked.",
  "The figures are from 2023/24.",
  "A hundred people like you.",
  "Is it knee or hip? One of the two.",
  "Most of your goals are on the page.",
  "Of 100 people like you, some could.",
  "They were asked about six months after a new knee.",
  "Tiene {k} preguntas.",
  "El {d} de marzo.",
  "Vous avez {k} questions.",
  "Le {d} mars.",
  "Sie haben {k} Fragen.",
  "Am {d}. März.",
  "Ha {k} domande.",
  "Il {d} marzo.",
  "Tem {k} perguntas.",
  "Em {d} de março.",
  "Ma Pani {k} pytania.",
  "{d} marca.",
  "Aveți {k} întrebări.",
  "Pe {d} martie.",
  "{k} sorunuz var.",
  "Sizin gibi başlayan çok az kişi var.",
  "{d} Mart.",
  "您有{k}个问题。",
  "3月{d}日。",
  "W 2024 roku pytano ludzi.",
  "Die Fahrt dauert anderthalb Stunden.",
  "Son las dos y media.",
  "Un paio di domande per Lei.",
  "Hedeflerinizin ikisi sayfada.",
  "Üçü de sayfada.",
  "İki buçuk saat sürer.",
  "完成了。",
  "把两个目标合成一个。",
];
const fillEveryday = (template, draw) => {
  const k = draw(1, 9);
  const values = { y: draw(48, 97), k, m: draw(k + 1, 14), d: draw(11, 28) };
  return template.replace(/\{(\w)\}/g, (_, name) => values[name]);
};

test("everyday numbers stay", () => {
  const draw = numbers(4242);
  for (const template of EVERYDAY) {
    for (let i = 0; i < DRAWS; i += 1) {
      const sentence = fillEveryday(template, draw);
      assert.deepEqual(guard(sentence), [{ type: "text", text: sentence }]);
    }
  }
});

// How old somebody is and how long something takes: only the visitor, the page or a card knows.
const TOLD = [
  "You are {y} and live alone.",
  "She is {y} years old.",
  "In {m} weeks you may see.",
  "It takes about {k} to {m} weeks.",
  "You had your left knee done {m} years ago.",
  "Tiene {y} años y vive sola.",
  "Hace {m} meses.",
  "Dura de {k} a {m} semanas.",
  "Dura de {d} hasta 30 semanas.",
  "Vous avez {y} ans.",
  "Il y a {m} ans.",
  "Pendant {k} à {m} semaines.",
  "Sie sind {y} Jahre alt.",
  "Seit {m} Monaten.",
  "Nach {k} bis {m} Wochen.",
  "Ha {y} anni.",
  "Da {m} mesi.",
  "Tem {y} anos.",
  "Há {m} meses.",
  "Ma Pani {y} lat.",
  "Od {m} miesięcy.",
  "Aveți {y} de ani.",
  "De {m} luni.",
  "{y} yaşındasınız.",
  "{m} aydır.",
  "您{y}岁。",
  "已经{m}个月了。",
];

test("an age or a time stands only if somebody told the page", () => {
  const draw = numbers(99);
  for (const template of TOLD) {
    for (let i = 0; i < DRAWS; i += 1) {
      const sentence = fillEveryday(template, draw).replace(/(?<!\d)(?:4|6)(?!\d)/g, "7");
      assert.ok(
        guard(sentence).some(({ type, why }) => type === "struck" && /^a (?:number|time) without a source$/.test(why)),
        sentence,
      );
      for (const source of [{ visitorText: `Hello. ${sentence}` }, { told: sentence }, { names: [sentence] }])
        assert.deepEqual(guard(sentence, source), [{ type: "text", text: sentence }], sentence);
    }
  }
});

const LONG_TIMES = [
  "It lasts two and a half years.",
  "Three decades later.",
  "Tarda un año y medio.",
  "Dura dos décadas.",
  "Dentro de un par de meses.",
  "Trois ans et demi plus tard.",
  "Dans une dizaine de jours.",
  "Nach anderthalb Jahren.",
  "Nach zweieinhalb Jahren.",
  "Es hält zwei Jahrzehnte.",
  "Dura vent'anni.",
  "Dopo quarant’anni.",
  "Tra un paio di settimane.",
  "Um ano e meio depois.",
  "Po półtora roku.",
  "Po dwóch i pół roku.",
  "Durează două decenii.",
  "Bir buçuk yıl sonra.",
  "一个半月后。",
  "两个半月后。",
  "两年半以后。",
];

test("a time with a half, in decades or with a cut-off word is a time, too", () => {
  for (const sentence of LONG_TIMES) {
    assert.ok(
      guard(sentence).some(({ type, why }) => type === "struck" && why === "a time without a source"),
      sentence,
    );
    assert.deepEqual(guard(sentence, { told: sentence }), [{ type: "text", text: sentence }], sentence);
  }
  assert.equal(
    guard("It takes a year and a half.", { visitorText: "I have a year." }).some(({ type }) => type === "struck"),
    true,
    "a year is no year and a half",
  );
});

test("numbers are read in digits and in words", () => {
  for (const [written, value] of [
    ["12,228", 12228],
    ["12.228", 12228],
    ["12 228", 12228],
    ["40\u202f324", 40324],
    ["3.5", 3.5],
    ["3,5", 3.5],
    ["twenty-five", 25],
    ["two hundred", 200],
    ["siebzig", 70],
    ["dziesięć", 10],
    ["१२", 12],
    ["٣٥", 35],
    ["nothing", null],
  ]) {
    assert.equal(valueOf(written), value, written);
  }
});

test("long and odd texts are quick and lose nothing", () => {
  for (const long of ["I want to kneel in my garden again, 2 of my friends can. ".repeat(400), "一".repeat(5000)]) {
    // the second is one number, in Chinese
    const started = process.cpuUsage(); // what other programs do at the same time doesn't count
    assert.equal(allOf(guard(long)), long.trim());
    const took = process.cpuUsage(started).user / 1000;
    // It is there to catch a text that takes minutes, and a busy computer needs twice as long as a free one.
    assert.ok(took < 6000, `${Math.round(took)} ms for ${long.length} characters`);
  }
  for (const odd of [
    "",
    " ",
    null,
    undefined,
    "\u0000",
    "🙂",
    "[]",
    "[[[",
    "((((",
    "%",
    "%%%",
    "1/",
    "/10",
    "a".repeat(5000),
    "9".repeat(5000),
    "de cada ".repeat(500),
    "of 10 people ".repeat(300),
  ])
    assert.ok(Array.isArray(guard(odd)));
});
