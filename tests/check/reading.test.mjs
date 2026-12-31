// The part for those who want to read. Its figures are held against the sentences our research wrote
// down by itself, which come from the same runs but were put into words by other code.

import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { promisify } from "node:util";
import { layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { RESULTS } from "../../sites/main/check/js/results.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { openPage, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const result = (name) => readJson(inRoot("research", "results", `${name}.json`));
const [unseen, asking, model, quality, who, age, watch, chatbots, chatbotsAsking] = await Promise.all(
  RESULTS.map(result),
);
const rule = await result("rule");
const words = (file) => file.in_plain_words.join(" ");
const [catalogue, facts] = await Promise.all(
  ["catalogue", "facts"].map((name) => readJson(inRoot("shared", "catalogue", `${name}.json`))),
);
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
  const read = await page
    .locator("[data-read]")
    .evaluateAll((nodes) => nodes.map((node) => [node.dataset.read, node.textContent]));
  assert.ok(read.length > 30);
  const words = [
    "faults-in-words",
    "age-goals",
    "age-goal",
    "age-joint",
    "age-group",
    "worst-goal",
    "worst-joint",
    "failed",
    "years-from",
    "years-to",
    "ai-count",
    "web-ais",
    "web-minutes",
  ];
  for (const [name, text] of read)
    assert.match(text, words.includes(name) ? /^[\w ,.']+$/ : /^\d[\d,./]*$/, `${name} is "${text}"`);
  assert.doesNotMatch(await textOf(page, "[data-reading]"), /undefined|NaN|null|\[object|Infinity/);
});

test("the figures are the ones our research says in its own words", { skip }, async (t) => {
  const page = await open(t);
  const said = async (name) => page.locator(`[data-read="${name}"]`).first().innerText();
  const both = async (names, pattern, text) => {
    const found = pattern.exec(text);
    assert.ok(found, `the research has other words now: ${pattern}`);
    const plain = (text) => (text === "" || Number.isNaN(Number(text)) ? text : Number(text)); // 7 is 7.0
    assert.deepEqual((await Promise.all(names.map(said))).map(plain), found.slice(1).map(plain));
  };
  await both(
    ["off", "chance"],
    /For a typical goal the figure was ([\d.]+) points off\. Chance alone would leave ([\d.]+)\./,
    words(unseen),
  );
  await both(
    ["worst-goal", "worst-joint", "worst-off"],
    /Furthest off: "([^"]+)" \((\w+), ([\d.]+) points\)/,
    words(unseen),
  );
  await both(
    ["pain-knee", "pain-hip"],
    /For pain, matching hardly helps: skill ([\d.]+) for knees and ([\d.]+) for hips\./,
    words(rule),
  );
  await both(["worries-alike", "worries"], /For (\d+) of the (\d+) worries nothing people said before/, words(rule));
  await both(
    ["ai-page", "ai-everyone"],
    /The figure for people like them, counted from the two years before, was ([\d.]+) points off on average\. The figure for everyone was ([\d.]+) off\./,
    words(chatbots),
  );
  await both(
    ["ours", "model"],
    /our rule has skill ([\d.]+) out of 100 and the better full model ([\d.]+)\./,
    words(model),
  );
  await both(
    ["score-knee-ours", "official-year", "score-knee-theirs", "score-hip-ours", "score-hip-theirs"],
    /improved for ([\d.]+) in 100 people with a new knee in ([\d/]+)\. NHS England says ([\d.]+)\. For hips it is ([\d.]+) and ([\d.]+)\./,
    words(quality),
  );
  await both(["seen"], /Of 100 people with a first operation, (\d+) are in the records\./, words(who));
  await both(
    ["lost-before", "lost-after", "lost-match"],
    /about (\d+) never filled in the first form, before the operation\. (\d+) filled it in, but no second one came back\. (\d+) sent back both, but these could not be matched/,
    words(who),
  );
  await both(["blank-knee", "blank-hip"], /by ([\d.]+) points for knees and ([\d.]+) for hips\./, words(who));
  await both(
    ["forms-first", "forms-second", "year-fewer", "fell-knee", "fell-hip"],
    /Replies fell from (\d+) to (\d+) in 100 people asked, from [\d/]+ to ([\d/]+)\. Results for people who started out alike fell by ([\d.]+) points for knees and ([\d.]+) for hips\./,
    words(who),
  );
  await both(
    ["more-forms", "more-moved"],
    /For (\d+) more of 100 people who replied, the one for kneeling moved by -?([\d.]+) points/,
    words(who),
  );
  await both(
    ["helped-knee", "helped-hip", "if-worse", "kneel-if-worse", "kneel-everyone"],
    /too, by ([\d.]+) points for knees and ([\d.]+) for hips\. If everybody we don't see had done that much worse, everyone's figure would be about (\d+) points lower for a typical goal\. For kneeling it would be (\d+) of 100, and not (\d+)\./,
    words(who),
  );
  await both(
    ["changed", "changed-fell", "worst-goal"],
    /(\d+) hospitals changed to this way.*? fell by ([\d.]+) points in "([^"]+)"/,
    words(asking),
  );
  await both(
    ["unchanged-fell", "worst-goal"],
    /At hospitals that always kept the usual one it was ([\d.]+) points in "([^"]+)"/,
    words(asking),
  );
  await both(["age-adds"], /Asking for age would add at most ([\d.]+) points of skill/, words(age));
  await both(
    ["age-goal", "age-joint", "age-group", "age-gap"],
    /The largest exception is "([^"]+)" \((\w+)\) for people aged ([\w ]+): (\d+) fewer in 100/,
    words(age),
  );
  const warned = questions.filter(({ note = "" }) => /^People (?:aged|under) .* less (?:well|often)\.$/.test(note));
  assert.deepEqual(
    warned.map(({ id }) => id).sort(),
    age.largest_by_age.map(({ question }) => question).sort(),
    "the page says so there",
  );
  assert.equal(await textOf(page, "[data-too-low]"), watch.findings[0].found);
});

