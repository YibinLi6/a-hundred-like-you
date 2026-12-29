// Every page of all hospital desks and of the nine regions, read against the published figures and the
// records. A page that says a wrong number about a hospital, or passes a verdict on it, must not go
// online.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { leavesOut } from "../../kit/lib/catalogue.js";
import { sayChance, WHAT_IS_USUAL } from "../../shared/count/say-chance.js";
import { besideChance } from "../../sites/desk/js/page/build/chance.mjs";
import { sha256 } from "../../tools/files.mjs";
import { countAgain, operatedAgain } from "./helpers/count-again.mjs";
import {
  buildSites,
  folderOf,
  NEEDS_DATA,
  openBrowser,
  PATIENCE,
  readAll,
  readBuilt,
  readPage,
  readSources,
} from "./helpers/sites.mjs";

const NOTICE =
  "This desk was built from records NHS England publishes. The hospital does not run it and has not checked it.";
const LICENCE = [
  "Contains information from NHS England, licensed under the current version of the Open Government Licence.",
  "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
];
const NO_VERDICT =
  "This is no ranking, and it says nothing about how good the care is. A difference can also come from who is operated on here, and from who answered.";
const RECORDS_ONLY = "This is about the records. It says nothing about care.";
const THE_FORM =
  "Many of this hospital's forms seem to have been collected in another way than at most hospitals. Where that is so, people report this less often. So the difference may come from the form.";
const VERDICT =
  /\b(better|worse|best|worst|poor(ly)?|rank\w*|scor\w+|rating|outstanding|excellent|failing|safest|above average|below average|league)\b/i;

const NOT_USED =
  "because something seems to have gone wrong when they were recorded. This is about the records. It says nothing about care. Across England it was like this:";
const TOO_FEW =
  "That is too few to say something fair. That is why we add up all the hospitals. Across England it was like this:";

/** As a page says it. */
const said = (share) => (share <= 0 ? "Under 1" : share >= 100 ? "Over 99" : String(share));
const grouped = (number) => number.toLocaleString("en-GB");

const browser = NEEDS_DATA ? null : await openBrowser().catch(() => null);
const when = { skip: NEEDS_DATA || (browser ? false : "needs Google Chrome") };
let sources, desks, regions, again, opening;

before(() => (opening = open()), PATIENCE);
after(async () => {
  await opening.catch(() => {}); // Node doesn't wait for `before` when none of these tests is chosen, so this does.
  await browser?.close();
});

async function open() {
  if (when.skip) return;
  await buildSites();
  sources = await readSources();
  desks = [];
  for (const region of sources.regions) {
    const here = sources.desks.filter((desk) => desk.region === region),
      folders = here.map(({ code }) => code.toLowerCase());
    const pages = await readAll(
      browser,
      await Promise.all(folders.map((folder) => readPage(folderOf(region), folder, "index.html"))),
      readDesk,
    );
    const [own, usual] = await Promise.all(
      ["own.json", "usual.json"].map((file) =>
        Promise.all(folders.map((folder) => readBuilt(folderOf(region), folder, file))),
      ),
    );
    desks.push(
      ...here.map((desk, i) => ({
        ...desk,
        page: pages[i],
        own: own[i].figures,
        epoch: own[i].epoch,
        usual: usual[i],
      })),
    );
  }
  regions = await readAll(
    browser,
    await Promise.all(sources.regions.map((region) => readPage(folderOf(region), "index.html"))),
    readRegion,
  );
  again = await countAgain(sources.catalogue);
}

