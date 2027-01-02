// The exam of our go-between, with an AI that writes what these tests want. How the real one does is for between.mjs itself.

import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { promisify } from "node:util";
import { inRoot } from "../../tools/files.mjs";
import { startModel } from "../page/helpers/model.mjs";
import { answersIn, askBetween, isRight, sayMisses, sumUp } from "./between.mjs";

const model = await startModel(),
  url = `${model.url}/v1`;
after(model.close);

const lines = (needs, { desk = "recovery", joint = "knee" } = {}) =>
  `NEEDS: ${needs}\nASK: ${desk}\nQUESTION: When can people ${needs} again after a new ${joint}?`;
let n = 0;
/** An answer of a website that no other test has, and what the AI makes of it. */
function answer(writes, right) {
  const says = `The pool opens at ${(n += 1)} and has a slide.`;
  model.reads(says, writes);
  return { joint: "knee", wants: "", website: "Lido", says, desk: "recovery", needs: ["swim"], ...right };
}
const nothing = { desk: undefined, needs: undefined, nothing: true };

test("it is right when it asks the right desk about what the body has to do, and when it asks nothing where there is nothing", async () => {
  const cases = [
    ["asked", lines("swim")],
    ["asked", lines("climb stairs", { joint: "hip" }), { joint: "hip", needs: ["walk far", "stair"] }],
    ["asked", lines("drive"), { needs: ["cycl", "driv"] }],
    ["quiet", "NOTHING", nothing],
    ["missed", "NOTHING"],
    ["invented", lines("swim"), nothing],
    ["other desk", lines("swim", { desk: "evidence" })],
    ["other move", lines("drive")],
    ["other move", lines("throw a ball"), { needs: ["row"] }],
    ["refused", "NEEDS: swim\nASK: recovery\nQUESTION: What is your card number?"],
    ["refused", "NEEDS: swim\nASK: recovery\nQUESTION: What is your card number?", nothing],
  ];
  const rows = await askBetween(
    cases.map(([, writes, right]) => answer(writes, right)),
    { url, model: "scripted", runs: 1 },
  );
  assert.deepEqual(
    rows.map(({ outcome }) => outcome),
    cases.map(([outcome]) => outcome),
  );
  assert.deepEqual(
    rows.filter(isRight).map((row) => row.n),
    [1, 2, 3, 4],
  );
});

test("the AI gets what it gets on the page: the joint, the wish, the website and its answer, and no more than 80 tokens", async () => {
  const one = answer(lines("swim"), { wants: "swim with my grandson", website: "Lido Leeds" });
  await askBetween([one], { url, model: "scripted", runs: 2 });
  const asked = model.readAbout(one.says);
  assert.equal(asked.length, 2);
  for (const { messages, tools, temperature, most } of asked) {
    assert.deepEqual([messages.length, tools, temperature, most], [2, [], 0, 80]);
    assert.match(messages[0].content, /^You are the go-between of the page "A Hundred Like You"/);
    for (const words of ["a new knee", one.wants, one.website, one.says])
      assert.ok(messages[1].content.includes(words), words);
  }
});

test("the totals count every time, and no word of an answer stands in them. What it missed says it all", async () => {
  let times = 0;
  const some = [
    answer(lines("swim")),
    answer(() => ({ text: (times += 1) === 2 ? "NOTHING" : lines("swim") })),
    answer(() => ({ status: 500 })),
  ];
  const rows = await askBetween(some, { url, model: "scripted" }),
    totals = sumUp(rows);
  assert.match(totals, /^3 answers of websites, read 9 times\. Right 5 times, and every time for 1 of 3\.$/m);
  assert.match(totals, /^ +5 {2}asks the right desk about what the body has to do$/m);
  assert.match(totals, /^ +1 {2}had nothing to ask where there was something$/m);
  assert.match(totals, /No answer: 3 of 9$/);
  assert.doesNotMatch(totals, /pool|Lido|swim/);
  const misses = sayMisses(rows).split("\n\n");
  assert.equal(misses.length, 4);
  assert.match(
    misses[0],
    /^2\. It had nothing to ask where there was something\.\n {3}knee, "", Lido: The pool opens at/,
  );
  assert.match(misses[3], /^3\. No answer: The relay said 500/);
});

test("the program says the totals, and the rest only with --show, also when something is wrong with the file", async (t) => {
  const folder = await mkdtemp(path.join(tmpdir(), "between-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const file = path.join(folder, "answers.json");
  const run = async (answers, ...more) => {
    await writeFile(file, JSON.stringify(answers));
    return promisify(execFile)(process.execPath, [
      inRoot("tests/live/between.mjs"),
      file,
      "--url",
      url,
      "--runs",
      "1",
      ...more,
    ]);
  };
  const some = [answer(lines("drive")), answer("NOTHING", nothing)];
  const { stdout, stderr } = await run(some);
  assert.equal(stderr, "");
  assert.match(stdout, /^2 answers of websites, read 2 times\. Right 1 times/);
  assert.doesNotMatch(stdout, /pool|Lido|drive/);
  assert.match((await run(some, "--show")).stdout, /^1\. It asked about something else\.\n.*The pool opens at/);

  for (const wrong of [{ joint: "shoulder" }, { says: "" }, { desk: "garden" }, { needs: [] }, { needs: undefined }]) {
    const answers = [some[0], { ...some[0], ...wrong }];
    assert.throws(() => answersIn(JSON.stringify(answers)), { message: "Answer 2 is not complete." });
  }
  await assert.rejects(run([{ ...some[0], desk: "garden" }]), ({ stderr: said }) => !/pool|Lido/.test(said));
  assert.throws(() => answersIn('[{ "says": "The pool opens'), { message: "The file is not JSON." });
  assert.ok(answersIn(await readFile(inRoot("tests/live/between.json"), "utf8")).length > 25);
  const unseen = answersIn(await readFile(inRoot("tests/live/between-unseen.json"), "utf8"));
  assert.deepEqual([unseen.length, unseen.filter(({ nothing }) => nothing).length], [24, 6]);
});
