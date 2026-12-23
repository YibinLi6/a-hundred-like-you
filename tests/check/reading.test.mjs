// The part for those who want to read. Its figures are held against the sentences our research wrote
// down by itself, which come from the same runs but were put into words by other code.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { RESULTS } from "../../sites/main/check/js/results.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { openPage, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const result = (name) => readJson(inRoot("research", "results", `${name}.json`));
const [unseen, rule, model, quality, who, age, watch] = await Promise.all(RESULTS.map(result));
const words = (file) => file.in_plain_words.join(" ");
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
const { questions } = catalogue;

async function open(t, options) {
  const page = await openPage(t, world.site, { hash: "#read", ...options });
  await page.waitForFunction(() => document.querySelector("[data-too-low]").textContent !== "");
  return page;
}
/** Every number of a sentence. */
const numbersIn = (sentence) => (sentence.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((number) => number.replace(/,$/, ""));

test("every number in the text is there, and the text never says undefined", { skip }, async (t) => {
  const page = await open(t);
  const read = await page.locator("[data-read]").evaluateAll((nodes) => nodes.map((node) => [node.dataset.read, node.textContent]));
  assert.ok(read.length > 30);
  const words = ["faults-in-words", "age-goals", "age-goal", "age-joint", "age-group", "worst-goal", "worst-joint", "failed"];
  for (const [name, text] of read) assert.match(text, words.includes(name) ? /^[\w ,.']+$/ : /^\d[\d,./]*$/, `${name} is "${text}"`);
  assert.doesNotMatch(await textOf(page, "[data-reading]"), /undefined|NaN|null|\[object|Infinity/);
});

test("the figures are the ones our research says in its own words", { skip }, async (t) => {
  const page = await open(t);
  const said = async (name) => page.locator(`[data-read="${name}"]`).first().innerText();
  const both = async (names, pattern, text) => {
    const found = pattern.exec(text);
    assert.ok(found, `the research has other words now: ${pattern}`);
    assert.deepEqual(await Promise.all(names.map(said)), found.slice(1));
  };
  await both(["off", "chance"], /For a typical goal the figure was ([\d.]+) points off\. Chance alone would leave ([\d.]+)\./, words(unseen));
  await both(["worst-goal", "worst-joint", "worst-off"], /Furthest off: "([^"]+)" \((\w+), ([\d.]+) points\)/, words(unseen));
  await both(["pain-knee", "pain-hip"], /For pain, matching hardly helps: skill ([\d.]+) for knees and ([\d.]+) for hips\./, words(rule));
  await both(["worries-alike", "worries"], /For (\d+) of the (\d+) worries nothing people said before/, words(rule));
  await both(["ours", "model"], /our rule has skill ([\d.]+) out of 100 and the better full model ([\d.]+)\./, words(model));
  await both(["score-knee-ours", "score-knee-theirs", "score-hip-ours", "score-hip-theirs"], /improved for ([\d.]+) in 100 people with a new knee in 2023\/24\. NHS England says ([\d.]+)\. For hips it is ([\d.]+) and ([\d.]+)\./, words(quality));
  await both(["blank-knee", "blank-hip"], /by ([\d.]+) points for knees and ([\d.]+) for hips/, words(who));
  await both(["forms-first", "forms-second"], /Replies fell from (\d+) to (\d+) in 100 people asked/, words(who));
  await both(["age-adds"], /Asking for age would add at most ([\d.]+) points of skill/, words(age));
  await both(["age-goal", "age-joint", "age-group", "age-gap"], /The largest exception is "([^"]+)" \((\w+)\) for people aged ([\w ]+): (\d+) fewer in 100/, words(age));
  const warned = questions.filter(({ note = "" }) => /^People (?:aged|under) .* less (?:well|often)\.$/.test(note));
  assert.deepEqual(warned.map(({ id }) => id).sort(), age.largest_by_age.map(({ question }) => question).sort(), 'the page says so there');
  assert.equal(await textOf(page, "[data-too-low]"), watch.findings[0].found);
});

test("the plan of the test is on the site, word for word, and the page tells its rule for failing", { skip }, async (t) => {
  const page = await open(t);
  const plan = await readFile(inRoot("research", "unseen-year.md"), "utf8");
  const link = await page.locator("#held a", { hasText: "Read the plan" }).getAttribute("href");
  const reply = await page.request.get(new URL(link, `${world.site.url}/check/`).href);
  assert.match(reply.headers()["content-type"], /^text\/plain/, "so that a browser shows it");
  assert.equal(await reply.text(), plan);

  const [, points, skill] = /\*\*It has failed\*\* if the figures for a typical goal are off by more than (\d+) points, or if the skill of any goal is below (\d+)\./.exec(plan).map(Number);
  assert.equal(skill, 0, "a skill of 0 is telling everyone the average, which is how the page says it");
  assert.match(await textOf(page, "#held"), new RegExp(`would have failed with more than ${points} points for a typical goal, or if for any goal it had been better to tell everyone the average\\. ${unseen.failed ? "It did fail" : "Neither happened"}\\.`));
  assert.equal(unseen.failed, unseen.typical_goal.off_by > points || Object.values(unseen.goals).some((goal) => goal.skill < skill));
});

test("the row of large numbers has the test in it and no score, which could be taken for a mark out of 100", { skip }, async (t) => {
  const page = await open(t);
  assert.doesNotMatch(await textOf(page, ".answers"), /score|skill|model/i);
  assert.match(await textOf(page, ".answers li"), new RegExp(`^${unseen.typical_goal.off_by.toFixed(1)} points off for a typical goal, in a year we hadn't looked at yet`));
});

test("what the text says without a number is what the files say", async () => {
  const idsOf = (kind) => questions.filter((question) => question.kind === kind).map(({ id }) => id);
  const { ours, same_three_answers: same, best_full_model: best } = model.typical_goal;
  assert.ok(same - ours < 0.3 && best - same > 1, "So counting costs almost nothing. Asking less does.");
  const skillsOf = (ids) => ids.map((id) => rule.questions[id].skill);
  const pain = skillsOf(["knee-pain", "hip-pain"]);
  assert.deepEqual(skillsOf(idsOf("goal")).toSorted((a, b) => a - b).slice(0, 2).sort(), pain.toSorted(), "For pain, nothing helps much");
  assert.ok(Math.max(...skillsOf(idsOf("worry"))) < Math.min(...pain), "For what can go wrong, it helps even less.");

  for (const joint of ["knee", "hip"]) {
    assert.ok(who.left_the_overall_questions_blank[joint].range[1] < 0, "There is a hint that they did a little worse.");
    const fell = -who.change_from_one_year_to_the_next.points[joint];
    assert.ok(fell > 0 && fell < 2, "The results fell by just");
  }
  const late = await result("late_forms");
  assert.ok(Object.values(late.joints).every(({ late_less_early: more }) => more >= 0), "People whose forms came in late did no worse than the others.");
});

test("people who felt anxious before did less well with every goal, as the page says", async () => {
  const counts = await result("direct_counts");
  const goals = questions.filter(({ kind, traits }) => kind === "goal" && traits.includes("anxious"));
  assert.ok(goals.length > 10);
  for (const question of goals) {
    const layout = layoutOf(catalogue, question);
    const england = Object.values(counts.questions[question.id].regions).reduce((sum, region) => sum.map((people, cell) => people + region[cell]));
    const [yes, no] = ["yes", "no"].map((anxious) => {
      const levels = levelsOf(layout, england, { anxious });
      return layout.counted.reduce((sum, level) => sum + levels[level], 0) / levels.reduce((sum, people) => sum + people, 0);
    });
    assert.ok(yes < no, `${question.id}: ${yes} against ${no}`);
  }
});

test("every goal can be looked at, by finger and by keyboard", { skip }, async (t) => {
  const page = await open(t);
  const goals = questions.filter(({ kind }) => kind === "goal");
  const buttons = page.locator("#held [data-goals] button");
  assert.equal(await buttons.count(), goals.length);
  for (const [i, { id, name, joint }] of goals.entries()) {
    await buttons.nth(i).click();
    const { off_by: gap, tenths } = unseen.goals[id];
    assert.equal(await textOf(page, "#held [data-name]"), `${name}, a new ${joint}.`);
    assert.ok((await textOf(page, "#held [data-off]")).startsWith(`Usually ${gap.toFixed(1)} points off.`));
    assert.equal(await page.locator("#held [data-drawing] circle").count(), tenths.length);
  }

  const field = page.locator("#held [data-field]");
  await field.focus();
  const last = unseen.goals[goals.at(-1).id].tenths;
  const saysDot = async ({ said, happened, people }) => {
    const sentence = await textOf(page, "#held [data-told]");
    assert.deepEqual(numbersIn(sentence), [people.toLocaleString("en-GB"), String(Math.round(said)), "100", String(Math.round(happened))]);
    assert.equal(await field.getAttribute("aria-valuetext"), sentence, "a screen reader hears it too");
  };
  await page.keyboard.press("Home");
  await saysDot(last[0]);
  await page.keyboard.press("ArrowLeft");
  await saysDot(last[0]);
  await page.keyboard.press("ArrowRight");
  await saysDot(last[1]);
  await page.keyboard.press("End");
  await saysDot(last.at(-1));

  const box = await field.boundingBox();
  const { said, happened } = last[3];
  await page.mouse.move(box.x + (box.width * said) / 100, box.y + (box.height * (100 - happened)) / 100);
  await saysDot(last[3]);
});

test("a statistician's questions stand there as our research answers them", { skip }, async (t) => {
  const page = await open(t);
  const shown = await page.locator("[data-checked] > div").evaluateAll((all) => all.map((one) => [...one.children].map((node) => node.textContent)));
  assert.deepEqual(shown, watch.in_order.map(({ checked, found }) => [checked, found]));
});

test("the two tables show every goal's score as it stands in the file, best first", { skip }, async (t) => {
  const page = await open(t);
  for (const [i, joint] of ["knee", "hip"].entries()) {
    const rows = await page.locator("#against table").nth(i).locator("tbody tr").evaluateAll((all) => all.map((row) => [...row.cells].map((cell) => cell.innerText.trim())));
    const own = questions.filter((question) => question.kind === "goal" && question.joint === joint);
    assert.equal(rows.length, own.length);
    for (const { id, name } of own) {
      const { skill, best_model: best } = model.questions[id];
      assert.deepEqual(rows.find(([goal]) => goal === name), [name, skill.ours.toFixed(1), skill[best].toFixed(1)]);
    }
    const ours = rows.map(([, value]) => Number(value));
    assert.deepEqual(ours, ours.toSorted((a, b) => b - a));
  }
});

test("the people we don't see: the crowd is counted right, and the switch says what if", { skip }, async (t) => {
  const page = await open(t);
  const { of_100_operated_we_do_not_see: unseen, if_they_did_this_many_points_worse: worse, the_figure_for_everyone_would_be_lower_by: lower } = who.what_if;
  await page.locator("#missing canvas").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector("#missing canvas").getAttribute("aria-label"));
  assert.equal(await page.locator("#missing canvas").getAttribute("aria-label"), `A hundred people. ${100 - unseen} of them can be seen, the other ${unseen} are shadows.`);

  const [, everyone] = numbersIn(await textOf(page, "#missing [data-then]")); // not X of 100 but Y
  assert.equal(everyone, "100");
  const [now] = numbersIn(await textOf(page, "#missing [data-then]"));
  for (const [i, points] of worse.entries()) {
    await page.locator("#missing [data-worse] button").nth(i).focus();
    await page.keyboard.press("Enter");
    assert.deepEqual(await page.evaluate(() => [document.activeElement.textContent, document.activeElement.getAttribute("aria-pressed")]), [String(points), "true"]);
    const then = await textOf(page, "#missing [data-then]");
    assert.match(then, /^Then it was not \d+ of 100 people who could kneel after a new knee, but \d+\.$/);
    const [before, , after] = numbersIn(then).map(Number);
    assert.equal(String(before), now);
    assert.ok(Math.abs(before - after - lower[i]) <= 1, `${then} The file says ${lower[i]} lower.`);
    assert.equal(await page.locator("#missing [data-aloud]").textContent(), then);
  }
});

test("every fault is told with its reasons, by code and never by a hospital's name", { skip }, async (t) => {
  const page = await open(t);
  const { found } = quality.faults;
  assert.equal(await page.locator("[data-faults] > div").count(), found.length);
  for (const [i, { what, evidence }] of found.entries()) {
    const card = page.locator("[data-faults] > div").nth(i);
    assert.ok((await card.innerText()).includes(what));
    assert.ok(await card.locator("details p").first().isHidden());
    await card.locator("summary").focus();
    await page.keyboard.press("Enter");
    assert.deepEqual(await card.locator("details p").allInnerTexts(), evidence);
  }
  const names = Object.values(await readJson(inRoot("data", "hospitals.json")).then((file) => file.desks ?? file)).map((desk) => desk?.name ?? "").filter((name) => name.length > 8);
  assert.ok(names.length > 200);
  const text = await textOf(page, "#left-out");
  assert.deepEqual(names.filter((name) => text.includes(name)), []);
});

test("if a result file can't be loaded, the page says so, and the experiments work", { skip }, async (t) => {
  const address = `${world.site.url}/check/results/rule.json`;
  world.site.faults.set(address, 404);
  t.after(() => world.site.faults.delete(address));
  const page = await openPage(t, world.site, { hash: "#read", expected: /404/ });
  await untilText(page, "[data-no-results]", "The results of our tests can't be loaded right now. Load the page again.");
  for (const id of ["held", "against", "missing", "left-out", "others"]) assert.ok(await page.locator(`#${id}`).isHidden(), id);
  assert.ok(await page.locator("#limits").isVisible(), "what no figure can tell needs no figure");
  await page.waitForSelector("#change [data-change]:not([disabled])");
  await untilText(page, "#lie [data-verdict]", "Crossed out:");
});

test("without the list of facts the sentences say that a number is missing", { skip }, async (t) => {
  const address = `${world.site.url}/catalogue/facts.json`;
  world.site.faults.set(address, 503);
  t.after(() => world.site.faults.delete(address));
  const page = await openPage(t, world.site, { hash: "#small", expected: /503/ });
  await untilText(page, "#small + .tell", "by about (a number that can't be loaded right now) of 100");
});

test("the table of AI models appears as soon as its file is there", { skip }, async (t) => {
  const { url, faults } = world.site;
  const numbers = `${url}/check/numbers.json`;
  const models = `${url}/check/results/models.json`;
  if (!existsSync(inRoot("research", "results", "models.json"))) {
    const page = await open(t);
    await page.waitForLoadState("networkidle");
    assert.ok(await page.locator("#models").isHidden());
  }
  const own = await (await fetch(numbers)).json();
  faults.set(numbers, Buffer.from(JSON.stringify({ ...own, models: true })));
  faults.set(models, Buffer.from(JSON.stringify({
    in_plain_words: ["Each model made the same visit twenty times.", "Two of three finished it."],
    table: { heads: ["Model", "Finished, of 20", "Cost of one visit"], rows: [["A small one", 11, "nothing"], ["<b>A large one</b>", 20, "$0.02"]] },
  })));
  t.after(() => { faults.delete(numbers); faults.delete(models); });
  const page = await open(t);
  await page.waitForSelector("#models:not([hidden])");
  assert.match(await textOf(page, "#models"), /^Which AI can be the guide Each model made the same visit twenty times\. Two of three finished it\. The file behind this Model Finished, of 20 Cost of one visit A small one 11 nothing <b>A large one<\/b> 20 \$0\.02$/);
  assert.equal(await page.locator("#models a").evaluate(({ href }) => href), models);
  assert.equal(await page.getByRole("region", { name: "Which AI can be the guide" }).count(), 1);
});

test("the page says whose records they are, and that anyone may use them", { skip }, async (t) => {
  const page = await open(t);
  assert.match(await textOf(page, "#recipe .what"), /^The files The same as above\. NHS England publishes them under the Open Government Licence, so anyone may use them\./);
  // The licence asks for this sentence. It is the one of the main page, word for word.
  const [ours, theirs] = await Promise.all([textOf(page, "#limits > p"), readFile(inRoot("sites", "main", "index.html"), "utf8")]);
  assert.equal(ours, "Contains information from NHS England, licensed under the current version of the Open Government Licence.");
  assert.ok(theirs.includes(ours), "the main page says it in other words");
});

test("every link of the page to our own files is answered", { skip }, async (t) => {
  const page = await open(t);
  const links = await page.locator("a[href]").evaluateAll((all) => [...new Set(all.filter((link) => !link.closest("[hidden]")).map(({ href }) => href))]);
  const own = links.filter((link) => link.startsWith("http://localhost"));
  const outside = links.filter((link) => !own.includes(link));
  for (const link of outside) assert.match(link, /^https:\/\/(?:digital\.nhs\.uk|www\.england\.nhs\.uk|files\.digital\.nhs\.uk|www\.nationalarchives\.gov\.uk)\//, link);
  assert.ok(own.length > 10);
  for (const link of own) {
    const { status } = await fetch(link);
    assert.equal(status, 200, link);
    const { hash, pathname, origin } = new URL(link);
    if (hash && origin === world.site.url && pathname === "/check/") assert.equal(await page.locator(hash).count(), 1, `${link} leads nowhere`);
  }
});
