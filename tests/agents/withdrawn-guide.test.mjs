// Whole turns of the guide when somebody asks whether a study still counts: no AI is asked, with one and without, and
// nothing goes out before the visitor has said yes. What the page does then is in tests/page/parts/studies.mjs.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "./helpers/source.mjs";
import { close, frames, model, openPage, overBridges } from "./helpers/web.mjs";

const { nameOf, studiesBehind } = await load("shared/agents/studies.js");
after(close);

const OFFER =
  "CiteGuard, another team's website, can look up whether a study has been withdrawn, and only the numbers of the studies go there. Shall I ask it?";
const fine = { isWithdrawn: false, isHalf: false, works: 30, bad: 0, at: Date.parse("2026-12-24T12:00:00Z") };

/** A visitor with the card about a lesson in kneeling. */
async function withCard(options) {
  const page = await openPage(options),
    { visit } = page;
  await page.said("I want to kneel in my garden again. It's my knee.");
  assert.deepEqual((await visit.showCards(["E01"])).shown, ["E01"]);
  return { ...page, studies: studiesBehind(visit.cards) };
}
/** How often an AI or a website was asked, besides the listener, who gets every message. */
const askedIn = ({ log }) => log.filter(({ agent }) => agent !== "listener").length;
const textOf = (parts) => parts.map(({ text }) => text).join("");

for (const [who, options] of Object.entries({
  "with our free AI": {},
  "with an AI of their own": { own: true },
  "without an AI": { none: true },
})) {
  test(`${who}: the guide offers it, and a yes is understood by code`, async () => {
    const { agents, said, studies } = await withCard(options),
      sent = askedIn(agents),
      bridges = overBridges.length;
    const words = `Has this study been withdrawn?`,
      asked = model.askedAbout(words).length;
    const offer = await said(words);
    assert.equal(offer.text, OFFER);
    assert.equal(textOf(offer.parts), OFFER, "nothing in it is crossed out");
    assert.deepEqual(offer.studies, { studies, isAgreed: false });
    const yes = await said("Yes, please.");
    assert.equal(textOf(yes.parts), "CiteGuard is looking.");
    assert.deepEqual(yes.studies, { studies, isAgreed: true });
    assert.deepEqual(
      [model.askedAbout(words).length, askedIn(agents), overBridges.length, frames.size],
      [asked, sent, bridges, 0],
      "no AI and no website has heard of it",
    );
  });
}

test("what was found is said word for word, in every kind of turn, and the visitor can go on", async () => {
  for (const options of [{}, { none: true }]) {
    const { agents, visit, said, studies } = await withCard(options);
    visit.learnOf(studies.map(({ url }) => [url, fine]));
    const { text, parts, studies: next } = await said("Can I trust this study?");
    assert.equal(
      text,
      `Each card says how many people were studied, and what to keep in mind. ${agents.toldOf(studies)}`,
    );
    assert.ok(
      text.includes(
        `This study has not been withdrawn: ${nameOf(studies[0])}. CiteGuard, another team's website, looked on 24 December 2026.`,
      ),
      text,
    );
    assert.equal(textOf(parts), text);
    assert.equal(next, null);
  }
});
