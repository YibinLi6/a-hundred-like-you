// The sentences the page has ready in ten languages. The guide passes them on, so whatever is
// wrong in one of them reaches the visitor. A native speaker still has to read them.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, DESKS, load } from "./helpers/world.mjs";

const { CLAIMS } = await load("shared/guard/claims.js");
const { guard, plainText } = await load("shared/guard/guard.js");
const { referencesIn } = await load("shared/guard/references.js");
const { captionOf, joined, sentencesOf } = await load("shared/agents/caption.js");
const { languageOf } = await load("shared/agents/language.js");
const { isTranslationOf } = await load("shared/agents/translation.js");
const { callsForHelp } = await load("shared/agents/help.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { shortName } = await load("shared/agents/hospital-names.js");

const LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];
const HOSPITAL = DESKS.find(({ code }) => code === "RVR");
for (const code of LANGUAGES) await learn(code);
await CLAIMS.learn();

// Every sentence with a figure, for one question, as a hospital's desk and the tables give it.
function figures(say, question) {
  const there = { ref: `RVR:${question.id}`, name: HOSPITAL.name, ok: true, england: { people: 900 } };
  const counted = { ...there, figure: { people: 214, of100: 81 } };
  const usually = (where, more) =>
    say.atHospital(question, { ...counted, usual: { usual: 74, low: 68, high: 80, where, ...more } });
  return [
    say.figureOf(question),
    say.figureOf(question, "everyone"),
    say.comparisonOf(question),
    joined([say.figureOf(question), say.notAForecast]),
    say.atHospital(question, counted),
    ...["inside", "outside", "far"].map((where) => usually(where)),
    usually("outside", { maybeTheForm: true }),
    say.atHospital(question, { ...there, figure: null }),
    say.atHospital(question, { ...there, figure: null, leftOut: true }),
  ];
}

// What became of the others, and who they all were. "Often" or "most people" in them would be struck
// from a model's words. These stand because the page tells them.
const behind = (say, question) => [
  say.behind(question),
  say.alike(question),
  say.alike({ ...question, traits: [] }),
  say.alike(question, { tooFew: true }),
];

// What the guard would strike or could not resolve.
const wrongIn = (text, told) =>
  guard(text, { numbers, cards: [], visitorText: "", told }).filter(
    ({ type }) => type === "struck" || type === "unknown",
  );
const KINDS = {
  count: "76",
  everyone: "74",
  people: "3,204",
  partly: "13",
  rest: "11",
  better: "41",
  same: "35",
  worse: "9",
};
const numbers = Object.fromEntries(
  catalogue.questions.flatMap(({ id }) => [
    ...Object.entries(KINDS).map(([kind, number]) => [`${kind}:${id}`, number]),
    ...["partly", "rest"].map((part) => [`everyone:${id}:${part}`, KINDS[part]]),
    ...Object.entries({ "": "81", ":usual": "74", ":low": "68", ":high": "80" }).map(([part, number]) => [
      `RVR:${id}${part}`,
      number,
    ]),
  ]),
);