test(
  "the plan of the test is on the site, word for word, and the page tells its rule for failing",
  { skip },
  async (t) => {
    const page = await open(t);
    const plan = await readFile(inRoot("research", "unseen-year.md"), "utf8");
    const link = await page.locator("#held a", { hasText: "Read the plan" }).getAttribute("href");
    const reply = await page.request.get(new URL(link, `${world.site.url}/check/`).href);
    assert.match(reply.headers()["content-type"], /^text\/plain/, "so that a browser shows it");
    assert.equal(await reply.text(), plan);

    const [, points, skill] =
      /\*\*It has failed\*\* if the figures for a typical goal are off by more than (\d+) points, or if the skill of any goal is below (\d+)\./
        .exec(plan)
        .map(Number);
    assert.equal(skill, 0, "a skill of 0 is telling everyone the average, which is how the page says it");
    assert.match(
      await textOf(page, "#held"),
      new RegExp(
        `would have failed with more than ${points}, or if for any goal it had been better to tell everyone the average\\. ${unseen.failed ? "It did fail" : "Neither happened"}\\.`,
      ),
    );
    assert.equal(
      unseen.failed,
      unseen.typical_goal.off_by > points || Object.values(unseen.goals).some((goal) => goal.skill < skill),
    );
  },
);

test("the history of our code has the plan first, then the script, then the result, as the page says", async (t) => {
  const git = (...words) => promisify(execFile)("git", words, { cwd: inRoot() }).then(({ stdout }) => stdout.trim());
  const whole = await git("rev-parse", "--is-shallow-repository").catch(() => "true");
  if (whole !== "false") return t.skip("needs the project with its whole history");
  const [plan, script, outcome] = await Promise.all(
    ["unseen-year.md", "unseen_year.py", "results/unseen_year.json"].map((file) =>
      git("log", "--diff-filter=A", "--format=%H", "--", `research/${file}`),
    ),
  );
  assert.equal(new Set([plan, script, outcome]).size, 3, "each came in a commit of its own");
  await git("merge-base", "--is-ancestor", plan, script);
  await git("merge-base", "--is-ancestor", script, outcome);
});

