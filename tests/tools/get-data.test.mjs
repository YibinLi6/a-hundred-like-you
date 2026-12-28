import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { readJson, inRoot, sha256 } from "../../tools/files.mjs";
import { getData } from "../../tools/get-data.mjs";
import { addressOf, serveSite } from "../../tools/serve.mjs";

const DATA = "a,b\n1,2\n";
const asked = [];
let folder;
let server;
let nobody; // an address where nobody answers

before(async () => {
  folder = mkdtempSync(path.join(tmpdir(), "data-"));
  server = createServer(({ url }, response) => {
    asked.push(url);
    if (url === "/gone.csv") response.writeHead(404).end();
    else if (url === "/half.csv")
      response.writeHead(200, { "Content-Length": DATA.length }).write(DATA.slice(0, 4), () => response.destroy());
    else response.end(url === "/changed.csv" ? `${DATA}3,4\n` : DATA);
  });
  await new Promise((resolve) => server.listen(0, "localhost", resolve));
  const closed = await serveSite(folder, 0);
  nobody = addressOf(closed);
  await new Promise((resolve) => closed.close(resolve));
});
after(() => {
  server.closeAllConnections();
  server.close();
  rmSync(folder, { recursive: true });
});

const source = (file, address = addressOf(server)) => ({ file, url: `${address}/${file}`, sha256: sha256(DATA) });
const get = (...files) => getData({ files, folder, say: () => {} });

test("a file is fetched once, and then it is there", async () => {
  assert.deepEqual(await get(source("good.csv")), []);
  assert.equal(readFileSync(path.join(folder, "good.csv"), "utf8"), DATA);
  assert.deepEqual(await get(source("good.csv")), []);
  assert.deepEqual(asked, ["/good.csv"]);
});

test("anything else than the exact file is refused, and the others still come", async () => {
  writeFileSync(path.join(folder, "changed.csv"), "an older copy");
  const problems = await get(
    source("changed.csv"),
    source("gone.csv"),
    source("nowhere.csv", nobody),
    source("half.csv"),
    source("last.csv"),
  );
  assert.deepEqual(
    problems.map(({ file }) => file),
    ["changed.csv", "gone.csv", "nowhere.csv", "half.csv"],
  );
  assert.match(problems[0].problem, /not the file we counted from/);
  assert.match(problems[1].problem, /status 404/);
  assert.match(problems[2].problem, /does not answer \(ECONNREFUSED\)/);
  assert.match(problems[3].problem, /broke off in the middle \(.+\)\. Check your connection/);
  assert.equal(readFileSync(path.join(folder, "changed.csv"), "utf8"), "an older copy");
  assert.deepEqual(readdirSync(folder).sort(), ["changed.csv", "good.csv", "last.csv"]);
});

test("when nobody answers, somebody behind a proxy reads how Node gets through it", async (t) => {
  const env = process.env,
    proxy = "http://proxy.example:8080";
  t.after(() => {
    process.env = env;
  });
  for (const [HTTPS_PROXY, NODE_USE_ENV_PROXY, says] of [
    ["", "", /Check your connection/],
    [proxy, "", /You are behind a proxy\. Set NODE_USE_ENV_PROXY=1/],
    [proxy, "1", /Check your connection/],
  ]) {
    process.env = { ...env, HTTPS_PROXY, https_proxy: "", NODE_USE_ENV_PROXY };
    const [{ problem }] = await get(source("nowhere.csv", nobody));
    assert.match(problem, says);
  }
});

test("the list names each file with its source and its hash", async () => {
  const { files, publisher, licence, releasePage, published } = await readJson(inRoot("tools", "sources.json"));
  const years = new Set(files.map(({ year }) => year));
  assert.deepEqual(
    files.map(({ joint, year }) => `${joint} ${year}`).sort(),
    ["hip", "knee"].flatMap((joint) => [...years].sort().map((year) => `${joint} ${year}`)),
    "both joints for every year",
  );
  for (const { url, sha256: hash, joint, year } of files) {
    assert.match(url, /^https:\/\/files\.digital\.nhs\.uk\//);
    assert.match(hash, /^[0-9a-f]{64}$/);
    assert.ok(["knee", "hip"].includes(joint) && /^20\d\d-\d\d$/.test(year));
  }
  assert.ok(publisher && licence);
  const [newest] = [...years].sort().reverse();
  assert.ok(
    releasePage.includes(newest) && published > `20${newest.slice(5)}-04`,
    "the page and the day are those of the newest files",
  );
});
