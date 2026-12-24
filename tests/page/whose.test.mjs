// "Mum can't get her socks on": who it is about, and the page's sentences for somebody else.

import assert from "node:assert/strict";
import test from "node:test";
import { Count } from "../../shared/count/count.js";
import { sayAnswer } from "../../shared/count/say.js";
import * as sentences from "../../shared/count/sentences.js";
import { inEnglish } from "../../shared/ui/translate.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { load } from "../agents/helpers/source.mjs";
import { World } from "../count/world.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const { asMe, forWhom, fromMe, SAY } = await load("sites/main/js/page/wording.js");
const { askedFor, whose } = await load("sites/main/js/page/whose.js");
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));

/** Everybody in the word of the visitor, never in one that we would choose. */
const ABOUT = {
  mum: ["Mum can't get her socks on", "My mum can't get her socks on.", "my mum cant put socks on", "It's for my mum. She wants to kneel in church", "I want my mum to be able to walk to church again", "I'm worried about my mum. She can't get up from a chair", "Can my mum kneel after a new knee?", "Mum has a bad hip and wants to walk to the shops", "My 82-year-old mum can’t climb the stairs", "mum, 82, can't do her shopping", "My mum had a fall and now she can't kneel", "My mum lives with me and can't climb the stairs", "My mum is 82. Getting her socks on is hard.", "for my mum: walking and stairs", "I'd like to know whether my mum could walk again", "Mum can't get up the stairs to my flat", "my mums knee is bad, stairs", "I look after my mum, she can't put her socks on", "Mum still wants to garden", "Mum needs me to put her socks on. She wants to do it herself", "My mum (82) can't sleep because of her hip", "How would my mum manage the stairs?", "Hi, my mum had a hip operation planned and she wants to dance", "Mum's hip hurts at night", "Will a new knee help my mum? She can't manage the stairs", "Mum can't get her socks on or do her own shopping any more. Will a new hip change that?", "Mum lives alone and wants to do her own shopping", "I am asking on behalf of my mum. Kneeling in church", "we want mum to be able to garden", "How would mum manage?", "Could a new hip help my mum to sleep? She is in pain every night"],
  mom: ["My mom wants to garden again", "mom can't put her socks on"],
  mother: ["mother cannot climb the stairs", "I'm asking for my mother, who can't put her socks on"],
  dad: ["my dad's knee is bad, he wants to walk to the shops", "Dad needs a new hip", "I would like my dad to walk without a stick"],
  father: ["My father would like to sleep through the night"],
  husband: ["my husband struggles with stairs", "My husband's hip keeps him awake"],
  wife: ["My wife has pain in her hip at night", "My wife has trouble sleeping because of her hip", "My wife needs a new hip, I will look after her", "My wife can't kneel any more. I'll be looking after her."],
  partner: ["My partner wants to walk the dog again"],
  gran: ["Gran wants to play with the kids on the floor"],
  nan: ["my nan is 82 and can't walk far"],
  grandad: ["Grandad can't kneel"],
  sister: ["My sister is waiting for a knee operation. She wants to dance again"],
  brother: ["my brother limps"],
  friend: ["A friend of mine can't sleep because of her hip", "My friend needs a new knee"],
  neighbour: ["my neighbour can't do her shopping any more"],
  neighbor: ["My neighbor can't do her shopping"],
  "mother-in-law": ["my mother-in-law can't climb stairs", "My mother in law wants to garden"],
};
/** The visitor's own knee, or it can be. */
const OWN = ["My husband will help me, I want to kneel", "I want to kneel in my garden again", "kneel in my garden again", "sleep through the night", "I want to walk my daughter down the aisle", "I want to dance with my wife again", "dance with my wife", "My wife says I snore; I can't sleep because of my hip", "My mum had a new knee and it went badly. I want to walk without pain", "I can't keep up with my husband on walks", "My wife has to put my socks on", "My husband has to do the shopping", "My husband wants me to walk with him", "My friend had a new hip and is walking again. I would love to", "dance at my granddaughter's wedding", "My wife and I want to go dancing", "My husband died, and I live alone. I can't do my shopping", "go for walks with my partner", "visit my sister, she lives up three flights of stairs", "I want to be able to look after my mum, she can't get out of bed", "carry my mum's shopping", "My mum needs me, so I have to be able to lift her", "My husband can't help me. I want to climb stairs", "My friend can kneel, I can't", "Mum and dad can't walk far", "My mum and my dad both need new knees", "Look after my mum, she can't get out of bed", "I want to help my husband in the garden", "keep up with my husband", "cook for my husband again", "Get my own socks on. My wife is fed up with doing it", "I live alone and want to kneel", "Mi mamá no puede ponerse los calcetines", "Meine Mutter kann nicht mehr knien", "I want to walk to my mum's house", "walk to my mum's", "", "My mum can't get her socks on and neither can I", "Mum used to garden and I want to garden too", "lift my mum", "play with my grandchildren on the floor", "My partner needs me to be mobile", "My husband doesn't drive. Getting to the shops by bus", "My wife is going to help. Stairs.", "My friend told me it hurts for months", "My husband is a great help. Kneeling", "I live with my husband. He can't lift me", "A friend had it done and can't kneel. Will I be able to?", "I'm 71 and live alone. I want to kneel in my garden again and sleep through the night. Is a new knee worth it?", "I'd love to dance at my granddaughter's wedding in June. They say I need a new hip.", "My wife can't sleep because of my snoring", "walk with my wife who can't walk fast", "Walk to the pub with my brother", "keep my mum company", "be there for my mum", "for my husband I want to be able to cook", "my friends all dance", "sit in the cinema with my sister"];

