// The arithmetic of hiding, checked against a second version of it that shares no code with the
// kit: written from the README's description, with Node's own crypto module.

import assert from "node:assert/strict";
import { createCipheriv, createPrivateKey, createPublicKey, diffieHellman, hkdfSync, randomInt } from "node:crypto";
import { test } from "node:test";
import { addUp, hide, secretsWith, toCounts } from "../../kit/lib/hide.js";
import { fingerprint, makeKeys, signatureFits, signed } from "../../kit/lib/keys.js";
import { noiseShare } from "../../kit/lib/noise.js";
import { chanceIfRandom } from "../../kit/lib/random.js";

const EDITION = { epoch: "2027-spring.00112233445566778899aabbccddeeff", roster: "ab".repeat(32) };

async function region(codes) {
  const desks = [];
  for (const code of codes) {
    const { agree } = await makeKeys();
    desks.push({ code, agree: agree.public, private: agree.private });
  }
  return desks;
}

const hidden = async (desk, desks, counts, question = "kneel", edition = EDITION) =>
  hide(counts, desk.code, await secretsWith(desk, desks), edition, question);

/** The public key as raw bytes needs a few fixed bytes in front before Node reads it. */
const P256_HEADER = Buffer.from("3059301306072a8648ce3d020106082a8648ce3d030107034200", "hex");

function hiddenAgain(me, desks, counts, question) {
  const table = [...counts];
  for (const other of desks.filter(({ code }) => code !== me.code)) {
    const secret = diffieHellman({
      privateKey: createPrivateKey({ key: Buffer.from(me.private, "base64url"), format: "der", type: "pkcs8" }),
      publicKey: createPublicKey({
        key: Buffer.concat([P256_HEADER, Buffer.from(other.agree, "base64url")]),
        format: "der",
        type: "spki",
      }),
    });
    const [first, second] = me.code < other.code ? [me.code, other.code] : [other.code, me.code];
    const info = `outcome-desk/1|hide|${EDITION.roster}|${question}|${first}|${second}`;
    const key = Buffer.from(hkdfSync("sha256", secret, EDITION.epoch, info, 32));
    const run = createCipheriv("aes-256-ctr", key, Buffer.alloc(16)).update(Buffer.alloc(counts.length * 2));
    counts.forEach((_, cell) => {
      const number = run.readUInt16LE(cell * 2);
      table[cell] = (table[cell] + (me.code === first ? number : 65_536 - number)) % 65_536;
    });
  }
  return table;
}

test("the hiding is what the README describes, by a second version of it", async () => {
  const desks = await region(["RNQ", "B3W", "NT304", "RRJ"]);
  const counts = Array.from({ length: 270 }, () => randomInt(0, 400));
  for (const desk of desks)
    assert.deepEqual([...(await hidden(desk, desks, counts))], hiddenAgain(desk, desks, counts, "kneel"));
});

test("added up over all desks, exactly the counts are left", async () => {
  for (const size of [3, 4, 12]) {
    const desks = await region(Array.from({ length: size }, (_, i) => `D${i}`));
    const counts = desks.map(() => Array.from({ length: 200 }, () => randomInt(0, 3000)));
    const tables = await Promise.all(desks.map((desk, i) => hidden(desk, desks, counts[i])));
    const direct = counts[0].map((_, cell) => counts.reduce((sum, table) => sum + table[cell], 0));
    assert.deepEqual(toCounts(addUp(tables)), direct);
    const oneMissing = addUp(tables.slice(1));
    assert.ok(chanceIfRandom(oneMissing) > 1e-9, "with one desk missing it is all noise");
  }
});