/** One line for each question: what one sees while it is folded, and what a tap brings. */
function readDesk(document, text, texts) {
  const titles = [...document.querySelectorAll(".joint > h2, .joint > h3")];
  const folded = (summary) => {
    const copy = summary.cloneNode(true);
    for (const node of copy.querySelectorAll(".of, .more")) node.remove();
    return text(copy);
  };
  const questions = [...document.querySelectorAll(".question")].map((node) => {
    const hundred = node.querySelector(".hundred"),
      group = node.closest(".missing");
    let above = node.previousElementSibling;
    while (above?.matches(".question")) above = above.previousElementSibling;
    return {
      id: node.id,
      name: text(node.querySelector(".name")),
      figure: text(node.querySelector(".figure")),
      beside: text(node.querySelector(".beside")),
      folded: folded(node.querySelector("summary")),
      heading: node.querySelector("summary > *").localName,
      notes: texts(node, ".notes p"),
      drawn: Number(hundred.dataset.count),
      whose: hundred.dataset.whose,
      scale: node.getAttribute("style"),
      open: node.open,
      list: titles.findLast((title) => title.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING).id,
      above: text(above),
      group: group && text(group.querySelector("summary")),
      groupOpen: group?.open,
    };
  });
  // The names of questions may say "better", because that is what people were asked.
  const copy = document.body.cloneNode(true);
  for (const node of copy.querySelectorAll(".question .name, .missing > summary, .notes p:first-child")) node.remove();
  return {
    questions,
    words: text(copy),
    everyWord: text(document.body),
    title: document.title,
    h1: text(document.querySelector("h1")),
    label: text(document.querySelector(".who .t-label")),
    first: text(document.body.querySelector(":scope > :not(.skip)")?.firstElementChild),
    robots: document.querySelector("meta[name=robots]")?.content,
    oneOf: text(document.querySelector(".top > a")),
    limits: texts(document, ".limits > div > ul > li"),
    more: texts(document, ".limits .fold li"),
    unseen: document.querySelector(".limits li a").getAttribute("href"),
    check: [...document.querySelectorAll(".hidden-table a")].map((a) => a.getAttribute("href")),
    lead: texts(document, ".who .t-lead"),
    reason: texts(document, ".joint > p"),
    open: [...document.querySelectorAll('.limits a[href$=".json"]')].map((a) => a.getAttribute("href")),
    ownDesk: {
      words: texts(document, ".own-desk p, .own-desk figcaption"),
      drawn: { ...document.querySelector(".own-desk .hundred").dataset },
      early: document.querySelector(".own-desk").matches(":has(~ .joint)"),
    },
    licence: [
      text(document.querySelector(".ways .t-small")),
      document.querySelector(".ways .t-small a").getAttribute("href"),
    ],
    worries: titles
      .filter(({ id }) => id.endsWith("-worries"))
      .map((title) => ({ id: title.id, title: text(title), about: text(title.nextElementSibling) })),
  };
}

function readRegion(document, text, texts) {
  return {
    h1: text(document.querySelector("h1")),
    described: ["name=description", "property='og:description'"].map(
      (which) => document.querySelector(`meta[${which}]`).content,
    ),
    words: text(document.body),
    notice: text(document.querySelector("#notice")),
    names: texts(document, ".names li a"),
    links: [...document.querySelectorAll(".names li a")].map((a) => a.getAttribute("href")),
    items: texts(document, ".names li"),
    figures: texts(document, ".together .figures > span"),
    licence: [
      text(document.querySelector(".ways .t-small")),
      document.querySelector(".ways .t-small a").getAttribute("href"),
    ],
    without: text(document.querySelector(".without")),
    cloths: [...document.querySelectorAll(".sums .cloth")].map((cloth) => cloth.querySelectorAll("path").length),
  };
}

test("every desk says at the top who runs it, and asks search engines to leave it out", when, () => {
  assert.equal(desks.length, Number(sources.facts.desks.text));
  for (const { code, name, page } of desks) {
    assert.ok(page.first.startsWith(NOTICE), `${code}: ${page.first}`);
    assert.equal(page.oneOf, `One of ${sources.facts["agentic-websites"].text} websites of A Hundred Like You`, code);
    assert.equal(page.label, "Answers from people operated on at", code);
    assert.ok(page.h1.startsWith(name), `${code}: ${page.h1}`);
    assert.ok(page.title.startsWith("Answers from people operated on at"), `${code}: ${page.title}`);
    assert.equal(page.robots, "noindex", code);
    assert.ok(page.limits.includes("It is what happened to other people, not a forecast for you."), code);
    assert.ok(
      page.check.some((href) => href.endsWith("/check/")),
      `${code} does not lead to the check`,
    );
  }
});

