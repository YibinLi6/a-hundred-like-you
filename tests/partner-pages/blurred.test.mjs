// The page of a hospital that blurs its own figures. None of ours does, because their records are public. So this
// one is made up, and its page is written without the rest of the site.

import assert from "node:assert/strict";
import { test } from "node:test";
import { deskPage } from "../../sites/desk/js/page/build/desk.mjs";
import { fill } from "../../sites/desk/js/page/build/html.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";

const [catalogue, facts] = await Promise.all(
  ["catalogue", "facts"].map((name) => readJson(inRoot("shared", "catalogue", `${name}.json`))),
);
const NOT_COMPARED = "For this hospital we can't say what would be usual.";
const kneeling = { people: 200, of100: 36, giveOrTake: 4 },
  shopping = { people: 240, of100: 0, giveOrTake: 5 };

/** What stands on the page of a desk with these figures, as plain words: { joints, limits, lead }. */
function pageOf(figures, noise) {
  const desk = {
    code: "MADE",
    name: "Made-up Hospital",
    town: "Nowhere",
    statement: "Made up for a test.",
    noise,
    figures,
    operated: 400,
    people: 250,
    blanked: 40,
    usual: { notCompared: NOT_COMPARED, figures: {} },
    table: Array.from({ length: 270 }, (_, i) => (i * 7919) % 65_536),
  };
  const page = deskPage({
    desk,
    region: { name: "North", desks: [desk] },
    catalogue,
    facts,
    all: {},
    main: "https://main.example",
    source: null,
  });
  const words = (part) =>
    fill("{{part}}", { part })
      .replace(/<[^>]+>/g, " ")
      .replace(/&#(\d+);/g, (_, sign) => String.fromCharCode(sign))
      .replace(/\s+/g, " ");
  return Object.fromEntries(["joints", "limits", "lead"].map((name) => [name, words(page[name])]));
}

test("each blurred figure says how far it can be off, and why", () => {
  const { joints, limits } = pageOf({ "knee-kneel": kneeling, "knee-shop": shopping }, 5);
  assert.ok(joints.includes("36 of 100 here give or take 4 Kneel down and get up again"), joints.slice(0, 600));
  assert.ok(joints.includes("Under 1 of 100 here give or take 5 "));
  assert.equal(
    joints.split("This hospital blurs its figures a little, so that nobody can be picked out.").length,
    3,
    "with each of the two",
  );
  assert.ok(joints.includes("About 200 people in the records answered this."));
  assert.ok(
    limits.includes(
      "Every number about the people from here is blurred a little, so that nobody can be picked out. Most figures are no further from the exact one than their “give or take”. A figure that can be off by more than 20 of 100 is not shown.",
    ),
    limits,
  );
});

test("where a blurred figure is missing, the page doesn't say that it was fewer than 30 people", () => {
  const { joints } = pageOf({ "knee-kneel": kneeling }, 5),
    { lead } = pageOf({}, 10);
  assert.ok(
    joints.includes("Fewer than 80 people in the records answered these questions."),
    "it can have been more than 30 that the noise could still move too far",
  );
  assert.ok(joints.includes("The records hold fewer than 80 people with a new hip from here."));
  assert.ok(
    lead.includes("The records hold fewer than 150 people with a new knee and fewer than 150 with a new hip"),
    lead,
  );
});

test("exact figures stand there as before, and none of this does", () => {
  const { joints, limits } = pageOf({ "knee-kneel": { people: 200, of100: 36, before: 2 } });
  assert.ok(
    joints.includes("36 of 100 here Kneel down and get up again") &&
      joints.includes("Fewer than 30 people in the records answered these questions."),
  );
  assert.doesNotMatch(joints + limits, /give or take|blur/);
});
