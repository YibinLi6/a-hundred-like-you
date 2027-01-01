// Replacing our websites at the same moment, or none of them: first with a stand-in for Cloudflare, then
// with one for its tool. Nothing here reaches the network.

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { Cloudflare } from "../../tools/cloudflare.mjs";
import { originsOf, sitesOf } from "../../tools/origins.mjs";
import { replaceOneByOne, replaceTogether } from "../../tools/replace.mjs";

const SITES = Object.entries(sitesOf(originsOf("prod"))).map(([name, origin]) => ({ name, origin }));
const soon = () => new Promise((resolve) => setTimeout(resolve, 5));

/** Remembers what is online. `faults` names what goes wrong, such as "upload main", and how often. */
class Host {
  online$ = new Map(SITES.map(({ name }) => [name, ["old@100"]]));
  done = [];
  busy = {}; // what is going on > how often, right now
  most = {}; // and how often at most

  constructor(faults = {}) {
    this.faults = { ...faults };
  }

  async #work(what, name) {
    this.busy[what] = (this.busy[what] ?? 0) + 1;
    this.most[what] = Math.max(this.most[what] ?? 0, this.busy[what]);
    await soon();
    this.busy[what] -= 1;
    const step = `${what} ${name}`;
    if (this.faults[step]-- > 0) throw new Error("There is a reason.");
    this.done.push(step);
  }

  async makeSureSomebodyIsSignedIn() {
    if (this.faults["sign in"]-- === 1) throw new Error("Nobody is signed in.");
    this.done.push("signed in");
  }
  async online({ name }) {
    return this.online$.get(name) ?? null;
  }
  async upload({ name }) {
    await this.#work("upload", name);
    return ["new@100"];
  }
  async create({ name }) {
    await this.#work("create", name);
    this.online$.set(name, ["new@100"]);
  }
  async switchTo({ name }, versions) {
    await this.#work(versions[0].startsWith("new") ? "switch" : "switch back", name);
    this.online$.set(name, versions);
  }
  shown() {
    return [...new Set([...this.online$.values()].map(String))];
  }
}

const quiet = () => {};
const steps = (host, what) => host.done.filter((step) => step.startsWith(`${what} `)).length;

test("all are uploaded first, four at a time, and switched over together", async () => {
  const host = new Host(),
    said = [];
  await replaceTogether(SITES, host, (line) => said.push(line));
  assert.deepEqual(
    host.done.map((step) => step.split(" ")[0]),
    ["signed", ...Array(12).fill("upload"), "signed", ...Array(12).fill("switch")],
  );
  assert.deepEqual(host.most, { upload: 4, switch: 12 });
  assert.deepEqual(host.shown(), ["new@100"]);
  assert.match(
    said.at(-1),
    /^Switched over: main, evidence, .*desks-south-west\. The last one was ready 0 s after the first\.$/,
  );
});

test("an upload that fails is tried once more. If that fails too, nothing is switched over", async () => {
  const once = new Host({ "upload desks-london": 1 });
  await replaceTogether(SITES, once, quiet);
  assert.deepEqual(once.shown(), ["new@100"]);

  const twice = new Host({ "upload desks-london": 2, "upload main": 1 });
  await assert.rejects(replaceTogether(SITES, twice, quiet), ({ message }) => {
    assert.match(
      message,
      /^desks-london could not be uploaded\. There is a reason\.\n\nSo nothing was switched over, and visitors see what they saw before\./,
    );
    return true;
  });
  assert.equal(steps(twice, "switch"), 0);
  assert.deepEqual(twice.shown(), ["old@100"]);
});

test("when one can't be switched over, all go back to the version from before", async () => {
  const host = new Host({ "switch desks-east": 1 });
  host.online$.set("recovery", ["old@90", "older@10"]);
  const online = new Map(host.online$);
  await assert.rejects(replaceTogether(SITES, host, quiet), {
    message:
      "desks-east could not be switched over. There is a reason.\n\nSo all of them are back at the version from before.",
  });
  assert.deepEqual(host.online$, online);
});

test("one that can't be switched back is named, with the command to do it by hand", async () => {
  const host = new Host({ "switch desks-east": 1, "switch back evidence": 1 });
  await assert.rejects(replaceTogether(SITES, host, quiet), ({ message }) => {
    assert.match(message, /desks-east could not be switched over\. .*\n\nevidence could not be switched back\. /);
    assert.match(message, /\n {2}npx wrangler@[\d.]+ versions deploy old@100 --yes --name evidence$/);
    return true;
  });
  assert.deepEqual(host.online$.get("evidence"), ["new@100"]);
  assert.deepEqual(host.online$.get("main"), ["old@100"]);
});

test("a new web address goes online at once, and nobody is switched over without a sign-in", async () => {
  const host = new Host();
  host.online$.delete("evidence");
  await replaceTogether(SITES, host, quiet);
  assert.equal(steps(host, "create"), 1);
  assert.equal(steps(host, "switch"), 11);
  assert.deepEqual(host.shown(), ["new@100"]);

  const signedOut = new Host({ "sign in": 2 }); // the second time
  await assert.rejects(replaceTogether(SITES, signedOut, quiet), /Nobody is signed in/);
  assert.deepEqual([signedOut.shown(), steps(signedOut, "upload")], [["old@100"], 12]);
});

const HOSPITALS = ["a", "b", "c", "d", "e", "f"].map((code) => ({ name: `desk-${code}`, content: `files of ${code}` }));