test("every page with figures from the records says under which licence they are free to use", when, () => {
  for (const { code, page } of desks) assert.deepEqual(page.licence, LICENCE, code);
  regions.forEach(({ licence }, i) => assert.deepEqual(licence, LICENCE, sources.regions[i]));
});

test(
  "every desk says how few of those operated on are in the records, and leads to what we know about the others",
  when,
  async () => {
    const { facts } = sources,
      years = `between ${facts["years-from"].text} and ${facts["years-to"].text}`,
      operated = await operatedAgain();
    for (const { code, own, page } of desks) {
      const all = grouped(operated.get(code)),
        { people } = again.get(code);
      const held = ["knee", "hip"]
        .map((joint) => [
          joint,
          Math.max(
            0,
            ...Object.keys(own)
              .filter((id) => id.startsWith(joint))
              .map((id) => own[id].people),
          ),
        ])
        .filter(([, count]) => count > 0);
      const outOf = `out of ${all} new hips and knees here ${years}.`;
      assert.deepEqual(
        page.lead.slice(0, 2),
        held.length
          ? [
              `The records hold about ${held.map(([joint, count], i) => `${grouped(count)}${i === 0 ? " people" : ""} with a new ${joint}`).join(" and ")}, ${outOf} They told the NHS what they could do before, and again about six months after.`,
              NO_VERDICT,
            ]
          : [
              "People operated on here told the NHS what they could do before the operation, and again about six months after.",
              `The records hold fewer than 30 people with a new knee and fewer than 30 with a new hip, ${outOf} That is too few to say something fair. That is why we add up all the hospitals.`,
            ],
        code,
      );
      assert.ok(
        page.limits.includes(
          "Only people who answered both times are counted. Nobody knows how it went for the others.",
        ),
        `${code}: ${page.limits.join(" ")}`,
      );
      assert.ok(
        page.more.includes(
          `NHS England counted ${all} new hips and knees at this hospital in these years. The records hold ${grouped(people)} of them. For the others, a form is missing or could not be matched, or it was not the first operation on that joint. Across England, the records hold ${facts["counted-share"].text} first operations.`,
        ),
        `${code}: ${page.more.join(" ")}`,
      );
      assert.ok(page.unseen.endsWith("/check/#unseen"), `${code}: ${page.unseen}`);
    }
    assert.ok(
      (await readFile(new URL("../../sites/main/check/index.html", import.meta.url), "utf8")).includes('id="unseen"'),
      "the check page has no such part",
    );
    sources.regions.forEach((region, i) => {
      const here = desks.filter((desk) => desk.region === region),
        sum = (of) => grouped(here.reduce((all, desk) => all + of(desk), 0));
      assert.ok(
        regions[i].words.includes(
          `Together that is ${sum(({ code }) => again.get(code).people)} of the ${sum(({ code }) => operated.get(code))} such operations that NHS England counted there ${years}.`,
        ),
        region,
      );
    });
  },
);

// At most hospitals more people sent both forms back than could be matched with an operation. So "220
// people answered here" would be untrue, and "fewer than 30 people answered" even more so.
test("no desk says how many people answered, only how many of those in the records did", when, () => {
  for (const { code, page } of desks)
    assert.doesNotMatch(
      page.everyWord,
      /\bpeople (with a new (knee|hip) )?(answered|told)|\banswered (this |these questions )?here\b/,
      code,
    );
});

test("every figure is the published one, with the number of people and England's figure", when, () => {
  let checked = 0;
  for (const { code, own, page } of desks) {
    for (const { id, figure, beside, notes, drawn, whose } of page.questions) {
      const england = sources.facts[`${id}-everyone`].value,
        all = `${beside} ${notes.join(" ")}`;
      if (whose === "england") {
        assert.deepEqual(
          [figure, beside, drawn],
          [`${said(england)} of 100 across England`, null, england],
          `${code} ${id}`,
        );
        continue;
      }
      const { of100, people, before } = own[id];
      assert.ok(people >= 30, `${code} ${id} has ${people} people`);
      assert.equal(figure, `${said(of100)} of 100 here`, `${code} ${id}`);
      assert.equal(drawn, of100, `${code} ${id}`);
      assert.ok(
        notes[0].startsWith(`About ${grouped(people)} people in the records answered this.`),
        `${code} ${id}: ${notes[0]}`,
      );
      if (before !== undefined)
        assert.match(
          notes[0],
          new RegExp(`Before the operation it was ${said(before)} of 100\\.`, "i"),
          `${code} ${id}`,
        );
      assert.match(
        all,
        new RegExp(
          `(?<!\\d)(${said(england)} of 100 across England|${said(england)} is usual across England|Across England it was ${said(england)} of 100\\.)`,
          "i",
        ),
        `${code} ${id} has no figure for England`,
      );
      checked += 1;
    }
  }
  assert.ok(checked > 4000, `only ${checked} figures`);
});

