// What can be checked without a browser: the page's words, its facts, its colours and its stylesheets.

import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { SCENES } from "../../shared/crowd/draw.js";
import { inEnglish } from "../../shared/ui/translate.js";
import { asListed, nearMisses } from "../../sites/main/js/page/spelling.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { load } from "../agents/helpers/source.mjs";
import { textsIn } from "./helpers/sentences.mjs";

const { asMe, askedOthers, inTwo, short, told } = await load("sites/main/js/page/wording.js");
const { aboutAge, aboutTrying, sayAge } = await load("sites/main/js/page/notes.js");
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
const html = await readFile(inRoot("sites", "main", "index.html"), "utf8");

async function filesIn(ending, ...folders) {
  const names = (await Promise.all(folders.map(async (folder) => (await readdir(inRoot(...folder))).filter((name) => name.endsWith(ending)).map((name) => inRoot(...folder, name))))).flat();
  return Promise.all(names.map(async (file) => ({ name: path.basename(file), folder: path.basename(path.dirname(file)), text: await readFile(file, "utf8") })));
}
const styles = await filesIn(".css", ["shared", "ui"], ["sites", "main", "css"]);
const scripts = await filesIn(".js", ["shared", "ui"], ["sites", "main", "js", "page"]);
const bare = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

test("numbers in the page are those of facts.json", async () => {
  const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
  const shown = [...html.matchAll(/data-fact="([^"]+)"[^>]*>([^<]+)</g)].map(([, id, text]) => [id, text]);
  assert.ok(shown.length >= 6);
  for (const [id, text] of shown) assert.equal(text, facts[id]?.text, id);
});

test("no sentence of ours has a dash, an exclamation mark or a drawn face", () => {
  const strings = scripts.filter(({ name }) => name !== "whose.js") // that one has patterns, which nobody reads
    .flatMap(({ name, text }) => textsIn(text).map((one) => [name, one.text])).filter(([, text]) => /[a-z]+ [a-z]+/i.test(text));
  const words = html.replace(/<(script|style)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, "").split(/<[^>]+>/).map((text) => ["index.html", text.trim()]).filter(([, text]) => text);
  assert.ok(strings.length > 150 && words.length > 60);
  for (const [name, text] of [...strings, ...words]) assert.doesNotMatch(text, /[–—!]|\p{Extended_Pictographic}/u, `${name}: ${text}`);
});

test("what others were asked is told without the word now", () => {
  for (const question of catalogue.questions) {
    const { when, what } = inEnglish(askedOthers(question));
    assert.equal(when, question.nowQuestion ? "" : "Asked only afterwards:");
    assert.doesNotMatch(what, /\bnow\b/, question.id);
    if (question.nowQuestion) assert.match(what, /^[A-Z].*\?$/, question.id);
  }
});

test("a question about today in two sentences is cut after the question", () => {
  assert.deepEqual(inEnglish(inTwo("Can you wash now? Count only trouble because of your knee.")), { ask: "Can you wash now?", rest: "Count only trouble because of your knee." });
  for (const { id, nowQuestion } of catalogue.questions) if (nowQuestion) assert.match(inEnglish(inTwo(nowQuestion)).ask, /\?$/, id);
});

test("every goal has a short name and a heading for its answers", () => {
  for (const question of catalogue.questions) {
    const name = inEnglish(short(question));
    assert.match(name, /^[a-z]/, question.id);
    assert.ok(name.split(" ").length <= 5, `${question.id}: ${name}`);
    if (question.answers) assert.match(inEnglish(told(question)), /^How .*\?$/, question.id);
  }
});

