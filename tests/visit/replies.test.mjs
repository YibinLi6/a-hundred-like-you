// What the reply of another site does to the page: only references count, and only that site's own.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit } from "./helpers/world.mjs";

const { sayDesk } = await load("shared/agents/told.js");
const { showReply } = await load("sites/main/js/replies.js");
const { learn, named, sentencesIn } = await load("sites/main/js/sentences.js");
const { referencesIn } = await load("shared/guard/references.js");
const EVIDENCE = { kind: "evidence", name: "The evidence desk", short: "The evidence desk" };
const RECOVERY = { kind: "recovery", name: "The recovery desk", short: "The recovery desk" };
const HOSPITAL = {
  kind: "hospital",
  code: "RVR",
  name: "The desk for answers from people operated on at Epsom and St Helier",
  short: "The desk for Epsom and St Helier",
};

const reply = (visit, site, text, request = "What helps with kneeling after a new knee?") =>
  showReply(visit, { site, request, refs: referencesIn(text).map(({ ref }) => ref), failed: false });

async function atHospital(joint) {
  const { visit } = await openVisit();
  visit.setJoint(joint);
  visit.setHospital(HOSPITAL.code);
  return visit;
}

test("each desk may show its own cards and no others", async () => {
  const { visit } = await openVisit();
  const { shown, tell } = await reply(
    visit,
    EVIDENCE,
    "One lesson helped [E07]. Stairs [H03]. [E99] [RVR:knee-kneel] [count:knee-kneel]",
  );
  assert.deepEqual([shown.map(({ ref }) => ref), tell], [["E07"], undefined]);
  assert.deepEqual(
    (await reply(visit, RECOVERY, "[E11] [H03]")).shown.map(({ ref }) => ref),
    ["H03"],
  );
  assert.deepEqual((await reply(visit, { kind: "partner", name: "evil.example" }, "[E11] [H05]")).shown, []);
  assert.deepEqual(visit.cards.map(({ ref }) => ref).sort(), ["E07", "H03"]);
  assert.deepEqual(visit.figures, []);
});

test("a desk is called by its name in the visitor's language, and so is what it does not have", async () => {
  const { visit } = await openVisit({ words: ["Quiero volver a arrodillarme en el jardín, es la rodilla izquierda"] });
  await visit.finder.learn("Quiero volver a arrodillarme en el jardín, es la rodilla izquierda");
  await learn("es");
  assert.equal(visit.finder.language, "es");
  const evidence = named(EVIDENCE, "es");
  assert.deepEqual(
    [evidence.short, evidence.name],
    ["Nuestra página sobre la investigación médica", "The evidence desk"],
    "the log keeps the name of the site",
  );
  const { shown, lead, nothing } = await reply(visit, evidence, "One lesson helped [E07].");
  assert.deepEqual(
    [shown.map(({ ref }) => ref), lead, nothing],
    [
      ["E07"],
      "Nuestra página sobre la investigación médica dice:",
      "Nuestra página sobre la investigación médica no tiene nada sobre esto. Quizá lo sepa su cirujano o su fisioterapeuta.",
    ],
  );
  assert.equal(sayDesk(evidence.short, { shown, lead, nothing }).text, `${lead} ${shown[0].title} [E07].`);
  assert.equal(sayDesk(evidence.short, { shown: [], lead, nothing }).text, nothing);
  assert.equal(
    named({ kind: "hospital", place: "Epsom and St Helier", short: HOSPITAL.short }, "es").short,
    "Nuestra página sobre Epsom and St Helier",
  );
  assert.equal(
    named({ kind: "partner", short: "Sow Clock" }, "es").short,
    "Sow Clock",
    "other people's websites keep their name",
  );
  assert.equal(named(EVIDENCE, "nl").short, "The evidence desk", "a language without a file");
});