test("the words of a goal say whose it is, and in doubt it is the visitor's", () => {
  for (const [person, texts] of Object.entries(ABOUT)) for (const text of texts) assert.equal(askedFor(text), person, text);
  for (const text of OWN) assert.equal(askedFor(text), null, text);
});

test("long messages are read at once, whatever is in them", () => {
  for (const piece of ["my mum, my mum's ", "Mum can't and ", "I want my mum to ", "my 82 year old dear poor ", "and because so "]) {
    const from = performance.now();
    askedFor(piece.repeat(400));
    assert.ok(performance.now() - from < 300, `${piece}: ${Math.round(performance.now() - from)} ms`);
  }
});

test("only what belongs to a goal counts, and the visitor has the last word", () => {
  const visit = (words, quotes, state = "kept") => ({ words, goals: quotes.map((quote) => ({ quote, state })) });
  assert.equal(whose({ visit: visit(["Mum can't get her socks on"], ["get her socks on"]) }), "mum");
  assert.equal(whose({ visit: visit(["Mum can't get her socks on"], ["get her socks on"]), forMe: true }), null);
  assert.equal(whose({ visit: visit(["It's about my mum.", "She can't get her socks on"], ["get her socks on"]) }), "mum", "said before the goal");
  assert.equal(whose({ visit: visit(["kneel in my garden", "Can my mum help me after the operation?"], ["kneel in my garden"]) }), null, "asked later, about something else");
  assert.equal(whose({ visit: visit([], []) }), null);
});

/** The same sentence about the visitor again. */
const backTo = (text, person) => text.replaceAll(`Your ${person} can`, "You can").replaceAll(`Your ${person} has`, "You have").replaceAll(`your ${person}`, "you");

/** Every sentence for every question, with every answer that somebody can give. */
function* everythingSaid(count) {
  for (const question of catalogue.questions) {
    const every = question.traits.reduce((all, trait) => all.flatMap((about) => catalogue.traits[trait].bins.map((value) => ({ ...about, [trait]: value }))), [{}]);
    for (const about of every) {
      const answer = count.answer(question.id, about);
      for (const chosen of ["everyone", ...answer.steps.keys()]) yield { id: question.id, said: sayAnswer(question, { ...answer, chosen }), onPage: sentences.sayAnswer(question, { ...answer, chosen }) };
    }
  }
}

