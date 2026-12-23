// The sentences the page has ready in ten languages. The guide passes them on, so whatever is
// wrong in one of them reaches the visitor. A native speaker still has to read them.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, DESKS, load } from "./helpers/world.mjs";

const { CLAIMS } = await load("shared/guard/claims.js");
const { guard, plainText } = await load("shared/guard/guard.js");
const { referencesIn } = await load("shared/guard/references.js");
const { captionOf, sentencesOf } = await load("shared/agents/caption.js");
const { languageOf } = await load("shared/agents/language.js");
const { isTranslationOf } = await load("shared/agents/translation.js");
const { callsForHelp } = await load("shared/agents/urgent.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { shortName } = await load("sites/main/js/hospital-names.js");

const LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];
const HOSPITAL = DESKS.find(({ code }) => code === "RVR");
for (const code of LANGUAGES) await learn(code);
await CLAIMS.learn();

// Every sentence with a figure, for one question, as a hospital's desk and the tables give it.
function figures(say, question) {
  const there = { ref: `RVR:${question.id}`, name: HOSPITAL.name, ok: true, england: { people: 900 } };
  return [
    say.figureOf(question),
    say.figureOf(question, "everyone"),
    say.comparisonOf(question),
    `${say.figureOf(question)} ${say.notAForecast}`,
    say.atHospital(question, { ...there, figure: { people: 214, of100: 81 } }),
    `${say.atHospital(question, { ...there, figure: { people: 214, of100: 81 } }, false)} ${say.notAForecast}`,
    say.atHospital(question, { ...there, figure: null }),
    say.atHospital(question, { ...there, figure: null, leftOut: true }),
  ];
}

// What the guard would strike or could not resolve.
const wrongIn = (text, told) => guard(text, { numbers, cards: [], visitorText: "", told }).filter(({ type }) => type === "struck" || type === "unknown");
const numbers = Object.fromEntries(catalogue.questions.flatMap(({ id }) => [[`count:${id}`, "76"], [`everyone:${id}`, "74"], [`RVR:${id}`, "81"]]));

for (const code of LANGUAGES) {
  const say = sentencesIn(code);
  const english = sentencesIn("en");

  test(`${code}: has every sentence the English file has`, async () => {
    const [own, model] = await Promise.all([code, "en"].map(async (one) => (await load(`sites/main/js/languages/${one}.js`)).default));
    for (const [name, value] of Object.entries(model)) {
      assert.equal(typeof own[name], typeof value, name);
      if (typeof value === "string") assert.ok(own[name].trim().length > 0, name);
    }
    for (const name of Object.keys(own)) assert.ok(name in model || name === "join", `${name} is not used`);
  });

  test(`${code}: the figures of all forty questions keep their references, and the guard leaves them alone`, () => {
    for (const question of catalogue.questions) {
      const told = english.figureOf(question, "everyone"); // the page tells it, whatever the language
      for (const text of figures(say, question)) {
        assert.ok(referencesIn(text).length > 0, text);
        assert.deepEqual(wrongIn(text, told), [], text);
        assert.doesNotMatch(plainText(text), /undefined|null|\bNaN\b/, text);
        assert.ok(plainText(text).length <= 400, text);
        assert.ok(sentencesOf(text).length <= 2, text);
      }
      const closest = say.closestTo(question);
      assert.deepEqual(wrongIn(closest), [], closest);
      assert.ok(!/undefined/.test(closest));
    }
  });

  test(`${code}: what the page says without a figure is complete too`, () => {
    for (const [name, text] of Object.entries(say)) {
      if (typeof text !== "string") continue;
      assert.deepEqual(wrongIn(text), [], name);
      if (text.length < 12) continue;
      assert.match(text, /[.?。？]$/, name);
      if (code !== "en") assert.notEqual(languageOf(text)?.code, "en", `${name} is in English`);
      // The bar shows two sentences, so nothing important may stand in a third one. What helps
      // in an emergency has three and is shown whole.
      if (!callsForHelp(text)) assert.equal(captionOf(text), text, name);
    }
  });

  test(`${code}: the numbers to call are there`, () => {
    for (const number of ["999", "111", "116 123"]) assert.ok(say.helpNow.includes(number), number);
    for (const number of ["999", "111"]) assert.ok(say.nothingHeard.includes(number), number);
    assert.equal(callsForHelp(say.helpNow), true);
    assert.equal(callsForHelp(say.nothingHeard), true);
    assert.equal(callsForHelp(say.notOurs), false);
  });

  test(`${code}: their own words stand in it as they wrote them`, () => {
    const heard = say.whatWasHeard(["kneel in my garden", "sleep"], ["dance"]);
    for (const quote of ['"kneel in my garden"', '"sleep"', '"dance"']) assert.ok(heard.includes(quote), heard);
    assert.ok(say.whatWasHeard(["sleep"], []).includes('"sleep"'));
    assert.ok(say.whatWasHeard([], ["dance"]).includes('"dance"'));
    assert.equal(say.whatWasHeard([], []), say.thereAlready);
    const long = "I want to walk with my dog along the river to the old mill and back again every morning";
    assert.match(say.whatWasHeard([long], []), /"I want to walk with my dog along the river to the old mill…"/);
  });

  test(`${code}: names the site that was not asked or did not answer`, () => {
    for (const site of ["The recovery desk", "The desk for Epsom"]) {
      for (const text of [say.notSent(site), say.noAnswer(site)]) {
        assert.ok(text.toLowerCase().includes(site.toLowerCase()), text);
        assert.deepEqual(wrongIn(text), [], text);
        assert.equal(captionOf(text), text);
      }
    }
  });

  if (code !== "en") test(`${code}: right translations of the English sentences`, () => {
    for (const question of catalogue.questions) {
      for (const [ours, model] of figures(say, question).map((text, i) => [text, figures(english, question)[i]])) assert.ok(isTranslationOf(ours, model), `${ours} | ${model}`);
    }
  });
}

test("a language without a file is told in English", async () => {
  await learn("nl");
  await learn("../secrets");
  assert.equal(sentencesIn("nl").notOurs, sentencesIn("en").notOurs);
  assert.equal(sentencesIn(null).notOurs, sentencesIn("en").notOurs);
});

test("hospitals have the names people use", () => {
  for (const [full, short] of [
    ["Epsom and St Helier University Hospitals NHS Trust", "Epsom and St Helier"],
    ["The Royal Wolverhampton NHS Trust", "the Royal Wolverhampton"],
    ["Hull University Teaching Hospitals NHS Trust", "Hull University Teaching Hospitals"],
  ]) assert.equal(shortName(full), short);
  for (const { name } of DESKS) {
    const short = shortName(name);
    assert.ok(short.length >= 4 && !/NHS|Trust$/.test(short), `${name}: ${short}`);
  }
});
