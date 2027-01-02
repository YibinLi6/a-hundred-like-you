// Building everything from folders that are complete, missing or broken. A broken one must not take
// the others with it, and has to be named.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";
import { buildDesks } from "../../tools/build-desks.mjs";
import { build, buildExamples } from "../../tools/build.mjs";
import { epochFile } from "../../tools/epoch.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { originsOf, sitesOf } from "../../tools/origins.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const skip = NEEDS_DATA;
let home;
let result;

// The parts of shared/ need each other. So the main site here takes from it what the real one takes, and leaves
// out what the real one leaves out. The others take only the catalogue, which needs nothing, and have a page
// of their own for an address that is not there, because ours needs more.
const NOT_HERE = "<!doctype html><title>There is no such page</title>";
const SITES = {
  "main/site.json": readFileSync(inRoot("sites", "main", "site.json"), "utf8"),
  "main/index.html": "<!doctype html><title>Main</title>",
  "main/build.mjs": `import { writeFile } from "node:fs/promises";
    import { dropBuildFiles } from ${JSON.stringify(pathToFileURL(inRoot("shared", "agents", "build", "publish.mjs")))};
    export default async ({ env, origins, root, out, catalogue, desks }) => {
      await dropBuildFiles(out);
      await writeFile(out + "/given.json", JSON.stringify({ env, evidence: origins.evidence, root, questions: catalogue.questions.length, desks: desks.length }));
    }`,
  "main/check/index.html":
    '<!doctype html><title>Check</title><meta property="og:url" content="./"><meta property="og:image" content="card.png">',
  "main/check/build.mjs": "export const numbers = [1, 2, 3];",
  "evidence/site.json": '{ "name": "evidence", "origin": "evidence", "shared": ["catalogue"] }',
  "evidence/cards.json": '{ "cards": [] }',
  "evidence/studies.json": "{}",
  "evidence/index.html": "<!doctype html><title>Evidence</title>",
  "evidence/404.html": NOT_HERE,
  "recovery/site.json": '{ "name": "recovery", "origin": "recovery", "shared": ["catalogue"] }',
  "recovery/404.html": NOT_HERE,
  "recovery/build.mjs": 'export default () => { throw new Error("card R07 has no source"); }',
  "desk/site.json": '{ "name": "desk", "origin": "desks", "shared": ["catalogue"] }',
  "desk/404.html": NOT_HERE,
  "desk/build.mjs": `import { mkdir, writeFile } from "node:fs/promises";
    export default async ({ out, region }) => { await writeFile(out + "/index.html", region.name); for (const { folder, name, url } of region.desks) { await mkdir(out + "/" + folder, { recursive: true }); await writeFile(out + "/" + folder + "/index.html", name + " " + url); } };`,
};

const inOut = (...parts) => path.join(home, "out", ...parts);
const read = (...parts) => readFileSync(inOut(...parts), "utf8");
const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
/** Without the addresses of the hospitals, because 256 folders more take their time. One test is about them. */
const { hospital, ...ORIGINS } = originsOf("prod");
const run = (options) =>
  build({ env: "prod", origins: ORIGINS, out: path.join(home, "out"), sites: path.join(home, "sites"), ...options });

before(async () => {
  if (skip) return;
  home = mkdtempSync(path.join(tmpdir(), "build-"));
  for (const [file, content] of Object.entries(SITES)) {
    mkdirSync(path.dirname(path.join(home, "sites", file)), { recursive: true });
    writeFileSync(path.join(home, "sites", file), content);
  }
  result = await run();
});
after(() => home && rmSync(home, { recursive: true }));

test("a site whose own build fails is named, and all others are built", { skip }, () => {
  assert.deepEqual(result.problems, ["recovery: card R07 has no source"]);
  assert.equal(result.built.length, 11);
  assert.equal(existsSync(inOut("recovery")), false);
});

test("a site gets its files, the shared parts and the headers, but not its build scripts", { skip }, () => {
  for (const file of [
    "index.html",
    "check/index.html",
    "catalogue/catalogue.json",
    "count/count.js",
    "kit/lib/hide.js",
    "runtime/engine.js",
    "epoch.json",
    "desks.json",
    "_headers",
    "404.html",
  ]) {
    assert.ok(existsSync(inOut("main", file)), file);
  }
  for (const file of ["build.mjs", "check/build.mjs", "site.json"])
    assert.equal(existsSync(inOut("main", file)), false, file);
  assert.equal(existsSync(inOut("evidence", "runtime")), false, "only sites that ask for the runtime get it");
});

