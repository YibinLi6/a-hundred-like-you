// The two joints in the languages that the page only names, and what must not be taken for one.

import assert from "node:assert/strict";
import { test } from "node:test";
import { jointIn } from "../../shared/agents/joints.js";

const SAID = {
  knee: [
    "Polveni leikattiin keväällä", // Finnish
    "Mitt knä gör ont i trappor",
    "Jag väntar på en knäprotes",
    "Mit knæ hæver om aftenen",
    "Jeg skal få kneprotese",
    "Hnéð er bólgið",
    "Po operaci kolena špatně spím",
    "Imam problema s koljenom",
    "A térdem még dagadt",
    "Po kelio operacijos sunku lipti",
    "Skauda kelį naktimis",
    "Man sāp ceļgals",
    "Em fa mal el genoll",
    "Lutut saya masih bengkak",
    "Masakit ang tuhod ko",
    "Magoti yangu yanauma",
    "Tá pian i mo ghlúin",
    "Mae fy mhen-glin yn brifo",
    "Боли ме кољено",
    "יש לי כאבים בברך",
    "ปวดเข่ามาก",
    "Tôi bị đau đầu gối",
    "mera ghutna bahut dukhta hai",
  ],
  hip: [
    "Lonkkaleikkaus on ensi kuussa",
    "Jag ska operera höften",
    "Han fick en höftprotes",
    "Mig verkjar í mjöðmina",
    "Po výměně kyčelního kloubu kulhám",
    "Mám nové bedro a bojím se",
    "A csípőm éjjel fáj",
    "Čeka me operacija kuka",
    "Po operaciji kolka težko hodim",
    "Laukiu klubo sąnario operacijos",
    "Man sāp gūža",
    "Mul on puusaoperatsioon",
    "Tengo una pròtesi al maluc",
    "Боли ме кук",
    "После замене кука тешко ходам",
    "עברתי החלפת מפרק ירך",
    "ผ่าตัดเปลี่ยนข้อสะโพก",
    "Tôi mới thay khớp háng",
    "Mae gen i glun newydd",
    "Ik heb een kunstheup",
  ],
};

test("a joint is read in each of these languages", () => {
  for (const [joint, texts] of Object.entries(SAID)) for (const text of texts) assert.equal(jointIn(text), joint, text);
});

test("a word that means something else alone is no joint", () => {
  for (const text of [
    "Kelio remontas užtruko", // a road
    "Einu į sporto klubą", // a club
    "Bedra su mi jaka", // a thigh, in Croatian
    "Kuku kaki saya patah", // a fingernail
    "Siedzę za kółkiem cały dzień", // the wheel
    "Terden sırılsıklam oldum", // sweat
    "Terdapat banyak orang", // there is
    "Přijdu hned po práci", // at once, in Czech
    "Il y a de la polvere", // dust
    "O polvilho acabou",
    "Csípős ételt ettem", // spicy
    "ברכות לכולם", // good wishes
  ])
    assert.equal(jointIn(text), null, text);
});