test("no two questions, editions or lists of desks share random numbers", async () => {
  const desks = await region(["A", "B", "C"]);
  const nothing = new Array(500).fill(0);
  const runs = [
    await hidden(desks[0], desks, nothing),
    await hidden(desks[0], desks, nothing, "walk"),
    await hidden(desks[0], desks, nothing, "kneel", {
      ...EDITION,
      epoch: "2027-autumn.00112233445566778899aabbccddeeff",
    }),
    await hidden(desks[0], desks, nothing, "kneel", { ...EDITION, roster: "cd".repeat(32) }),
  ];
  for (let a = 0; a < runs.length; a += 1) {
    for (let b = a + 1; b < runs.length; b += 1) {
      const same = runs[a].filter((number, cell) => number === runs[b][cell]).length;
      assert.ok(same < 6, `runs ${a} and ${b} have ${same} of 500 numbers in common`); // 0.008 are expected
    }
  }
});

test("why the desks compare the list number: false keys for all others uncover a table", async () => {
  const [north] = await region(["NORTH"]);
  const fakes = await region(["SOUTH", "WEST"]); // made by whoever sent NORTH its list
  const counts = Array.from({ length: 100 }, (_, cell) => cell % 7);
  const table = await hidden(north, [north, ...fakes], counts);
  const emptyTables = await Promise.all(fakes.map((desk) => hidden(desk, [north, ...fakes], new Array(100).fill(0))));
  assert.deepEqual(toCounts(addUp([table, ...emptyTables])), counts);
});

test("a cell just below zero, as noise makes it, is read as negative", () => {
  assert.deepEqual(toCounts(Uint16Array.of(0, 49_151, 49_152, 65_535)), [0, 49_151, -16_384, -1]);
});

test("the desks' shares of noise add up to what was agreed", async () => {
  const cells = 4000;
  for (const [amount, desks] of [
    [5, 3],
    [10, 12],
    [20, 49],
  ]) {
    const total = new Array(cells).fill(0);
    let first;
    for (let desk = 0; desk < desks; desk += 1) {
      const secret = new Uint8Array(32).fill(desk + 1); // fixed, so that this test never fails by bad luck
      const share = await noiseShare(amount, desks, secret, EDITION, "kneel", cells);
      first ??= share;
      share.forEach((people, cell) => {
        total[cell] += people;
      });
    }
    const spread = (numbers) => Math.sqrt(numbers.reduce((sum, number) => sum + number ** 2, 0) / cells);
    assert.ok(Math.abs(spread(total) / amount - 1) < 0.05, `agreed ${amount}, got ${spread(total)}`);
    assert.ok(Math.abs(spread(first) / (amount / Math.sqrt(desks)) - 1) < 0.08, "one desk adds only its part");
    assert.ok(
      Math.abs(total.reduce((sum, people) => sum + people, 0) / cells) < amount / 15,
      "as many too many as too few",
    );
  }
});

test("noise is the same for the same table and different for any other", async () => {
  const secret = new Uint8Array(32).fill(7);
  const share = (edition, question) => noiseShare(10, 5, secret, edition, question, 300);
  const kneel = await share(EDITION, "kneel");
  assert.deepEqual(await share(EDITION, "kneel"), kneel);
  for (const other of [
    await share(EDITION, "walk"),
    await share({ ...EDITION, epoch: "x" }, "kneel"),
    await share({ ...EDITION, roster: "x" }, "kneel"),
  ]) {
    assert.notDeepEqual(other, kneel);
  }
});

test("a signature covers every word, and fits one key only", async () => {
  const [mine, theirs] = [await makeKeys(), await makeKeys()];
  const statement = await signed({ code: "NORTH", tables: { kneel: "12" } }, mine.sign.private);
  assert.equal(await signatureFits(statement, mine.sign.public), true);
  assert.equal(await signatureFits(statement, theirs.sign.public), false);
  assert.equal(await signatureFits({ ...statement, tables: { kneel: "13" } }, mine.sign.public), false);
  assert.equal(await signatureFits({ ...statement, more: 1 }, mine.sign.public), false);
  assert.equal(await signatureFits({ ...statement, signature: "not one" }, mine.sign.public), false);
  assert.equal(await signatureFits({ code: "NORTH" }, mine.sign.public), false);
  assert.match(
    await fingerprint({ agree: mine.agree.public, sign: mine.sign.public }),
    /^([0-9a-f]{4} ){4}[0-9a-f]{4}$/,
  );
});