test("how far off chatbots are stands there as in the results, and which of them could ask us", { skip }, async (t) => {
  const page = await open(t);
  await page.locator('.answers a[href="#chatbot"]').click();
  assert.equal(await page.locator("#chatbot").getAttribute("open"), "");
  const rows = await page
    .locator("[data-chatbots] tr")
    .evaluateAll((all) => all.map(({ children }) => [...children].map(({ innerText }) => innerText)));
  const expected = Object.entries(chatbots.ais).map(([id, { name, made_by: maker, first }]) => {
    const asked = chatbotsAsking.ais[id];
    if (asked) assert.equal(asked.on_its_own.off_by, first.off_by, "both tests are about the same questions");
    return [`${name} (${maker})`, first.off_by.toFixed(1), asked ? asked.asks_us.off_by.toFixed(1) : "not tried"];
  });
  assert.deepEqual(rows.toSorted(), expected.toSorted());
  const memory = rows.map(([, off]) => Number(off));
  assert.deepEqual(
    memory,
    memory.toSorted((one, other) => one - other),
    "the closest first",
  );
  assert.equal(
    (await textOf(page, ".answers .alone b")).trim(),
    `${Math.round(memory[0])} to ${Math.round(memory.at(-1))}`,
  );
  // Granite's calls came wrapped once too often. Nobody may read its number without that.
  const text = await textOf(page, "#chatbot");
  for (const { name } of Object.values(chatbotsAsking.ais).filter((ai) => ai.packed_twice))
    assert.match(
      text,
      new RegExp(`The requests of ${name} arrived wrapped once too often, and our test unwrapped them`),
    );
});

test(
  "what AIs that search the web said stands there, too, and how many of their numbers were close",
  { skip },
  async (t) => {
    const page = await open(t);
    await page.locator('.answers a[href="#chatbot"]').click();
    const { ais, together } = chatbots.with_the_web,
      [least, , most] = together.seconds.map((all) => Math.round(all / 60));
    const text = await textOf(page, "#chatbot");
    for (const sentence of [
      `Then ${["no", "one", "two", "three", "four", "five", "six"][Object.keys(ais).length]} AIs by Google that search the web got this question, too.`,
      `It took them ${least} to ${most} minutes.`,
      `${together.with_a_number} of ${together.answers} answers had a number for women like her, and ${together.close} of these came within ten points`,
      `The other ${together.say_only_worse_than_everybody} named an average of everybody`,
      `${together.say_nobody_has_published_it} of all ${together.answers} said that nobody has published this figure.`,
    ])
      assert.ok(text.includes(sentence), sentence);
    assert.equal(together.with_a_number + together.say_only_worse_than_everybody, together.answers);
  },
);

test(
  "the row of large numbers has the test in it and no score, which could be taken for a mark out of 100",
  { skip },
  async (t) => {
    const page = await open(t);
    assert.doesNotMatch(await textOf(page, ".answers"), /score|skill|model/i);
    assert.match(
      await textOf(page, ".answers li"),
      new RegExp(
        `^${unseen.typical_goal.off_by.toFixed(1)} points off for a typical goal, in a year we hadn't looked at yet`,
      ),
    );
  },
);

test("what the text says without a number is what the files say", async () => {
  const idsOf = (kind) => questions.filter((question) => question.kind === kind).map(({ id }) => id);
  const { ours, same_three_answers: same, best_full_model: best } = model.typical_goal;
  assert.ok(same - ours < 0.3 && best - same > 1, "So counting costs almost nothing. Asking less does.");
  const skillsOf = (ids) => ids.map((id) => rule.questions[id].skill);
  const pain = skillsOf(["knee-pain", "hip-pain"]);
  assert.deepEqual(
    skillsOf(idsOf("goal"))
      .toSorted((a, b) => a - b)
      .slice(0, 2)
      .sort(),
    pain.toSorted(),
    "For pain, nothing helps much",
  );
  assert.ok(Math.max(...skillsOf(idsOf("worry"))) < Math.min(...pain), "For what can go wrong, it helps even less.");

  const [knee, hip] = ["knee", "hip"].map((joint) => -who.change_from_one_year_to_the_next.points[joint]);
  assert.ok(
    [knee, hip].every((fell) => fell > 0 && fell < 2),
    "Far fewer forms, nearly the same results",
  );
  assert.ok(
    ["knee", "hip"].every((joint) => who.left_the_overall_questions_blank[joint].range[1] < 0),
    "A hint that they did a little worse",
  );
  const {
    never_filled_in_the_first_form: before,
    sent_back_both_but_could_not_be_matched: unmatched,
    filled_in_the_first_form_only: silent,
  } = who.of_100_people_operated_on;
  assert.ok(before + unmatched > silent, "Most were lost in another way");
  const { in_the_files: seen, returned } = who.hospitals_with_many_and_with_few;
  const [low, high] = returned.kneeling["10_more_in_100"].same_hospital_from_year_to_year.range;
  assert.ok(low < 0 && high > 0, "and that can be chance");
  const {
    four_groups: four,
    highest_less_lowest: { points: higher, range: atLeast },
  } = seen.our_example;
  assert.ok(atLeast[0] > 0 && higher < 5, "It is a little higher there.");
  const quarter = four.reduce((sum, { people }) => sum + people, 0) / 4;
  assert.ok(
    four.length === 4 && four.every(({ people }) => Math.abs(people / quarter - 1) < 0.02),
    "four groups, each with a quarter of the people",
  );

  const [[furthest]] = Object.entries(unseen.goals).toSorted((a, b) => b[1].off_by - a[1].off_by);
  const {
    hospitals_that_changed_less_the_others: changed,
    last_year_less_the_years_before: { never_the_other_way: unchanged },
  } = asking.goals[furthest];
  assert.ok(
    changed.range[1] < 0 && unchanged.range[1] < 0,
    "it fell where something had changed, and it was lower where nothing had changed too",
  );
});

