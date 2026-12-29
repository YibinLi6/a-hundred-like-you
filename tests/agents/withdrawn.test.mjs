// Asking CiteGuard, another team's website, whether studies have been withdrawn, over the official action bridge. What
// comes back is a stranger's, so most of these tests are about answers that are not as they should be.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { answerAbout, CITEGUARD, citeGuard, NOT_THERE, THEIRS } from "./helpers/citeguard.mjs";
import { close, frames, overBridges, putOnline } from "./helpers/web.mjs";
import { load, read as source } from "./helpers/source.mjs";

const { lookUp, readReply } = await load("shared/agents/withdrawn.js");
const { replies: REAL } = JSON.parse(source("tests/agents/fixtures/citeguard-replies.json"));
const [KNEELING, CAFFEINE, CITES] = [
    "10.2522/ptj.20070374",
    "10.3390/jcm15103585",
    "10.1001/jamanetworkopen.2021.0254",
  ],
  NOW = Date.parse("2026-12-24T12:00:00.000Z");
after(close);

/** What readReply() makes of an answer with these fields. */
const read = (own, doi = KNEELING) =>
  readReply(answerAbout(KNEELING, { checkedAt: "2026-12-24T10:00:00.000Z", ...own }), doi, NOW);
const STANDS = { isWithdrawn: false, isHalf: false, works: 21, bad: 0, at: Date.parse("2026-12-24T10:00:00.000Z") };

test("a study that stands, one that has been withdrawn, and one that cites a withdrawn work", () => {
  assert.deepEqual(read({ referencesScanned: 21 }), STANDS);
  assert.equal(read({ isRetracted: true }).isWithdrawn, true);
  assert.equal(read({ crossrefRetractionNotice: true }).isWithdrawn, true, "one of the two registers is enough");
  assert.equal(
    read({ isRetracted: true, crossrefChecked: false }).isHalf,
    false,
    "it has been withdrawn, whatever the other one says",
  );
  const { works, bad } = readReply(answerAbout(CITES), CITES);
  assert.deepEqual([works, bad], [85, 1]);
});

test("the real one's answers, as they came: a famous withdrawn paper, a study of ours, and one that cites a withdrawn work", () => {
  assert.deepEqual(
    REAL.map(({ doi, reply }) => {
      const { isWithdrawn, isHalf, works, bad } = readReply(reply, doi);
      return [doi, isWithdrawn, isHalf, works, bad];
    }),
    [
      ["10.1016/S0140-6736(97)11096-0", true, false, 18, 0],
      ["10.7759/cureus.43814", false, false, 5, 0],
      ["10.1177/0269215515576811", false, false, 36, 1],
    ],
  );
  for (const { doi, reply } of REAL)
    assert.equal(readReply(reply, doi).at, Math.min(Date.parse(reply.paper.checkedAt), Date.now()));
  assert.deepEqual(
    Object.keys(answerAbout(KNEELING).paper),
    Object.keys(REAL[0].reply.paper),
    "our stand-in's answers have the same fields",
  );
});

test("when only one of the two registers has answered, it says so", () => {
  for (const crossrefChecked of [false, undefined, "yes"]) assert.equal(read({ crossrefChecked }).isHalf, true);
});

test("an answer counts only for the study that was asked about", () => {
  assert.equal(read({ doi: "10.1/another" }), null);
  assert.equal(read({ doi: undefined }), null);
  assert.deepEqual(
    read({ doi: KNEELING.toUpperCase(), referencesScanned: 21 }),
    STANDS,
    "capital letters make no difference in a DOI",
  );
});

