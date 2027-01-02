import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { makeKeys } from "../../kit/lib/keys.js";
import { answersAt, checkLive, isHidden, otherEditions } from "../../tools/check-live.mjs";
import { settingsFor, workerName } from "../../tools/cloudflare.mjs";
import { relayOptions } from "../../tools/deploy.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import handOn, { SHARED } from "../../tools/hand-on.js";
import { headersFile } from "../../tools/headers.mjs";
import { foldersOnlyHere, leftoversIn, readPrivate } from "../../tools/leftovers.mjs";
import { missingIn } from "../../tools/missing.mjs";
import { hospitalsOf, originsOf, sitesOf } from "../../tools/origins.mjs";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { serveRelay } from "../../worker/dev.mjs";
import relay from "../../worker/src/index.js";

let home;
let secret;
const at = (...parts) => path.join(home, ...parts);
const put = (file, content) => {
  mkdirSync(path.dirname(at(file)), { recursive: true });
  writeFileSync(at(file), content);
};

before(async () => {
  home = mkdtempSync(path.join(tmpdir(), "deploy-test-"));
  const { agree, sign } = await makeKeys();
  put("private/desks/A/desk.private.json", JSON.stringify({ agree, sign, noise: "n".repeat(43) }));
  put("private/desks/A/knee.csv", "a,b\n1,2\n");
  secret = { ...(await readPrivate(at("private"))), folders: ["plans/"], key: sign.private };
});
after(() => rmSync(home, { recursive: true }));

