// Every page of all 249 hospital desks and nine regions, read against the published figures. A page
// that says a wrong number about a hospital, or passes a verdict on it, must not go online.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { leavesOut } from "../../kit/lib/catalogue.js";
import { buildSites, folderOf, openBrowser, readAll, readBuilt, readPage, readSources } from "./helpers/sites.mjs";

const NOTICE = "This desk was built from records NHS England publishes. The hospital does not run it and has not checked it.";
const NOT_CHANCE = "Chance alone hardly explains the difference. It can also come from who answered.";
const RECORDS_ONLY = "This is about the records. It says nothing about care.";
const VERDICT = /\b(better|worse|best|worst|poor(ly)?|rank\w*|scor\w+|rating|outstanding|excellent|failing|safest|above average|below average|league)\b/i;

/** As a page says it. */
const said = (share) => (share <= 0 ? "Under 1" : share >= 100 ? "Over 99" : String(share));
const grouped = (number) => number.toLocaleString("en-GB");

let browser, sources, desks, regions;

before(async () => {
  await buildSites();
  sources = await readSources();
  browser = await openBrowser();
  desks = [];
  for (const region of sources.regions) {
    const here = sources.desks.filter((desk) => desk.region === region), folders = here.map(({ code }) => code.toLowerCase());
    const pages = await readAll(browser, await Promise.all(folders.map((folder) => readPage(folderOf(region), folder, "index.html"))), readDesk);
    const own = await Promise.all(folders.map((folder) => readBuilt(folderOf(region), folder, "own.json")));
    desks.push(...here.map((desk, i) => ({ ...desk, page: pages[i], own: own[i].figures })));
  }
  regions = await readAll(browser, await Promise.all(sources.regions.map((region) => readPage(folderOf(region), "index.html"))), readRegion);
}, { timeout: 180_000 });
after(() => browser?.close());

function readDesk(document, text, texts) {
  const questions = [...document.querySelectorAll(".question")].map((node) => ({
    id: node.id, name: text(node.querySelector("h3, h4")), figures: texts(node, ".figures > span"), notes: texts(node, ".notes p"),
    drawn: Number(node.querySelector(".hundred").dataset.count), whose: node.querySelector(".hundred").dataset.whose,
  }));
  const missing = [...document.querySelectorAll(".missing")].map((node) => ({ why: text(node.querySelector("p")), ids: [...node.querySelectorAll("li")].map(({ id }) => id) }));
  // The names of questions may say "better", because that is what people were asked.
  const copy = document.body.cloneNode(true);
  for (const node of copy.querySelectorAll(".question h3, .question h4, .missing li, .notes p:first-child")) node.remove();
  return {
    questions, missing, words: text(copy), title: document.title, h1: text(document.querySelector("h1")), label: text(document.querySelector(".who .t-label")),
    first: text(document.body.querySelector(":scope > :not(.skip)")?.firstElementChild), robots: document.querySelector("meta[name=robots]")?.content,
    limits: texts(document, "#limits-title"), check: [...document.querySelectorAll(".hidden-table a")].map((a) => a.getAttribute("href")),
    reason: texts(document, ".joint > p"),
  };
}

function readRegion(document, text, texts) {
  return {
    h1: text(document.querySelector("h1")), words: text(document.body), notice: text(document.querySelector("#notice")),
    names: texts(document, ".names li a"), links: [...document.querySelectorAll(".names li a")].map((a) => a.getAttribute("href")), items: texts(document, ".names li"),
    figures: texts(document, ".together .figures > span"),
  };
}

test("every desk says at the top who runs it, and asks search engines to leave it out", () => {
  assert.equal(desks.length, Number(sources.facts.desks.text));
  for (const { code, name, page } of desks) {
    assert.equal(page.first, NOTICE, code);
    assert.equal(page.label, "Answers from people operated on at", code);
    assert.ok(page.h1.startsWith(name), `${code}: ${page.h1}`);
    assert.ok(page.title.startsWith("Answers from people operated on at"), `${code}: ${page.title}`);
    assert.equal(page.robots, "noindex", code);
    assert.equal(page.limits.length, 1, code);
    assert.ok(page.check.some((href) => href.endsWith("/check/")), `${code} does not lead to the check`);
  }
});

test("every figure is the published one, with the number of people and England's figure", () => {
  let checked = 0;
  for (const { code, own, page } of desks) {
    for (const { id, figures, notes, drawn, whose } of page.questions) {
      const england = sources.facts[`${id}-everyone`].value, all = `${figures.join(" ")} ${notes.join(" ")}`;
      if (whose === "england") {
        assert.deepEqual([figures.length, drawn], [1, england], `${code} ${id}`);
        assert.equal(figures[0], `${said(england)} of 100 across England`, `${code} ${id}`);
        continue;
      }
      const { of100, people, before } = own[id];
      assert.ok(people >= 30, `${code} ${id} has ${people} people`);
      assert.equal(figures[0], `${said(of100)} of 100 here`, `${code} ${id}`);
      assert.equal(drawn, of100, `${code} ${id}`);
      assert.ok(notes[0].startsWith(`About ${grouped(people)} people answered here.`), `${code} ${id}: ${notes[0]}`);
      if (before !== undefined) assert.match(notes[0], new RegExp(`Before the operation it was ${said(before)} of 100\\.`, "i"), `${code} ${id}`);
      assert.match(all, new RegExp(`(${said(england)} of 100 across England|Across England it was ${said(england)} of 100\\.)`, "i"), `${code} ${id} has no figure for England`);
      checked += 1;
    }
  }
  assert.ok(checked > 4000, `only ${checked} figures`);
});