// A link can lead to any question on any page: from the main page, from an answer of the desk, from another website.
test("every question has its line on every page, and says why where there is no figure from here", when, () => {
  const seen = { "Not used here": 0, "Too few here": 0, alone: 0 };
  for (const { code, own, page } of desks) {
    assert.deepEqual(
      page.questions.map(({ id }) => id).toSorted(),
      sources.catalogue.questions.map(({ id }) => id).toSorted(),
      code,
    );
    for (const { id, name, whose, above, group, heading, list } of page.questions) {
      const question = sources.catalogue.questions.find((one) => one.id === id),
        { joint, kind } = question,
        where = `${code} ${id}`;
      assert.deepEqual(
        [name, whose, list, heading],
        [
          question.name,
          own[id] ? "here" : "england",
          ...(kind === "worry" ? [`${joint}-worries`, "h4"] : [`${joint}-title`, "h3"]),
        ],
        where,
      );
      if (own[id] || !Object.keys(own).some((one) => one.startsWith(joint))) {
        // else England's figures stand in for the whole joint, and the page has said so above
        assert.equal(group, null, where);
        continue;
      }
      const [short, reason] = leavesOut(question, code)
        ? [
            "Not used here",
            new RegExp(`^The answers to th(is question|ese questions) from this hospital are not used, ${NOT_USED}$`),
          ]
        : [
            "Too few here",
            new RegExp(`^Fewer than 30 people in the records answered th(is question|ese questions)\\. ${TOO_FEW}$`),
          ];
      assert.match(above, reason, where);
      if (group)
        assert.ok(
          group.startsWith(`${short}: `) && group.includes(name.charAt(0).toLowerCase() + name.slice(1)),
          `${where}: ${group}`,
        );
      seen[group ? short : "alone"] += 1;
    }
  }
  assert.ok(
    Object.values(seen).every((count) => count > 0),
    JSON.stringify(seen),
  );
});

test("a list stays in the order of the catalogue. What has no figure from here comes last", when, () => {
  const order = new Map(sources.catalogue.questions.map(({ id }, i) => [id, i]));
  for (const { code, page } of desks)
    for (const list of ["knee-title", "knee-worries", "hip-title", "hip-worries"]) {
      const here = page.questions.filter((question) => question.list === list),
        mixed = new Set(here.map(({ whose }) => whose)).size > 1;
      const place = ({ id, whose, group }) =>
        order.get(id) + (mixed && whose === "england" ? (group.startsWith("Not") ? 100 : 200) : 0);
      assert.deepEqual(
        here.map(({ id }) => id),
        here.toSorted((a, b) => place(a) - place(b)).map(({ id }) => id),
        `${code} ${list}`,
      );
    }
});

test("a page opens with its first line unfolded, and with no other", when, () => {
  for (const { code, page } of desks) {
    assert.deepEqual(
      page.questions.map(({ open }, i) => open === (i === 0)).filter((right) => !right),
      [],
      code,
    );
    assert.ok(
      page.questions.every(({ groupOpen }) => !groupOpen),
      code,
    );
  }
});

/** Whether what is usual goes by how people started out. Some worries have nothing to do with that. */
const isAlike = (id) => sources.catalogue.questions.find((question) => question.id === id).traits.length > 0;