test("a site's build is told what the contract promises", { skip }, async () => {
  const given = JSON.parse(read("main", "given.json"));
  const { length } = await readJson(inRoot("data", "desks.json"));
  assert.deepEqual(
    { ...given, root: undefined },
    { env: "prod", evidence: originsOf("prod").evidence, root: undefined, questions: 40, desks: length },
  );
  assert.match(
    read("desks-west-midlands", "rrj", "index.html"),
    /Royal Orthopaedic Hospital.* https:\/\/desks-west-midlands\.[a-z-]+\.workers\.dev\/rrj\/$/,
  );
  assert.ok(
    existsSync(inOut("desks-west-midlands", "rrj", "tables", "knee-kneel.bin")),
    "the desk's tables are there as well",
  );
});

test("with addresses of their own the hospitals' websites stand at their roots, and once more at the address of the region", async (t) => {
  if (skip) return t.skip(skip);
  const out = path.join(home, "own");
  const { problems, built } = await run({ origins: { ...ORIGINS, hospital }, out });
  assert.deepEqual(problems, ["recovery: card R07 has no source"]);
  assert.match(built.at(-1), /^256 hospitals /);
  const at = (...parts) => readFileSync(path.join(out, ...parts), "utf8");
  assert.match(
    at("desk-rrj", "index.html"),
    /Royal Orthopaedic Hospital.* https:\/\/desk-rrj\.[a-z-]+\.workers\.dev\/$/,
  );
  assert.equal(at("desks-west-midlands", "rrj", "index.html"), at("desk-rrj", "index.html"));
  for (const file of ["_headers", "404.html"]) assert.equal(at("desk-rrj", file), at("desks-west-midlands", file));
  assert.equal(existsSync(path.join(out, "desk-rrj", "catalogue")), false, "the shared code isn't copied");

  // In the region's order, the hospitals' own tables are its file, and epoch.json has the hash of that.
  const { regions } = JSON.parse(at("main", "epoch.json"));
  for (const { websites, bundles } of regions) {
    assert.equal(websites.at, hospital);
    for (const [question, pinned] of Object.entries(bundles)) {
      const all = createHash("sha256");
      for (const code of websites.codes)
        all.update(readFileSync(path.join(out, `desk-${code.toLowerCase()}`, "tables", `${question}.bin`)));
      assert.equal(all.digest("hex"), pinned);
    }
  }
  assert.equal(regions.flatMap(({ websites }) => websites.codes).length, 256);
  assert.equal(
    "websites" in JSON.parse(read("main", "epoch.json")).regions[0],
    false,
    "on this computer all is as before",
  );
});

test("a page names its picture for a chat by its whole address", { skip }, () => {
  const { main } = originsOf("prod");
  assert.equal(
    read("main", "check", "index.html"),
    `<!doctype html><title>Check</title><meta property="og:url" content="${main}/check/"><link rel="canonical" href="${main}/check/"><meta property="og:image" content="${main}/check/card.png">`,
  );
});

