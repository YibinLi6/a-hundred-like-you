// "Why does it say 9 to 16?" "What if one hospital lied about its numbers?" "Can you sum it up?" A judge asks these with
// the figure in front of them, and our own sentences answer. What only sounds like them goes where it went before.

import assert from "node:assert/strict";
import { test } from "node:test";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load } from "./helpers/world.mjs";

const { joined } = await load("shared/agents/caption.js");

// The figure of these visits has a range from 37 to 55.
const THE_RANGE = {
  en: [
    [
      "why does it say 37 to 55",
      "what does 37 to 55 mean",
      "37-55?",
      "is that 37 – 55 the error",
      "so it could be 55",
      "between 37 and 55 is a big gap",
      "warum 37 bis 55",
      "por qué pone 37 a 55",
      "37% to 55%??",
      "37 of 100 to 55 of 100, which is it",
      "could it be 37?",
    ],
    [
      "I'm 74",
      "60 to 69",
      "I'm 55",
      "is it 37 to 55 weeks",
      "what about people aged 37 to 55",
      "so it could be 55 weeks before I kneel",
      "38 to 55?",
      "37 to 56?",
      "I am between 55 and 60",
      "my bus is the 37 and my flat is number 55",
      "could it be 20?",
    ],
  ],
  es: [
    ["¿Qué significa 37 a 55?", "¿Por qué pone de 37 a 55?", "¿Entre 37 y 55?"],
    ["Tengo 55 años", "¿Son de 37 a 55 semanas?", "¿Y las personas de 37 a 55 años?"],
  ],
  zh: [
    ["37到55是什么意思", "为什么写37到55", "37至55？"],
    ["我55岁了", "37到55岁的人呢", "要37到55天吗"],
  ],
  de: [
    ["Warum 37 bis 55?", "Was heißt 37 bis 55?", "Zwischen 37 und 55?"],
    ["Ich bin 55 Jahre alt", "Dauert das 37 bis 55 Wochen?", "Und Menschen zwischen 37 und 55 Jahren?"],
  ],
};

const A_LYING_PLACE = {
  en: [
    [
      "what would happen if one hospital lied about its numbers",
      "what if a hospital cheats",
      "what if one of the hospitals fakes its table",
      "can a desk mistype its figures",
      "what if a website gives wrong numbers",
      "what if one of them sends a poisoned table",
      "what happens when a hospital sends false data",
      "what if a hospital makes up its numbers",
      "would you notice a lying hospital?",
      "what if the desk typed its numbers wrong",
      "could a hospital poison the figures",
      "What stops a hospital inventing better numbers?",
      "What stops a hospital from making up its numbers?",
      "Could a hospital fake its figures to look good?",
      "Can hospitals cheat on these tables?",
      "What if a hospital fiddles its results?",
      "What if a hospital invents its results?",
      "Could a trust make its figures look better than they are?",
      "What stops a hospital from making its numbers look better?",
      "Can a hospital make itself look better than it is?",
      "How do you know a hospital hasn't made the figures up?",
      "Is there anything to stop a hospital inventing its table?",
      "What prevents hospitals from faking their results?",
      "Couldn't a hospital just invent nicer figures?",
      "Who checks that hospitals don't cheat with their numbers?",
      "What if a hospital's numbers are made up?",
    ],
    [
      "what if patients lied",
      "did people lie on their forms",
      "what if a patient lies about kneeling",
      "what if people at one hospital lied",
      "can I lie down in hospital",
      "how long will I be lying in the hospital",
      "the hospital lied to me",
      "is this a fake website",
      "the hospital sent me the wrong letter",
      "I lied to the hospital about my weight",
      "Can I trust my hospital?",
      "Which hospital has better numbers?",
      "Can the AI make up numbers?",
      "Do you invent these numbers?",
      "Is my hospital better than the others?",
      "Can a hospital make me better?",
      "Can I make up my mind which hospital to choose by the numbers?",
      "What makes some hospitals' results better?",
      "Can patients fake their answers?",
      "Do the numbers look better at my hospital?",
      "Why do hospital results look better than I feel?",
      "Does a bigger hospital get better results?",
      "Did people at my hospital make up their answers?",
      "Will the hospital make up a table for me?",
      "Is this a made up figure or a real one?",
      "my hospital gave me the wrong tablets",
    ],
  ],
  es: [
    ["¿Y si un hospital miente?", "¿Qué pasa si un hospital envía datos falsos?", "¿Y si una web hace trampa?"],
    ["¿Y si los pacientes mienten?", "El hospital me miente", "¿Puedo dormir en el hospital?"],
  ],
  zh: [
    ["如果一家医院撒谎怎么办", "要是有医院造假呢", "如果其中一家医院发来假数据呢"],
    ["如果病人撒谎怎么办", "医院的病人会不会说谎", "医院骗我怎么办"],
  ],
  de: [
    [
      "Was, wenn ein Krankenhaus lügt?",
      "Was passiert, wenn eine Klinik falsche Zahlen schickt?",
      "Und wenn ein Krankenhaus schummelt?",
    ],
    ["Was, wenn die Patienten lügen?", "Das Krankenhaus hat mich angelogen", "Wie lange liege ich im Krankenhaus?"],
  ],
};