test("people who felt anxious before did less well with every goal, as the page says", async () => {
  const counts = await result("direct_counts");
  const goals = questions.filter(({ kind, traits }) => kind === "goal" && traits.includes("anxious"));
  assert.ok(goals.length > 10);
  for (const question of goals) {
    const layout = layoutOf(catalogue, question);
    const england = Object.values(counts.questions[question.id].regions).reduce((sum, region) =>
      sum.map((people, cell) => people + region[cell]),
    );
    const [yes, no] = ["yes", "no"].map((anxious) => {
      const levels = levelsOf(layout, england, { anxious });
      return (
        layout.counted.reduce((sum, level) => sum + levels[level], 0) / levels.reduce((sum, people) => sum + people, 0)
      );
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
  await field.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const ring = await field.evaluate((one) => {
    const { outlineOffset, outlineWidth, outlineColor, backgroundColor } = getComputedStyle(one);
    return { reach: parseFloat(outlineOffset) + parseFloat(outlineWidth), outlineColor, backgroundColor };
  });
  assert.ok(
    ring.reach <= 0 && ring.outlineColor !== ring.backgroundColor,
    `nobody sees that it has the focus: ${JSON.stringify(ring)}`,
  );
  const last = unseen.goals[goals.at(-1).id].tenths;
  const saysDot = async ({ said, happened, people }) => {
    const sentence = await textOf(page, "#held [data-told]");
    assert.deepEqual(numbersIn(sentence), [
      people.toLocaleString("en-GB"),
      String(Math.round(said)),
      "100",
      String(Math.round(happened)),
    ]);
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
  const shown = await page
    .locator("[data-checked] > div")
    .evaluateAll((all) => all.map((one) => [...one.children].map((node) => node.textContent)));
  assert.deepEqual(
    shown,
    watch.in_order.map(({ checked, found }) => [checked, found]),
  );
});

test("the two tables show every goal's score as it stands in the file, best first", { skip }, async (t) => {
  const page = await open(t);
  const heads = await page
    .locator("#against thead tr")
    .evaluateAll((all) => all.map((row) => row.innerText.replace(/\s+/g, " ").trim()));
  assert.deepEqual(
    heads,
    Array(2).fill("Score for each goal Our count Full model"),
    "or a score looks like so many people out of a hundred",
  );
  for (const [i, joint] of ["knee", "hip"].entries()) {
    const rows = await page
      .locator("#against table")
      .nth(i)
      .locator("tbody tr")
      .evaluateAll((all) => all.map((row) => [...row.cells].map((cell) => cell.innerText.trim())));
    const own = questions.filter((question) => question.kind === "goal" && question.joint === joint);
    assert.equal(rows.length, own.length);
    for (const { id, name } of own) {
      const { skill, best_model: best } = model.questions[id];
      assert.deepEqual(
        rows.find(([goal]) => goal === name),
        [name, skill.ours.toFixed(1), skill[best].toFixed(1)],
      );
    }
    const ours = rows.map(([, value]) => Number(value));
    assert.deepEqual(
      ours,
      ours.toSorted((a, b) => b - a),
    );
  }
});

test(
  "the people we don't see: the reader says how many of them could kneel, and that many kneel",
  { skip },
  async (t) => {
    const { value: people } = facts["example-people"],
      { value: can } = facts["example-can"],
      { value: figure } = facts.example;
    const unseen = who.what_if.of_100_operated_we_do_not_see,
      seen = 100 - unseen;
    const kneel = Math.round((seen * can) / people);
    const button = (page, name) => page.getByRole("group", { name: "Of the others" }).getByRole("button", { name });
    const drawn = (page) =>
      page.evaluate(
        () =>
          new Promise((done) => {
            requestAnimationFrame(() =>
              requestAnimationFrame(() => done(document.querySelector("#missing canvas").toDataURL())),
            );
          }),
      );

    // Chrome draws on the graphics card until somebody reads the picture, and then does it a little
    // differently. Here it never uses the card, so that pictures can be compared.
    const before = (window) =>
      window.addInitScript(() => {
        const { getContext } = HTMLCanvasElement.prototype;
        HTMLCanvasElement.prototype.getContext = function (kind) {
          return getContext.call(this, kind, { willReadFrequently: true });
        };
      });

    const still = await open(t, { before });
    assert.equal(await textOf(still, '#missing [data-read="seen-kneel"]'), String(kneel));
    const crowd = still.locator("#missing canvas");
    await crowd.scrollIntoViewIfNeeded();
    const pictures = {};
    for (const [name, kneeling, sentence] of [
      ["none could", kneel, `Then ${kneel} of 100 could kneel, not ${figure}.`],
      ["all could", kneel + unseen, `Then ${kneel + unseen} of 100 could kneel, not ${figure}.`],
      ["just as many", figure, `Then it is ${figure} of 100, the figure we show.`],
    ]) {
      await button(still, name).focus();
      await still.keyboard.press("Enter");
      assert.deepEqual(
        await still.evaluate(() => [
          document.activeElement.textContent,
          document.activeElement.getAttribute("aria-pressed"),
        ]),
        [name, "true"],
      );
      assert.equal(await textOf(still, "#missing [data-then]"), sentence);
      assert.equal(await still.locator("#missing [data-aloud]").textContent(), sentence);
      assert.equal(
        await crowd.getAttribute("aria-label"),
        `A hundred women. ${seen} of them are in the records, and ${kneel} of those kneel. The other ${unseen} are shadows, and ${kneeling - kneel} of them kneel.`,
      );
      pictures[name] = await drawn(still);
      // Whoever kneels has flowers in front of her. Only those of the people we see are in colour.
      const flowers = await crowd.evaluate((canvas) => {
        const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        const green = new Set();
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 1] > data[i] + 60 && data[i + 1] > data[i + 2] + 40) green.add((i / 4) % canvas.width);
        return [...green].sort((a, b) => a - b).filter((x, i, all) => i === 0 || x - all[i - 1] > 40).length;
      });
      assert.equal(flowers, kneel);
    }
    assert.equal(new Set(Object.values(pictures)).size, 3);

    // Whoever didn't ask for less movement ends up with the same pictures, also after a change of mind halfway.
    const moving = await open(t, { before, still: false });
    await moving.locator("#missing canvas").scrollIntoViewIfNeeded();
    await button(moving, "all could").click();
    assert.notEqual(await drawn(moving), pictures["all could"], "people take their time to kneel down");
    await button(moving, "just as many").click();
    for (const name of ["all could", "none could", "just as many"]) {
      await button(moving, name).click();
      await moving.waitForFunction(
        (picture) => document.querySelector("#missing canvas").toDataURL() === picture,
        pictures[name],
        { timeout: 5000 },
      );
    }
  },
);

test(
  "where we see more people, the answer to our example is a little higher, and the table and the text say so",
  { skip },
  async (t) => {
    const page = await open(t);
    assert.match(
      await textOf(page, "#unseen .tell"),
      /would be lower at hospitals where we see more people\. It is a little higher there\./,
    );
    const rows = await page
      .locator("#unseen [data-groups] tr")
      .evaluateAll((all) => all.map((row) => [...row.cells].slice(1).map((cell) => cell.innerText.trim())));
    const { four_groups: four } = who.hospitals_with_many_and_with_few.in_the_files.our_example;
    assert.deepEqual(rows, [
      four.map(({ of_100: of }) => String(Math.round(of))),
      four.map(({ points }) => String(Math.round(points))),
    ]);
    const [, lowest, few, highest, many] =
      /In our example it is (\d+) of 100 at hospitals where we see about (\d+) of 100 people, and (\d+) where we see about (\d+)\./.exec(
        words(who),
      );
    assert.deepEqual([rows[0][0], rows[0].at(-1), rows[1][0], rows[1].at(-1)], [few, many, lowest, highest]);
  },
);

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
  const names = Object.values(await readJson(inRoot("data", "hospitals.json")).then((file) => file.desks ?? file))
    .map((desk) => desk?.name ?? "")
    .filter((name) => name.length > 8);
  assert.ok(names.length > 200);
  const text = await textOf(page, "#left-out");
  assert.deepEqual(
    names.filter((name) => text.includes(name)),
    [],
  );
});