test("the hospitals come one after the other, and the next try goes on where the last one stopped", async () => {
  const sent = {},
    kept = [],
    said = [],
    options = {
      sent,
      note: (now) => kept.push({ ...now }),
      say: (line) => said.push(line),
      between: 0,
      afterFailure: 0,
    };
  const host = new Host({ "create desk-c": 1, "create desk-e": 2 });
  await assert.rejects(replaceOneByOne(HOSPITALS, host, options), ({ message }) => {
    assert.match(
      message,
      /^desk-e could not be uploaded\. There is a reason\.\n\n1 hospitals are missing\. Start this again/,
    );
    return true;
  });
  assert.equal(steps(host, "create"), 5, "desk-c came at the second try");
  assert.ok(host.most.create <= 4);
  assert.deepEqual(kept.at(-1), sent);
  assert.deepEqual(Object.keys(sent).sort(), ["desk-a", "desk-b", "desk-c", "desk-d", "desk-f"]);

  const next = new Host();
  await replaceOneByOne(HOSPITALS, next, options);
  assert.deepEqual(next.done, ["signed in", "create desk-e"]);
  assert.ok(said.includes("5 hospitals are online as they were built."));

  const last = new Host();
  await replaceOneByOne(HOSPITALS, last, options);
  assert.deepEqual(last.done, [], "nobody has to sign in for nothing");
  const changed = HOSPITALS.map((site) => (site.name === "desk-b" ? { ...site, content: "other files" } : site));
  await replaceOneByOne(changed, last, options);
  assert.deepEqual(last.done, ["signed in", "create desk-b"]);
});

const ID = "2da9ada4-261e-42f2-9d40-fead55c15a3a";
let folder;
before(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "replace-test-"));
});
after(() => rm(folder, { recursive: true }));

/** Stands in for wrangler 4.177.0, with the answers it gave when it was asked for real. */
function wrangler(answers = {}) {
  const asked = [];
  const run = async (args, where) => {
    asked.push(args.join(" "));
    assert.equal(where, folder);
    const [, answer] = Object.entries(answers).find(([start]) => args.join(" ").startsWith(start)) ?? [];
    const { status = 0, stdout = "", errors = "", notes = [] } = answer ?? {};
    return { status, stdout, output: stdout + errors, notes: [{ type: "wrangler-session", version: 1 }, ...notes] };
  };
  return { asked, host: new Cloudflare(folder, run) };
}

test("Cloudflare's tool gets the commands from its documentation", async () => {
  const [site] = SITES.filter(({ name }) => name === "desks-east"),
    settings = "--config desks-east.wrangler.json";
  const { asked, host } = wrangler({
    "whoami": { stdout: '{\n  "loggedIn": true\n}' },
    "deployments status": {
      stdout: JSON.stringify({
        versions: [
          { version_id: ID, percentage: 90 },
          { version_id: "b", percentage: 10 },
        ],
      }),
    },
    "versions upload": { notes: [{ type: "version-upload", worker_name: "desks-east", version_id: ID }] },
    "deploy": { notes: [{ type: "deploy", targets: [`${site.origin}`] }] },
  });
  await host.makeSureSomebodyIsSignedIn();
  assert.deepEqual(await host.online(site), [`${ID}@90`, "b@10"]);
  assert.deepEqual(await host.upload(site), [`${ID}@100`]);
  await host.switchTo(site, [`${ID}@100`]);
  await host.create(site);
  await host.tryOut(site);
  assert.deepEqual(asked, [
    "whoami --json",
    `deployments status --json ${settings}`,
    `versions upload ${settings}`,
    `versions deploy ${ID}@100 --yes ${settings}`,
    `deploy ${settings}`,
    `versions upload --dry-run ${settings}`,
  ]);
  assert.deepEqual(JSON.parse(await readFile(path.join(folder, "desks-east.wrangler.json"), "utf8")).assets, {
    directory: "desks-east",
    not_found_handling: "404-page",
  });
});

test("what its answers mean is told in plain words", async () => {
  const [site] = SITES;
  const missing = {
    status: 1,
    errors:
      "X [ERROR] A request to the Cloudflare API failed.\n\n  This Worker does not exist on your account. [code: 10007]\n",
  };
  assert.equal(
    await wrangler({ "deployments status": missing }).host.online(site),
    null,
    "a Worker that nobody has made yet",
  );
  const broken = { status: 1, errors: `${"Uploaded 1 of 2 assets\n".repeat(30)}  Timed out. [code: 10013]\n` };
  await assert.rejects(
    wrangler({ "deployments status": broken }).host.online(site),
    /stopped with these words:\n[\s\S]*Timed out/,
  );
  await assert.rejects(
    wrangler({ "versions upload": broken }).host.upload(site),
    ({ message }) => message.endsWith("      Timed out. [code: 10013]") && message.split("\n").length === 21,
  );
  await assert.rejects(
    wrangler({ "versions upload": { notes: [{ type: "version-upload", version_id: null }] } }).host.upload(site),
    /without a word about the new version/,
  );
  await assert.rejects(
    wrangler({
      "deploy": { notes: [{ type: "deploy", targets: ["https://a-hundred.somebody.workers.dev"] }] },
    }).host.create(site),
    /Cloudflare put this at https:\/\/a-hundred\.somebody\.workers\.dev, but it was built for https:\/\/a-hundred\./,
  );
  await assert.rejects(
    wrangler({ "whoami": { status: 1, stdout: '{\n  "loggedIn": false\n}' } }).host.makeSureSomebodyIsSignedIn(),
    /Nobody is signed in to Cloudflare on this computer\. Run "npx wrangler@[\d.]+ login" yourself/,
  );
});