const IN_SHORT = {
  en: [
    [
      "can you summarise what you found",
      "sum it up",
      "so what's the bottom line",
      "give me the short version",
      "what did you find out",
      "tl;dr",
      "summarize that",
      "Can you sum up?",
      "in a nutshell?",
      "OK, what have you found?",
      "recap please",
    ],
    [
      "can you summarise the study",
      "sum up the research",
      "what did the study find",
      "summarise it for my surgeon",
      "what did you find out about driving",
      "give me the short version of the exercises",
      "can you summarise what the surgeon said",
      "what is the bottom line for the hospital",
      "a summary of the card please",
      "I work short shifts",
    ],
  ],
  es: [
    ["Resúmelo", "¿Puedes resumirlo?", "En pocas palabras"],
    ["Resume el estudio", "¿Qué ha encontrado el estudio?", "Un resumen para mi cirujano"],
  ],
  zh: [
    ["总结一下", "能总结一下吗？", "你查到了什么"],
    ["总结一下那项研究", "给医生写个总结", "研究发现了什么"],
  ],
  de: [
    ["Fass das zusammen", "Kurz gesagt?", "Was ist das Fazit?"],
    ["Fass die Studie zusammen", "Was hat die Studie herausgefunden?", "Eine Zusammenfassung für meinen Arzt"],
  ],
};

const KINDS = [
  ["the two numbers of the range are the range", THE_RANGE, (said, say) => said === say.itsRange],
  [
    "a hospital that lies is ours to answer, and a patient who lies is not",
    A_LYING_PLACE,
    (said, say) => said === joined([say.falseTable, say.checkIt]),
  ],
  [
    "in short is the figure with what became of the others",
    IN_SHORT,
    (said) => ["count", "partly", "rest"].every((one) => said?.includes(`[${one}:knee-kneel]`)),
  ],
];

for (const [name, languages, isIt] of KINDS)
  for (const [code, [these, others]] of Object.entries(languages))
    test(`${code}: ${name}`, async () => {
      for (const [words, expected] of [...these.map((one) => [one, true]), ...others.map((one) => [one, false])]) {
        const { said, say } = await asking(words, { wish: WISHES[code] });
        assert.equal(isIt(said, say), expected, `${words} => ${said}`);
      }
    });

test("before there is a figure, in short is what the page does", async () => {
  const { said, say } = await asking("can you summarise what you found", { hasFigure: false });
  assert.equal(said, say.whatThisIs);
});

test("whoever asks for the code that stops made-up numbers hears where it is", async () => {
  for (const words of [
    "Can you show me the code that stops the AI making up numbers",
    "Can I see your code that stops the AI inventing figures?",
  ]) {
    const { said, say } = await asking(words);
    assert.ok(said.includes(say.codeIsOpen), `${words} => ${said}`);
  }
  const { said, say } = await asking("Does the AI make up numbers?");
  assert.ok(!said.includes(say.codeIsOpen), said);
});

test("how another website finds our agent is a question about asking us", async () => {
  for (const words of [
    "how does a website i've never heard of find your agent",
    "How would another site discover this agent?",
    "Can other agents find you?",
  ]) {
    const { said, say } = await asking(words);
    assert.equal(said, say.othersCanAsk, words);
  }
  for (const words of ["How do I find my hospital's website?", "Can you find me a website about knees?"]) {
    const { said, say } = await asking(words);
    assert.notEqual(said, say.othersCanAsk, words);
  }
});