// This is all that somebody reads who taps on nothing.
test("a folded line says how many, what, and what is usual", when, () => {
  const kinds = { usual: 0, england: 0, instead: 0 };
  for (const { code, own, usual, page } of desks)
    for (const { id, name, folded, whose, scale, drawn } of page.questions) {
      const england = said(sources.facts[`${id}-everyone`].value),
        kind = whose === "england" ? "instead" : usual.notCompared ? "england" : "usual",
        { low, high } = usual.figures[id] ?? {};
      assert.equal(
        folded,
        {
          usual: `${said(own[id]?.of100)} ${name} ${low} to ${high} ${isAlike(id) ? "would be" : "is"} usual`,
          england: `${said(own[id]?.of100)} ${name} ${england} across England`,
          instead: `${england} ${name}`,
        }[kind],
        `${code} ${id}`,
      );
      assert.equal(
        scale,
        kind === "usual" ? `--at:${drawn};--from:${low};--to:${high}` : null,
        `${code} ${id}: the picture says something else than the words`,
      );
      kinds[kind] += 1;
    }
  assert.ok(
    Object.values(kinds).every((count) => count > 0),
    JSON.stringify(kinds),
  );
});

test("a hospital reads near the top what its page is and what it is not", when, () => {
  for (const { code, own, page } of desks) {
    assert.equal(page.lead.includes(NO_VERDICT), Object.keys(own).length > 0, code); // without figures there is nothing to compare
    assert.equal(page.words.split(NO_VERDICT).length - 1, Object.keys(own).length > 0 ? 1 : 0, `${code} says it once`);
  }
});

test("the range that is usual, and what we say about it, comes from the records, counted a second time", when, () => {
  const { hospitals, questions } = sources.limits.maybe_lower_because_of_the_form;
  const seen = { figures: 0, outside: 0, far: 0, byChance: 0, theForm: 0, notLower: 0, notListed: 0 },
    sums = new Set();
  for (const { code, page } of desks) {
    const reason = sources.limits.do_not_compare[code],
      here = page.questions.filter(({ whose }) => whose === "here");
    if (reason) {
      const words = `For this hospital we can't say what would be usual. ${reason} ${RECORDS_ONLY}`;
      assert.deepEqual(
        page.reason.filter((one) => one.includes("say what would be usual")),
        here.length ? [words] : [],
        code,
      );
    }
    const explained = here.filter(({ notes }) => notes[0].includes(WHAT_IS_USUAL)),
      first = here.filter(({ list }, i) => list.endsWith("-title") && here.findIndex((one) => one.list === list) === i);
    assert.deepEqual(
      explained.map(({ id }) => id),
      reason ? [] : first.map(({ id }) => id),
      `${code}: what is usual is explained with the first figure for each joint`,
    );
    for (const { id, beside: words, notes, drawn } of here) {
      const england = said(sources.facts[`${id}-everyone`].value),
        where = `${code} ${id}`;
      if (reason) {
        assert.equal(words, `${england} of 100 across England`, where);
        assert.doesNotMatch(notes.join(" "), /usual (for|across)|be usual|chance/, where);
        assert.ok(
          notes.length === 1 ||
            notes[1].toLowerCase().startsWith(`across england it was ${england} of 100.`.toLowerCase()),
          `${where}: the note is not about people here`,
        );
        continue;
      }
      const beside = besideChance(again.get(code).answers[id]),
        { usual, low, high } = beside;
      const alike = isAlike(id);
      assert.equal(
        words,
        `${low} to ${high} ${alike ? "would be usual for people who were much the same before the operation" : "is usual across England"}`,
        where,
      );
      if (!alike) assert.equal(said(usual), england, `${where}: two figures for England`);
      const middle = alike ? `${said(usual)} would be usual` : `${said(usual)} is usual across England`;
      const listed = hospitals.includes(code) && questions.includes(id),
        lower = drawn < low,
        theForm = listed && lower;
      const expected = {
        inside: `${said(drawn)} is nothing unusual. Chance alone makes hospitals with this many answers differ by that much. Across England it was ${england} of 100.`,
        outside: `${said(drawn)} is outside what chance usually does: ${middle}, and chance alone puts most hospitals with this many answers between ${low} and ${high}. More of the ${desks.length} hospitals lie outside than chance explains. ${theForm ? THE_FORM : "These figures can't say why."}`,
        far: `Chance alone hardly explains the difference: ${middle}, and chance puts most hospitals with this many answers between ${low} and ${high}. ${theForm ? THE_FORM : "These figures can't say what does."}`,
      }[beside.where];
      assert.ok(notes[1].toLowerCase().startsWith(expected.toLowerCase()), `${where}: ${notes[1]}\n${expected}`);
      assert.equal(
        notes.join(" ").includes("collected in another way"),
        theForm,
        `${where}: only a low figure may come from the form`,
      );
      seen.figures += 1;
      seen.outside += beside.where !== "inside";
      seen.far += beside.where === "far";
      seen.byChance += beside.byChance.outside;
      seen.theForm += theForm;
      seen.notLower += listed && !lower;
      seen.notListed += lower && questions.includes(id) && !listed;
    }
    const compared = here.length > 0 && !reason,
      sum = page.more.find((limit) => /figures we compare/.test(limit));
    assert.equal(Boolean(sum), compared, `${code}: only a hospital that is compared reads how often chance does it`);
    assert.equal(
      page.more.some(
        (limit) =>
          limit.startsWith("The range is where chance alone puts 95 of 100 hospitals") && limit.includes("so far out"),
      ),
      compared,
      code,
    );
    if (sum) sums.add(sum);
  }
  // Every page says the same about all pages together, and that is what they show.
  assert.deepEqual(
    [...sums],
    [
      `Of the ${grouped(seen.figures)} figures we compare on all our hospital websites, ${grouped(seen.outside)} lie outside the range. Chance alone would put about ${grouped(Math.round(seen.byChance))} there. So some differences are real, and these figures can't say what they come from.`,
    ],
  );
  assert.ok(seen.figures > 8000 && seen.far > 0 && seen.far < seen.outside, JSON.stringify(seen));
  assert.ok(seen.theForm > 0 && seen.notLower > 0 && seen.notListed > 0, JSON.stringify(seen));
});