test("the page says for every goal what age changes, as the research found it", async () => {
  const { goals } = await readJson(inRoot("research", "results", "age.json")), facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
  const asked = catalogue.questions.filter(({ kind }) => kind === "goal");
  assert.deepEqual(asked.map(({ id }) => id).sort(), Object.keys(goals).sort());
  const said = (question, match) => inEnglish(sayAge(question, match));
  for (const question of asked) {
    const most = Math.max(...Object.values(goals[question.id].by_age).map(({ points }) => Math.abs(points)));
    if (most < 4) assert.equal(said(question), "We don't ask about age, because it changes little here.", question.id);
    else assert.ok(aboutAge(question) && said(question) === question.note, `${question.id}: ${most} points, and nobody says so`);
  }
  const kneeling = asked.find(({ id }) => id === "knee-kneel"), example = { sex: "woman", disability: "yes", now: "0" };
  assert.ok(said(kneeling, example).endsWith(`Under 60 it was ${facts["example-under-60"].text}, and at 80 or over ${facts["example-80-or-over"].text}.`));
  assert.equal(said(kneeling, { ...example, sex: "man" }), said(kneeling));
});

test("only of kneeling the page says that some people never try", () => {
  assert.deepEqual(catalogue.questions.filter((question) => aboutTrying(question)).map(({ id }) => id), ["knee-kneel"]);
});

test("on the sheet the visitor speaks", () => {
  assert.equal(asMe("13 of 100 people like you could do it. You can do it now."), "13 of 100 people like me could do it. I can do it now.");
  assert.equal(asMe("You have little or no trouble with this now."), "I have little or no trouble with this now.");
});

test("a hospital is found in spite of typing mistakes", async () => {
  const desks = await readJson(inRoot("data", "desks.json"));
  const names = (typed) => nearMisses(typed, desks).slice(0, 6).map(({ name, town }) => `${name} ${town}`).join(" | ");
  assert.match(names("Exter"), /Exeter/);
  assert.match(names("leesd"), /Leeds/);
  assert.match(names("royal devno"), /Royal Devon/);
  assert.equal(names("qqqqqqqq"), "");
});

test("a hospital is found by what people call it", async () => {
  const desks = await readJson(inRoot("data", "desks.json"));
  const first = (typed) => nearMisses(asListed(typed), desks)[0]?.name ?? "nothing";
  assert.match(first("guys hospital"), /^Guy's and St Thomas'/);
  assert.match(first("Saint Thomas"), /^Guy's and St Thomas'/);
  assert.match(first("Leeds General Infirmary"), /^Leeds Teaching Hospitals/);
  assert.match(first("Addenbrookes, Cambridge"), /^Cambridge University Hospitals/);
  assert.equal(first("the hospital"), "nothing");
});

// --- Colours -------------------------------------------------------------------------------------

function contrast(one, other) {
  const light = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
    .reduce((sum, part, i) => sum + part * [0.2126, 0.7152, 0.0722][i], 0);
  const [bright, dark] = [light(one), light(other)].sort((a, b) => b - a);
  return (bright + 0.05) / (dark + 0.05);
}

test("the page begins in the colours of the crowd's first scene", () => {
  const [root] = styles.find(({ name }) => name === "ui.css").text.match(/:root\s*\{[\s\S]*?\}/);
  for (const colour of ["ground", "ink", "accent", "quiet"]) {
    assert.equal(root.match(new RegExp(`--${colour}:\\s*(#[0-9A-F]{6})`, "i"))?.[1].toUpperCase(), SCENES.arrive[colour].toUpperCase(), colour);
  }
});