test("a question without a figure is still named, with the reason", () => {
  for (const { code, own, page } of desks) {
    const shown = new Set(page.questions.map(({ id }) => id)), missing = new Map(page.missing.flatMap(({ why, ids }) => ids.map((id) => [id, why])));
    for (const question of sources.catalogue.questions) {
      const { id, joint, kind } = question, none = !Object.keys(own).some((one) => one.startsWith(joint));
      if (none) { // England's figures stand in for the whole joint
        assert.equal(shown.has(id), kind === "goal", `${code} ${id}`);
        continue;
      }
      assert.ok(shown.has(id) !== missing.has(id), `${code} ${id} must be shown or explained, and not both`);
      if (leavesOut(question, code)) assert.match(missing.get(id) ?? "", /something seems to have gone wrong when they were recorded\. This is about the records\. It says nothing about care\.$/, `${code} ${id}`);
      else if (!own[id]) assert.match(missing.get(id), /^Fewer than 30 people answered/, `${code} ${id}`);
    }
  }
});

test("what we expect, and what chance can do, comes from the research alone", () => {
  let outside = 0, large = 0;
  for (const { code, own, page } of desks) {
    const reason = sources.limits.do_not_compare[code];
    if (reason) assert.ok(page.reason.some((words) => words.includes(reason) && words.endsWith(RECORDS_ONLY)), code);
    for (const { id, figures, notes } of page.questions.filter(({ whose }) => whose === "here")) {
      const [, , expected, lower, upper, side] = (!reason && sources.limits.hospitals[code]?.[id]) || [];
      const { traits, kind } = sources.catalogue.questions.find((question) => question.id === id), alike = traits.length > 0;
      const second = expected !== undefined && alike ? `${said(expected)} expected for people who started out like these` : /^(Under \d+|Over \d+|\d+) of 100 across England$/;
      typeof second === "string" ? assert.equal(figures[1], second, `${code} ${id}`) : assert.match(figures[1], second, `${code} ${id}`);
      assert.equal(notes.join(" ").includes(NOT_CHANCE), Boolean(side), `${code} ${id}`);
      outside += Boolean(side);
      // A large difference that chance could make comes with how far chance alone can go.
      const [here, other] = figures.map((figure) => parseInt(figure.replace("Under 1", "0").replace("Over 99", "100"), 10));
      const range = !reason && !side && Math.abs(here - other) >= (kind === "worry" ? 5 : 10);
      assert.equal(notes[1].startsWith(`With this number of people, chance alone can put the figure anywhere from ${lower} to ${upper} of 100.`), range, `${code} ${id}`);
      assert.equal(/anywhere from/.test(notes[1]), range, `${code} ${id}`);
      if (range) assert.ok(own[id].of100 >= lower && own[id].of100 <= upper, `${code} ${id} lies outside`);
      large += range;
    }
  }
  assert.ok(outside > 0 && large > 0);
});

test("no desk passes a verdict", () => {
  for (const { code, page } of desks) assert.doesNotMatch(page.words, VERDICT, code);
});

test("a region lists its desks by name, and never by a figure", () => {
  const byName = (name) => name.replace(/^The /, "");
  regions.forEach((page, i) => {
    const here = sources.desks.filter(({ region }) => region === sources.regions[i]);
    assert.ok(page.h1.startsWith(`${here.length} desks in `), page.h1);
    assert.match(page.notice, /The hospitals do not run them and have not checked them\.$/);
    assert.deepEqual(page.links.toSorted(), here.map(({ code }) => `${code.toLowerCase()}/`).toSorted());
    assert.deepEqual(page.names, page.names.toSorted((a, b) => byName(a).localeCompare(byName(b), "en")));
    for (const item of page.items) assert.doesNotMatch(item, /of 100/, item);
    assert.doesNotMatch(page.words.replace("We don't rank hospitals. In a list from best to worst,", ""), VERDICT, page.h1);
  });
});

test("the hidden tables of a region add up to what its hospitals say one by one", () => {
  regions.forEach((page, i) => {
    const own = desks.filter(({ region }) => region === sources.regions[i]).map((desk) => desk.own["knee-kneel"]).filter(Boolean);
    const people = own.reduce((sum, one) => sum + one.people, 0), average = own.reduce((sum, one) => sum + one.of100 * one.people, 0) / people;
    const [, summed] = page.figures[0].match(/^(\d+) of 100 in /);
    // The hospitals' own figures are rounded, and those under 30 people are not among them.
    assert.ok(Math.abs(summed - average) <= 1.5, `${page.h1}: ${summed} summed, ${average.toFixed(1)} on average`);
  });
});