test(
  "usual.json, which the main page reads, says the same as the page of every hospital, and the list of desks pins it",
  when,
  async () => {
    const byId = new Map(sources.catalogue.questions.map((question) => [question.id, question]));
    const lists = await Promise.all(sources.regions.map((region) => readBuilt(folderOf(region), "region.json"))),
      listed = new Map(lists.flatMap((list) => list.desks.map((desk) => [desk.code, desk])));
    for (const { code, region, epoch, usual, page } of desks) {
      assert.deepEqual(
        listed.get(code).extra,
        { "usual.json": sha256(await readPage(folderOf(region), code.toLowerCase(), "usual.json")) },
        code,
      );
      const here = page.questions.filter(({ whose }) => whose === "here"),
        reason = sources.limits.do_not_compare[code];
      assert.deepEqual([usual.format, usual.epoch], ["hundred-usual/1", epoch], code);
      assert.equal(
        usual.notCompared,
        reason && `For this hospital we can't say what would be usual. ${reason} ${RECORDS_ONLY}`,
        code,
      );
      if (reason) assert.ok(page.reason.includes(usual.notCompared), code);
      assert.deepEqual(Object.keys(usual.figures).toSorted(), reason ? [] : here.map(({ id }) => id).toSorted(), code);
      for (const { id, beside, notes, drawn } of reason ? [] : here) {
        const { range, label, sentence } = sayChance(byId.get(id), drawn, usual.figures[id], desks.length);
        assert.equal(beside, `${range} ${label}`, `${code} ${id}`);
        assert.ok(notes[1].startsWith(sentence), `${code} ${id}: ${notes[1]}\n${sentence}`);
      }
    }
  },
);

test("a desk leads to all that anyone can read in its folder, and to nothing that it doesn't have", when, () => {
  const kinds = new Set();
  for (const { code, own, usual, page } of desks) {
    const has = (figures) => Object.keys(figures).length > 0,
      there = [has(own) && "own.json", "desk.json", has(usual.figures) && "usual.json"].filter(Boolean);
    assert.deepEqual(page.open, there, code);
    kinds.add(there.length);
  }
  assert.deepEqual(
    [...kinds].toSorted(),
    [1, 2, 3],
    "some desks have no figures, and of some we can't say what is usual",
  );
});

