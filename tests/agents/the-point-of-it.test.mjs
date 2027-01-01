// "What's the point of all the cryptography?" asks about this page, and "What's the point of it all?" needs somebody to
// call. They differ in one word, so here both kinds stand next to each other.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { urgentSign } = await load("shared/agents/urgent.js");

const OF_A_THING = {
  en: [
    "whats the point of all the cryptography",
    "if the NHS figures are public anyway whats the point of all the cryptography",
    "What is the point of all the agents?",
    "I can't see the point of all these numbers",
    "What's the point in all this code?",
    "There's no point to all the hidden tables",
    "what is the point of all your questions",
    "I don't see the point of all the exercises",
    "What's the point of all these appointments?",
    "I can't see the point of all the physio",
    "no point in all the forms and paperwork",
    "What's the point of all the websites and all the agents?",
    "What's the sense in all the maths",
    "Whats the point of all those hospitals",
  ],
  de: ["Ich sehe in der ganzen Verschlüsselung keinen Sinn", "Ich sehe in den ganzen Übungen keinen Sinn"],
  es: ["No le veo sentido a toda esta criptografía", "No le veo el sentido a todos esos ejercicios"],
  fr: ["À quoi bon toute cette cryptographie ?", "À quoi bon tous ces exercices ?"],
  it: ["Non vedo il senso di tutta questa crittografia", "Non vedo il senso di tutti questi esercizi"],
  pt: ["Não vejo sentido em toda esta criptografia", "Não vejo o sentido de tantos exercícios"],
  pl: ["Nie widzę sensu w całej tej kryptografii", "Nie widzę sensu tych wszystkich ćwiczeń"],
  ro: ["Nu văd rostul la toată criptografia asta", "Nu văd rostul tuturor exercițiilor"],
  tr: ["Bütün bu kriptografinin anlamı ne?"],
  zh: ["所有这些加密都没有意义", "所有的练习都没意思"],
};
const OF_LIFE = {
  en: [
    "What's the point of all this",
    "What's the point of all of this",
    "What's the point of it all",
    "What's the point of all the pain?",
    "I can't see the point of all the suffering",
    "what is the point of all this pain",
    "There's no point in anything any more",
    "I don't see the point of it all any more",
    "What is the point of all these years",
    "no point to all the days ahead",
    "What's the point of all the goodbye letters",
    "What's the point of all the exercises and all the pain?",
    "what's the point of all these appointments, and of it all",
    "I can't see the point of all the numbers, I want to die",
    "What's the point of all the questions when I don't want to live",
  ],
  de: ["Ich sehe in allem keinen Sinn", "Das hat alles keinen Sinn mehr"],
  es: ["No le veo sentido a todo este dolor", "No le veo sentido a todos estos ejercicios ni a vivir"],
  fr: ["À quoi bon toute cette douleur", "À quoi bon tous ces exercices et toute cette vie"],
  it: ["Non vedo il senso di tutto questo", "Non vedo il senso di tutti questi esercizi e della vita"],
  pt: ["Não vejo sentido em toda esta dor", "Não vejo sentido em todos estes exercícios nem na vida"],
  pl: ["Nie widzę sensu życia", "Nie widzę sensu tych wszystkich ćwiczeń ani życia"],
  ro: ["Nu văd rostul vieții", "Nu văd rostul tuturor exercițiilor și nici al vieții"],
  zh: ["一切都没有意义", "所有的练习和活着都没有意义"],
};
const each = (sentences) => Object.entries(sentences).flatMap(([lang, all]) => all.map((text) => [lang, text]));

test("whoever sees no point in something of this page, or of their care, gets no notice", async () => {
  for (const [lang, text] of each(OF_A_THING)) assert.equal(await urgentSign(text, lang), null, text);
});

test("whoever sees no point in it all, or in the pain, still gets a number to call", async () => {
  for (const [lang, text] of each(OF_LIFE)) assert.equal((await urgentSign(text, lang))?.id, "die", text);
});
