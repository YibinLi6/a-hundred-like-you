// "Has this study been withdrawn?" "Are these studies any good?" The guide knows by code what is asked, offers to have
// CiteGuard look it up, and says what was found, in the ten languages it speaks.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { captionOf } from "../../shared/agents/caption.js";
import { OPENINGS, opened } from "../agents/helpers/openings.mjs";
import { read } from "../agents/helpers/source.mjs";
import { catalogue, load, openVisit, PUBLISHED } from "./helpers/world.mjs";

const { learnAsks } = await load("shared/agents/asks.js");
const { Words } = await load("shared/agents/words.js");
const { visitActions } = await load("sites/main/js/actions.js");
const { pageState } = await load("sites/main/js/page-state.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { studiesBehind } = await load("shared/agents/studies.js");
const { StudiesAsked } = await load("sites/main/js/studies-asks.js");

const ASKED = JSON.parse(read("tests/visit/fixtures/studies.json")),
  LANGUAGES = Object.keys(ASKED);
await Promise.all([learnAsks(), ...LANGUAGES.filter((code) => code !== "en").map(learn)]);

// These tests are about real studies: the shelf of the evidence desk as it is published.
const [address] = [...PUBLISHED.keys()].filter((one) => one.endsWith("/evidence/cards.json")),
  epoch = address.replace("evidence/cards.json", "epoch.json");
const shelf = read("sites/evidence/cards.json"),
  pins = JSON.parse(PUBLISHED.get(epoch));
pins.cards.evidence.sha256 = createHash("sha256").update(shelf).digest("hex");
PUBLISHED.set(address, shelf).set(epoch, JSON.stringify(pins));

const DAY = Date.parse("2026-12-24T12:00:00Z"),
  fine = { isWithdrawn: false, isHalf: false, works: 30, bad: 0, at: DAY };

/** Somebody who wants to kneel, with these cards on the page, and what the guide knows to say to them. */
async function visiting({ cards = ["E01", "E02"], code = "en" } = {}) {
  const { visit } = await openVisit({ words: ["I want to kneel in my garden again. It's my knee."] });
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  if (cards.length) assert.deepEqual((await visit.showCards(cards)).refused, []);
  visit.finder.language = code;
  const studies = new StudiesAsked(visit);
  /** What the guide says by code, and what that leaves for the page to do. As in a turn, it is asked for twice. */
  const say = (words, { named = [], onStage = [] } = {}) => {
    visit.say(words);
    visit.finder.language = code;
    const text = studies.answer(named, onStage);
    assert.equal(studies.answer(named, onStage), text);
    return { text, next: studies.next(text ?? "") };
  };
  const learned = (...said) =>
    visit.learnOf(
      studiesBehind(visit.cards)
        .slice(0, said.length)
        .map(({ url }, i) => [url, said[i]]),
    );
  return { visit, studies, say, learned, told: () => studies.told(studiesBehind(visit.cards)) };
}
const behind = (visit, ...refs) =>
  studiesBehind(visit.cards.filter(({ ref }) => refs.includes(ref))).map(({ url }) => url);
const links = ({ next }) => next?.studies.map(({ url }) => url);

for (const code of LANGUAGES) {
  test(`${code}: questions about the studies are understood, and others stay what they are`, () => {
    const words = new Words(catalogue),
      kindsIn = (text) => ["stands", "sound"].filter((kind) => words.asks(kind, text));
    words.language = code;
    for (const kind of ["stands", "sound"])
      for (const text of ASKED[code][kind]) assert.ok(kindsIn(text).includes(kind), `"${text}" asks ${kind}`);
    for (const text of ASKED[code].others) assert.deepEqual(kindsIn(text), [], text);
  });
}

for (const code of LANGUAGES) {
  test(`${code}: whatever small talk comes first, the question about the studies is heard. But "they" may be something else that they told`, async () => {
    const { say } = await visiting({ code }),
      {
        stands: [named],
        sound: [trusted],
        they,
        told,
      } = ASKED[code];
    for (const first of OPENINGS[code].first)
      for (const question of [named, trusted, they])
        assert.ok(say(opened(first, question, code)).next, opened(first, question, code));
    for (const one of told) assert.equal(say(opened(`${one} `, they, code)).text, null, one);
  });
}

const YES = {
  en: "Yes, please.",
  es: "Sí, claro.",
  fr: "Oui, s'il vous plaît.",
  de: "Ja, gerne!",
  it: "Sì, grazie",
  pt: "Sim, por favor",
  pl: "Tak, proszę",
  ro: "Da, vă rog",
  tr: "Evet, lütfen",
  zh: "好的，去问吧",
};
const NO = {
  en: "No thanks",
  es: "No, gracias",
  fr: "Non merci",
  de: "Nein danke",
  it: "No grazie",
  pt: "Não, obrigado",
  pl: "Nie, dziękuję",
  ro: "Nu, mulțumesc",
  tr: "Hayır, teşekkürler",
  zh: "不用了，谢谢",
};
for (const code of LANGUAGES) {
  test(`${code}: the guide says who would look and what goes there, and asks. Only a yes is one`, async () => {
    const { say, visit } = await visiting({ code }),
      { onTheCards, askCiteGuard, isLooking } = sentencesIn(code);
    const [stands, sound] = [ASKED[code].stands[0], ASKED[code].sound[0]].map((words) => say(words));
    assert.equal(stands.text, askCiteGuard);
    assert.match(askCiteGuard, /CiteGuard.*[?？]$/);
    assert.ok(sound.text.startsWith(onTheCards) && sound.text.endsWith(askCiteGuard), sound.text);
    assert.deepEqual([sound.next.isAgreed, links(sound)], [false, behind(visit, "E01", "E02")]);

    const yes = say(YES[code]);
    assert.deepEqual([yes.text, yes.next.isAgreed, links(yes)], [isLooking, true, links(sound)]);
    assert.equal(say(YES[code]).next, null, "the same yes counts once");
    say(stands.text && ASKED[code].stands[0]);
    assert.notEqual(say(NO[code]).text, isLooking);
    assert.equal(say(YES[code]).next, null, "by now it is an answer to something else");
  });

  test(`${code}: all that it can say is whole, and names the study`, async () => {
    const { learned, told } = await visiting({ code }),
      say = sentencesIn(code),
      name = "Jenkins and others, Physical Therapy, 2008";
    assert.equal(told(), say.noCiteGuard);
    learned(fine);
    assert.ok(told().includes(name) && told().includes(say.noWordOn(2)) && !told().includes("undefined"), told());
    learned(fine, { ...fine, isHalf: true, bad: 1 }, fine);
    for (const one of [
      say.notWithdrawn(3, name),
      say.halfLooked,
      say.citesWithdrawn("Wylde and others, EFORT Open Reviews, 2019"),
    ])
      assert.ok(told().includes(one), one);
    learned({ ...fine, isWithdrawn: true }, fine, fine);
    assert.ok(told().startsWith(say.withdrawn(name)), told());
    for (const one of [
      say.withdrawn(name),
      say.lookedOn("24"),
      say.citesWithdrawn(name),
      ...[1, 2, 20].flatMap((n) => [say.notWithdrawn(n, name), say.noWordOn(n)]),
    ]) {
      assert.match(one, /[.。]$/);
      assert.equal(captionOf(one), one, "it is no more than a caption holds");
    }
  });
}

test("in English, word for word", async () => {
  const { learned, told } = await visiting();
  const looked = "CiteGuard, another team's website, looked on 24 December 2026.";
  learned(fine);
  assert.equal(
    told(),
    `This study has not been withdrawn: Jenkins and others, Physical Therapy, 2008. ${looked} It gave no answer about 2 more, and that says nothing about them.`,
  );
  learned(fine, fine);
  assert.equal(
    told(),
    `Neither of these 2 studies has been withdrawn. ${looked} It gave no answer about 1 more, and that says nothing about it.`,
  );
  learned(fine, { ...fine, bad: 1, at: DAY + 86_400_000 }, fine);
  assert.equal(
    told(),
    `None of these 3 studies has been withdrawn. ${looked} Wylde and others, EFORT Open Reviews, 2019, cites a work that has been withdrawn, but that alone does not make a study wrong.`,
  );
  learned({ ...fine, isWithdrawn: true });
  assert.match(
    told(),
    /^This study has been withdrawn: Jenkins and others, Physical Therapy, 2008\. Don't rely on it\. CiteGuard, /,
  );
});

test("it means the studies behind what it has just named, or behind what the visitor sees", async () => {
  const { visit, say } = await visiting({ cards: ["E01", "E07", "E08"] }),
    ASK = "Can I trust these studies?";
  visit.add("knee-stairs");
  assert.deepEqual(links(say(ASK, { named: ["E07", "H01"] })), behind(visit, "E07"));
  assert.deepEqual(
    links(say(ASK, { named: ["H01"], onStage: ["E08", "H01"] })),
    behind(visit, "E08"),
    "a card without a study, or one that isn't here, means nothing",
  );
  assert.deepEqual(links(say(ASK)), behind(visit, "E01", "E07", "E08"));
  visit.go("answer", "knee-kneel");
  const about = visit.cards.filter(({ goals }) => goals.includes("knee-kneel")).map(({ ref }) => ref);
  assert.ok(about.length > 0 && about.length < 3);
  assert.deepEqual(links(say(ASK)), behind(visit, ...about));
  visit.draftSheet();
  visit.go("sheet");
  const onPaper = visit.sheet.questions.map(({ source }) => source);
  assert.deepEqual(links(say(ASK)), behind(visit, ...onPaper));
  assert.deepEqual(links(say("Yes", { named: ["E07"] })), behind(visit, ...onPaper), "a yes is to what was offered");
});

test("what is known already is told, and nobody is asked once more", async () => {
  const { say, learned } = await visiting();
  learned(fine, fine);
  assert.ok(say("Has this been retracted?").next, "one of the three is still open");
  learned(fine, fine, fine);
  const { text, next } = say("Are these studies any good?");
  assert.match(
    text,
    /^Each card says how many people were studied, and what to keep in mind\. None of these 3 studies has been withdrawn\. /,
  );
  assert.equal(next, null);
});

test("without a study on the page, or next to a wish or another question, everything goes on as ever", async () => {
  const { say: withNone } = await visiting({ cards: [] });
  assert.equal(withNone("Can I trust these studies?").text, null);
  const { say } = await visiting();
  assert.equal(
    say("Can I trust these studies? And when can I drive?").text,
    null,
    "nobody passes over the other question",
  );
  assert.equal(say("Can I trust these studies? I want to climb the stairs again, too.").text, null);
  assert.equal(say("Is that all? Has this study been withdrawn?").text, null);
  assert.ok(say("OK. So has this study been withdrawn?").next, "small words around it are no other question");
});

test("a yes counts only until the visitor goes on", async () => {
  const { studies, say } = await visiting();
  say("Has this study been withdrawn?");
  studies.forget();
  assert.equal(say("Yes").next, null);
});

test("an AI hears which card it must not use, and a look at that card brings a sentence for the visitor", async () => {
  const { visit, learned } = await visiting(),
    look = (card) =>
      visitActions(visit)
        .find(({ name }) => name === "look")
        .execute({ card });
  assert.match(look("E01").next, /^Answer from this/);
  assert.doesNotMatch(pageState(visit), /withdrawn/);
  learned({ ...fine, isWithdrawn: true }, fine);
  assert.equal(
    look("E01").report,
    "This study has been withdrawn: Jenkins and others, Physical Therapy, 2008. Don't rely on it.",
  );
  assert.equal(look("E01").says, undefined);
  assert.match(look("E02").next, /^Answer from this/);
  assert.match(pageState(visit), /\[E01\] [^;]+ \(withdrawn, so don't use it\); \[E02\] [^(]+\./);
});

test("no word of an AI sends anything to CiteGuard when the visitor has said no", async () => {
  const { say, studies } = await visiting();
  say(ASKED.en.stands[0]);
  assert.equal(say("No, don't ask.").text, null);
  say(ASKED.en.stands[0]);
  studies.answer([], []); // nobody has said yes to this
  assert.equal(studies.next(sentencesIn("en").isLooking), null);
});