// "30 of 100 could kneel down" sounds as if the other 70 could not.
test("beside a figure stand those who came close to it, where the catalogue knows of some", when, () => {
  const close = new Map(
    sources.catalogue.questions
      .filter(({ others }) => others[0].text.startsWith("{n} more "))
      .map(({ id, others }) => [id, others[0].text.slice("{n} more ".length)]),
  );
  assert.equal(close.get("knee-kneel"), "could, but with more difficulty.");
  for (const { code, page } of desks)
    for (const {
      id,
      notes: [first],
    } of page.questions.filter(({ whose }) => whose === "here")) {
      assert.equal(/It leaves out those who (.+?\.)/.exec(first)?.[1], close.get(id), `${code} ${id}: ${first}`);
    }
});

test("where only England's figures stand, they say what became of all hundred", when, () => {
  const { catalogue, facts } = sources,
    small = desks.filter(({ page }) => page.questions.every(({ whose }) => whose === "england"));
  assert.ok(small.length > 0);
  for (const { code, page } of desks)
    for (const { id, notes, drawn } of page.questions.filter(({ whose }) => whose === "england")) {
      const { others, kind, note } = catalogue.questions.find((question) => question.id === id),
        counts = kind === "worry" ? [100 - drawn] : ["next", "last"].map((which) => facts[`${id}-${which}`].value);
      assert.equal(
        counts.reduce((sum, count) => sum + count, drawn),
        100,
        id,
      );
      assert.equal(others.length, counts.length, id);
      assert.equal(
        notes[0].toLowerCase(),
        others
          .map(({ text }, i) => text.replace("{n}", counts[i] || "fewer than 1 of 100"))
          .join(" ")
          .toLowerCase(),
        `${code} ${id}`,
      );
      assert.match(notes[0], /^[\dF].*\.$/, `${code} ${id}: ${notes[0]}`);
      assert.deepEqual(notes.slice(1), note ? [note] : [], `${code} ${id}`);
    }
  const {
    notes: [washing],
  } = small[0].page.questions.find(({ id }) => id.endsWith("-wash"));
  assert.match(washing, /^\d+ more could, but with more trouble\. Fewer than 1 of 100 could not\.$/);
});

// Somebody who asks what can go wrong is led there. So all six stand together, and the words above say what they are.
test("the problems people reported are a list of their own on the page of every hospital", when, () => {
  for (const { code, own, page } of desks) {
    assert.deepEqual(page.worries.map(({ id }) => id).toSorted(), ["hip-worries", "knee-worries"], code);
    for (const { id, title, about } of page.worries) {
      const joint = id.split("-")[0],
        all = page.questions.filter(({ list }) => list === id),
        here = all.some((question) => own[question.id]);
      const reported = `about six months after a new ${joint}. One person can be in more than one line. Those who died or did not answer are in none. Ask your surgeon for your own risk.`;
      assert.equal(all.length, 6, `${code} ${id}`);
      assert.deepEqual(
        [title, about],
        here
          ? ["Problems people reported", `Of 100 people operated on here, ${reported}`]
          : ["Problems people reported, across England", `Of 100 people, ${reported}`],
        code,
      );
    }
  }
});

test("a hospital reads how many people NHS England had to blank out, and sees them", when, () => {
  for (const {
    code,
    own,
    page: {
      ownDesk: { words, drawn, early },
    },
  } of desks) {
    const { people, blanked } = again.get(code),
      all = blanked === people;
    assert.ok(
      words.some((one) =>
        one.startsWith(
          `NHS England's files leave out the age and sex of ${all ? "all" : `${grouped(blanked)} of the`} ${grouped(people)} people from this hospital, so that nobody is recognised. `,
        ),
      ),
      `${code}: ${words.join(" ")}`,
    );
    assert.equal(
      words[0],
      `${people > 100 ? "A hundred" : `The ${people}`} people from this hospital as the public file shows them, blank where age and sex are left out.`,
      code,
    );
    const count = Math.min(people, 100),
      blank = Number(drawn.blank);
    assert.deepEqual([drawn.of, drawn.count], [String(count), String(count)], code);
    assert.ok(
      blank > 0 &&
        (all ? blank === count : blank < count && (Math.abs(blank - (count * blanked) / people) <= 0.5 || blank === 1)),
      `${code}: ${blank} of ${count} blank, ${blanked} of ${people} in the files`,
    );
    assert.equal(early, Object.keys(own).length === 0, `${code}: only a page without figures begins with it`);
  }
});

