// The words of a language are only fetched when somebody writes in it, and a file that does not
// come never holds up a message. The steps build on each other, because a file that was fetched
// once stays.

import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { mock, test } from "node:test";
import { load } from "./helpers/source.mjs";

const fetched = []; // phrases for urgent signs
const besides = []; // what the guard, the check for promises and the page itself need
const broken = new Set();
registerHooks({
  load(url, context, next) {
    const [, folder, lang] = /\/(urgent|claims|promises|languages)\/([a-z]{2})\.js$/.exec(url) ?? [];
    if (lang && broken.has(lang)) throw new Error("Failed to fetch dynamically imported module");
    if (lang) (folder === "urgent" ? fetched : besides).push(folder === "urgent" ? lang : `${folder}/${lang}`);
    return next(url, context);
  },
});
const newlyFetched = () => fetched.splice(0).sort();
const andBesides = () => besides.splice(0).sort();

const { urgentSign } = await load("shared/agents/urgent.js");
const { Visit } = await load("sites/main/js/visit.js");
const { VisitAgents } = await load("sites/main/js/agents.js");
const { catalogue } = await import("./helpers/source.mjs");

const newVisit = () => {
  const visit = new Visit({ catalogue });
  return { visit, agents: new VisitAgents({ visit, base: "http://localhost/" }) };
};

test("the page's first load holds the English words only, and none of the guard's", () => {
  assert.deepEqual(newlyFetched(), ["en"]);
  assert.deepEqual(andBesides(), ["languages/en"]);
});

test("an English message fetches nothing more, with a sign and without", async () => {
  assert.equal(await urgentSign("I want to kneel in my garden again and sleep through the night."), null);
  assert.equal((await urgentSign("I have chest pain and my arm hurts.")).id, "chest");
  for (const text of [
    "Hello! I want to go up the stairs again. Gardening, too. Thanks!",
    "Is my knee bad enough for an operation? No, not yet.",
    "Hola. I want to walk to the café with my friend José again, on Sundays: a slow walk, and no stick.",
    "My husband (71) can't put on his socks. Any tips?",
    "I'm 82, retired, and I want to dance – once more, at least.",
  ])
    assert.equal(await urgentSign(text), null, text);
  assert.deepEqual(newlyFetched(), []);
});

test("a sentence in another language among English ones fetches that one", async () => {
  assert.equal(
    (await urgentSign("I want to kneel in my garden again. My mum says: göğsüm çok ağrıyor")).lines[0].lang,
    "tr",
  );
  assert.deepEqual(newlyFetched(), ["tr"]);
  assert.equal((await urgentSign("I want to walk to the shops again. My dad says 胸痛")).lines[0].lang, "zh");
  assert.deepEqual(newlyFetched(), ["zh"]);
});

test("a message in another language fetches that one", async () => {
  assert.equal(await urgentSign("Quiero volver a bajar las escaleras sin miedo. Me van a operar de la rodilla."), null);
  assert.deepEqual(newlyFetched(), ["es"]);
  assert.equal(await urgentSign("Ich möchte wieder im Garten knien können und nachts durchschlafen."), null);
  assert.deepEqual(newlyFetched(), ["de"]);
});

test("with the first message come the guard and the page's own words, both in that language as well", async () => {
  await newVisit().agents.send("Quiero volver a bajar las escaleras sin miedo. Me van a operar de la rodilla.");
  assert.deepEqual(
    [newlyFetched(), andBesides()],
    [[], ["claims/en", "claims/es", "languages/es", "promises/en", "promises/es"]],
  );
});

test("a file that does not come leaves a line in the console, and the message goes through", async () => {
  broken.add("fr");
  const warn = mock.method(console, "warn", () => {});
  try {
    assert.equal(await urgentSign("J'ai mal à la poitrine depuis ce matin et je suis seule."), null);
    assert.equal(warn.mock.callCount(), 1);
    assert.match(warn.mock.calls[0].arguments[0], /urgent signs in "fr" did not load/);
    assert.equal((await urgentSign("My wound is leaking. J'ai mal à la poitrine depuis ce matin.")).id, "wound"); // what English knows of it stands

    const { visit, agents } = newVisit();
    const turn = await agents.send("Je voudrais pouvoir m'agenouiller dans mon jardin et dormir la nuit.");
    assert.equal(turn.error?.code, "no-ai");
    assert.ok(turn.text.length > 20);
    assert.ok(visit.goals.length > 0, "the key words still find a goal");
    assert.equal(agents.busy, false);
  } finally {
    warn.mock.restore();
  }
  assert.deepEqual(newlyFetched(), []);
});

test("a short message that could be several languages is read in all of them, except the broken one", async () => {
  const warn = mock.method(console, "warn", () => {});
  try {
    assert.equal((await urgentSign("fitte al petto")).lines[0].lang, "it");
  } finally {
    warn.mock.restore();
  }
  assert.deepEqual(newlyFetched(), ["it", "pl", "pt", "ro"]);
});
