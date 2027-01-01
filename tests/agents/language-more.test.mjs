// The languages that the page only names. What a Finn writes is not taken for Polish: the page stays English, and the
// guide's AI is told the name of their language. The messages are written for these tests.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "./helpers/source.mjs";
import { close, openPage } from "./helpers/web.mjs";

const { languageNamed, languageOf, languagesOf } = await load("shared/agents/language.js"),
  { MORE } = await load("shared/agents/language-more.js"),
  { herLanguage } = await load("sites/main/js/page/her-language.js"),
  { urgentSign } = await load("shared/agents/urgent.js");
after(close);

const SAID = {
  fi: ["Voinko kävellä portaissa leikkauksen jälkeen?", "polvi on niin kipea etten saa nukuttua"],
  sv: ["Kan man gå i trappor efter operationen?", "har sa ont i hoften att jag inte kan sova"],
  da: ["jeg er bange for at blive opereret", "Kan jeg ligge på knæ i haven bagefter?"],
  no: ["Hvor lenge tar det før man kan kjøre bil?", "jeg er redd for a bli operert"],
  is: ["Er hægt að ganga stiga eftir aðgerðina?", "eg er hraedd vid adgerdina"],
  cs: ["Budu moct po operaci chodit po schodech?", "tak me boli kycel ze nemuzu spat"],
  sk: ["Budem môcť po operácii chodiť po schodoch?", "tak ma boli bedrovy klb ze nemozem spat"],
  hu: ["Tudok majd lépcsőn járni a műtét után?", "annyira faj a csipom hogy nem tudok aludni"],
  hr: ["Hoću li moći hodati po stepenicama nakon operacije?", "toliko me boli kuk da ne mogu spavati"],
  sl: ["Ali bom po operaciji lahko hodil po stopnicah?", "tako me boli kolk da ne morem spati"],
  lt: ["Ar po operacijos galėsiu lipti laiptais?", "taip skauda klubą kad negaliu miegoti"],
  lv: ["Vai pēc operācijas varēšu kāpt pa kāpnēm?", "tik loti sap gurns ka nevaru pagulet"],
  et: ["Kas ma saan pärast operatsiooni trepist käia?", "puus valutab nii et ma ei saa magada"],
  sq: ["A mund të ngjit shkallët pas operacionit?", "me dhemb aq shume kofsha sa nuk fle dot"],
  ca: ["Podré pujar escales després de l'operació?", "em fa tant de mal el maluc que no puc dormir"],
  id: ["Apakah saya bisa naik tangga setelah operasi?", "pinggul saya sakit sekali sampai tidak bisa tidur"],
  tl: ["sobrang sakit ng balakang ko hindi ako makatulog", "Gusto kong maglakad ulit nang walang sakit"],
  sw: ["Je, nitaweza kupanda ngazi baada ya upasuaji?", "nyonga inaniuma sana siwezi kulala"],
  af: ["my heup is so seer dat ek nie kan slaap nie", "Sal ek na die operasie trappe kan klim?"],
  ga: ["ta an pian sa chromain chomh dona nach feidir liom codladh", "Ba mhaith liom siúl arís gan phian"],
  "hi-Latn": ["mere kulhe mein bahut dard hai neend nahi aati", "Mujhe ghutne mein dard hai aur neend nahi aati"],
  "ur-Latn": [
    "mere koolhe mein bohat dard hai neend nahi aati",
    "Meri ammi ka koolha badla tha magar ab bhi takleef hai",
  ],
  "pa-Latn": [
    "mainu dobara hospital dakhil hona penda?",
    "meri mom nu pichle op to baad infection ho gya, ki hona penda",
  ],
};

test("each language that we only name is named, and none of them is taken for one of ours", () => {
  assert.deepEqual(Object.keys(SAID), MORE.map(({ code }) => code)); // prettier-ignore
  for (const [code, texts] of Object.entries(SAID))
    for (const text of texts) {
      assert.deepEqual(languageOf(text), languageNamed(code), text);
      assert.equal(herLanguage(text), null, text);
    }
});

test("where two are too close to tell, there is no answer, and neither is one of ours", () => {
  for (const text of ["Jeg vil gå tur med hunden uten smerter", "Kan man gå på trapper efter operationen?"])
    assert.equal(languageOf(text), null, text);
});

test("a letter that a language does not write speaks against it in a small word, and not in a name", () => {
  assert.equal(languageOf("co to jest")?.code, "pl");
  assert.equal(languageOf("co to jest qää"), null);
  assert.equal(languageOf("co to jest, Björk?")?.code, "pl");
  assert.equal(languageOf("I want to walk again, says Zoë Jörg")?.code, "en");
});

test("what a language shares with ours speaks for it only beside words that are its own", () => {
  for (const [text, code] of [
    ["la mia mamma non può", "it"],
    ["Quel hôpital choisir ? Je suis perdue.", "fr"],
    ["boli mnie teraz w klatce", "pl"],
    ["Which hospital should I go to?", "en"],
  ])
    assert.equal(languageOf(text)?.code ?? null, code, text);
});

test("one that we only name does not crowd out one of ours that may be meant", () => {
  assert.ok(languagesOf("Kas ma saan pärast operatsiooni trepist käia?").includes("et"));
  for (const code of ["es", "it"]) assert.ok(languagesOf("la mia mamma no puede").includes(code), code);
});

test("the lists are read as fold() leaves a text, and have no word twice", () => {
  for (const { code, small, strong } of MORE) {
    const words = `${small} ${strong}`.split(" ");
    for (const word of words) assert.match(word, /^[a-zðþ·]+$/, `${code}: ${word}`);
    assert.deepEqual(words.filter((word, i) => words.indexOf(word) !== i), [], code); // prettier-ignore
  }
});

test("where a text may only be in a language that we only name, urgent signs are looked for in all of ours", async () => {
  const sign = await urgentSign("Brustschmerzen ja nyt vielä");
  assert.equal(languageOf("Brustschmerzen ja nyt vielä")?.code, "fi");
  assert.equal(sign?.call, "999");
});

test("a Finn reads English, and is told so", async () => {
  const page = await openPage({ none: true });
  const { text } = await page.said("Voinko kävellä portaissa leikkauksen jälkeen?");
  assert.equal(page.visit.finder.language, "fi");
  assert.equal(text, "Without an AI this page can't read that language. Please tap what matters to you.");
});
