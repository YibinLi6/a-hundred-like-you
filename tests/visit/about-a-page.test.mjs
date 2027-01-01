// "Does it work?" is for the desk with the studies, and "Does this work with a screen reader?" is for nobody but us. And what
// is normal after three weeks is for the desk with cards on those weeks: people were asked six months after the operation.

import assert from "node:assert/strict";
import { test } from "node:test";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load } from "./helpers/world.mjs";

const { toolsFor } = await load("sites/main/js/route.js");
const { toCompare } = await load("sites/main/js/route/figures.js");
const { startsWithGoals } = await load("sites/main/js/route/goals-first.js");
const { toolsWanted } = await load("sites/main/js/route/last-message.js");

const DESKS = ["evidence", "recovery", "my_hospital_desk"];
const TOOLS = ["goal_finder", "sheet_writer", "website_look", "website_show_answer", "website_compare", ...DESKS];

test("what only a page has goes to no desk, and to no other figure", async () => {
  for (const [code, words] of [
    ["en", "Do you get referral fees from the hospitals?"],
    ["en", "any adverts or referral fees behind the hospitals you point people to"],
    ["en", "So does the health service actually approve of you"],
    ["en", "I typed something about my husband's waterworks. Can you delete it?"],
    ["en", "does this work with a screen reader"],
    ["en", "What stops someone tricking you into saying surgery is perfectly safe?"],
    ["en", "no signal on the ward, does this still work without internet"],
    ["en", "has anyone tested this on actual old people or what"],
    ["en", "ok so how do I shut you up, the box is covering the page"],
    ["es", "¿Esto funciona con un lector de pantalla?"],
    ["es", "¿Hay publicidad en esta página?"],
    ["fr", "Est-ce que ça marche sans internet ?"],
    ["fr", "Ce site est-il sponsorisé ?"],
    ["de", "Funktioniert das auch ohne Internet?"],
    ["de", "Gibt es hier Werbung?"],
    ["it", "Funziona anche senza internet?"],
    ["pt", "Isto funciona sem internet?"],
    ["pl", "Czy to działa bez internetu?"],
    ["ro", "Funcționează și fără internet?"],
    ["tr", "Bu site internetsiz çalışır mı?"],
    ["zh", "断网了还能用吗？"],
  ]) {
    const { visit } = await asking(words, { wish: WISHES[code] });
    assert.deepEqual(
      toolsWanted(visit).filter((tool) => DESKS.includes(tool)),
      [],
      words,
    );
    assert.equal(toCompare(visit, ["count:knee-kneel"]), null, words);
    const offered = toolsFor(visit, TOOLS, { used: new Set(), named: ["count:knee-kneel"] });
    assert.deepEqual(
      offered.filter((tool) => DESKS.includes(tool)),
      [],
      words,
    );
  }
});

test("a page or a screen in a question for a desk doesn't keep it from there", async () => {
  for (const words of [
    "Is there a link between being heavy and the pain after a new knee?",
    "Is there a website that shows the exercises for a new knee?",
    "When can I sit at a screen all day again at work?",
    "Does kneeling on a garden pad help?",
  ]) {
    const { visit } = await asking(words);
    assert.ok(DESKS.includes(toolsWanted(visit)[0]), words);
  }
});

test("what is normal after some weeks is for the desk that has cards on them, in ten languages", async () => {
  for (const [code, words] of [
    ["en", "Does it still hurt after three weeks?"],
    ["en", "desk job, could I be back in a fortnight?"],
    ["en", "Can people walk after two weeks?"],
    ["es", "¿Es normal que duela mucho después de dos semanas?"],
    ["fr", "C'est normal d'avoir encore mal après trois semaines ?"],
    ["de", "Sind starke Schmerzen nach zwei Wochen noch normal?"],
    ["it", "Fa ancora male dopo due settimane?"],
    ["pt", "É normal ainda doer depois de três semanas?"],
    ["pl", "Czy po trzech tygodniach jeszcze boli?"],
    ["ro", "Mai doare după trei săptămâni?"],
    ["tr", "Üç hafta sonra hâlâ ağrır mı?"],
    ["zh", "两周以后还疼正常吗？"],
  ]) {
    const { visit, said } = await asking(words, { wish: WISHES[code] });
    assert.equal(said, null, words);
    assert.deepEqual(toolsWanted(visit), ["recovery"], words);
  }
});

test("how many it was some weeks or a year after has our figure, and that people were asked at another time", async () => {
  for (const [code, words] of [
    ["en", "How many people still have pain after three weeks?"],
    ["en", "Is it still painful after a year?"],
    ["de", "Wie viele haben nach zwei Wochen noch Schmerzen?"],
  ]) {
    const { said, say } = await asking(words, { wish: WISHES[code] });
    assert.ok(said?.includes("knee-pain]") && said.includes(say.onlyThen), `${words} ${said}`);
  }
});

test("whoever begins with a question about the first weeks is sent to that desk at once, in ten languages", async () => {
  for (const [code, words] of [
    ["en", "Is it a good idea to drive after two weeks?"],
    ["es", "¿Es buena idea conducir a las dos semanas?"],
    ["fr", "Est-ce une bonne idée de conduire après deux semaines ?"],
    ["de", "Ist es eine gute Idee, nach zwei Wochen Auto zu fahren?"],
    ["it", "È una buona idea guidare dopo due settimane?"],
    ["pt", "É boa ideia conduzir depois de duas semanas?"],
    ["pl", "Czy prowadzenie samochodu po dwóch tygodniach to dobry pomysł?"],
    ["ro", "E o idee bună să conduc după două săptămâni?"],
    ["tr", "İki hafta sonra araba kullanmak iyi bir fikir mi?"],
    ["zh", "两周后开车好不好？"],
  ]) {
    const { visit } = await asking(words, { hasFigure: false, wish: WISHES[code] });
    assert.equal(startsWithGoals(visit), false, words);
    assert.deepEqual(toolsWanted(visit), ["recovery"], words);
  }
});