test("a clean folder passes the scan, and every kind of leftover is found", async () => {
  const scan = () => leftoversIn(at("site"), secret, ["https://a-hundred.like-you.workers.dev"]);
  put(
    "site/index.html",
    '<a href="https://a-hundred.like-you.workers.dev/check/">Ask a model at http://localhost:11434</a>',
  );
  put("site/_headers", headersFile());
  put("site/js/fill.js", 'export const fill = (text, name) => text.replace("{{name}}", name);');
  put("site/js/words.js", 'export const WHO = "patients/patient/users/user/people";');
  assert.deepEqual(await scan(), []);

  const plants = {
    "js/a.js": [
      'const site = "http://localhost:8117/rj1/";',
      /site\/js\/a\.js holds an address of the test servers on this computer: .*localhost:8117/,
    ],
    "b.json": ['{"origins":"https://REPLACE-WITH-THE-MAIN-SITE.example"}', /a gap that somebody still has to fill/],
    "rj1/index.html": ["<h1>Answers from {{ name }}</h1>", /a gap that the build did not fill: .*\{\{ name \}\}/],
    "c.md": ["see .private/desks/A", /the name of a private folder/],
    "c/a.js": ["// as in plans/today.md", /the name of a private folder: .*as in plans\/today\.md/],
    "d.txt": ["C:\\Users\\somebody\\project", /a path on somebody's computer/],
    "d.md": ["see file:///home/somebody/project", /a path on somebody's computer/],
    "e.json": [JSON.stringify({ key: secret.key }), /a desk's private key$/],
    "f.bin": ["a,b\n1,2\n", /the same as the private file desks\/A\/knee\.csv/],
    "g/desk.private.json": ["{}", /private settings, by its name/],
    "h.html": [
      '<a href="https://evidence.other-name.workers.dev/">',
      /the address evidence\.other-name\.workers\.dev, which is not in tools\/origins\.json/,
    ],
  };
  for (const [file, [content, message]] of Object.entries(plants)) {
    put(`site/${file}`, content);
    const found = await scan();
    assert.equal(found.length, 1, file);
    assert.match(found[0], message);
    rmSync(at("site", file));
  }
});

test("a folder that only this computer ignores is private down to its name", async () => {
  mkdirSync(at("project"));
  assert.ok(Array.isArray(await foldersOnlyHere(at("project"))), "nothing breaks where git knows no project");
  execFileSync("git", ["init", "--quiet"], { cwd: at("project") });
  put("project/.git/info/exclude", "# not this one/\n*.log\n/plans/\r\nletters/\n");
  assert.deepEqual(await foldersOnlyHere(at("project")), ["plans/", "letters/"]);
});

test("a site without a front page is found, and so is a file that a page or a script asks for and nobody made", async () => {
  const sites = { main: "https://main.example", desks: "https://desks.example" };
  const missing = () => missingIn(sites, at("links"));
  put(
    "links/main/index.html",
    `<link rel="stylesheet" href="/css/page.css"><script type="module" src="js/main.js?v=1&amp;w=2">const a = '<img src="none.png">';</script>
    <a href="#top">Top</a> <a href="./">Home</a> <a href="check/">Check</a> <a class="b" href="check#sum">Check</a> <a href="about">About</a>
    <a href="https://desks.example/rj1/?from=main">A desk</a> <a href="https://www.nhs.uk/none">NHS</a> <a href="mailto:a@b.example">Write</a> <img src="data:image/gif;base64,R0" alt="">
    <!-- <a href="old.html">Old</a> -->`,
  );
  for (const file of [
    "main/css/page.css",
    "main/js/main.js",
    "main/about.html",
    "desks/index.html",
    "desks/rj1/index.html",
  ])
    put(`links/${file}`, "");
  put("links/main/check/index.html", '<a href="../about.html">About</a> <img src="a%20b.png" alt="">');
  put("links/main/check/a b.png", "");
  assert.deepEqual(await missing(), []);

  put(
    "links/main/about.html",
    '<img src="none.png" alt=""><a href="https://desks.example/rj2/">A desk</a><a href="check/none.html">Check</a>',
  );
  rmSync(at("links/desks/index.html"));
  assert.deepEqual(await missing(), [
    "main/about.html asks for none.png, which is not there",
    "main/about.html asks for https://desks.example/rj2/, which is not there",
    "main/about.html asks for check/none.html, which is not there",
    "desks has no front page, index.html",
  ]);
  assert.equal(
    (await missingIn({ main: sites.main }, at("links"))).length,
    2,
    "a site that is not sent now is not looked at",
  );

  put(
    "links/main/js/main.js",
    'import { a } from "./a.js";\nexport {\n  b,\n} from "../css/page.css";\n// see import { c } from "./c.js"\nimport fs from "node:fs";\nconst open = () => import("../example/example.js"), other = (name) => import(`./${name}.js`);',
  );
  assert.deepEqual((await missingIn({ main: sites.main }, at("links"))).slice(-2), [
    "main/js/main.js asks for ./a.js, which is not there",
    "main/js/main.js asks for ../example/example.js, which is not there",
  ]);
});

test("each Worker has the name in its address", () => {
  const origins = originsOf("prod"),
    sites = { ...sitesOf(origins), ...origins.examples };
  assert.deepEqual(settingsFor("desks-london", sites["desks-london"]), {
    name: "desks-london",
    compatibility_date: "2026-12-01",
    workers_dev: true,
    preview_urls: false,
    send_metrics: false,
    assets: { directory: "desks-london", not_found_handling: "404-page" },
  });
  const names = Object.values(sites).map(workerName);
  assert.equal(new Set(names).size, 14, "our twelve, the garden club and the veins");
  for (const name of names) assert.match(name, /^[a-z0-9-]{1,63}$/);
});

test("a hospital's website is at an address made from its code, and asks the Worker of its region for what it lacks", async () => {
  const origins = originsOf("prod"),
    hospitals = hospitalsOf(origins, await readJson(inRoot("data", "desks.json"))),
    site = hospitals.find(({ folder }) => folder === "rrf");
  assert.equal(hospitals.length, 256);
  assert.equal(new Set(hospitals.map(({ origin }) => workerName(origin))).size, 256);
  for (const { origin } of hospitals) assert.match(workerName(origin), /^desk-[a-z0-9]{3,8}$/, "no hospital's name");
  assert.deepEqual(site, {
    name: "desk-rrf",
    origin: "https://desk-rrf.like-you.workers.dev",
    folder: "rrf",
    behind: "desks-north-west",
    region: origins.desks["north-west"],
  });
  const settings = settingsFor(site.name, site.origin, { region: site.region, folder: inRoot("dist", "prod") });
  assert.equal(settings.name, "desk-rrf");
  assert.equal(path.join(inRoot("dist", "prod"), settings.main), inRoot("tools", "hand-on.js"));
  assert.deepEqual(settings.services, [{ binding: "REGION", service: "desks-north-west" }]);
  assert.deepEqual(
    hospitalsOf(originsOf("local"), [{ code: "RRF", region: "north-west" }]),
    [],
    "on this computer it is a folder",
  );
});

test("the script at a hospital's address hands on the shared code, and nothing else", async () => {
  const asked = [];
  const REGION = {
    fetch: async ({ url, method }) => {
      asked.push(`${method} ${new URL(url).pathname}`);
      return new Response();
    },
  };
  const ask = (file, method = "GET") =>
    handOn.fetch(new Request(`https://desk-rrf.example${file}`, { method }), { REGION });
  for (const file of ["/ui/ui.css?a=b", "/agents/page-actions.js", "/hospitals.json", "/card.png"]) await ask(file);
  for (const file of ["/rem/", "/bundles/knee-kneel.bin", "/region.json", "/no/ui/ui.css", "/hospitals.json/"])
    await ask(file);
  await ask("/ui/ui.css", "HEAD");
  assert.deepEqual(asked, [
    "GET /ui/ui.css",
    "GET /agents/page-actions.js",
    "GET /hospitals.json",
    "GET /card.png",
    ...Array(5).fill("GET /no-such-page"),
    "HEAD /ui/ui.css",
  ]);
  const { shared, runtime } = await readJson(inRoot("sites", "desk", "site.json"));
  for (const folder of [...shared, runtime && "runtime", "kit", "bridge", "css", "js"])
    assert.match(`/${folder}/a.js`, SHARED, `${folder} is among what all desks share`);
});

test("our free AI answers three of our websites and the garden club, and no hospital's desk", async () => {
  const origins = originsOf("prod"),
    [, name, , setting] = relayOptions(origins);
  assert.equal(name, "hundred-like-you-relay");
  assert.match(setting, /^ALLOWED_ORIGINS:https:/);
  const env = {
    ALLOWED_ORIGINS: setting.slice(setting.indexOf(":") + 1),
    MARKER: "A Hundred Like You",
    MODELS: "a-model",
  };
  const answers = {};
  for (const [site, origin] of Object.entries({ ...sitesOf(origins), ...origins.examples })) {
    const { status } = await relay.fetch(new Request(`${origins.relay}/models`, { headers: { Origin: origin } }), env);
    (answers[status] ??= []).push(site);
  }
  assert.deepEqual(answers[200], ["main", "evidence", "recovery", "garden-club", "veins"]);
  assert.equal(answers[403].length, 9, "the desks of the nine regions");
});

test("a web address that our free AI doesn't know yet is found, and no model is asked for that", async () => {
  const server = await serveRelay({ port: 0, origin: "https://known.example", modelUrl: "http://127.0.0.1:1" }),
    address = `${addressOf(server)}/v1`;
  assert.equal(await answersAt(address, "https://known.example"), true);
  assert.equal(await answersAt(address, "https://garden-club.example"), false);
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  assert.equal(await answersAt(address, "https://known.example"), false, "nor does one that isn't there");
});

test("an example is sent by its name, and never together with our websites", () => {
  const says = (...options) => {
    const { status, stderr } = spawnSync(process.execPath, [inRoot("tools", "deploy.mjs"), "--dry-run", ...options], {
      encoding: "utf8",
    });
    return `${status}: ${stderr.trim()}`;
  };
  assert.equal(
    says("--example", "rose-club"),
    '1: There is no example called "rose-club" with a web address of its own. There are: garden-club, veins.',
  );
  assert.equal(
    says("--example", "garden-club", "--only", "main"),
    '1: There is no web address called "main". There are: garden-club.',
  );
  assert.match(
    says("--only", "garden-club"),
    /^1: There is no web address called "garden-club"\. There are: main, evidence, recovery, desks-/,
  );
});

test("what is online is compared with what was built", async () => {
  for (const site of ["main", "evidence"]) {
    put(`built/${site}/index.html`, `${site}: first page`);
    put(`built/${site}/epoch.json`, `{"of":"${site}"}`);
    put(`built/${site}/cards.json`, "[]");
    put(`built/${site}/js/main.js`, "export {}");
    put(`built/${site}/_headers`, headersFile());
    put(`built/${site}/404.html`, "not here");
  }
  cpSync(at("built"), at("online"), { recursive: true });
  const servers = {};
  for (const site of ["main", "evidence"]) servers[site] = await serveSite(at("online", site), 0);
  const addresses = { main: addressOf(servers.main), evidence: addressOf(servers.evidence) };
  const problems = async () => (await checkLive(addresses, at("built"))).problems;
  const unlike = () => otherEditions(addresses, at("built"));
  try {
    assert.deepEqual(await problems(), []);
    assert.deepEqual(await unlike(), []);

    put("online/main/epoch.json", '{"of":"an older build"}');
    assert.deepEqual(await problems(), [
      `main: ${addresses.main}/epoch.json is not the file we built. An older version may be online.`,
    ]);
    assert.deepEqual(await unlike(), ["main"], "with --only evidence, this would not fit");
    assert.deepEqual(
      (await checkLive(addresses, at("built"), { sample: 1, leaves: isHidden })).problems,
      [],
      "a stranger can't build this file again",
    );
    put("online/main/epoch.json", '{"of":"main"}');

    put("online/evidence/_headers", "/*\n  X-Content-Type-Options: nosniff\n");
    assert.match(
      (await problems())[0],
      /^evidence: .* comes with "content-security-policy: null" instead of "default-src 'self'/,
    );
    put("online/evidence/_headers", headersFile());

    put("online/main/js/main.js", "an older script");
    assert.deepEqual(await problems(), [], "of the files that no other website names, it looks only at some");
    assert.deepEqual((await checkLive(addresses, at("built"), { sample: 1 })).problems, [
      `main: ${addresses.main}/js/main.js is not the file we built. An older version may be online.`,
    ]);
    put("online/main/js/main.js", "export {}");

    put("online/main/404.html", "the host's own page");
    assert.deepEqual(await problems(), [
      `main: ${addresses.main}/no-such-page should answer with status 404 and our own page.`,
    ]);
    put("online/main/404.html", "not here");

    servers.evidence.closeAllConnections();
    await new Promise((resolve) => servers.evidence.close(resolve));
    delete servers.evidence;
    assert.deepEqual(await problems(), [`evidence: ${addresses.evidence}/cards.json does not answer.`]);
  } finally {
    for (const server of Object.values(servers)) (server.closeAllConnections(), server.close());
  }
});

test("only what belongs to the hidden tables is left out when a stranger compares", () => {
  const left = [
    "main/epoch.json",
    "desks-london/index.html",
    "desks-london/region.json",
    "desks-london/bundles/knee-kneel.bin",
    "desks-london/rj1/index.html",
    "desks-london/rj1/desk.json",
    "desks-london/rj1/own.json",
    "desks-london/rj1/usual.json",
    "desks-london/rj1/tables/knee-kneel.bin",
  ];
  const kept = [
    "main/index.html",
    "main/js/main.js",
    "main/regions.json",
    "evidence/cards.json",
    "evidence/index.html",
    "desks-london/js/site.js",
    "desks-london/hospitals.json",
    "desks-london/rj1/agent-manifest.json",
    "desks-london/rj1/desk.network.json",
    "desks-london/rj1/bridge/action-bridge.html",
    "desks-london/count/count.js",
    "desks-london/kit/index.html/more.js",
  ];
  const split = (name) => [name.slice(0, name.indexOf("/")), name.slice(name.indexOf("/") + 1)];
  assert.deepEqual(
    [...left, ...kept].filter((name) => isHidden(...split(name))),
    left,
  );
});