test("what is not as it should be is no answer, or counts for nothing", () => {
  for (const reply of [
    undefined,
    null,
    "",
    "not withdrawn",
    [],
    {},
    { ok: true },
    { ok: true, paper: null },
    { ok: false, reason: THEIRS },
    { ...answerAbout(KNEELING), ok: "true" },
  ])
    assert.equal(readReply(reply, KNEELING, NOW), null, JSON.stringify(reply));
  for (const isRetracted of [undefined, null, "false", 0])
    assert.equal(read({ isRetracted }), null, "whoever doesn't say that it stands has not said it");
  for (const own of [
    { referencesScanned: 0, retractedReferences: [{}] },
    { referencesScanned: "many", retractedReferences: [{}] },
    { retractedReferences: 7 },
    { referencesScanned: -1 },
  ])
    assert.equal(read(own).bad, 0);
  for (const checkedAt of [
    undefined,
    "",
    "today",
    5,
    Object.create(null),
    "2027-01-01T00:00:00.000Z",
    "2026-99-99T00:00:00.000Z",
  ])
    assert.equal(read({ checkedAt }).at, NOW, typeof checkedAt);
});

test("nothing that it reads has a word of theirs in it", () => {
  for (const own of [
    {},
    { title: THEIRS, verdict: THEIRS },
    { retractedReferences: [{ title: THEIRS }], referencesScanned: 3 },
  ])
    assert.doesNotMatch(JSON.stringify(read(own)), /pills/);
});

/** Asks the stand-in, and returns [what came back, what was heard on the way]. */
async function ask(dois, { about, wait, isSilent, isGone, ...options } = {}) {
  if (!isGone) putOnline(citeGuard({ about, wait }), { isSilent });
  const heard = [],
    address = isGone ? "https://nobody.test/desk" : CITEGUARD.url;
  const found = await lookUp(dois, {
    address,
    label: "CiteGuard",
    onSend: (doi) => heard.push(`? ${doi}`),
    onAnswer: (doi, said) => heard.push(`${said ? "!" : "-"} ${doi}`),
    ...options,
  });
  assert.equal(frames.size, 0, "the hidden frame is gone");
  return [found, heard];
}

test("it asks about one study after the other, over one bridge, and only their numbers go out", async () => {
  overBridges.length = 0;
  const [found, heard] = await ask([KNEELING, CITES]);
  assert.deepEqual(heard, [`? ${KNEELING}`, `! ${KNEELING}`, `? ${CITES}`, `! ${CITES}`]);
  assert.deepEqual(
    [...found].map(([doi, { isWithdrawn, bad }]) => [doi, isWithdrawn, bad]),
    [
      [KNEELING, false, 0],
      [CITES, false, 1],
    ],
  );
  assert.deepEqual(
    overBridges,
    [KNEELING, CITES].map((query) => ({ site: "citeguard-desk.netlify.app", name: "audit_doi", args: { query } })),
  );
});

test("a study that it doesn't find, or that it answers for with another one, is left out, and the others count", async () => {
  const [found, heard] = await ask([KNEELING, CAFFEINE, CITES], {
    about: { [KNEELING]: NOT_THERE, [CAFFEINE]: { doi: "10.1/another" } },
  });
  assert.deepEqual([...found.keys()], [CITES]);
  assert.deepEqual(
    heard.filter((one) => !one.startsWith("?")),
    [`- ${KNEELING}`, `- ${CAFFEINE}`, `! ${CITES}`],
  );
});

test("when nobody answers, or it takes too long, there is nothing, and nothing is thrown", async () => {
  for (const options of [
    { isSilent: true, each: 80 },
    { isSilent: true, all: 80 },
    { isGone: true, each: 80 },
    { wait: 400, each: 80 },
  ]) {
    const [found] = await ask([KNEELING, CITES], options);
    assert.equal(found.size, 0, JSON.stringify(options));
  }
});

test("after a stop no number is noted as sent, also when the bridge has only just opened", async () => {
  const stop = new AbortController();
  const dois = {
    length: 1,
    *[Symbol.iterator]() {
      stop.abort(); // the bridge is open, and the first number is about to go
      yield KNEELING;
    },
  };
  const [found, heard] = await ask(dois, { signal: stop.signal });
  assert.deepEqual([found.size, heard], [0, []]);
});

test("what has come before the time is over stays", async () => {
  const [found, heard] = await ask([KNEELING, CITES, CAFFEINE], { wait: 120, all: 200 });
  assert.deepEqual([...found.keys()], [KNEELING]);
  assert.deepEqual(heard, [`? ${KNEELING}`, `! ${KNEELING}`, `? ${CITES}`], "and nothing more goes out");
});
