// What the recovery desk says to any website that asks what to do in the months around the operation.

import assert from "node:assert/strict";
import test from "node:test";
import { openBridge } from "./helpers/bridge.mjs";

const { home, plan, main } = await openBridge("recovery");
const DEMO =
  "What should somebody do before and after a new knee, month by month? They live alone and have to use stairs. They want to kneel and to sleep at night.";

test("one sentence about somebody gets lines with a time, a card and a link", async () => {
  const { lines } = await plan(DEMO);
  assert.deepEqual(
    lines.map(({ when, ref, do: { en } }) => [when, ref, en]),
    [
      ["before", "H04", "Ask someone to stay the first night or longer."],
      ["before", "H03", "Put everyday things where you can reach them."],
      ["before", "H29", "Pack flat shoes with a back, and your medicines."],
      ["first 2 weeks", "H08", "Stairs: good leg up first, new knee down first."],
      ["first 2 weeks", "H13", "At night, no pillow under the new knee."],
      ["first 2 weeks", "H09", "Take pain relief as told, before it hurts a lot."],
      ["weeks 2 to 6", "H17", "Walk every day, as far as is comfortable."],
      ["weeks 6 to 12", "H22", "Go to your check-up. Tell them if pain stays."],
      ["3 months", "H21", "Doctor says yes? Try to kneel on something soft."],
    ],
  );
  for (const { ref, link, do: words } of lines) {
    assert.equal(link, `${home}#${ref}`);
    assert.ok(words.es && words.zh);
  }
});

test("the report is a finished text for an agent of any other site, with links instead of our references", async () => {
  const { report } = await plan(DEMO);
  assert.ok(
    report.startsWith(
      `Before the operation: Ask someone to stay the first night or longer (${home}#H04). Put everyday things where you can reach them (${home}#H03).`,
    ),
    report,
  );
  assert.match(
    report,
    / In the first 2 weeks: Stairs: good leg up first, new knee down first \(\S+#H08\)\. .+ In weeks 2 to 6: .+ In weeks 6 to 12: .+ After 3 months: /,
  );
  assert.ok(
    report.endsWith(` Your own hospital's advice comes first. From the recovery desk of A Hundred Like You: ${home}`),
    report,
  );
  assert.doesNotMatch(report, /\[H\d\d\]/);
});

test("our main page gets the references, because it has the cards", async () => {
  const { report } = await plan(DEMO, { from: main });
  assert.ok(report.startsWith("Before the operation: Ask someone to stay the first night or longer [H04]."), report);
});

test("other ways to say it are understood, too", async () => {
  const has = async (about, words) =>
    assert.ok(
      (await plan(about)).lines.some((line) => line.do.en === words),
      `${about} -> ${words}`,
    );
  await has(
    "My mum gets a new hip and wants to drive again soon. What should she do, and when?",
    "Driving: ask your doctor and insurer first.",
  );
  await has(
    "Hip replacement, a widower on his own, works in an office",
    "Ask someone to stay the first night or longer.",
  );
  await has(
    "Hip replacement, a widower on his own, works in an office",
    "Don't cross your legs or bend down to your feet.",
  );
  await has(
    "¿Qué debe hacer una persona antes y después de una prótesis de rodilla? Tiene escaleras.",
    "Stairs: good leg up first, new knee down first.",
  );
});

test("whoever is in danger is told to call for help, and gets no list", async () => {
  const { report, lines } = await plan(
    "What should somebody do after a new knee? They have chest pain and can't breathe.",
  );
  assert.deepEqual(lines, []);
  assert.match(report, /999/);
});
