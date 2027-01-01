// docs/checks/other-teams.md tells what other teams' sites passed on from ours. Their words can't be
// tested here, but every figure in them has to be the one that our code counts.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { inRoot } from "../../tools/files.mjs";
import { originsOf, sitesOf } from "../../tools/origins.mjs";
import { load } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, World } from "../count/world.mjs";

const page = (await readFile(inRoot("docs", "checks", "other-teams.md"), "utf8")).replaceAll("\r\n", "\n");
/** What stands under a heading, up to the next one. */
const under = (heading) => page.slice(page.indexOf(`\n${heading}\n`) + heading.length + 2).split(/\n#+ /)[0];
const rowsUnder = (heading) =>
  under(heading)
    .split("\n")
    .filter((line) => line.startsWith("| "))
    .slice(2)
    .map((line) => line.slice(2, -2).split(" | "));
const flat = (text) => text.replace(/\n>? */g, " ");
const numbersIn = (text) => text.match(/\d[\d,]*/g) ?? [];
/** The figures in what they passed on, without its ranges. Ours were narrower then. */
const figuresIn = (text) => numbersIn(text.replace(/between \d+ and \d+/g, ""));

test("the figures that other sites passed on are the ones we count", { skip: NEEDS_DATA }, async () => {
  const { Count } = await load("shared/count/count.js");
  const { Words } = await load("shared/agents/words.js");
  const { answerRequest } = await load("sites/main/bridge/answer.js");
  const { inFull } = await load("sites/main/bridge/reply.js");
  const world = await World.open();
  const count = await Count.open({ base: "http://main.test/", fetch: world.fetch });
  const ask = async (request) =>
    inFull(
      await answerRequest(request, { count, words: new Words(count.catalogue), site: `${originsOf("prod").main}/` }),
    );
  const hasAllOf = async (request, passedOn) => {
    const reply = await ask(request);
    // We then said "41 more could, but with more difficulty". Now the reply says how many it is with those: 30 of 100,
    // and "71 if you count those who found it harder". So the 41 they passed on is the difference.
    const between = [...reply.matchAll(/(\d+) of 100 [^.]*\. (\d+) if you count those /g)].map(([, one, both]) =>
        String(both - one),
      ),
      counted = [...numbersIn(reply), ...between],
      said = figuresIn(passedOn);
    assert.ok(said.length >= 3, request);
    for (const number of said) assert.ok(counted.includes(number), `${number} is not in our reply to: ${request}`);
  };

  const rayo = flat(under("### Rayo, which lists ours by itself")),
    [, forEveryone, theirs] = rayo.match(/In earlier visits, "([^"]+)" had brought (.+?)\.\s+Rayo says/),
    [, forMore, ofMore] = rayo.match(/The other, "([^"]+)", .+? all women with a disability: (.+?)\.\s+With three/);
  await hasAllOf(
    rayo.match(/Type "([^"]+)"/)[1],
    rayo.slice(rayo.indexOf("each time her figures"), rayo.indexOf("Every figure is")),
  );
  await hasAllOf(forEveryone, theirs);
  await hasAllOf(forMore, ofMore);

  const shop = flat(under("### Shop Around"));
  const [, asked] = shop.match(/"Ask A Hundred Like You: ([^"]+)"/);
  await hasAllOf(
    asked,
    shop.slice(shop.indexOf("About six months"), shop.indexOf("These figures describe")) +
      shop.slice(shop.indexOf("Every figure is")),
  );

  const [stairs, work, night] = rowsUnder("### OPC Fleet Studio");
  for (const [, card, answer] of [stairs, night]) await hasAllOf(card, answer);
  assert.ok(
    (await ask(work[1])).startsWith(
      "About six months after a new knee, 75 of 100 people could get on with their usual work",
    ),
  );
  assert.ok(under("### OPC Fleet Studio").includes("the figure about work: 75 of 100."));

  const mesh = flat(under("### MeshWeave Studio"));
  await hasAllOf(
    JSON.parse(mesh.match(/`(\{"request".*?\})`/)[1]).request,
    mesh.match(/showed our reply in full: (.+?)\.\s/)[1],
  );
});

test("the numbers at the top are the numbers of rows", () => {
  const tools = [
    ...rowsUnder("### They found nothing to fix"),
    ...rowsUnder("### They had a remark, or gave a worse mark"),
  ];
  assert.ok(page.includes(`- ${tools.length} tools looked at our sites`), String(tools.length));
  assert.ok(page.includes("- We changed thirteen things: twelve because of them, and one that we found ourselves"));
  assert.equal(rowsUnder("## What we changed because of them").length, 13);
  assert.equal(rowsUnder("## Four directories list ours").length, 4);
  for (const cells of tools)
    assert.ok(
      cells.every((cell) => cell.trim() !== ""),
      cells[0],
    );
});

test("every address of ours is one that we publish, and the pictures are there", () => {
  const ours = Object.values(sitesOf(originsOf("prod")));
  for (const address of page.match(/https:\/\/[a-z.-]*like-you\.workers\.dev/g))
    assert.ok(ours.includes(address), address);
  const pictures = [...page.matchAll(/!\[[^\]]{40,}\]\(([\w-]+\.png)\)/g)].map(([, file]) => file);
  assert.equal(pictures.length, 4);
  for (const file of pictures) assert.ok(existsSync(inRoot("docs", "checks", file)), file);
});

test("plain words: no long dashes and no exclamation marks", () => {
  assert.doesNotMatch(page, /[—–]|!(?!\[)/);
});
