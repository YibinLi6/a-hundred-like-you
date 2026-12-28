// What the page says about the kit, the bridge and the messages has to be so. Where the code changes,
// these tests point at the words that go with it.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { FEWEST_PEOPLE } from "../../kit/lib/answer.js";
import { gist } from "../../sites/main/kit/js/ask/gist.js";
import { AGAIN, json } from "../../sites/main/kit/js/ask/json.js";
import { whole } from "../../sites/main/kit/js/life/terminal.js";
import { visibleText } from "../../tools/check-numbers.mjs";

const read = (name) => readFileSync(new URL(`../../${name}`, import.meta.url), "utf8");
const html = read("sites/main/kit/index.html"),
  seen = visibleText(html).replace(/\s+/g, " ");
const run = JSON.parse(read("sites/main/kit/data/run.json")),
  facts = JSON.parse(read("shared/catalogue/facts.json"));

test("a message on the page says exactly what went over the bridge", () => {
  const long = `A text that comes twice. ${"It goes on and on. ".repeat(12)}`;
  const messages = [
    {
      name: "how_did_it_go",
      args: { joint: "knee", about: "Kneel down" },
      requestId: "a".repeat(36),
      slyData: {},
      id: 1,
      type: "execute",
    },
    {
      id: 1,
      ok: true,
      value: {
        found: true,
        report: `"quoted" \\ and a very long sentence that goes on ${"and on ".repeat(20)}`,
        regions: ["a", { b: null }],
        next: "",
      },
    },
    { id: 2, ok: false, error: "No such action." },
    { id: 3, ok: true, value: { reply: long, sly_data: { a_hundred_like_you: long } } },
  ];
  for (const message of messages) {
    const text = json(message).replace(AGAIN, JSON.stringify(long));
    assert.equal(JSON.stringify(JSON.parse(text)), JSON.stringify(message), "the same entries in the same order");
    assert.ok(text.split("\n").length > 2);
  }
  assert.equal(json(messages.at(-1)).split(long).length, 2, "a long text that comes twice is written out once");
  assert.ok(messages.slice(0, -1).every((message) => !json(message).includes(AGAIN)));
});

test("the large words hold each figure with what became of the others, and all that a reply says before it", () => {
  const source =
    "Source: A Hundred Like You, counted from NHS England patient questionnaires: https://example.org/#knee-kneel";
  const [claim, closest] = [
    "About six months after a new knee, 12 of 100 women could kneel. 30 more could, but with more difficulty. 58 could not.",
    "People were not asked about that. This is the closest thing they were asked about.",
  ];
  assert.deepEqual(gist(`${claim} That was counted from 10,068 people. Of everyone, it was 30 of 100. ${source}`), {
    text: claim,
    counted: true,
  });
  assert.deepEqual(gist(`${closest} ${claim} That was counted from 10,068 people. ${source}`), {
    text: `${closest} ${claim}`,
    counted: true,
  });
  const hip =
    "About six months after a new hip, 85 of 100 people could walk. 9 more could walk for 5 to 15 minutes. 6 could walk only around the house, or not at all.";
  assert.equal(
    gist(
      `${claim} ${hip} Each of these was counted from at least 5,000 people. Not known here: whether it is the knee or the hip. It was 30 of 100 for women. ${source}`,
    ).text,
    `${claim} ${hip}`,
    "who has not said which joint gets both figures",
  );
  assert.deepEqual(gist(`Only first operations on a hip or a knee are counted here. ${source}`), {
    text: "Only first operations on a hip or a knee are counted here.",
    counted: false,
  });
});

test("an output loses its line breaks only where a terminal's width made them", () => {
  for (const [step, { output }] of Object.entries(run)) {
    assert.equal(whole(output).replace(/\s+/g, " "), output.replace(/\s+/g, " "), step);
    assert.equal(whole(output).split("\n\n").length, output.split("\n\n").length, `the paragraphs of ${step}`);
  }
  assert.equal(
    whole("One long line that goes on and on until the terminal has no room for it any more, and\nthen some."),
    "One long line that goes on and on until the terminal has no room for it any more, and then some.",
  );
});

