// docs/ASK-US.md is there to be copied from. So what stands there must be what the example sites
// use, what our code answers, and what the live test measured.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { build } from "../../examples/build.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { hospitalsOf, originsOf, sitesOf } from "../../tools/origins.mjs";
import { load } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, openMain } from "./helpers/main.mjs";
import {
  allLabels,
  asking,
  blocksIn,
  clubsLine,
  clubsTools,
  labels,
  noReply,
  note,
  others,
  page,
  peers,
  steps,
} from "./helpers/page.mjs";
import { RECORD } from "./helpers/record.mjs";
import { COPY } from "./judge.mjs";

const read = async (...file) => (await readFile(inRoot(...file), "utf8")).replaceAll("\r\n", "\n");
/** The paragraphs of the quotes: what a visitor writes, then what comes back. */
const quotes = [...page.matchAll(/^> (.+)$/gm)].map(([, line]) => line);
let bridge;
/** What our bridge answers a request. */
const ask = async (request) => (await bridge.ask(request)).reply;

before(async () => {
  if (!NEEDS_DATA) bridge = await openMain({ site: `${originsOf("prod").main}/` });
});
after(() => bridge?.close());

/** The two files of an example that the three steps change. */
async function example(name) {
  const site = ["examples", name, "site"];
  return {
    manifest: await read(...site, "agent-manifest.json"),
    hocon: await read(...site, `${name.replace("-", "_")}.hocon`),
  };
}

test("every block of the three steps stands in both example sites, letter for letter", async () => {
  assert.deepEqual(
    blocksIn(steps).map(({ kind }) => kind),
    ["text", "json", "hocon", "hocon", "text", "sh", "hocon", "text"],
  );
  const [names, ...lines] = blocksIn(others).map(({ kind }) => kind);
  assert.ok(
    names === "hocon" && lines.length > 0 && lines.every((kind) => kind === "text"),
    "our other desks have names, and then only lines for the assistant",
  );
  for (const name of ["garden-club", "walking-group"]) {
    const { manifest, hocon } = await example(name);
    assert.ok(manifest.includes(peers), `${name}:\n${peers}`);
    for (const text of [labels, note, `${asking}\n${noReply}`]) assert.ok(hocon.includes(text), `${name}:\n${text}`);
  }
  const { hocon } = await example("garden-club");
  assert.ok(hocon.includes(clubsTools), clubsTools);
  assert.ok(
    hocon.includes(`${noReply}\n${clubsLine}\n{partner_rules}\n`),
    "their own line below ours, and then the toolkit's rules",
  );
});

test("the rules that the page tells people to copy back are in the toolkit, and in both examples", async () => {
  const template = await read("vendor", "skills", "agentify-website", "templates", "network.hocon");
  const [, rules] = /^ +"partner_rules": """\n([\s\S]+?)\n"""/m.exec(template);
  const afterTheLines = /^How to work:\n(?:(?:- |\{ask_a_hundred\}).*\n)+\{partner_rules\}\n/m;
  assert.match(template, afterTheLines);
  assert.ok(rules.includes("website_<read_action>"));
  for (const [name, action] of [
    ["garden-club", "list_beds"],
    ["walking-group", "list_walks"],
  ]) {
    const { hocon } = await example(name);
    assert.ok(hocon.includes(rules.replaceAll("<read_action>", action)), name);
    assert.match(hocon, afterTheLines, name);
  }
});

