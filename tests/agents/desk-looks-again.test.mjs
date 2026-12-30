// The evidence desk and the recovery desk have an agent that looks for cards. When its search brings nothing, the cards
// that fit what the visitor typed are still there, and they are what somebody gets to read.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { close, model, openDesk } from "./helpers/web.mjs";

after(close);

const NONE = { text: "I have no card on this." };
/** An agent that looks for `about` and then says `reply`. Without `about` it repeats what the visitor typed, as small models do. */
const agent =
  (reply, about) =>
  ({ last, tools }) =>
    last.role === "tool" ? reply : { tool: tools[0], input: { joint: "not said", about: about ?? last.content } };
const refsIn = ({ parts }) => parts.flatMap(({ ref }) => ref ?? []);
const textOf = ({ parts }) => parts.map(({ text = "" }) => text).join("");

test("an agent that repeats what somebody typed has not asked two questions", async () => {
  const desk = await openDesk("recovery");
  for (const [words, ref] of [
    ["My bed is upstairs and the toilet is downstairs. What do I do after a new hip?", "H08"],
    ["I live alone. What do I need after a new knee?", "H04"],
  ]) {
    model.when(words, agent({ text: `This may help [${ref}].` }));
    const turn = await desk.send(words);
    const found = model.askedAbout(words).at(-1).last.content;
    assert.match(found, new RegExp(`\\[${ref}\\]`), "the agent gets the card");
    assert.deepEqual(refsIn(turn), [ref]);
  }
});

for (const [name, words, ref] of [
  ["recovery", "My bed is upstairs. How do I get there after a new hip?", "H08"],
  ["evidence", "I was told to do exercises. Do they help after a new hip?", "E11"],
]) {
  test(`the ${name} desk: an agent that found nothing does not hide the cards that fit`, async () => {
    const desk = await openDesk(name);
    model.when(words, agent(NONE, "How much sick pay will I get?"));
    const turn = await desk.send(words);
    assert.match(model.askedAbout(words).at(-1).last.content, /There is no card on this/);
    assert.ok(refsIn(turn).includes(ref), textOf(turn));
    assert.doesNotMatch(textOf(turn), /no card/);
    assert.equal(desk.shown[0].ref, refsIn(turn)[0]);
  });

  test(`the ${name} desk: an agent that has read the cards may say that none of them fits`, async () => {
    const desk = await openDesk(name),
      asked = `${words} Please.`;
    model.when(asked, agent(NONE));
    assert.match(textOf(await desk.send(asked)), /^There is no card on this\. The closest:/);
  });

  test(`the ${name} desk: where no card fits, it says so`, async () => {
    const desk = await openDesk(name),
      asked = `Where can I park at the hospital? I asked the ${name} desk.`;
    model.when(asked, agent(NONE));
    const turn = await desk.send(asked);
    assert.deepEqual([textOf(turn), refsIn(turn)], [NONE.text, []]);
  });
}
