// Redness that travels from a wound, in the other languages of the page.

import assert from "node:assert/strict";
import { test } from "node:test";
import { urgentSign } from "../../shared/agents/urgent.js";

const SAID = {
  de: "Von der Narbe ziehen rote Streifen nach oben",
  es: "El enrojecimiento de la herida se está extendiendo",
  fr: "Des traînées rouges partent de la cicatrice",
  it: "Dalla ferita partono strisce rosse",
  pl: "Zaczerwienienie wokół rany się rozszerza",
  pt: "Há riscas vermelhas a sair da ferida",
  ro: "Din rană pornesc dungi roșii",
};

test("redness that travels is heard in each language", async () => {
  for (const [lang, text] of Object.entries(SAID)) assert.equal((await urgentSign(text, lang))?.id, "wound", text);
});