test("every sentence about people like the visitor can be about people like their mum", { skip: NEEDS_DATA }, async () => {
  const world = await World.open(), count = await Count.open({ base: "http://main.test/", fetch: world.fetch });
  await Promise.all(catalogue.questions.map(({ id }) => count.table(id)));
  const texts = (said) => Object.values(said).flatMap((part) => (typeof part === "string" ? [part] : Array.isArray(part) ? part.map((one) => one.text ?? one) : []));
  const seen = new Set();
  for (const { id, said, onPage } of everythingSaid(count)) {
    assert.deepEqual(forWhom(said, null), said);
    const { fromParts, ...asText } = said; // the page has them in the sentence itself
    for (const change of [forWhom, asMe]) {
      const { among, ...page } = inEnglish(change(onPage, "mum")), { of, ...text } = change(asText, "mum");
      assert.deepEqual(page, text, id);
      assert.equal(among, `${text.number} ${of}`, id);
    }
    const about = texts(forWhom(said, "mum")), before = texts(said);
    assert.equal(about.length, before.length);
    about.forEach((text, i) => {
      if (seen.has(text)) return;
      seen.add(text);
      assert.equal(backTo(text, "mum"), before[i], id);
      assert.doesNotMatch(text.replaceAll("you said", ""), /\byou\b/i, id);
      assert.doesNotMatch(text, /\b(?:he|she|him|her|his|hers)\b|mum (?:have|are|do)\b/i, id);
      const mine = asMe(before[i], "mum"), me = asMe(before[i]);
      assert.doesNotMatch(`${mine} ${me}`, /\byour?\b/i, id);
      assert.doesNotMatch(mine, /\bme\b|\bI (?!said)/, id);
    });
  }
  assert.ok([...seen].some((text) => /^Your mum can do this now\. Afterwards, \d+ of 100 people like your mum could not/.test(text)));
  assert.ok([...seen].some((text) => /^Your mum has little or no trouble with this now\./.test(text)));
  assert.ok(seen.size > 2000);
});

test("the questions for the surgeon can be about somebody else", async () => {
  const [evidence, recovery] = await Promise.all(["evidence", "recovery"].map((site) => readJson(inRoot("sites", site, "cards.json"))));
  const asks = [...evidence, ...recovery].map(({ ask }) => ask).filter(Boolean);
  assert.ok(asks.length >= 40);
  for (const ask of [...asks, inEnglish(SAY.risks), inEnglish(SAY.forecast)]) {
    assert.equal(fromMe(ask, null), ask);
    const theirs = fromMe(ask, "mum");
    if (/I will be helping/.test(ask)) assert.equal(theirs, ask, "the card for whoever helps is about the visitor");
    else assert.doesNotMatch(theirs, /\b(?:I|me|my(?! mum)|mine|I'm)\b|(?<!(?:can|could|should|will|does|may|must) my )mum (?:have|am|do|want|live|limp|get)\b/i, ask);
    assert.match(theirs, /^[A-Z]/, ask);
  }
  assert.equal(fromMe("Which exercises matter most for what I want to do, and whom can I call if I get stuck?", "mum"), "Which exercises matter most for what my mum wants to do, and whom can my mum call if my mum gets stuck?");
  assert.equal(fromMe("Which movements should I avoid with my new hip, for how long, and why?", "mum"), "Which movements should my mum avoid with the new hip, for how long, and why?");
  assert.equal(fromMe("I live alone. My stairs are steep, and my own bed is upstairs.", "dad"), "My dad lives alone. The stairs are steep, and my dad's own bed is upstairs.");
  assert.equal(fromMe("I said: “walk my dog”. Is that realistic for me, and when?", "dad"), "I said: “walk my dog”. Is that realistic for my dad, and when?");
  assert.equal(fromMe("For my appointment", "mother-in-law"), "For my mother-in-law's appointment");
  assert.equal(fromMe("Can my mum kneel?", "mum"), "Can my mum kneel?", "what is about them already stays");
});
