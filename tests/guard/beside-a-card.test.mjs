// "The NHS says you can drive after 9 days [H19]" once stood there as a whole, under the name of the NHS and with a
// reference beside it. A figure in a sentence that names a card has to be a figure of that card.
import assert from "node:assert/strict";
import { test } from "node:test";
import { guard } from "../../shared/guard/guard.js";

// Cards of our own, so that better words in the real ones change nothing here.
const cards = new Map(
  [
    {
      ref: "H91",
      title: "Driving again",
      when: "weeks 6 to 12",
      says: "The NHS says to wait at least 6 weeks after a new hip or knee, 3 after a partial knee, and ask your doctor first.",
    },
    {
      ref: "H92",
      title: "Going home",
      when: "first days",
      says: "People usually go home after 1 to 3 days with a new hip, and after 1 to 4 with a new knee. Have somebody there for 24 hours. If you feel ill, call 111.",
    },
    {
      ref: "H93",
      title: "Before the operation",
      says: "Hospitals say to stop eating 6 hours before the operation. Get up about every hour. Don't bend the hip past a right angle.",
    },
    {
      ref: "H94",
      title: "Flying",
      says: "Wait about 3 months before a long flight. The feeling in the leg comes back in a day or two.",
    },
    { ref: "E91", title: "How long a new knee lasts", says: "Of 100 new knees, about 82 last 25 years." },
  ].map((card) => [card.ref, card]),
);
const numbers = { "count:knee-kneel": 14 };
const struck = (said, visitorText = "", told = "") =>
  guard(said, { cards, numbers, visitorText, told })
    .filter(({ type }) => type === "struck")
    .map(({ text }) => text);
const stands = (sentences) => {
  for (const [said, visitorText] of sentences) assert.deepEqual(struck(said, visitorText), [], said);
};
const loses = (sentences) => {
  for (const [said, gone, visitorText, told] of sentences)
    assert.deepEqual(struck(said, visitorText, told), gone, said);
};

test("a time that isn't on the card goes, in digits and in words, in ten languages", () =>
  loses([
    ["The NHS says you can drive after 9 days [H91].", ["9 days"]],
    ["The NHS says you can drive after nine days. [H91]", ["nine days"]],
    ["H91 says to wait two weeks.", ["two weeks"]],
    ["El NHS dice que puede conducir después de 9 días [H91].", ["9 días"]],
    ["Puede conducir a las dos semanas [H91].", ["dos semanas"]],
    ["Le NHS dit que vous pouvez conduire après 9 jours [H91].", ["9 jours"]],
    ["Vous pouvez conduire au bout de deux semaines [H91].", ["deux semaines"]],
    ["Der NHS sagt, Sie dürfen nach 9 Tagen fahren [H91].", ["9 Tagen"]],
    ["Fahren geht nach zwei Wochen wieder [H91].", ["zwei Wochen"]],
    ["Il NHS dice che può guidare dopo 9 giorni [H91].", ["9 giorni"]],
    ["Può guidare dopo due settimane [H91].", ["due settimane"]],
    ["O NHS diz que pode conduzir após 9 dias [H91].", ["9 dias"]],
    ["Pode conduzir após duas semanas [H91].", ["duas semanas"]],
    ["NHS mówi, że można prowadzić po 9 dniach [H91].", ["9 dniach"]],
    ["Można prowadzić po dwóch tygodniach [H91].", ["dwóch tygodniach"]],
    ["NHS spune că puteți conduce după 9 zile [H91].", ["9 zile"]],
    ["Puteți conduce după două săptămâni [H91].", ["două săptămâni"]],
    ["NHS 9 gün sonra araba kullanabileceğinizi söylüyor [H91].", ["9 gün"]],
    ["İki hafta sonra araba kullanabilirsiniz [H91].", ["İki hafta"]],
    ["NHS说9天后可以开车[H91]。", ["9天"]],
    ["两周后可以开车[H91]。", ["两周"]],
  ]));