test("every website has an icon, and tells search engines the pages they may list", { skip }, () => {
  const { main, evidence, desks } = originsOf("prod");
  for (const [folder, origin] of [
    ["main", main],
    ["evidence", evidence],
    ["desks-london", desks.london],
  ]) {
    assert.equal(read(folder, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
    assert.equal(
      readFileSync(inOut(folder, "favicon.ico")).readUInt32BE(),
      0x100,
      "a file of the kind that this name promises",
    );
  }
  const listed = (folder) => [...read(folder, "sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(([, page]) => page);
  assert.deepEqual(
    [listed("main"), listed("evidence")],
    [[`${main}/check/`], []],
    "only pages that name an address as their own",
  );
});

test("epoch.json names the files of the other sites by their hashes", { skip }, () => {
  const { regions, cards, studies, desks, ages } = JSON.parse(read("main", "epoch.json"));
  assert.deepEqual(
    [desks, ages],
    ["desks.json", "ages.json"].map((file) => sha256(inOut("main", file))),
  );
  for (const { id, origin, sha256: hash, bundles } of regions) {
    assert.equal(origin, originsOf("prod").desks[id]);
    assert.equal(hash, sha256(inOut(`desks-${id}`, "region.json")));
    assert.equal(bundles["hip-socks"], sha256(inOut(`desks-${id}`, "bundles", "hip-socks.bin")));
  }
  for (const [file, pins] of [
    ["cards.json", cards],
    ["studies.json", studies],
  ]) {
    assert.deepEqual(
      pins,
      { evidence: { url: `${originsOf("prod").evidence}/${file}`, sha256: sha256(inOut("evidence", file)) } },
      file,
    );
  }
});

test(
  "the main site has the signs that need a call in a file of its own, from the recovery desk's cards",
  { skip },
  async () => {
    const cards = path.join(home, "sites", "recovery", "cards.json"),
      signs = () => JSON.parse(read("main", "signs.json"));
    const urgent = {
      ref: "H01",
      joints: ["knee"],
      title: "Signs",
      signs: [{ call: "Call 999", if: ["it hurts"], why: "It can't wait." }],
      limits: "Not all.",
      source: "NHS",
      year: 2026,
      url: "https://nhs.example/",
    };
    assert.deepEqual(signs(), []);
    writeFileSync(
      cards,
      JSON.stringify([
        { ref: "H05", when: "later" },
        { ...urgent, when: "urgent", says: "Call.", topics: ["clot"] },
      ]),
    );
    await run();
    assert.deepEqual(signs(), [urgent], "only what the page shows");
    rmSync(cards);
    await run();
    assert.deepEqual(signs(), []);
  },
);

test("in other languages it has the same signs, and the questions of all cards", { skip }, async () => {
  const at = (desk, name) => path.join(home, "sites", desk, name),
    put = (desk, name, content) => writeFileSync(at(desk, name), JSON.stringify(content));
  put("recovery", "cards.json", [
    { ref: "H05", when: "later", title: "Stairs", ask: "How do I climb?" },
    {
      ref: "H01",
      when: "urgent",
      title: "Signs",
      signs: [{ call: "Call 999", if: ["it hurts"], why: "It can't wait." }],
      limits: "Not all.",
    },
  ]);
  put("recovery", "cards.es.json", {
    Stairs: "Escaleras",
    "How do I climb?": "¿Cómo subo?",
    Signs: "Señales",
    "Call 999": "Llame al 999",
    "it hurts": "le duele",
    "It can't wait.": "No puede esperar.",
    "Not all.": "No todo.",
  });
  put("evidence", "cards.json", [
    { ref: "E05", title: "Walk a little", ask: "How far?" },
    { ref: "E06", title: "Rest", ask: "How long?" },
  ]);
  put("evidence", "cards.es.json", { "Walk a little": "Camine un poco", "How far?": "¿Hasta dónde?" });
  await run();
  assert.deepEqual(
    JSON.parse(read("main", "signs.es.json")),
    {
      "How far?": "¿Hasta dónde?",
      Signs: "Señales",
      "Not all.": "No todo.",
      "Call 999": "Llame al 999",
      "it hurts": "le duele",
      "It can't wait.": "No puede esperar.",
      "How do I climb?": "¿Cómo subo?",
    },
    "what has no line yet stays in English",
  );
  for (const [desk, name] of [
    ["recovery", "cards.json"],
    ["recovery", "cards.es.json"],
    ["evidence", "cards.es.json"],
  ])
    rmSync(at(desk, name));
  writeFileSync(at("evidence", "cards.json"), SITES["evidence/cards.json"]);
  await run();
  assert.equal(existsSync(inOut("main", "signs.es.json")), false);
});

test(
  "epoch.json has what the cards of a desk say in another language, and tells whether that is all of them",
  { skip },
  async () => {
    const at = (name) => path.join(home, "sites", "evidence", name),
      put = (name, content) => writeFileSync(at(name), JSON.stringify(content));
    const pins = () => JSON.parse(read("main", "epoch.json"))["cards.es"];
    assert.equal(pins(), undefined);
    put("cards.json", [{ ref: "E05", title: "Walk a little", says: "Walk every day.", strength: "one trial" }]);
    put("cards.es.json", { "Walk a little": "Camine un poco" });
    await run();
    assert.deepEqual(pins(), {
      evidence: {
        url: `${originsOf("prod").evidence}/cards.es.json`,
        sha256: sha256(inOut("evidence", "cards.es.json")),
        whole: false,
      },
    });
    put("cards.es.json", {
      "Walk a little": "Camine un poco",
      "Walk every day.": "Camine cada día.",
      "one trial": "un ensayo",
    });
    await run();
    assert.equal(pins().evidence.whole, true);
    writeFileSync(at("cards.json"), SITES["evidence/cards.json"]);
    rmSync(at("cards.es.json"));
    await run();
    assert.equal(pins(), undefined);
  },
);

test("epoch.json says where our code is, once it is public", { skip }, async () => {
  const { source = null } = originsOf("prod");
  assert.equal(JSON.parse(read("main", "epoch.json")).source, source);
  if (source) assert.match(source, /^https:\/\/\S+[^/]$/, "the page adds what comes after it, with a slash in front");
  const given = {
    data: await buildDesks(),
    out: path.join(home, "out"),
    catalogue: await readJson(inRoot("shared", "catalogue", "catalogue.json")),
    ages: "{}",
  };
  const file = await epochFile({
    ...given,
    origins: { ...originsOf("prod"), source: "https://code.example/a-hundred" },
  });
  assert.equal(JSON.parse(file).source, "https://code.example/a-hundred");
});

test("a second build changes only what changed, and removes what is gone", { skip }, async () => {
  const count = ({ built }) => built.reduce((sum, line) => sum + Number(line.match(/(\d+) of them/)[1]), 0);
  const again = await run();
  assert.equal(count(again), 0, again.built.join("\n"));
  writeFileSync(path.join(home, "sites", "evidence", "new.html"), "new");
  assert.equal(count(await run()), 1);
  rmSync(path.join(home, "sites", "evidence", "new.html"));
  await run();
  assert.equal(existsSync(inOut("evidence", "new.html")), false);
});

test("a strict build follows every link, once all sites are there", { skip }, async () => {
  assert.deepEqual((await run({ strict: true })).problems, ["recovery: card R07 has no source"]);
  rmSync(path.join(home, "sites", "recovery", "build.mjs"));
  writeFileSync(path.join(home, "sites", "main", "check", "card.png"), "a picture");
  writeFileSync(
    path.join(home, "sites", "recovery", "index.html"),
    `<a href="cards.json">Cards</a> <a href="${originsOf("prod").evidence}/cards.json">Others</a>`,
  );
  assert.deepEqual((await run()).problems, []);
  assert.deepEqual((await run({ strict: true })).problems, [
    "recovery/index.html asks for cards.json, which is not there",
  ]);
  writeFileSync(path.join(home, "sites", "recovery", "cards.json"), "[]");
  assert.deepEqual((await run({ strict: true })).problems, []);
  rmSync(path.join(home, "sites", "main", "check", "card.png"));
  assert.deepEqual((await run({ strict: true })).problems, [
    `main/check/index.html asks for ${originsOf("prod").main}/check/card.png, which is not there`,
  ]);
});

test("an example with a web address of its own is built beside our websites, not among them", async () => {
  const folder = mkdtempSync(path.join(tmpdir(), "examples-")),
    out = path.join(folder, "out");
  const files = ({ built, problems }) => [built.map((line) => line.replace(/ +\d+ files, /, ": ")), problems];
  try {
    mkdirSync(path.join(out, "main"), { recursive: true });
    writeFileSync(path.join(out, "main", "index.html"), "ours");
    const {
      built: [first],
      problems,
    } = await buildExamples({ env: "prod", out, strict: true });
    assert.deepEqual(problems, []);
    assert.match(first, /^garden-club +(\d+) files, \1 of them new or changed$/);
    const again = ["garden-club: 0 of them new or changed", "veins: 0 of them new or changed"];
    assert.deepEqual(files(await buildExamples({ env: "prod", out, strict: true })), [again, []]);
    assert.deepEqual(
      [readdirSync(folder), readdirSync(out), readdirSync(path.join(out, "main"))],
      [["out"], ["garden-club", "main", "veins"], ["index.html"]],
    );

    const origins = {
      ...originsOf("prod"),
      examples: { "rose-club": "https://rose-club.example", ...originsOf("prod").examples },
    };
    const [built, wrong] = files(await buildExamples({ origins, out }));
    assert.deepEqual(wrong, [
      'rose-club: There is no example called "rose-club". There are: garden-club, walking-group, guarded-shop.',
    ]);
    assert.deepEqual(built, again, "one that fails doesn't stop the next");
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test("every region has a web address of its own, and so have the garden club and the veins", () => {
  for (const env of ["local", "prod"]) {
    const { examples } = originsOf(env),
      sites = sitesOf(originsOf(env));
    assert.deepEqual(Object.keys(examples), ["garden-club", "veins"]);
    for (const origin of Object.values(examples)) assert.ok(!Object.values(sites).includes(origin));
    assert.deepEqual(Object.keys(sites), ["main", "evidence", "recovery", ...REGIONS.map(({ id }) => `desks-${id}`)]);
    assert.equal(new Set(Object.values(sites)).size, 12);
    for (const origin of Object.values(sites)) assert.equal(new URL(origin).origin, origin);
  }
  assert.throws(() => originsOf("staging"), /no set of addresses called "staging"/);
});