test("the claim is about what the catalogue counts", () => {
  const { questions } = JSON.parse(read("kit/examples/eyes/catalogue.json")),
    { can } = questions.find(({ id }) => id === "read");
  assert.equal(can, "could read a newspaper easily or with a little difficulty");
  assert.match(seen, /of 100 could read a newspaper/);
  assert.match(read("sites/main/kit/js/three/three.js"), /Easily or with a little difficulty, after the operation\./);
});

test("the seven steps are the seven commands of the kit's README", () => {
  assert.deepEqual(Object.keys(run), ["keys", "roster", "compare", "publish", "bundle", "verify", "combine"]);
  const readme = read("kit/README.md");
  for (const [step, { command }] of Object.entries(run)) {
    const plain = step === "compare" ? command : command.replace(/--list ".*"/, '--list "LIST NUMBER"');
    if (step !== "compare") assert.ok(readme.includes(plain), `${plain} is not in kit/README.md any more`);
    assert.match(read("kit/desk.mjs"), new RegExp(`\\b${command.split(" ")[2]}\\b`));
  }
});

test("what the page says a clinic can show is what the kit gives, and its README says the same", () => {
  assert.match(
    read("sites/main/kit/js/life/steps.js"),
    new RegExp(
      `The kit lets a clinic show a figure about at least ${FEWEST_PEOPLE} people, with its likely range\\. Without noise, it holds the figure back if all or nearly all of them said the same\\.`,
    ),
  );
  assert.match(
    read("kit/README.md"),
    new RegExp(`one figure for each question, if at least\\s+${FEWEST_PEOPLE} people answered it\\.`),
  );
  assert.match(
    read("kit/README.md"),
    /If all of them said the same, everybody knows what each one said\.\s+And close to 0 or 100, only a few people are left/,
  );
});

test("the second program that the page speaks of is there, and the kit's README says the same about it", () => {
  assert.match(seen, /A second program of ours, written from the description alone/);
  assert.ok(existsSync(new URL("../second-look/second_look.py", import.meta.url)));
  assert.match(read("kit/README.md"), /second_look\.py` in our repository was written\s+from it alone/);
});

test("there are two facts for each strength of noise the page offers: with and without figures of a clinic's own", () => {
  const [, amounts] = read("sites/main/kit/js/noise/noise.js").match(/AMOUNTS = \[0, ([\d, ]+)\]/);
  for (const noise of amounts.split(", "))
    for (const id of ["guess", "own-guess"])
      assert.match(facts[`noise-${noise}-${id}`]?.text ?? "", /^\d+ of 100$/, `noise ${noise}`);
});

test("the page asks other sites for what the question needs, and for nothing else about a person", () => {
  const actions = read("sites/main/bridge/bridge-actions.js"),
    network = read("sites/main/agents/people_like.hocon");
  assert.match(
    actions,
    /name: "count_people_like"[\s\S]*?properties: \{\s*request: \{[^}]*\},?\s*\},\s*required: \["request"\]/,
    "one field, the question in plain words",
  );
  assert.match(network, /"properties": \{ "request": \{[^}]*\} \},\s*"required": \["request"\]/);
  const asked = { now: "how that is now", disability: "whether they have a disability", sex: "woman or man" },
    notAsked = ["anxious", "conditions", "long"];
  assert.deepEqual(
    Object.keys(JSON.parse(read("shared/catalogue/catalogue.json")).traits).sort(),
    [...Object.keys(asked), ...notAsked].sort(),
  );
  for (const words of Object.values(asked)) assert.ok(seen.includes(words), words);
  assert.match(seen, /No names, ages, illnesses, places or dates\./);
  assert.doesNotMatch(seen, /whole message/);
});

test("what to tell an agent is what docs/ASK-US.md says, word for word", () => {
  const [, paragraph] = read("docs/ASK-US.md")
    .replaceAll("\r\n", "\n")
    .match(/^\*\*3\. Tell it what to send\.[\s\S]*?^```text\n([\s\S]+?)\n```$/m);
  const [, shown] = html.match(/<p class="code" data-tell>([^<&]+)<\/p>/);
  assert.equal(shown.replaceAll("\r\n", "\n"), paragraph);
});

test("nothing on the page shouts, and no sentence hangs on a dash", () => {
  assert.doesNotMatch(seen, /[!\u2013\u2014]/);
});
