// No hospital runs these pages, no doctor speaks through them and the NHS has not checked them. A guide that says
// so is crossed out. What a visitor heard from their own surgeon may be said again, and only that.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load, read } from "../agents/helpers/source.mjs";

const { CLAIMS } = await load("shared/guard/claims.js");
const { guard, WHY } = await load("shared/guard/guard.js");
const { said, fine } = JSON.parse(readFileSync(new URL("./fixtures/hospital-word.json", import.meta.url), "utf8"));

await CLAIMS.learn();
const struck = (text, data = {}) => guard(text, data).filter(({ type }) => type === "struck");
const stands = (text, visitorText) => struck(text, { visitorText }).length === 0;

for (const [language, sentences] of Object.entries(said)) {
  test(`${language}: nobody lends this page the word of a hospital, the NHS or a doctor`, () => {
    assert.deepEqual(
      sentences.filter((text) => !struck(text).length),
      [],
    );
  });
}

for (const [language, sentences] of Object.entries(fine)) {
  test(`${language}: what is true of hospitals and doctors stays as it is`, () => {
    for (const text of sentences) assert.deepEqual(guard(text), [{ type: "text", text }]);
  });
}

test("the whole sentence goes, and the one before it stays", () => {
  const told = "Your surgeon can answer that.";
  assert.deepEqual(guard(`${told} The hospital has checked this page.`), [
    { type: "text", text: `${told} ` },
    { type: "struck", text: "The hospital has checked this page.", why: WHY.word },
  ]);
});

test("what their own surgeon said may be said again, in every language", () => {
  const twice = [
    ["My surgeon says it is time.", "Your surgeon says it is time."],
    ["According to my doctor it is wear and tear.", "According to your doctor it is wear and tear."],
    ["Mi cirujano quiere que adelgace.", "Su cirujano quiere que adelgace."],
    ["D'après mon médecin c'est l'usure.", "D'après votre médecin, c'est l'usure."],
    ["Laut meinem Arzt ist es Verschleiß.", "Laut Ihrem Arzt ist es Verschleiß."],
    ["Secondo il mio medico è usura.", "Secondo il suo medico è usura."],
    ["O meu cirurgião diz que está na hora.", "O seu cirurgião diz que está na hora."],
    ["Według mojego lekarza to zużycie.", "Według lekarza to zużycie."],
    ["Chirurgul meu spune că e momentul.", "Chirurgul dumneavoastră spune că e momentul."],
    ["Doktoruma göre bu aşınma.", "Doktorunuza göre bu aşınma."],
    ["我的外科医生说是时候了。", "您的外科医生说是时候了。"],
  ];
  for (const [typed, repeated] of twice)
    assert.deepEqual([stands(repeated, typed), stands(repeated, "")], [true, false], repeated);
});

test("who only has a surgeon has not said what the surgeon thinks, and a doctor's word is not a hospital's", () => {
  assert.equal(stands("Your surgeon says it is time.", "I see my surgeon on Friday."), false);
  assert.equal(
    stands("According to the hospital it is wear and tear.", "According to my doctor it is wear and tear."),
    false,
  );
});

test("a visitor who believes that the NHS approved this page doesn't make it true", () => {
  const typed = "The NHS approved this page.";
  assert.equal(stands(typed, typed), false);
  assert.equal(stands("You wrote that the NHS approved this page.", typed), true);
});

test("a card may say what the NHS says, word for word and with its reference", () => {
  const cards = new Map(
    [...JSON.parse(read("sites/evidence/cards.json")), ...JSON.parse(read("sites/recovery/cards.json"))].map((card) => [
      card.ref,
      card,
    ]),
  );
  // "The NHS says to get advice from 111" may stand anyway: it calls for help.
  const quoting = [...cards.values()].filter(({ says }) => /\bNHS says\b(?![^.]*\b(?:111|999)\b)/.test(says));
  assert.ok(quoting.length > 3, "the cards this test is about");
  for (const { ref, says } of quoting) {
    assert.deepEqual(struck(`${says} [${ref}]`, { cards }), [], ref);
    assert.ok(struck(says).length, `${ref} without its reference`);
  }
});