test("where one of our two desks has nothing, somebody hears who may know, and nobody says that for another website", async () => {
  const { visit } = await openVisit();
  await visit.finder.learn("What helps with kneeling after a new knee?");
  const said = async (site) => sayDesk(site.short, { ...(await reply(visit, site, "Nothing here.")), shown: [] }).text;
  const MAY_KNOW = "Your surgeon or physiotherapist may know.";
  assert.equal(await said(EVIDENCE), `The evidence desk has nothing on this. ${MAY_KNOW}`);
  assert.equal(await said(RECOVERY), `The recovery desk has nothing on this. ${MAY_KNOW}`);
  assert.equal(await said({ kind: "partner", short: "Sow Clock" }), "Sow Clock has nothing on this.");
  assert.equal(sayDesk("The evidence desk", {}).text, `The evidence desk has nothing on this. ${MAY_KNOW}`);
});

test("a hospital's desk shows what our request asked for, whatever it answers", async () => {
  const request =
    "How many people operated on here could put on their own socks, stockings or tights, about six months after a new hip?";
  for (const [answer, why] of [
    ["[RVR:hip-socks] shows how it went.", "the right one"],
    ["[RVR:hip-better] shows how it went. [RVR:hip-result]", "it looked up something else"],
    ["[RVR:hip-better] and [RVR:hip-socks]", "one of them is right"],
    ["I do not have the specific data you are asking for.", "it did not look"],
    ["[RRF:hip-walk] [E07]", "it named somebody else's"],
  ]) {
    const visit = await atHospital("hip");
    const { shown, tell } = await reply(visit, HOSPITAL, answer, request);
    assert.deepEqual(
      shown.map(({ ref }) => ref),
      ["RVR:hip-socks"],
      why,
    );
    assert.deepEqual(
      visit.figures.map(({ ref }) => ref),
      ["RVR:hip-socks"],
      why,
    );
    assert.match(tell, /\[RVR:hip-socks\]/, why);
  }
});

test("a general question shows the two overall figures the desk names", async () => {
  const visit = await atHospital("hip");
  const { shown } = await reply(
    visit,
    HOSPITAL,
    "[RVR:hip-better] [RVR:hip-result] [RVR:hip-walk]",
    "How did it go overall for people operated on here, about six months after a new hip?",
  );
  assert.deepEqual(
    shown.map(({ ref }) => ref),
    ["RVR:hip-better", "RVR:hip-result"],
  );
});

test("a desk that was not asked or did not answer shows nothing, and nobody says what it knows", async () => {
  const { visit } = await openVisit();
  const nothing = { request: "", refs: ["E07"] };
  for (const [site, state, said] of [
    [
      RECOVERY,
      { declined: true },
      "Nothing was sent to the recovery desk, so I don't know what it would say. You can ask me again, or open its page yourself.",
    ],
    [
      HOSPITAL,
      { declined: true },
      "Nothing was sent to the desk for Epsom and St Helier, so I don't know what it would say. You can ask me again, or open its page yourself.",
    ],
    [
      EVIDENCE,
      { failed: true },
      "The evidence desk did not answer, so I don't know what it would say. Please try again in a moment, or open its page yourself.",
    ],
    [null, { declined: true }, "You picked no hospital, so nobody was asked. Ask me again when you want to pick one."],
  ])
    assert.deepEqual(await showReply(visit, { ...nothing, site, ...state }), { tell: said });
  const lasts = await showReply(visit, {
    ...nothing,
    site: EVIDENCE,
    failed: true,
    request: "How long does a new knee last?",
  });
  assert.deepEqual(
    lasts,
    { tell: "Nobody was asked how long a new joint lasts. Your surgeon can tell you what is known." },
    "the desk has a card on it, but it can't be reached",
  );
  assert.deepEqual([visit.cards, visit.figures], [[], []]);
});

test("what a hospital's desk sends says that it counts everybody there, when they asked about some of them", async () => {
  const { everybodyThere } = sentencesIn("en"),
    request = "How many people operated on here could walk, about six months after a new hip?";
  for (const [words, isAboutSome] of [
    ["What about women at Epsom?", true],
    ["How many people like me could walk at Epsom?", true],
    ["How did walking go at Epsom?", false],
    ["How many women can walk again?", false], // and then they tapped
  ]) {
    const visit = await atHospital("hip");
    visit.say(words);
    const { tell } = await reply(visit, HOSPITAL, "[RVR:hip-walk]", request);
    assert.match(tell, /\[RVR:hip-walk\]/, words);
    assert.equal(tell.includes(everybodyThere), isAboutSome, words);
  }
});
