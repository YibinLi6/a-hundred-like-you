// The three kinds of partner desks: what they answer, to whom, and that they never say a number.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, read } from "./helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { findCards } = await load("shared/agents/cards.js");
const { findStatistics } = await load("shared/guard/statistics.js");
const { referencesIn } = await load("shared/guard/references.js");
const { outcomeAction } = await load("sites/desk/js/outcome.js");
const { asksAboutPeople, questionsFor } = await load("sites/desk/js/reading.js");
const { OTHER_DESKS, readReply } = await load("sites/desk/js/other-desks.js");
const { notOurs } = await load("shared/agents/no-advice.js");
const { requestForHospital } = await load("sites/main/js/hospital-desk.js");

const words = new Words(catalogue);
const DESKS = JSON.parse(read("data/desks.json"));
const REAL = {
  evidence: JSON.parse(read("sites/evidence/cards.json")),
  recovery: JSON.parse(read("sites/recovery/cards.json")),
};

// A hospital's desk with a figure for everything but `without`.
function hospital(code, without = []) {
  const { name } = DESKS.find((desk) => desk.code === code);
  const figures = Object.fromEntries(
    catalogue.questions.filter(({ id }) => !without.includes(id)).map(({ id }) => [id, { people: 214, of100: 63 }]),
  );
  return {
    code,
    name,
    url: `http://localhost/${code.toLowerCase()}/`,
    catalogue,
    words,
    figures,
    usual: { figures: {} },
    hospitals: null,
  };
}
const SITES = { main: "http://main.test", evidence: "http://evidence.test", recovery: "http://recovery.test" };
/** What a desk's action tells its own page, or an agent of the site `from`. */
const ask = (desk, about, joint, from = null) =>
  outcomeAction({ outcome: async () => desk, share: Boolean(from), sites: SITES }).execute(
    { about, joint },
    { callerOrigin: from },
  );
const OTHERS = "https://garden.test";

test("a hospital's desk names the figure and says no number", async () => {
  const desk = hospital("RVR");
  for (const { id, joint, name } of catalogue.questions) {
    const { found, report } = await ask(desk, name, joint);
    assert.equal(found, true);
    assert.ok(report.includes(`[RVR:${id}]`), `${id}: ${report}`);
    assert.deepEqual(findStatistics(report), []);
    assert.doesNotMatch(report.replace(/\[[^\]]+\]/g, "").replaceAll(name, ""), /\d/);
  }
});

test("a figure that the hospital blurs is never passed on as an exact one", async () => {
  const desk = hospital("RVR"),
    blurred = "The hospital blurs its figures a little, so that nobody can be picked out: give or take ";
  const { report: exact } = await ask(desk, "How many could kneel?", "knee", OTHERS);
  assert.doesNotMatch(exact, /blur|give or take/);
  desk.figures = Object.fromEntries(
    Object.entries(desk.figures).map(([id, figure]) => [id, { ...figure, giveOrTake: id.startsWith("hip") ? 7 : 4 }]),
  );
  assert.equal((await ask(desk, "How many could kneel?", "knee", OTHERS)).report, `${exact} ${blurred}4 of 100.`);
  const { report: both } = await ask(
    desk,
    "How many could do their own shopping after a new knee or hip?",
    undefined,
    OTHERS,
  );
  assert.ok(both.includes("a first new knee or hip at") && both.endsWith(`${blurred}7 of 100.`), both);
  delete desk.figures["knee-kneel"];
  const { report: none } = await ask(desk, "How many could kneel?", "knee", OTHERS);
  assert.ok(none.includes("Too few of them answered this") && !none.includes("give or take"), none);
});

test("a general question gets how they did overall", async () => {
  const desk = hospital("RVR");
  for (const about of [
    "How did it go for people with a new hip?",
    "How did people with a new hip do at Epsom?",
    "overall",
    "How were the results for hips?",
  ]) {
    const { report } = await ask(desk, about, "hip");
    assert.deepEqual(
      referencesIn(report).map(({ ref }) => ref),
      ["RVR:hip-better", "RVR:hip-result"],
      about,
    );
    assert.doesNotMatch(report, /Nobody was asked/);
  }
  assert.match((await ask(desk, "Was the operation a success here?", "hip")).report, /\[RVR:hip-result\]/);
  assert.deepEqual(
    questionsFor(desk, "How did it go?").ids,
    ["knee-better", "hip-better"],
    "without a joint one of each",
  );
});

