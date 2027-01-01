// The pages of the evidence desk and the recovery desk, read against their cards. The crowd of a
// study must be exactly as large as the study, and no sign that needs a call may get lost.

import assert from "node:assert/strict";
import { appendFile, cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";
import { inRoot } from "../../tools/files.mjs";
import { buildSites, NOWHERE, openBrowser, PATIENCE, readAll, readPage, readSources } from "./helpers/sites.mjs";

const grouped = (number) => number.toLocaleString("en-GB");
const browser = await openBrowser().catch(() => null);
const when = { skip: browser ? false : "needs Google Chrome" };
let sources, evidence, recovery, notes, opening;

before(() => (opening = open()), PATIENCE);
after(async () => {
  await opening.catch(() => {}); // Node doesn't wait for `before` when none of these tests is chosen, so this does.
  await browser?.close();
});

async function open() {
  if (when.skip) return;
  await buildSites();
  sources = await readSources();
  [evidence] = await readAll(browser, [await readPage("evidence", "index.html")], readEvidence);
  [recovery] = await readAll(browser, [await readPage("recovery", "index.html")], readRecovery);
  notes = await readAll(
    browser,
    [await readPage("evidence", "sources.html"), await readPage("recovery", "sources.html")],
    readNotes,
  );
}

function readEvidence(document, text, texts) {
  const cards = [...document.querySelectorAll(".card")].map((node) => ({
    ref: node.id,
    words: text(node),
    raw: node.textContent,
    sure: text(node.querySelector(".sure")),
    caption: text(node.querySelector("figcaption, .none")),
    classes: [...node.classList],
    links: [...node.querySelectorAll("a:not([href^='tel:'])")].map((a) => a.href),
    calls: texts(node, "a[href^='tel:']"),
    people: node.querySelector(".people") ? { ...node.querySelector(".people").dataset } : null,
  }));
  return {
    cards,
    words: text(document.body),
    raw: document.querySelector("main").textContent,
    choices: [...document.querySelectorAll(".picks input")].map(({ id }) => id),
    styles: text(document.querySelector("style")),
  };
}

function readRecovery(document, text, texts) {
  const cards = [...document.querySelectorAll(".card")].map((node) => ({
    ref: node.id,
    stage: node.closest(".stage").id,
    words: text(node),
    raw: node.textContent,
    links: [...node.querySelectorAll("a:not([href^='tel:'])")].map((a) => a.href),
    calls: texts(node, "a[href^='tel:']"),
  }));
  const signs = [...document.querySelectorAll(".signs")].map((node) => ({
    ref: node.id,
    title: text(node.querySelector("h3")),
    notSure: {
      words: text(node.querySelector(".group:last-child .t-text")),
      dial: node.querySelector(".group:last-child .dial a").getAttribute("href"),
    },
    groups: [...node.querySelectorAll(".group:not(:last-child)")].map((group) => ({
      call: text(group.querySelector("h4")),
      signs: texts(group, "ul > li"),
      why: text(group.querySelector(".reason")),
      dial: group.querySelector(".dial a").getAttribute("href"),
    })),
  }));
  return {
    cards,
    signs,
    words: text(document.body),
    raw: document.querySelector("main").textContent,
    call: {
      first: text(document.querySelector("body > :not(.skip, svg)")),
      dial: [...document.querySelectorAll(".call [href^='tel:']")].map((a) => a.getAttribute("href")),
    },
    weeks: [...document.querySelectorAll(".weeks a")].map((a) => a.hash.slice(1)),
    stages: [...document.querySelectorAll(".stage")].map(({ id }) => id),
  };
}

function readNotes(document, text) {
  const parts = [...document.querySelectorAll(".notes section")].map((node) => ({
    ref: node.id,
    title: text(node.querySelector("h2")),
    rows: node.querySelectorAll("tbody tr").length,
    back: node.querySelector("a")?.getAttribute("href"),
  }));
  const main = document.querySelector("main"),
    words = text(main),
    raw = main.textContent,
    isCard = (a) => /^[EH]\d\d$/.test(text(a)),
    all = [...main.querySelectorAll("a")];
  const cards = all.filter(isCard).map((a) => ({ ref: text(a), to: a.getAttribute("href") }));
  const links = all.filter((a) => !isCard(a) && a.href.startsWith("https:")).length;
  for (const node of main.querySelectorAll("h2, a")) node.remove();
  return { parts, words, raw, cards, links, notLinked: text(main).match(/\b[EH]\d\d\b/g) ?? [] };
}

/** "6 to 12", "81 of 100", "12 weeks" and "23 December 2026" with a space at which a line can break. Between two whole dates it may. */
const LOOSE =
  /(?<!\u00a0\d{3})\d (?:to|of|out of|in|or) \d|\d (?:people|years?|months?|weeks?|days?|hours?|minutes?)\b|\d (?:January|February|March|April|May|June|July|August|September|October|November|December)\b|(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}/g;
/** The numbers to call that some words name. */
const callsIn = (words) => [...words.matchAll(/(?<![\d,.])(?:999|111)(?![,.]?\d)/g)].map(([number]) => number);

test("each study has as many people on the page as took part", when, () => {
  assert.deepEqual(
    evidence.cards.map(({ ref }) => ref),
    sources.evidence.map(({ ref }) => ref),
  );
  evidence.cards.forEach(({ ref, people, sure, caption }, i) => {
    const card = sources.evidence[i],
      counted = card.people > 0 ? ` ${grouped(card.people)} people.` : "";
    assert.equal(sure.toLowerCase(), `${card.strength}.${counted}`.toLowerCase(), ref);
    if (card.people === null) {
      // advice was not tested on anyone
      assert.equal(people, null, ref);
      assert.match(caption, /This is advice and not a test/, ref);
    } else if (card.people === 0) {
      assert.deepEqual(people, {}, ref);
      assert.match(caption, /^Nobody stands here\./, ref);
    } else {
      const [, each = "1"] = caption.match(/^Each figure stands for ([\d,]+) people\./) ?? [],
        stands = Number(each.replace(",", ""));
      assert.equal(Number(people.figures), Math.round(card.people / stands), ref);
      assert.equal(caption.startsWith(`All ${grouped(card.people)} are here.`), stands === 1, `${ref}: ${caption}`);
      if (card.treated) {
        assert.equal(Number(people.treated), Math.round(card.treated / stands), ref);
        assert.match(
          caption,
          new RegExp(
            `The ${grouped(card.treated)} .* were picked by chance to get what was tested\\. The other ${grouped(card.people - card.treated)} were not\\.`,
          ),
          ref,
        );
      }
    }
  });
});

test("no figure and no date breaks over two lines, on the cards and in the notes", when, () => {
  for (const { ref, raw } of [...evidence.cards, ...recovery.cards]) assert.deepEqual(raw.match(LOOSE), null, ref);
  [evidence, recovery, ...notes].forEach(({ raw }, i) =>
    assert.deepEqual(
      raw.match(LOOSE),
      null,
      ["the evidence desk", "the recovery desk", "its notes", "the other notes"][i],
    ),
  );
  assert.ok(sources.evidence.some(({ says }) => says.match(LOOSE))); // the cards themselves have figures that could
});

test("each research card says whom it was tried on, what it doesn't show, and where it comes from", when, () => {
  evidence.cards.forEach(({ ref, words, links }, i) => {
    const card = sources.evidence[i];
    for (const part of ["title", "says", "appliesTo", "limits", "ask", "source"])
      assert.ok(words.includes(card[part]), `${ref} doesn't show its ${part}`);
    const [own, ...others] = links.toReversed();
    assert.deepEqual(
      others.reverse(),
      [card, ...(card.also ?? [])].map(({ url }) => new URL(url).href),
      ref,
    );
    assert.ok(own.endsWith(`sources#${ref}`), own);
  });
});

test("the notes have a place for every card, and nothing of them gets lost", when, () => {
  notes.forEach(({ parts, words, links }, i) => {
    const name = ["evidence", "recovery"][i],
      text = sources.notes[name];
    const ofCards = parts.filter(({ ref }) => ref);
    assert.deepEqual(
      ofCards.map(({ title }) => title),
      sources[name].map(({ ref, title }) => `${ref} ${title}`),
    );
    for (const { ref, rows, back } of ofCards) {
      assert.ok(rows > 1, ref);
      assert.equal(back, `./#${ref}`);
    }
    assert.equal(links, text.match(/\]\(https:/g).length);
    assert.equal(
      parts.reduce((sum, { rows }) => sum + rows, 0),
      text.match(/^\|(?!---)/gm).length - text.match(/^\|---/gm).length,
    );
    assert.doesNotMatch(words, /[`|]|\*\*|\]\(/);
  });
});

test("the number of a card in the notes leads to that card, at the other desk too", when, () => {
  const desks = ["evidence", "recovery"];
  notes.forEach(({ cards, notLinked }, i) => {
    const own = new Set(sources[desks[i]].map(({ ref }) => ref)),
      others = new Set(sources[desks[1 - i]].map(({ ref }) => ref));
    assert.ok(cards.length > 0);
    for (const { ref, to } of cards) {
      assert.ok(own.has(ref) || others.has(ref), ref);
      assert.equal(to, own.has(ref) ? `#${ref}` : `${NOWHERE[desks[1 - i]]}/#${ref}`);
    }
    assert.deepEqual(notLinked, []);
  });
});

test("a number in the notes that is no card stops the build", async () => {
  const home = await mkdtemp(path.join(tmpdir(), "partner-notes-"));
  try {
    const site = (name) => path.join("sites", name);
    for (const folder of [site("desk"), site("evidence"), site("recovery"), "shared"])
      await cp(inRoot(folder), path.join(home, folder), { recursive: true });
    const { writeNotes } = await import(
      pathToFileURL(path.join(home, site("evidence"), "js", "page", "build", "notes.mjs")).href
    );
    const write = () => writeNotes({ out: home, desk: "recovery", origins: NOWHERE, ground: "#FFF", ink: "#000" });
    await write();
    await appendFile(path.join(home, site("recovery"), "SOURCES.md"), "\nMore is on card E99.\n");
    await assert.rejects(write, /E99/);
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});

test("a number to call stands out on a card, and a phone can dial it", when, () => {
  const named = new Map(
    [...sources.evidence, ...sources.recovery].map(({ ref, says, limits }) => [ref, callsIn(`${says} ${limits}`)]),
  );
  assert.ok([...named.values()].flat().length > 10);
  for (const { ref, calls } of [...evidence.cards, ...recovery.cards])
    assert.deepEqual(
      calls.map((words) => words.slice(-3)),
      named.get(ref),
      ref,
    );
});

test("every choice on the evidence desk leads to cards", when, () => {
  assert.ok(evidence.choices.length > 10);
  for (const [i, { joints }] of sources.evidence.entries())
    assert.deepEqual(
      evidence.cards[i].classes.filter((name) => name.startsWith("for-")),
      joints.map((joint) => `for-${joint}`),
    );
  const chosen = evidence.choices.filter((id) => !["all", "both", "found"].includes(id));
  for (const id of chosen) {
    for (const joint of ["for-knee", "for-hip"])
      assert.ok(
        evidence.cards.some(({ classes }) => [id, joint].every((one) => classes.includes(one))),
        `nothing for ${id}, ${joint}`,
      );
    assert.ok(evidence.styles.includes(`:has(#${id}:checked) .card:not(.${id})`), `choosing ${id} changes nothing`);
  }
});

test("advice stands in the week it is for", when, () => {
  assert.deepEqual(recovery.stages, recovery.weeks);
  const advice = sources.recovery.filter(({ when }) => when !== "urgent");
  assert.equal(recovery.cards.length, advice.length);
  for (const card of advice) {
    const shown = recovery.cards.find(({ ref }) => ref === card.ref);
    assert.equal(shown.stage, card.when.replaceAll(" ", "-"), card.ref);
    for (const part of ["title", "says", "limits", "ask", "appliesTo", "source"])
      assert.ok(shown.words.includes(card[part]), `${card.ref} doesn't show its ${part}`);
    assert.deepEqual(
      shown.links,
      [card, ...(card.also ?? [])].map(({ url }) => new URL(url).href),
      card.ref,
    );
  }
});

test("every sign that needs a call is there, word for word, with its number", when, () => {
  const urgent = sources.recovery.filter(({ when }) => when === "urgent");
  assert.deepEqual(
    recovery.signs.map(({ ref }) => ref),
    urgent.map(({ ref }) => ref),
  );
  recovery.signs.forEach(({ groups, notSure, title }, i) => {
    const card = urgent[i];
    assert.equal(title, `After a new ${card.joints[0]}`);
    assert.deepEqual(
      groups.map(({ call, signs, why }) => ({ call, if: signs, why })),
      card.signs.map(({ call, if: signs, why }) => ({ call: `${call} if`, if: signs, why })),
    );
    for (const { call, dial } of groups) assert.ok(call.includes(dial.replace("tel:", "")), `${call} dials ${dial}`);
    assert.equal(notSure.words, card.limits);
    assert.ok(
      notSure.words.includes(`not sure whether to call 999, call ${notSure.dial.replace("tel:", "")}`),
      notSure.dial,
    );
  });
});

test("the recovery page begins with when to call", when, () => {
  assert.match(recovery.call.first, /^Call at once if .*Call 999 .*Call 111$/);
  assert.deepEqual(recovery.call.dial, ["tel:999", "tel:111"]);
});

test("the recovery page says in one sentence whose advice it is", when, () => {
  assert.ok(
    recovery.words.includes("We read what the NHS, Arthritis UK, GOV.UK, NICE and 7 hospitals say, and 3 studies."),
  );
});

test("both pages say at the top that an AI wrote their cards and no doctor has read them", when, () => {
  for (const { words } of [evidence, recovery]) {
    const at = words.indexOf("An AI wrote the cards from the pages they name. No doctor has read them.");
    assert.ok(at > 0 && at < words.indexOf("Other websites can ask this desk, too."));
  }
});

test("both pages say under which licence they use what GOV.UK and the NHS website say", when, () => {
  for (const { words } of [evidence, recovery])
    assert.ok(words.includes("Contains public sector information licensed under the Open Government Licence v3.0."));
});

test("both pages keep to plain words", when, () => {
  for (const { words } of [evidence, recovery])
    assert.doesNotMatch(words, /[—!]|\bpatients?\b(?! (guide|information))/i);
});