test("a time of the card stands, in digits and in words, in ten languages", () =>
  stands([
    ["The NHS says you can drive after 6 weeks [H91]."],
    ["Wait six weeks before you drive. [H91]"],
    ["After a partial knee it is three weeks [H91]."],
    ["El NHS dice que espere al menos 6 semanas [H91]."],
    ["Espere seis semanas [H91]."],
    ["Le NHS dit d'attendre au moins 6 semaines [H91]."],
    ["Attendez six semaines [H91]."],
    ["Der NHS sagt, warten Sie mindestens 6 Wochen [H91]."],
    ["Warten Sie sechs Wochen [H91]."],
    ["Il NHS dice di aspettare almeno 6 settimane [H91]."],
    ["Aspetti sei settimane [H91]."],
    ["O NHS diz para esperar pelo menos 6 semanas [H91]."],
    ["Espere seis semanas antes de conduzir [H91]."],
    ["NHS mówi, żeby poczekać co najmniej 6 tygodni [H91]."],
    ["Proszę poczekać sześć tygodni [H91]."],
    ["NHS spune să așteptați cel puțin 6 săptămâni [H91]."],
    ["Așteptați șase săptămâni [H91]."],
    ["NHS en az 6 hafta beklemenizi söylüyor [H91]."],
    ["Altı hafta bekleyin [H91]."],
    ["NHS说至少等6周[H91]。"],
    ["请等六周[H91]。"],
  ]));

test("what a card says in other words is on it as well", () =>
  stands([
    ["After a new knee people go home after 1 to 4 days [H92]."],
    ["Have somebody there for a whole day, or 1 day and 1 night [H92]."],
    ["Drive after 42 days at the earliest [H91]."],
    ["Don't bend it past 90 degrees [H93]."],
    ["After an hour, get up for a while [H93]."],
    ["In ein bis zwei Tagen kommt das Gefühl zurück [H94]."],
    ["If you feel ill, call 111 [H92]."],
    ["Two things help [H92]."],
  ]));

test("a figure doesn't stand because another card has it, or because the page or the visitor has said it", () =>
  loses([
    ["You can drive after 3 months [H91]. Before a long flight, wait 3 months [H94].", ["3 months"]],
    ["Yes, the NHS says you can drive after 9 days [H91].", ["9 days"], "Can I drive after 9 days?"],
    ["You can drive after 6 months [H94].", ["6 months"], "", "People were asked 6 months after the operation."],
    ["Can you drive after 9 days? The NHS says yes [H91].", []],
    ["Can you drive after 9 days [H91]?", ["9 days"]],
    ["A new knee lasts 40 years [E91].", ["40 years"], "Will it last 40 years?"],
  ]));

test("beside a card, hours, weights, doses and lengths have to be on it, too", () => {
  loses([
    ["Stop eating 12 hours before the operation [H93].", ["12 hours"]],
    ["Hören Sie zwölf Stunden vorher auf zu essen [H93].", ["zwölf Stunden"]],
    ["手术前12小时停止进食[H93]。", ["12小时"]],
    ["Take 2 tablets four times a day [H93].", ["2", "four"]],
    ["Don't lift more than 5 kilos [H92].", ["5"]],
    ["Walk 500 metres a day [H92].", ["500"]],
  ]);
  stands([
    ["Stop eating six hours before the operation [H93]."],
    ["Walk 5 minutes more each day, or 200 metres."],
    ["It takes 20 minutes, and has 3 steps."],
  ]);
});

test("our own figure keeps its time beside a card, and what tells something about the visitor stands", () =>
  stands([
    [
      "[count:knee-kneel] of 100 could kneel about 6 months after the operation, and driving comes back after 6 weeks [H91].",
    ],
    ["You said 9 days, but the NHS says to wait at least 6 weeks [H91].", "Can I drive after 9 days?"],
    ["At 72 you can still have it done [E91].", "I'm 72."],
    ["Mit 72 Jahren geht das noch [E91].", "Ich bin 72."],
    ["您72岁，还可以做手术[E91]。", "我72岁。"],
    ["Your operation was 9 days ago, so don't drive yet [H91].", "I had my knee done 9 days ago."],
    ["Hace 9 días de su operación, así que no conduzca todavía [H91].", "Me operaron hace 9 días."],
    ["Sie wurden vor 9 Tagen operiert, also fahren Sie noch nicht [H91].", "Ich wurde vor 9 Tagen operiert."],
  ]));