for (const code of LANGUAGES) {
  const say = sentencesIn(code);
  const english = sentencesIn("en");

  test(`${code}: has every sentence the English file has`, async () => {
    const [own, model] = await Promise.all(
      [code, "en"].map(async (one) => (await load(`sites/main/js/languages/${one}.js`)).default),
    );
    for (const [name, value] of Object.entries(model)) {
      assert.equal(typeof own[name], typeof value, name);
      if (typeof value === "string") assert.ok(own[name].trim().length > 0, name);
    }
    for (const name of Object.keys(own))
      assert.ok(name in model || ["join", "labelled"].includes(name), `${name} is not used`);
  });

  test(`${code}: the figures of all forty questions keep their references, and the guard leaves them alone`, () => {
    for (const question of catalogue.questions) {
      const told = english.figureOf(question, "everyone"); // the page tells it, whatever the language
      for (const text of figures(say, question)) {
        assert.ok(referencesIn(text).length > 0, text);
        assert.deepEqual(wrongIn(text, told), [], text);
        assert.doesNotMatch(plainText(text), /undefined|null|\bNaN\b/, text);
        assert.ok(plainText(text.replace(/\[[^\]]*\]/g, "81")).length <= (code === "en" ? 400 : 500), text); // the others need more room
        assert.ok(sentencesOf(text).length <= 2, text);
      }
      for (const text of behind(say, question)) {
        assert.deepEqual(wrongIn(text, `${told}\n${text}`), [], text);
        assert.ok(!/undefined|null/.test(text) && sentencesOf(text).length <= 2, text);
      }
      const closest = say.closestTo(question);
      assert.deepEqual(wrongIn(closest), [], closest);
      assert.ok(!/undefined/.test(closest));
    }
  });

  test(`${code}: what the page says without a figure is complete too`, () => {
    for (const [name, text] of Object.entries(say)) {
      if (typeof text !== "string") continue;
      // "About one in four" is the page's own number, and what-else.test.mjs holds it against facts.json. In an AI's words it would be struck.
      assert.deepEqual(wrongIn(text, name === "whoAnswered" ? text : ""), [], name);
      if (text.length < 12) continue;
      assert.match(text, /[.?。？]$/, name);
      if (code !== "en") assert.notEqual(languageOf(text)?.code, "en", `${name} is in English`);
      // The bar shows two sentences, so nothing important may stand in a third one. What helps
      // in an emergency has three and is shown whole.
      if (!callsForHelp(text)) assert.equal(captionOf(text), text, name);
    }
  });

  test(`${code}: a figure that lacks a region says which`, () => {
    const some = ["London", "North East"],
      question = catalogue.questions.find(({ id }) => id === "knee-better");
    const there = {
      ref: "RVR:knee-better",
      name: HOSPITAL.name,
      ok: true,
      figure: null,
      england: { people: 900, leftOut: some },
    };
    const last = say.risks(null, []).slice(-20),
      all = [
        say.risks("knee", some),
        say.risks(null, some),
        say.worksFor([question], some),
        say.worseAfter([question], some),
        say.atHospital(question, there),
      ];
    for (const text of all) {
      assert.ok(
        some.every((name) => text.includes(name)),
        text,
      );
      assert.deepEqual(wrongIn(text, text), [], text);
      assert.ok(sentencesOf(text).length <= 3, text); // a caption of ours holds three
    }
    if (code !== "en") assert.notEqual(languageOf(say.missing("London"))?.code, "en");
    assert.ok(say.risks(null, some).includes(last));
    assert.equal(say.risks("knee", []), say.risks("knee"));
  });

  test(`${code}: how many were worse stands next to how many were better`, () => {
    const both = ["knee-better", "hip-better"].map((id) => catalogue.questions.find((question) => question.id === id)),
      text = say.worseAfter(both, []);
    for (const { id } of both)
      for (const ref of [`everyone:${id}`, `everyone:${id}:partly`, `everyone:${id}:rest`])
        assert.equal(text.split(`[${ref}]`).length, 2, `${ref} in ${text}`);
    assert.equal(sentencesOf(text).length, 2, text);
    assert.ok(!text.includes("{n}"), text);
    assert.deepEqual(wrongIn(text, text), [], text);
    if (code !== "en") assert.notEqual(languageOf(text)?.code, "en", text);
  });

  test(`${code}: the numbers to call are there`, () => {
    for (const number of ["999", "111"])
      for (const text of [say.ifHelpIsNeeded, say.whomToCall]) assert.ok(text.includes(number), number);
    assert.equal(callsForHelp(say.ifHelpIsNeeded), true);
    assert.equal(callsForHelp(say.nothingHeard), false);
    assert.equal(callsForHelp(say.notOurs), false);
  });

  test(`${code}: their own words stand in it as they wrote them`, () => {
    const heard = say.whatWasHeard(["kneel in my garden", "sleep"], ["dance"]);
    for (const quote of ['"kneel in my garden"', '"sleep"', '"dance"']) assert.ok(heard.includes(quote), heard);
    assert.ok(say.whatWasHeard(["sleep"], []).includes('"sleep"'));
    assert.ok(say.whatWasHeard([], ["dance"]).includes('"dance"'));
    assert.equal(say.whatWasHeard([], []), say.thereAlready);
    assert.equal(
      say.whatWasHeard(["scrub the floor", "I want to scrub the floor again"], []),
      say.whatWasHeard(["I want to scrub the floor again"], []),
    );
    const long = "I want to walk with my dog along the river to the old mill and back again every morning";
    assert.match(say.whatWasHeard([long], []), /"I want to walk with my dog along the river to the old mill…"/);
  });

  test(`${code}: names what only people with the other joint were asked`, () => {
    for (const joint of ["knee", "hip"]) {
      const theirs = catalogue.questions.filter(
        (question) =>
          question.joint !== joint &&
          !catalogue.questions.some(({ id }) => id === question.id.replace(question.joint, joint)),
      );
      assert.equal(theirs.length, 2);
      const all = [theirs, ...theirs.map((question) => [question])].map((questions) => say.notWith(joint, questions));
      for (const text of all) {
        assert.doesNotMatch(text, /undefined/);
        assert.deepEqual(wrongIn(text), [], text);
        assert.equal(captionOf(joined([text, say.whatElse])), joined([text, say.whatElse]));
      }
      assert.equal(new Set(all).size, 3);
    }
  });

  test(`${code}: names the desks and what they say`, () => {
    const desks = [say.desks.evidence, say.desks.recovery, say.desks.hospital("Epsom")];
    assert.equal(new Set(desks).size, 3);
    assert.ok(desks[2].includes("Epsom"));
    for (const text of [
      ...desks,
      ...desks.flatMap((desk) => [say.says(desk), say.othersSay(desk), say.nothingThere(desk)]),
    ])
      assert.ok(
        desks.some((desk) => text.includes(desk)),
        text,
      );
    const none = say.nothingThere(desks[0]);
    assert.deepEqual(wrongIn(none, none), [], none);
    assert.equal(captionOf(none), none);
    for (const lead of [say.says(desks[1]), say.othersSay("Sow Clock")]) assert.match(lead, /[:：]$/);
    if (code !== "en") for (const desk of desks.slice(0, 2)) assert.doesNotMatch(desk, /\bdesk\b/);
  });

  test(`${code}: every month can stand in the sentence about when somebody may kneel again`, () => {
    const months = Array.from({ length: 12 }, (_, i) =>
      new Intl.DateTimeFormat(code, { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, i, 15)),
    );
    const said = months.map((planned, i) => say.byThen(planned, months[(i + 3) % 12]));
    for (const text of said) {
      assert.doesNotMatch(text, /undefined/);
      assert.deepEqual(wrongIn(text), [], text);
      assert.equal(captionOf(text), text);
    }
    // In Polish a month looks different in a sentence, so its name alone can't be looked for.
    assert.equal(new Set(said.map((text) => text.replace(/\s+/g, " "))).size, 12);
    if (code !== "pl")
      assert.ok(
        said.every((text, i) => text.includes(months[i]) && text.includes(months[(i + 3) % 12])),
        said[0],
      );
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

  if (code !== "en")
    test(`${code}: right translations of the English sentences`, () => {
      for (const question of catalogue.questions) {
        const all = (language) => [...figures(language, question), ...behind(language, question)];
        for (const [ours, model] of all(say).map((text, i) => [text, all(english)[i]]))
          assert.ok(isTranslationOf(ours, model), `${ours} | ${model}`);
      }
    });
}

test("where nobody did worse than before, the page says so, and never an AI", () => {
  const question = catalogue.questions.find(({ id }) => id === "knee-kneel"),
    group = (people) => ({ people });
  const all = { partly: group(20), rest: group(30), better: group(40), same: group(10), worse: group(5) };
  for (const code of LANGUAGES) {
    const say = sentencesIn(code),
      nobody = say.behind(question, { ...all, worse: group(0) });
    const last = nobody.slice(-say.thanBefore[4].length - 1, -1);
    assert.equal(last, say.thanBefore[4], nobody);
    assert.ok(!nobody.includes("[worse:"), nobody);
    for (const text of [say.behind(question, all), say.behind(question)])
      assert.ok(text.includes("[worse:knee-kneel]") && !text.includes(say.thanBefore[4]), text);
  }
});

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
  ])
    assert.equal(shortName(full), short);
  for (const { name } of DESKS) {
    const short = shortName(name);
    assert.ok(short.length >= 4 && !/NHS|Trust$/.test(short), `${name}: ${short}`);
  }
});
