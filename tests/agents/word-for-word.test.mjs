// What stands on our cards reaches a visitor word for word: on the two desks' own pages, and in the guide's bar on the
// main page. The guard, which crosses out what an AI makes up, once took these words for made up, too: "most", "three say",
// and a warning about the wound.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "./helpers/source.mjs";
import { close, model, openDesk, openPage } from "./helpers/web.mjs";

after(close);

const { sentencesOf } = await load("shared/agents/caption.js");
const { guard } = await load("shared/guard/guard.js");
const isCrossedOut = (parts) => parts.some(({ type }) => type === "struck");
/** As one reads it, with ~~ ~~ around what is crossed out. */
const asRead = (parts) =>
  parts.map(({ type, ref, text }) => (type === "struck" ? `~~${text}~~` : ref ? `[${ref}]` : text)).join("");

for (const [name, questions] of [
  ["evidence", []],
  [
    "recovery",
    [
      ["When may I fly?", "H24"],
      ["When may I put my full weight on the leg?", "H23"],
    ],
  ],
]) {
  test(`nothing that the ${name} desk says from its cards is crossed out`, async () => {
    const desk = await openDesk(name);
    for (const [words, ref] of [...questions, ...desk.cards.map((card) => [`${card.ask} (${card.ref})`, card.ref])]) {
      model.when(words, ({ last }) => (last.role === "tool" ? { text: `This is on [${ref}].` } : null));
      const { parts } = await desk.send(words);
      assert.ok(parts.some((part) => part.ref === ref) && !isCrossedOut(parts), `${words} ${asRead(parts)}`);
    }
  });
}

test("nor when the guide on the main page passes a card's words on", async () => {
  const { visit, partners, said } = await openPage();
  const cards = (await Promise.all(["evidence", "recovery"].map((desk) => partners.cards(desk)))).flat();
  await visit.showCards(cards.map(({ ref }) => ref));
  for (const { ref, says, limits } of cards) {
    const sentence = sentencesOf(`${says} ${limits ?? ""}`).find((one) => isCrossedOut(guard(one)));
    if (!sentence) continue;
    const words = `My friend ${ref} always makes me laugh. What do you think of that?`,
      text = `${sentence.replace(/\.$/, "")} [${ref}].`;
    model.when(words, () => ({ text }));
    assert.equal(asRead((await said(words)).parts), text);
  }
});