test("if a result file can't be loaded, the page says so, and the experiments work", { skip }, async (t) => {
  const address = `${world.site.url}/check/results/unseen_year.json`;
  world.site.faults.set(address, 404);
  t.after(() => world.site.faults.delete(address));
  const page = await openPage(t, world.site, { hash: "#read", expected: /404/ });
  await untilText(
    page,
    "[data-no-results]",
    "The results of our tests can't be loaded right now. Load the page again.",
  );
  for (const id of ["held", "against", "checked", "missing", "unseen", "left-out", "others"])
    assert.ok(await page.locator(`#${id}`).isHidden(), id);
  assert.ok(await page.locator("#limits").isVisible(), "what no figure can tell needs no figure");
  await page.waitForSelector("#change [data-change]:not(.soon)");
  await untilText(page, "#lie [data-verdict]", "Crossed out:");
});

test("without the list of facts the sentences say that a number is missing", { skip }, async (t) => {
  const address = `${world.site.url}/catalogue/facts.json`;
  world.site.faults.set(address, 503);
  t.after(() => world.site.faults.delete(address));
  const page = await openPage(t, world.site, { hash: "#small", expected: /503/ });
  await untilText(page, "#small .tell + .tell", "by about (a number that can't be loaded right now) of 100");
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
  faults.set(
    models,
    Buffer.from(
      JSON.stringify({
        in_plain_words: ["Each model made the same visit twenty times.", "Two of three finished it."],
        table: {
          heads: ["Model", "Finished, of 20", "Cost of one visit"],
          rows: [
            ["A small one", 11, "nothing"],
            ["<b>A large one</b>", 20, "$0.02"],
          ],
        },
      }),
    ),
  );
  t.after(() => {
    faults.delete(numbers);
    faults.delete(models);
  });
  const page = await open(t);
  await page.waitForSelector("#models:not([hidden])");
  assert.match(
    await textOf(page, "#models"),
    /^Which AI can be the guide Each model made the same visit twenty times\. Two of three finished it\. The file behind this Model Finished, of 20 Cost of one visit A small one 11 nothing <b>A large one<\/b> 20 \$0\.02$/,
  );
  assert.equal(await page.locator("#models a").evaluate(({ href }) => href), models);
  assert.equal(await page.getByRole("heading", { name: "Which AI can be the guide" }).count(), 1);
});