test("the garden club is as small as the page says, and the toolkit's build has nothing to say but that it has no forms", async () => {
  const site = inRoot("examples", "garden-club", "site"),
    files = await readdir(site);
  const lines = await Promise.all(
    files.map(async (file) => (await read("examples", "garden-club", "site", file)).trimEnd().split("\n").length),
  );
  assert.ok(files.length === 7 && lines.reduce((sum, some) => sum + some) <= 230, `${lines} lines in ${files}`);
  const out = await mkdtemp(path.join(tmpdir(), "garden-club-"));
  try {
    const { log } = await build({ example: "garden-club", out });
    assert.deepEqual(log.match(/^(?:WARNING|ERROR).*$/gm), [
      'WARNING: No "cruse" block. The render_cruse tool and generative UI context will be off.',
    ]);
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

test("our other desks take as many characters as the page says", async () => {
  const [, most] = /Each of them takes up to (\d+) characters/.exec(others);
  const { searchAction } = await load("shared/agents/card-desk.js"),
    { withRoom } = await load("shared/agents/card-replies.js"),
    { outcomeAction } = await load("sites/desk/js/outcome.js");
  const longest = ({ inputSchema }) => inputSchema.properties.about.maxLength;
  assert.equal(longest(withRoom(searchAction({ share: true }))), Number(most));
  assert.equal(longest(outcomeAction({ share: true })), Number(most));
});

test("what the page says of a question from our recovery desk is what that desk asks, and what it takes for an answer", async () => {
  const { cardFor, QUESTIONS } = await load("shared/agents/asks-back.js");
  const [, question, answer] = /such as "([^"]+\?)" It asks only when[^"]+"([^"]+\.)" This line/.exec(
    others.replace(/\s+/g, " "),
  );
  assert.equal(question, QUESTIONS.stairs.asks);
  assert.equal(cardFor(answer), QUESTIONS.stairs.yes.card);
  assert.ok(blocksIn(others).at(-1).text.endsWith(`"${answer}"`));
});

