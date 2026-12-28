// One region, built from the kit's three made-up clinics: when it is built again, and what a desk's
// step may read. None of this needs the records from NHS England.

import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { buildRegion, runKit } from "../../tools/build-desks.mjs";
import { inRoot } from "../../tools/files.mjs";

const at = (...parts) => path.join(home, ...parts);
const json = (...parts) => JSON.parse(readFileSync(at(...parts), "utf8"));
const files = () =>
  Object.fromEntries(
    readdirSync(at("site"), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map(({ parentPath, name }) => path.join(parentPath, name))
      .map((file) => [path.relative(at("site"), file), readFileSync(file, "latin1")]),
  );

let home, region;
before(async () => {
  home = mkdtempSync(path.join(tmpdir(), "build-desks-"));
  const catalogue = JSON.parse(readFileSync(inRoot("kit", "examples", "eyes", "catalogue.json"), "utf8"));
  for (const question of catalogue.questions) question.joint = "eye";
  writeFileSync(at("catalogue.json"), JSON.stringify(catalogue));
  region = {
    region: { id: "eyes", name: "Eye clinics" },
    edition: "test",
    kit: "the first kit",
    catalogueFile: at("catalogue.json"),
    agreement: at("region"),
    site: at("site"),
    desks: ["north", "south", "west"].map((name) => ({
      code: name.toUpperCase(),
      name: `${name} clinic`,
      home: at("desks", name),
      answers: [
        {
          joint: "eye",
          name: "eye.csv",
          text: readFileSync(inRoot("kit", "examples", "eyes", `made-up-${name}.csv`), "utf8"),
        },
      ],
    })),
  };
  await buildRegion(region);
});
after(() => rmSync(home, { recursive: true }));

/** Builds the region, with some things changed, and returns what that says. */
async function build(t, changes) {
  const { mock } = t.mock.method(console, "log", () => {});
  await buildRegion({ ...region, ...changes });
  return mock.calls.map(({ arguments: [line] }) => line).join("\n");
}

// The records behind our own desks are public. So nothing is held back there, not even one infection of 70 people.
test("our build gives every figure that at least 30 people stand behind", () => {
  const { figures, heldBack } = json("site/south/own.json");
  assert.deepEqual(
    [Object.keys(figures), figures.infection, heldBack],
    [["read", "steps", "infection"], { people: 70, of100: 1 }, undefined],
  );
});

test("a region that is up to date is left as it is, and one whose files are gone is built again", async (t) => {
  const first = files();
  assert.match(await build(t), /^Eye clinics: 3 desks, up to date$/);
  assert.deepEqual(files(), first);

  rmSync(at("site"), { recursive: true }); // as after a build that was stopped halfway
  assert.match(await build(t), /published, packed and checked$/);
  assert.deepEqual(Object.keys(files()), Object.keys(first));
  assert.equal(
    files()[path.join("bundles", "read.bin")],
    first[path.join("bundles", "read.bin")],
    "the same edition, so the same tables",
  );
});

test("a strict build looks at every table, and builds a region again when something in it was changed", async (t) => {
  assert.match(await build(t, { strict: true }), /up to date$/);
  const first = files();
  const change = {
    "one bit of a bundle": () => {
      const bundle = readFileSync(at("site/bundles/read.bin"));
      bundle[7] ^= 1;
      writeFileSync(at("site/bundles/read.bin"), bundle);
    },
    "a desk's folder": () => rmSync(at("site/south"), { recursive: true }),
  };
  for (const [what, work] of Object.entries(change)) {
    work();
    assert.match(await build(t, { strict: true }), /not as they were built.*\n.*published, packed and checked$/, what);
    for (const file of Object.keys(first).filter((name) => name.endsWith(".bin")))
      assert.equal(files()[file], first[file], `${what}: ${file}`);
  }
});

test("when the kit counts in another way than before, the region starts a new edition by itself", async (t) => {
  const { epoch } = json("region/roster.json");
  const secret = json("desks/north/desk.private.json");
  writeFileSync(
    at("desks/north/desk.private.json"),
    JSON.stringify({ ...secret, published: { [epoch]: "0".repeat(64) } }),
  ); // what the other kit counted
  assert.match(await build(t, { kit: "the second kit" }), /new edition.*\n.*published, packed and checked$/);
  assert.notEqual(json("region/roster.json").epoch, epoch);
  assert.notEqual(json("desks/north/desk.private.json").agree.private, secret.agree.private);
  assert.match(await build(t, { kit: "the second kit", strict: true }), /up to date$/);

  // What a new edition can't mend ends the build with the kit's own words.
  const [north, ...others] = region.desks;
  const broken = [{ ...north, answers: [{ ...north.answers[0], text: "Clinic\nNORTH\n" }] }, ...others];
  await assert.rejects(build(t, { desks: broken }), /The kit's "publish" failed: .*has no column "Operation"/);
  assert.match(await build(t), /published, packed and checked$/);
});

test("a step of the kit can touch only what it is given", async () => {
  await runKit(["verify", at("site")], { reads: [at("site")], writes: [] });
  const asNorth = (secret) =>
    runKit(
      [
        "publish",
        "--private",
        at("desks", secret, "desk.private.json"),
        "--roster",
        at("region/roster.json"),
        "--catalogue",
        at("catalogue.json"),
        "--answers",
        `eye=${at("desks/north/eye.csv")}`,
        "--site",
        at("elsewhere"),
      ],
      { reads: [at("region/roster.json"), at("catalogue.json")], writes: [at("desks/north")] },
    );
  await assert.rejects(asNorth("south"), /The private key file can't be read \(ERR_ACCESS_DENIED\)/);
  await assert.rejects(
    asNorth("north"),
    /^Error: The kit's "publish" failed: You have published just these answers already/,
  ); // its own files are open to it, and in them the note of what it published
});