test("the page says whose records they are, and that anyone may use them", { skip }, async (t) => {
  const page = await open(t);
  assert.match(
    await textOf(page, "#recipe .what"),
    /^The files The same as above\. NHS England publishes them under the Open Government Licence, so anyone may use them\./,
  );
  // The licence asks for this sentence. It is the one of the main page, word for word.
  const [ours, theirs] = await Promise.all([
    textOf(page, "#limits > p"),
    readFile(inRoot("sites", "main", "index.html"), "utf8"),
  ]);
  assert.equal(
    ours,
    "Contains information from NHS England, licensed under the current version of the Open Government Licence.",
  );
  assert.ok(theirs.includes(ours), "the main page says it in other words");
});

test("every link of the page to our own files is answered", { skip }, async (t) => {
  const page = await open(t),
    all = await readJson(inRoot("data", "desks.json"));
  const links = await page
    .locator("a[href]")
    .evaluateAll((all) => [...new Set(all.filter((link) => !link.closest("[hidden]")).map(({ href }) => href))]);
  const own = links.filter((link) => link.startsWith("http://localhost"));
  const outside = links.filter((link) => !own.includes(link));
  for (const link of outside)
    assert.match(
      link,
      /^https:\/\/(?:digital\.nhs\.uk|www\.england\.nhs\.uk|files\.digital\.nhs\.uk|www\.nationalarchives\.gov\.uk)\//,
      link,
    );
  assert.ok(own.length > 10);
  // The page of a hospital's desk, once its table is in the sum. Here the desks have tables only: tests/partner-pages opens their pages.
  const { desks } = world.site.origins,
    hospitals = new Set(all.map(({ code, region }) => `${desks[region]}/${code.toLowerCase()}/`));
  for (const link of own.filter((one) => !hospitals.has(one))) {
    const { status } = await fetch(link);
    assert.equal(status, 200, link);
    const { hash, pathname, origin } = new URL(link);
    if (hash && origin === world.site.url && pathname === "/check/")
      assert.equal(await page.locator(hash).count(), 1, `${link} leads nowhere`);
  }
});
