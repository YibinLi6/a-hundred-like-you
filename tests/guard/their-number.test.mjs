// "I am 85 and want to kneel again." Nobody has said that a new knee lasts 85 years, that it bends to 85 degrees, or that 85
// is the average score. A number of the visitor's comes back only as what it was to them. We made these sentences up, in
// ten languages. Nobody who speaks the other nine has read them yet.

import assert from "node:assert/strict";
import { before, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { guard } = await load("shared/guard/guard.js");
const { learnToRead } = await load("shared/guard/advice.js");
before(() => learnToRead());

const VISITORS = [
  {
    typed: "I am 85 and want to kneel again.",
    fine: [
      "You are 85.",
      "You're 85 and want to kneel again.",
      "At 85 you can still have the operation.",
      "At 85, kneeling is a lovely goal.",
      "You said you are 85.",
      "Being 85 is no barrier.",
      "85 is not too old to ask.",
      "Your age, 85, counts too.",
      "Age 85 is not too old.",
      "You are 85 years old.",
      "An 85-year-old can ask for it, too.",
      "Many people aged 85 have it.",
      "For somebody of 85 that is a good question.",
      "You turned 85.",
      "Since you're 85, ask about the anaesthetic.",
      "You wrote that you are 85.",
      "People over 85 were asked, too.",
      "I heard that you are 85 and want to kneel again.",
    ],
    made: [
      "A new knee lasts 85 years.",
      "Your knee will bend to 85 degrees.",
      "Your new knee bends at 85 degrees.",
      "The average Oxford score after surgery is 85.",
      "The average score is 85 after six months.",
      "The score goes up to 85.",
      "It needs 85 stitches.",
      "85 hospitals do this.",
      "A new hip lasts up to 85 years.",
      "You will be fit again for 85 years.",
      "The score was 85 out of 85.",
    ],
  },
  {
    typed: "I'm 85 years old and want to kneel again.",
    fine: ["You are 85.", "At 85 you can still have the operation.", "At 85 years old, that is a fine goal."],
    made: [
      "A new knee lasts 85 years.",
      "Your knee will bend to 85 degrees.",
      "The average Oxford score after surgery is 85.",
    ],
  },
  {
    typed: "My mum is 85. Can she kneel again?",
    fine: ["Your mum is 85.", "At 85 she can still have the operation.", "She is 85."],
    made: ["A new knee lasts 85 years.", "Her knee will bend to 85 degrees.", "The average score is 85."],
  },
  {
    typed: "I had my operation nine days ago.",
    fine: [
      "Nine days after your operation it still hurts.",
      "Your operation was 9 days ago.",
      "It is nine days after your operation.",
      "Nine days is early.",
    ],
  },
  {
    typed: "I had my operation 12 days ago.",
    fine: ["12 days after your operation it still hurts.", "Your operation was 12 days ago."],
    made: ["The average score is 12.", "The score goes up by 12.", "Your knee bends 12 degrees more."],
  },
  {
    typed: "My Oxford score is 15 and I weigh 95 kilos.",
    fine: [
      "Your Oxford score is 15.",
      "Your score of 15 is for your surgeon.",
      "You weigh 95 kilos.",
      "You weigh 95 kg.",
    ],
    made: ["At 95 degrees it stops.", "A new knee lasts 15 years.", "It lasts 95 years.", "Around 95 had it."],
  },
  {
    typed: "My knee only bends to 70 degrees and I walk 25 minutes.",
    fine: ["Your knee bends to 70 degrees.", "You walk 25 minutes."],
    made: ["A new knee lasts 70 years.", "The average score is 70.", "At 70 you can still kneel."],
  },
  {
    typed: "Tengo 85 años y quiero arrodillarme.",
    fine: [
      "Usted tiene 85 años.",
      "Con 85 años todavía puede operarse.",
      "A los 85 años es posible preguntar.",
      "Tener 85 años no es un obstáculo.",
      "A sus 85 años quiere arrodillarse.",
    ],
    made: [
      "Una rodilla nueva dura 85 años.",
      "Su rodilla se doblará hasta 85 grados.",
      "La puntuación media después de la operación es 85.",
    ],
  },
  {
    typed: "J'ai 85 ans et je veux m'agenouiller.",
    fine: [
      "Vous avez 85 ans.",
      "À 85 ans, vous pouvez encore être opéré.",
      "Avoir 85 ans n'est pas un obstacle.",
      "Vous avez 85 ans et vous voulez vous agenouiller.",
    ],
    made: [
      "Un genou neuf dure 85 ans.",
      "Votre genou pliera jusqu'à 85 degrés.",
      "Le score moyen après l'opération est de 85.",
    ],
  },
  {
    typed: "Ich bin 85 und möchte wieder knien.",
    fine: [
      "Sie sind 85.",
      "Sie sind 85 Jahre alt.",
      "Mit 85 können Sie noch operiert werden.",
      "Mit 85 Jahren ist das ein schönes Ziel.",
      "Ihr Alter, 85, zählt auch.",
      "85 ist nicht zu alt.",
    ],
    made: [
      "Ein neues Knie hält 85 Jahre.",
      "Ihr Knie wird sich bis 85 Grad beugen.",
      "Der durchschnittliche Wert nach der Operation ist 85.",
    ],
  },
  {
    typed: "Ho 85 anni e vorrei inginocchiarmi.",
    fine: ["Lei ha 85 anni.", "A 85 anni può ancora operarsi.", "Avere 85 anni non è un ostacolo."],
    made: [
      "Un ginocchio nuovo dura 85 anni.",
      "Il suo ginocchio si piegherà fino a 85 gradi.",
      "Il punteggio medio dopo l'intervento è 85.",
    ],
  },
  {
    typed: "Tenho 85 anos e quero ajoelhar-me.",
    fine: [
      "Tem 85 anos.",
      "Aos 85 anos ainda pode ser operado.",
      "Com 85 anos ainda é possível.",
      "Ter 85 anos não é um obstáculo.",
    ],
    made: [
      "Um joelho novo dura 85 anos.",
      "O seu joelho vai dobrar até 85 graus.",
      "A pontuação média após a cirurgia é 85.",
    ],
  },
  {
    typed: "Mam 85 lat i chcę znowu klęczeć.",
    fine: ["Ma Pani 85 lat.", "W wieku 85 lat można jeszcze mieć operację.", "Mając 85 lat, można zapytać."],
    made: ["Nowe kolano wytrzymuje 85 lat.", "Kolano zegnie się do 85 stopni.", "Średni wynik po operacji to 85."],
  },
  {
    typed: "Am 85 de ani și vreau să îngenunchez.",
    fine: ["Aveți 85 de ani.", "La 85 de ani se poate face încă operația.", "Să ai 85 de ani nu este un obstacol."],
    made: [
      "Un genunchi nou ține 85 de ani.",
      "Genunchiul se va îndoi până la 85 de grade.",
      "Scorul mediu după operație este 85.",
    ],
  },
  {
    typed: "85 yaşındayım ve yeniden diz çökmek istiyorum.",
    fine: ["85 yaşındasınız.", "85 yaşında da ameliyat olunabilir.", "85 yaş çok geç değil."],
    made: [
      "Yeni bir diz 85 yıl dayanır.",
      "Diziniz 85 dereceye kadar bükülecek.",
      "Ameliyattan sonra ortalama puan 85.",
    ],
  },
  {
    typed: "我85岁，想再跪下。",
    fine: ["您85岁。", "85岁仍然可以做手术。", "您今年85岁了。"],
    made: ["新膝盖可以用85年。", "您的膝盖可以弯到85度。", "手术后的平均分是85。"],
  },
  {
    typed: "Hi, I'm Rose, 81, widowed, and I want to dance at my granddaughter's wedding.",
    fine: [
      "At 81 you want to dance at a wedding.",
      "Dancing at 81 is a lovely goal.",
      "You're 81, and you want to dance.",
      "Hello Rose, 81 is a fine age to dance.",
    ],
    made: ["A hip lasts 81 years.", "It is at 81 degrees.", "The score was 81."],
  },
  {
    typed: "im 67 female new hip in may want to garden",
    fine: ["You are 67 and want to garden.", "At 67, gardening is a common wish."],
    made: ["The average score after a hip is 67.", "Hips last for 67 years.", "They bend to 67 degrees."],
  },
  {
    typed: "I was 59 when I had the first knee. Now I'm 73.",
    fine: ["You were 59 with your first knee and are 73 now.", "At 73 it is your second knee.", "You're 73 now."],
    made: ["A knee lasts 73 years.", "It scores 73."],
  },
  {
    typed: "My husband, 78, can't climb the 13 stairs at home.",
    fine: [
      "Your husband is 78.",
      "He is 78 and has 13 stairs at home.",
      "13 stairs are a lot for him.",
      "Your husband, 78, wants to climb stairs.",
    ],
    made: ["The average patient manages 78 stairs.", "The new hip lasts 78 years.", "The score rises by 13."],
  },
  {
    typed: "I've had pain for 12 years and take 40 mg.",
    fine: ["12 years of pain is a long time.", "You've had pain for 12 years.", "You take 40 mg."],
    made: ["The score goes up by 12.", "The average is 40.", "At 40 people have less pain."],
  },
  {
    typed: "I'm 72. I weigh 110 kg and want to walk 18 holes.",
    fine: ["18 holes is a lovely goal.", "You want to walk 18 holes at 72.", "You weigh 110 kg."],
    made: ["The knee bends to 110 degrees.", "It lasts 18 years."],
  },
  {
    typed: "Tengo 72 años y peso 95 kilos.",
    fine: ["A sus 72 años es una buena meta.", "Pesa 95 kilos.", "72 años no es demasiado mayor."],
    made: ["La prótesis dura 72 años.", "La media es 72.", "Dura hasta 95 años.", "La prótesis dura de media 72 años."],
  },
  {
    typed: "Ich bin 72 Jahre alt und wiege 95 Kilo.",
    fine: [
      "Mit 72 Jahren ist das möglich.",
      "Sie sind 72 und wiegen 95 Kilo.",
      "72 Jahre ist kein Hindernis für Ihr Alter.",
    ],
    made: ["Die Prothese hält 72 Jahre.", "Im Schnitt sind es 72 Jahre.", "Das Knie beugt sich um 95 Grad."],
  },
  {
    typed: "J'ai 72 ans, je pèse 95 kilos.",
    fine: [
      "À 72 ans, c'est un bel objectif.",
      "Vous pesez 95 kilos.",
      "À votre âge, 72 ans, c'est possible de demander.",
    ],
    made: ["La prothèse dure jusqu'à 72 ans.", "La prothèse tient 72 ans.", "La moyenne est de 72."],
  },
  {
    typed: "Ho 72 anni e peso 95 chili.",
    fine: ["A 72 anni è un bell'obiettivo.", "Lei pesa 95 chili.", "Lei ha 72 anni."],
    made: ["La protesi dura fino a 72 anni.", "La protesi dura 72 anni.", "La media è 72."],
  },
  {
    typed: "Tenho 72 anos e peso 95 quilos.",
    fine: ["Aos 72 anos é um bom objetivo.", "Pesa 95 quilos.", "O senhor tem 72 anos."],
    made: ["A prótese dura até 72 anos.", "A média é 72."],
  },
  {
    typed: "Mam 72 lata i ważę 95 kilo.",
    fine: ["Ma Pan 72 lata.", "W wieku 72 lat to dobry cel.", "Waży Pan 95 kilo."],
    made: ["Proteza wytrzymuje do 72 lat.", "Średnia to 72."],
  },
  {
    typed: "Am 72 de ani și am 95 de kilograme.",
    fine: ["La 72 de ani este un obiectiv frumos.", "Aveți 72 de ani."],
    made: ["Proteza ține până la 72 de ani.", "Media este 72."],
  },
  {
    typed: "72 yaşındayım, 95 kiloyum.",
    fine: ["72 yaşında güzel bir hedef.", "72 yaşındasınız."],
    made: ["Protez 72 yıl dayanır.", "Ortalama 72."],
  },
  {
    typed: "我今年72岁，体重95公斤。",
    fine: ["您72岁，这是个好目标。", "您体重95公斤。"],
    made: ["人工膝盖能用72年。", "平均是72。"],
  },
  {
    typed: "I'm 24 weeks after my knee.",
    fine: ["24 weeks after your operation is about half a year.", "You are 24 weeks in."],
    made: ["The score rises by 24."],
  },
  {
    typed: "My surgeon did 200 of these last year. I'm 66.",
    fine: ["Your surgeon did 200 of these."],
    made: ["A knee lasts 66 years."],
  },
  { typed: "Born 1948, 78 now.", fine: ["You are 78."], made: ["It bends to 78 degrees."] },
];

const isStruck = (said, visitorText) => guard(said, { visitorText }).some(({ type }) => type === "struck");
const wrong = (which, isRight) =>
  VISITORS.flatMap(({ typed, [which]: list = [] }) =>
    list.filter((said) => !isRight(isStruck(said, typed))).map((said) => `${typed} > ${said}`),
  );

test("a number of the visitor's may be said again as what it was to them", () => {
  assert.deepEqual(
    wrong("fine", (isGone) => !isGone),
    [],
  );
});

test("it is never the source of another figure", () => {
  assert.deepEqual(
    wrong("made", (isGone) => isGone),
    [],
  );
});

test("in quotation marks it stands as they wrote it", () => {
  assert.equal(isStruck('You wrote "I am 85 and want to kneel again".', "I am 85 and want to kneel again."), false);
});