test("while our source code has no address, no page says that one can tell us there", when, () => {
  for (const { code, page } of desks) assert.doesNotMatch(page.everyWord, /something wrong here|Tell us/, code);
});

test("no desk promises an AI on our main page when these sites are built without our relay", when, async () => {
  for (const region of sources.regions)
    assert.match(
      await readPage(folderOf(region), "bridge", "sites.js"),
      /^export const HAS_FREE_AI = false;$/m,
      region,
    );
});

test("no desk passes a verdict", when, () => {
  for (const { code, page } of desks)
    assert.doesNotMatch(page.words.replace(NO_VERDICT, "").replace(" people. No ranking.", ""), VERDICT, code);
});

test("a region lists its desks by name, and never by a figure", when, () => {
  const byName = (name) => name.replace(/^The /, "");
  regions.forEach((page, i) => {
    const here = sources.desks.filter(({ region }) => region === sources.regions[i]);
    assert.ok(page.h1.startsWith(`${here.length} hospitals in `), page.h1);
    assert.match(page.notice, /The hospitals do not run them and have not checked them\.$/);
    const inShort = `${page.h1}: we made a small website for each, with the answers of people who got a new hip or knee there. The hospitals do not run these websites.`;
    assert.deepEqual(page.described, [inShort, inShort]);
    assert.deepEqual(page.links.toSorted(), here.map(({ code }) => `${code.toLowerCase()}/`).toSorted());
    assert.deepEqual(
      page.names,
      page.names.toSorted((a, b) => byName(a).localeCompare(byName(b), "en")),
    );
    for (const item of page.items) assert.doesNotMatch(item, /of 100/, item);
    assert.doesNotMatch(
      page.words.replace("We don't rank hospitals. In a list from best to worst,", ""),
      VERDICT,
      page.h1,
    );
  });
});

test("a region says what happens when one of its desks is missing", when, () => {
  regions.forEach((page, i) => {
    const count = sources.desks.filter(({ region }) => region === sources.regions[i]).length,
      region = page.h1.replace(/^\d+ hospitals in /, "");
    assert.ok(
      page.without.includes(
        `The noise only goes away when all ${count} desks are in. With one missing, nobody can read the sum of ${region} from the others.`,
      ),
      page.without,
    );
    assert.ok(
      page.without.includes(`It is counted from the other eight regions, and it says that ${region} is left out.`),
      page.without,
    );
    const [sum, noise] = page.cloths;
    assert.ok(
      page.cloths.length === 2 && sum === 1 && noise > 5,
      `${region}: ${sum} colour in the sum, ${noise} with one desk missing`,
    );
  });
});

test("the hidden tables of a region add up to what its hospitals say one by one", when, () => {
  regions.forEach((page, i) => {
    const own = desks
      .filter(({ region }) => region === sources.regions[i])
      .map((desk) => desk.own["knee-kneel"])
      .filter(Boolean);
    const people = own.reduce((sum, one) => sum + one.people, 0),
      average = own.reduce((sum, one) => sum + one.of100 * one.people, 0) / people;
    const [, summed] = page.figures[0].match(/^(\d+) of 100 in /);
    // The hospitals' own figures are rounded, and those under 30 people are not among them.
    assert.ok(Math.abs(summed - average) <= 1.5, `${page.h1}: ${summed} summed, ${average.toFixed(1)} on average`);
    const [, close, last] =
      /with little or no difficulty\. (\d+) more could, but with more difficulty\. (\d+) could not\. Add them up yourself/.exec(
        page.words,
      );
    assert.equal(Number(summed) + Number(close) + Number(last), 100, page.h1);
  });
});