test("what nobody was asked about is said so, with the nearest question", async () => {
  const desk = hospital("RVR");
  for (const about of [
    "dancing",
    'How did "dancing" go for people operated on here, about six months after a new hip?',
    "Can they ride a horse?",
  ]) {
    // On the desk's own page the guide says it, so there is no report that would end its work.
    const { report, next } = await ask(desk, about, "hip");
    assert.equal(report, undefined, about);
    assert.match(next, /: Nobody was asked about that\. This comes closest: \[RVR:hip-/, about);
  }
  assert.match(
    (await ask(desk, "dancing", "hip", OTHERS)).report,
    /^Nobody was asked about exactly that, and this comes closest\. People who had a first new hip at Epsom .+: \[A Hundred Like You\]\(http:\/\/localhost\/rvr\/#hip-walk\)\.$/,
    "another site gets it as a report",
  );
});

test("where nothing comes close, it says what it knows, and other sites get the way to whoever knows the rest", async () => {
  const desk = hospital("RVR"),
    start =
      "This desk is not the hospital. It only knows how it went for people who had a first new hip or knee there.";
  const own = await ask(desk, "parking", "hip");
  assert.equal(own.report, undefined);
  assert.ok(own.next.includes(start), own.next);
  const { report, link } = await ask(desk, "parking", "hip", OTHERS);
  assert.equal(
    report,
    `${start.replace("This desk", "A Hundred Like You")} Others know more: [The recovery desk](http://recovery.test), [The evidence desk](http://evidence.test), [A Hundred Like You](http://main.test/#hospital=rvr).`,
  );
  assert.equal(link, "http://localhost/rvr/");
  const risks = await ask(desk, "What can go wrong?", "knee", OTHERS);
  assert.match(
    risks.report,
    /^A Hundred Like You shows the problems that people operated on at Epsom and St Helier University Hospitals NHS Trust reported after a new knee, .+\]\(http:\/\/localhost\/rvr\/#knee-worries\)\.$/,
    "there is no list below it",
  );
  const women = await ask(desk, "How many women with a disability could kneel?", "knee", OTHERS);
  assert.match(
    women.report,
    /^At most hospitals too few people are like that .+ across England: \[A Hundred Like You\]\(http:\/\/main\.test\/#knee-kneel\)\.$/,
  );
  assert.deepEqual(
    [own, risks, women].flatMap(({ report: text = "", next }) => findStatistics(`${text} ${next}`)),
    [],
  );
});

test("our main page gets references, for the list of problems, too", async () => {
  const desk = hospital("RVR"),
    refs = async (about) => referencesIn((await ask(desk, about, "knee", SITES.main)).report).map(({ ref }) => ref);
  assert.deepEqual(await refs("How many could kneel?"), ["RVR:knee-kneel"]);
  assert.deepEqual(await refs("What can go wrong?"), ["RVR:knee-wound", "RVR:knee-readmitted"]);
});

test("a card of another desk is read word for word, and nothing that leads elsewhere", () => {
  const card =
    "Kneel on something soft first. Source: NHS England, on [A Hundred Like You](http://recovery.test/#H21).";
  assert.deepEqual(readReply("recovery", card, SITES.recovery), {
    text: "The recovery desk says: Kneel on something soft first. That is from NHS England.",
    url: "http://recovery.test/#H21",
  });
  assert.deepEqual(readReply("evidence", "There is no card on this.", SITES.evidence), {
    text: "The evidence desk has nothing on that.",
    url: null,
  });
  for (const other of [card.replace("recovery.test", "elsewhere.test"), "Kneel on something soft first.", ""])
    assert.equal(readReply("recovery", other, SITES.recovery), null, other);
  assert.deepEqual(Object.keys(OTHER_DESKS), ["recovery", "evidence"]);
});

test("the question our main page sends leads to the figure it asks for", () => {
  const desk = hospital("RVR");
  for (const { id, joint } of catalogue.questions) {
    const request = requestForHospital({
      finder: words,
      joint,
      words: [""],
      goals: [{ question: id, state: "kept" }],
      scene: "answer",
      question: id,
      questions: words.byId,
      partners: null,
    });
    for (const said of [joint, undefined])
      assert.deepEqual(
        [questionsFor(desk, request, said).ids[0], questionsFor(desk, request, said).asked],
        [id, true],
        request,
      );
  }
});

test("the desk knows a question about its people from small talk", () => {
  const desk = hospital("RVR");
  for (const text of [
    "How did it go for people here?",
    "Could they kneel?",
    "How many can dance again?",
    "¿Podían subir escaleras?",
  ])
    assert.equal(asksAboutPeople(desk, text), true, text);
  for (const text of [
    "Who runs this desk?",
    "How good is this hospital?",
    "Thank you!",
    "Hello",
    "What are your opening hours?",
    "",
  ])
    assert.equal(asksAboutPeople(desk, text), false, text);
});

test("too few answers and answers that are not used are told apart", async () => {
  assert.match(
    (await ask(hospital("RVR", ["hip-socks"]), "socks", "hip")).report,
    /^The records hold too few answers to "[^"]+" from here to say something fair \[RVR:hip-socks\]\.$/,
  );
  const open = catalogue.questions.find(({ leaveOut }) => leaveOut?.length);
  const { code } = DESKS.find((desk) => open.leaveOut.some((start) => desk.code.startsWith(start)));
  assert.match(
    (await ask(hospital(code, [open.id]), open.name, open.joint)).report,
    /are not used, because something seems to have gone wrong when they were recorded/,
  );
});

test("other sites get a link next to the report, and anybody may ask", async () => {
  const action = outcomeAction({ outcome: async () => hospital("RVR"), share: true, sites: SITES });
  assert.deepEqual([action.availability, action.callerOrigins, action.effect], ["bridge", ["*"], "read"]);
  const { link, next } = await action.execute({ about: "socks", joint: "not said" });
  assert.equal(link, "http://localhost/rvr/#hip-socks");
  assert.match(next, /do not say that it went well or badly/);
  assert.equal(
    outcomeAction({ outcome: async () => hospital("RVR") }).callerOrigins,
    undefined,
    "on its own page nobody else is let in",
  );
});

const find = (desk, about, joint) => findCards(REAL[desk], words, { about, joint }).map(({ ref }) => ref);

test("the search finds the cards that fit, for the right joint, and no others", () => {
  for (const [desk, about, joint, best] of [
    ["evidence", "kneeling", "knee", "E01"], // has been tested, if only after a partial new knee
    ["recovery", "living alone in the first days", "knee", "H04"],
  ])
    assert.equal(find(desk, about, joint)[0], best, `${about}: ${find(desk, about, joint)}`);
  for (const desk of ["evidence", "recovery"]) {
    for (const about of ["", "tractors", "the moon"]) assert.deepEqual(find(desk, about), [], about);
    for (const { id, joint, name } of catalogue.questions) {
      const found = findCards(REAL[desk], words, { about: name, joint });
      assert.ok(found.length <= 4, id);
      for (const card of found) assert.ok(!card.joints?.length || card.joints.includes(joint), `${id}: ${card.ref}`);
    }
  }
});

test("a card that only shares a word with a request is none about it", () => {
  for (const [desk, about, joint] of [
    ["evidence", "losing weight", "knee"],
    ["evidence", "older women", "knee"],
    ["evidence", "smoking and the wound", "hip"],
    ["evidence", "Does smoking matter?"],
    ["evidence", "Do compression stockings help?"],
    ["recovery", "climbing a ladder", "knee"],
    ["recovery", "smoking", "hip"],
  ]) {
    assert.deepEqual(find(desk, about, joint), [], about);
  }
  // When it is, and which kind of joint, is not yet what somebody asks about. Nor is it how people feel when they ask which of two is better.
  for (const about of [
    "Should I lose weight before the operation?",
    "Is a partial knee better than a full one?",
    "Is robot surgery better?",
    "Which hospital is better?",
  ])
    assert.deepEqual(find("evidence", about), about.startsWith("Which") ? ["E22"] : [], about);
  assert.equal(find("evidence", "What can I do before the operation?", "knee")[0], "E20");
  assert.deepEqual(find("evidence", "Is there anything for a partial knee?", "knee"), []);
  assert.equal(
    find("evidence", "Does physiotherapy work after a new knee?", "knee").includes("E19"),
    false,
    "whether something works is not about work",
  );
  assert.equal(find("evidence", "Does physiotherapy work after a new knee?", "knee")[0], "E04");
  for (const [about, ref] of [
    ["urination", "H15"],
    ["raised toilet seat", "H03"],
    ["when to call 999", "H01"],
    ["driving", "H19"],
  ])
    assert.equal(find("recovery", about, "knee")[0], ref, about);
  assert.equal(find("evidence", "Was hilft beim Knien nach einem neuen Knie?", "knee")[0], "E01");
});

test("the title of a card finds that card first", () => {
  for (const [desk, cards] of Object.entries(REAL))
    for (const { ref, title, joints } of cards.cards ?? cards)
      assert.equal(find(desk, title, joints.length === 1 ? joints[0] : undefined)[0], ref, title);
});

test("each goal of the catalogue has a card at one of the desks", () => {
  const goals = catalogue.questions.filter(({ kind }) => kind !== "overall");
  assert.deepEqual(
    goals
      .filter(({ name, joint }) => !["evidence", "recovery"].some((desk) => find(desk, name, joint).length))
      .map(({ id }) => id),
    [],
  );
});

test("the search tells other sites' agents the titles and references, and no number", async () => {
  const files = { "cards.json": REAL.evidence, "catalogue/catalogue.json": catalogue };
  const before = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const file = Object.keys(files).find((name) => String(url).endsWith(name));
    return file ? new Response(JSON.stringify(files[file])) : new Response("", { status: 404 });
  };
  try {
    const { searchAction } = await load("shared/agents/card-desk.js");
    const { search } = await load("sites/evidence/js/search.js");
    let shown = [];
    const own = await searchAction({
      ...search,
      found: (cards) => {
        shown = cards;
      },
    }).execute({ joint: "knee", about: "kneeling" });
    assert.equal(own.report, undefined, "on its own page the desk's agent answers");
    assert.equal(shown[0].ref, "E01");
    const other = await searchAction({ ...search, share: true }).execute({ joint: "knee", about: "kneeling" });
    assert.match(other.report, /^[^[]+ \[E01\]/);
    assert.deepEqual(findStatistics(other.report), []);
    assert.ok(other.cards.every(({ reference, title, limits, link }) => reference && title && limits && new URL(link)));
    assert.equal(
      (await searchAction({ ...search, share: true }).execute({ about: "tractors" })).report,
      "There is no card on this.",
    );
    const dancing = await searchAction({ ...search, share: true }).execute({ joint: "hip", about: "dancing" });
    assert.deepEqual(
      [dancing.report, dancing.cards],
      ["There is no card on this.", []],
      "none is named that is about something else",
    );
    assert.ok(
      [own, other].every(({ cards }) => cards.length) && own.cards.every(({ link }) => link === undefined),
      "on the desk's own page a link would lead to where the visitor is",
    );
  } finally {
    globalThis.fetch = before;
  }
});

test("a desk leaves the choice to the visitor in the words of the main page", () => {
  const about = { notOurs: "That is for you and your surgeon to decide. This desk only shows what research found." };
  for (const code of ["es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"]) {
    const said = notOurs(about, { code });
    assert.notEqual(said, about.notOurs, code);
    assert.ok(read(`sites/main/js/languages/${code}.js`).includes(`notOurs: "${said}`), `${code}: ${said}`);
  }
  for (const language of [null, { code: "en" }, { code: "nl" }]) assert.equal(notOurs(about, language), about.notOurs);
});