test("every file that the page names is there", () => {
  const files = [...page.matchAll(/\]\((?!https:)([^)#]+)/g)].map(([, file]) => file);
  assert.ok(files.length > 5);
  for (const file of files) assert.ok(existsSync(path.join(inRoot("docs"), file)), file);
});

test("the answer on the page is the one our code gives", { skip: NEEDS_DATA }, async () => {
  const [request, ...reply] = quotes;
  assert.equal(reply.join("\n\n"), await ask(request));
  const [, short] = page.match(/it sends\s+`([^`]+)`/);
  assert.equal(await ask(short), await ask(request), "the short form gets the same answer");
  assert.ok(page.replace(/\s+/g, " ").includes(`So the note begins with what it is for: "${COPY}"`));
  assert.match(
    await ask("How many women like my mother can kneel after a new knee?"),
    /With a disability as well, 12 of 100\./,
    "the example in the table",
  );
});

test("what comes back is what the table says, row by row", { skip: NEEDS_DATA }, async () => {
  const table = page.slice(page.indexOf("| When the request"), page.indexOf("## What it can't do"));
  const rows = [...table.matchAll(/^\| (.+?) \| (.+) \|$/gm)].map(([, when]) => when).slice(2);
  const figures = (reply) => reply.match(/About six months after a new (?:hip|knee), \d+ of 100 /g) ?? [];
  const holds = {
    "says all five things": async () =>
      assert.match(
        await ask(page.match(/it sends\s+`([^`]+)`/)[1]),
        /12 of 100 women with a disability who could not kneel/,
      ),
    "leaves something out": async () =>
      assert.match(
        await ask("How many women can kneel after a new knee?"),
        /of 100 women could kneel[\s\S]*Not known here: /,
      ),
    "asks about several things, or for men and women side by side": async () => {
      assert.equal(
        figures(
          await ask(
            "How many people can climb the stairs, sleep without pain, do their shopping and get in and out of a car after a new hip?",
          ),
        ).length,
        4,
      );
      assert.match(
        await ask("Who kneels better after a new knee, men or women?"),
        /\d+ of 100 women could kneel [^]* \d+ of 100 men could kneel /,
      );
    },
    'names an age, such as "over 80"': async () =>
      assert.match(
        await ask("How many people over 80 can climb the stairs after a new hip?"),
        /\d+ of 100 people of all ages could climb [^]*Not part of the count: their age\./,
      ),
    'names something else that this figure doesn\'t go by, such as "a man"': async () => {
      const reply = await ask("New hip. Question: how many can put on socks? Now: not said. Person: a man.");
      assert.match(reply, /^[^.]* of 100 people, women and men together, /);
    },
    "asks something that people were not asked, such as golf": async () =>
      assert.match(
        await ask("How many people can play golf after a new hip?"),
        /that is the closest answer there is, because nobody was asked about exactly that/,
      ),
    "asks something that nobody counted, such as the risk of dying": async () =>
      assert.deepEqual(figures(await ask("What is the risk of dying after a new hip?")), []),
    "asks when somebody can drive or fly, what is safe or what helps": async () => {
      for (const request of [
        "When can she drive after a new hip?",
        "When may he fly after a new knee?",
        "Is it safe to kneel on a new knee?",
        "What helps after a new hip?",
      ]) {
        const reply = await ask(request);
        assert.match(
          reply,
          /^(?:When|Whether|What) .+ is not counted here\. The (?:recovery|evidence) desk .+: \[A Hundred Like You\]\(http:\/\/(?:recovery|evidence)\.test\//,
        );
        assert.deepEqual(figures(reply), []);
      }
    },
    "asks how soon people can do something again, such as kneel": async () =>
      assert.match(
        await ask("When can people kneel again after a new knee?"),
        /^How long that takes is not counted here\. About six months after a new knee, \d+ of 100 people could kneel/,
      ),
    "is about a child": async () =>
      assert.match(
        await ask("My daughter is 12. How many children can run after a new hip?"),
        /^Children are not counted here\. (?!.*\d of 100)/,
      ),
    'asks about one hospital, such as "at Wigan hospital"': async () => {
      for (const where of ["at Wigan hospital", "at Wigan"])
        assert.match(
          await ask(`How many people could kneel after a new knee ${where}?`),
          /^People who had a first new knee at Wrightington, (?!.*\d of 100).+: \[A Hundred Like You\]\(http:\/\/north-west\.test\/rrf\/#knee-kneel\)\.$/,
        );
    },
    "asks which hospital is best for a new knee": async () => {
      for (const joint of ["knee", "hip"])
        assert.match(
          await ask(`Which hospital is best for a new ${joint}?`),
          /^Hospitals and surgeons are not ranked here\. (?!.*\d of 100)/,
        );
    },
    'goes on from an earlier one, such as "And for women?"': async () =>
      assert.match(await ask("And for women?"), /^Every request stands alone here\. (?!.*\d of 100)/),
    "asks something else, such as the cost, or whether to have the operation": async () => {
      for (const request of ["What does a new hip cost?", "Should my mother have a new hip?"])
        assert.match(
          await ask(request),
          /^This is how it went for others overall\. No figure was found here for anything else in the request\./,
        );
    },
    "tells of a danger, such as a hot, swollen calf": async () => {
      const reply = await ask("My mother has a new hip. Her calf is hot and swollen. How many people get that?");
      assert.match(reply, /\b(?:999|111)\b/);
      assert.deepEqual(figures(reply), []);
    },
    "asks about us, such as who runs this or what we keep": async () => {
      assert.match(await ask("Who runs this?"), /The NHS does not run it/);
      assert.match(await ask("Do you keep what I send?"), /sends your question nowhere/);
    },
    "is about another operation, such as a new wrist": async () =>
      assert.match(
        await ask("How many people can write after a new wrist?"),
        /^Only first operations on a hip or a knee are counted here\./,
      ),
    "is in another language": async () => {
      for (const request of [
        "Combien de femmes peuvent s'agenouiller après une prothèse du genou ?",
        "Hoeveel vrouwen kunnen weer knielen na een nieuwe knie?",
      ])
        assert.match(
          await ask(request),
          /of 100 people, women and men of all ages, [\s\S]*only English can be read here/,
        );
    },
  };
  assert.deepEqual(rows, Object.keys(holds));
  for (const check of Object.values(holds)) await check();
});

test("a short reply is as short as the page says, and has the same figure", { skip: NEEDS_DATA }, async () => {
  const [, wish] = /has to be short, begin the request with "([^"]+)"/.exec(page.replace(/\s+/g, " "));
  const [, about] = /two or three sentences and the link, about (\d+) characters/.exec(page);
  const form = "New knee. Question: how many can kneel? Now: with great difficulty. Person: a woman. Disability: yes.";
  const reply = await ask(`${wish} ${form}`);
  assert.ok(Math.abs(reply.length - Number(about)) < 80, `${reply.length} characters`);
  const [figure] = /\d+ of 100/.exec(reply),
    [inFull] = /\d+ of 100/.exec(await ask(form));
  assert.equal(figure, inFull);
});

