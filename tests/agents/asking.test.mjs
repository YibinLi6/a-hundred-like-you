// Many people leave out the question mark. Then the words that begin a question have to tell it from a remark, and the
// same words often begin both: "cuando puedo conducir" and "cuando ando mucho". The sentences are our own.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { asksOpenly, isQuestion } = await load("shared/agents/questions.js");
const { toldIn } = await load("shared/agents/questions.js");

const ASKS = {
  en: [
    "how long does it take",
    "front crawl ok",
    "a numb patch beside the scar, normal",
    "forgot to take my tablet",
    "I don't know when I may drive",
    "physio or exercises at home, which is better",
    "it still puffs up, is that normal",
    "I'm only 48, won't it wear out",
    "Dad is up every night since the operation, help",
    "can't tie my shoes, please help me!",
    "I'm a baker, when am I back at work",
    "I'm a baker, back on the job when",
  ],
  es: [
    "cuanto tiempo tarda en curarse",
    "puedo dormir de lado",
    "tengo que llevar algo al hospital",
    "es normal que se hinche",
    "vuelvo cuándo al trabajo",
    "soy panadero, vuelvo al trabajo cuándo",
    "cuándo regreso al trabajo",
  ],
  fr: [
    "combien de temps ça dure",
    "quand est-ce que je peux conduire",
    "c'est normal que ça gonfle",
    "je suis boulanger, je reprends quand le boulot",
    "je peux conduire quand",
    "on reprend le boulot quand après ça",
  ],
  de: ["wann darf ich baden", "darf ich auf der Seite schlafen", "wie weh tut das nach der Operation"],
  it: [
    "quando posso fare la doccia",
    "posso dormire su un fianco",
    "devo portare qualcosa in ospedale",
    "torno al lavoro quando",
    "quando rientro al lavoro",
  ],
  pt: [
    "quando posso conduzir",
    "posso dormir de lado",
    "tenho de levar alguma coisa para o hospital",
    "volto quando ao trabalho",
  ],
  pl: [
    "kiedy mogę prowadzić",
    "czy mogę spać na boku",
    "trzeba coś zabrać do szpitala",
    "jestem piekarzem, kiedy wracam do roboty",
    "do pracy kiedy",
    "jak bardzo boli po operacji",
  ],
  ro: [
    "când pot să conduc",
    "pot să dorm pe o parte",
    "trebuie să iau ceva la spital",
    "când mă întorc la lucru",
    "mă întorc la muncă când",
    "auzi, cât mă doare după operația de genunchi",
    "cât doare",
  ],
  tr: ["ne zaman araba kullanabilirim", "yan yatabilir miyim"],
  zh: ["多久能开车", "可以侧着睡吗", "能不能侧着睡", "膝盖手术后有多疼"],
};

const TELLS = {
  en: [
    "I'm ok",
    "back to normal",
    "when I walk far it swells",
    "I can't sleep",
    "it's hard, isn't it",
    "I love my garden, don't you worry",
    "my wife does it all, she's a great help",
    "nothing seems to help",
    "I don't remember when",
  ],
  es: [
    "cuando ando mucho se me hincha",
    "no puedo dormir",
    "en unas cuantas semanas me operan",
    "me duele de vez en cuando",
    "vuelvo cuando la rodilla me deja",
  ],
  fr: [
    "quand je marche, ça gonfle",
    "je ne peux pas dormir",
    "je reprends quand même le boulot lundi",
    "ça peut faire mal n'importe quand",
    "je sors quand le soleil brille",
  ],
  de: ["wenn ich viel laufe, schwillt es an", "ich kann nicht schlafen"],
  it: [
    "quando cammino si gonfia",
    "non riesco a dormire",
    "ho dolore di quando in quando",
    "torno quando il dolore passa",
  ],
  pt: ["quando ando muito, incha", "não consigo dormir", "dói de vez em quando", "volto quando a dor passar"],
  pl: ["kiedy chodzę, puchnie", "nie mogę spać", "boli, kiedy wracam z pracy", "mało kiedy"],
  ro: [
    "când merg mult, se umflă",
    "nu pot să dorm",
    "mă doare din când în când",
    "mă doare când mă întorc pe o parte",
    "nu știi cât mă doare genunchiul",
  ],
  tr: ["çok yürüyünce şişiyor", "uyuyamıyorum"],
  zh: ["走多了就肿", "什么都做不了", "没多久就做手术了", "我还是走不远", "别提有多疼了", "没多疼"],
};

// What somebody has to do begins like a question about it.
const A_DUTY = {
  es: ["Tengo que conducir todos los días.", "Debo cuidar de mi marido.", "Hay que subir tres pisos."],
  it: ["Devo guidare per lavoro.", "Mi serve la macchina per lavorare."],
  pt: ["Tenho que tratar da minha mãe.", "Preciso do carro todos os dias."],
  pl: ["Trzeba wejść na trzecie piętro."],
  ro: ["Trebuie să conduc la serviciu."],
};

for (const [code, sentences] of Object.entries(ASKS))
  test(`a question without its mark is one: ${code}`, () => {
    for (const sentence of sentences) assert.equal(isQuestion(sentence), true, sentence);
  });

for (const [code, sentences] of Object.entries(TELLS))
  test(`a remark that begins alike is none: ${code}`, () => {
    for (const sentence of [...sentences, ...sentences.map((one) => `${one}${code === "zh" ? "。" : "."}`)])
      assert.equal(asksOpenly(sentence), false, sentence);
  });

for (const [code, sentences] of Object.entries(A_DUTY))
  test(`a duty with a full stop is told, and with a question mark it is asked: ${code}`, () => {
    for (const sentence of sentences) {
      assert.deepEqual(toldIn(sentence), [sentence]);
      assert.equal(asksOpenly(sentence.replace(/\.$/, "?")), true, sentence);
    }
  });