test("words stand out from every ground at seven to one", () => {
  for (const [name, { ground, ink }] of Object.entries(SCENES)) assert.ok(contrast(ground, ink) >= 7, `${name}: ${contrast(ground, ink).toFixed(2)}`);
  const pairs = styles.flatMap(({ name, text }) => [...bare(text).matchAll(/--ground:\s*(#\w{6}|#\w{3});\s*--ink:\s*(#\w{6}|#\w{3})/g)].map(([, ground, ink]) => [name, ...[ground, ink].map((hex) => (hex.length === 4 ? `#${[...hex.slice(1)].map((digit) => digit + digit).join("")}` : hex))]));
  assert.ok(pairs.length >= 5);
  for (const [name, ground, ink] of pairs) assert.ok(contrast(ground, ink) >= 7, `${name}: ${ink} on ${ground} is ${contrast(ground, ink).toFixed(2)}`);
});

test("a poster below the first scene has the colours of one of the crowd's scenes", () => {
  const known = new Set(Object.values(SCENES).map(({ ground, ink }) => `${ground} ${ink}`.toUpperCase()));
  const plates = [...bare(styles.find(({ name }) => name === "how.css").text).matchAll(/^\.(\w+) \{[^}]*--ground:\s*(#\w{6});\s*--ink:\s*(#\w{6})/gm)];
  assert.ok(plates.length >= 4);
  for (const [, name, ground, ink] of plates) assert.ok(known.has(`${ground} ${ink}`.toUpperCase()), `.${name}`);
});

// --- Stylesheets ---------------------------------------------------------------------------------

/** Without what it says about paper and contrast themes, where page.css speaks for the parts of every scene. */
function onScreen(css) {
  const from = css.search(/@media (?:print|\(forced-colors)/);
  if (from < 0) return css;
  let to = css.indexOf("{", from), depth = 0;
  do depth += { "{": 1, "}": -1 }[css[to++]] ?? 0; while (depth);
  return css.slice(0, from) + onScreen(css.slice(to));
}

/** Classes that several stylesheets speak of on purpose: the first names them, the others place them. */
const SHARED_CLASSES = new Set(["guide", "switch", "skip", "top", "stand", "btn", "narrow"]);

test("no two stylesheets mean different things by one class", () => {
  const owners = new Map();
  for (const { name, text } of styles) {
    for (const [, selectors] of onScreen(bare(text)).matchAll(/(?:^|[{}])\s*([^{}@]+)\{/g)) {
      for (const [, own] of selectors.split(",").map((one) => /^\.([\w-]+)$/.exec(one.trim())).filter(Boolean)) {
        if (!SHARED_CLASSES.has(own)) owners.set(own, (owners.get(own) ?? new Set()).add(name));
      }
    }
  }
  assert.ok(owners.size > 60);
  for (const [name, files] of owners) assert.equal(files.size, 1, `.${name} stands alone in ${[...files].join(" and ")}`);
});

/** Classes of the shared stylesheet that a site puts on elements of its own, and may place as it likes. */
const FOR_SITES = /^(btn|line|words|skip|top|strip|t-[a-z]+)$/;

test("no site's stylesheet reaches the insides of a shared panel by accident", async () => {
  const inside = new Set(scripts.filter(({ folder }) => folder === "ui").flatMap(({ text }) => [...text.matchAll(/(?:class: |classList\.\w+\()[`"]([^`"$]+)/g)].flatMap(([, names]) => names.trim().split(/\s+/)))
    .filter((name) => !FOR_SITES.test(name)));
  assert.ok(inside.size > 30);
  for (const site of ["main", "evidence", "recovery", "desk"]) {
    for (const { name, text } of await filesIn(".css", ["sites", site, "css"])) {
      for (const [, selectors] of bare(text).matchAll(/(?:^|[{}])\s*([^{}@]+)\{/g)) {
        for (const selector of selectors.split(",")) {
          const classes = [...selector.matchAll(/\.([\w-]+)/g)].map(([, one]) => one);
          const ours = classes.filter((one) => inside.has(one));
          assert.ok(ours.length === 0 || selector.includes("#") || classes.some((one) => !inside.has(one) && !FOR_SITES.test(one)), `${site}/${name} styles .${ours[0]} of shared/ui: ${selector.trim()}`);
        }
      }
    }
  }
});

test("the header offers an example exactly while there is one to watch", async () => {
  const there = await readFile(inRoot("sites", "main", "example", "example.js"), "utf8").then(() => true, () => false);
  assert.equal(/<body[^>]*data-watch="off"/.test(html), !there);
});