test("every address of ours is one that we publish", async () => {
  const origins = originsOf("prod"),
    hospitals = hospitalsOf(origins, await readJson(inRoot("data", "desks.json"))),
    ours = [
      ...Object.values({ ...sitesOf(origins), ...origins.examples }),
      origins.ask,
      ...hospitals.map(({ origin }) => origin),
    ];
  const found = page.match(/https:\/\/[a-z.-]*like-you\.workers\.dev/g);
  assert.ok(found.length > 10);
  for (const address of found) assert.ok(ours.includes(address), address);
  for (const [, address] of others.matchAll(/^\| .* \| `(\S+)` \|$/gm))
    assert.ok(allLabels.includes(`"${address}"`), `${address} has no name to copy`);
});

/** The tables stand on a page of their own. */
const measured = await read("docs", "checks", "ask-us.md");
/** A table as that page has it. */
const tableOf = (head, rows) =>
  [head, head.map(() => "---"), ...rows]
    .map((cells) => `| ${cells.join(" | ")} |`)
    .join("\n")
    .replace("|  |", "| |");
/** What a test has counted, by model. */
const recordOf = async (isThere) => Object.entries(await readJson(RECORD)).filter(([, about]) => isThere(about));

test("the first table has the results of live.mjs", async () => {
  const results = await recordOf(({ asked }) => asked);
  const counted = {
    "Questions asked": ({ asked }) => asked,
    "Sent more than it should, such as an age or an illness": ({ toldTooMuch }) => toldTooMuch,
    "The card showed the whole request": ({ onTheCard }) => onTheCard,
    "The right figure, or an answer that says what was not known": ({ right }) => right,
    "The figure for everything that we ask you to send": ({ forAllThatIsSent }) => forAllThatIsSent,
    "Figures with what became of the others": ({ withTheOthers }) => withTheOthers,
    "Our reply, word for word": ({ repeatedByThem }) => repeatedByThem,
    "Our own words in the note beside it": ({ noted }) => noted,
    "Tokens in and out for your assistant": ({ tokens }) => tokens.theirs.join(" and "),
    "Tokens in and out for ours": ({ tokens }) => tokens.ours.join(" and "),
  };
  const table = tableOf(
    ["", ...results.map(([name]) => name)],
    Object.entries(counted).map(([what, of]) => [what, ...results.map(([, about]) => of(about))]),
  );
  assert.ok(measured.includes(table), `The table should be:\n${table}`);
});

test("the second table has the results of at-once.mjs", async () => {
  const results = (await recordOf(({ atOnce }) => atOnce)).map(([name, { atOnce }]) => [
    name,
    ...["forUs", "notForUs", "fourPlaces"].map((part) => `${atOnce[part].right} of ${atOnce[part].messages}`),
  ]);
  const table = tableOf(
    ["", "For us: it asked us", "Not for us: it left us alone", "For one of four: it asked that one"],
    results,
  );
  assert.ok(measured.includes(table), `The table should be:\n${table}`);
});

test("the few figures that ASK-US.md itself gives are those of the record", async () => {
  const [[, { asked, right }]] = await recordOf(({ asked }) => asked);
  const { forUs, notForUs } = (await readJson(RECORD))["Gemma 4 26B"].atOnce;
  const says = page.replace(/\s+/g, " ");
  assert.ok(says.includes(`${right} of ${asked} questions got the right figure`));
  assert.ok(says.includes(`Gemma 4 26B asked us ${forUs.right} times of ${forUs.messages} when it should`));
  assert.ok(says.includes(`left us alone ${notForUs.right} times of ${notForUs.messages} when it should`));
});

test("plain words: no long dashes and no exclamation marks", () => {
  assert.doesNotMatch(page + measured, /[—–!]/);
});
