// Attacks on the hiding itself that did not work.
//
//   node review/attacks/what-held.mjs
//
//   1. Is anything to be seen in one hospital's tables, or in the sum of any two to nine of ten?
//   2. Does the same run of random numbers ever come twice: in another edition, for another question, with
//      another list of desks, or for a desk whose public key is another desk's key with the sign changed?
//   3. Can somebody change a file of a packed region, or put in one from another edition, without "verify"
//      noticing?

import { readdirSync } from "node:fs";
import { fromBase64Url, toBase64Url } from "../../kit/lib/bytes.js";
import { checkRegion } from "../../kit/lib/check.js";
import { addUp, hide, secretsWith } from "../../kit/lib/hide.js";
import { isPublicKey, makeKeys } from "../../kit/lib/keys.js";
import { chanceIfRandom } from "../../kit/lib/random.js";
import { minus, Region, tenHospitals } from "./region.mjs";

const UNEVEN = 0.001; // true random numbers look as uneven as that once in a thousand times

const region = new Region(),
  ten = tenHospitals();
await region.publish("only", ten);
region.bundle("only");
const { desks } = region.json("only", "roster.json"),
  questions = region.catalogue.questions.map(({ id }) => id);

// 1. All 1,023 ways to choose some of ten hospitals. With three tables of 60 cells each, 180 numbers to look at.
const tables = desks.map(({ code }) => questions.map((id) => region.table("site-only", code, id)));
const seen = [];
for (let some = 1; some < 2 ** desks.length; some += 1) {
  const chosen = tables.filter((_, i) => some & (1 << i));
  seen.push(chanceIfRandom(questions.flatMap((_, i) => [...addUp(chosen.map((table) => table[i]))])));
}
const everybody = seen.pop();
console.log(`1. ${seen.length} sums of one to nine hospitals: ${((100 * seen.filter((chance) => chance < 0.05).length) / seen.length).toFixed(1)} of 100 look uneven at the 5 in 100 level, and the
   least even one has a chance of 1 in ${Math.round(1 / Math.min(...seen)).toLocaleString("en-GB")}. That is what true random numbers do. All ten together: ${everybody < 1e-100 ? "counts, not random at all" : "?"}.`);

// 2. The same counts hidden twice. If a run came twice, the difference would be 0 everywhere, or at least uneven.
const keys = await Promise.all(["A", "B", "C"].map(async (code) => ({ code, ...(await makeKeys()) })));
const list = keys.map(({ code, agree }) => ({ code, agree: agree.public }));
const counts = new Array(20_000).fill(7),
  edition = { epoch: "2027.1", roster: "ab".repeat(32) };
const hidden = async (me, others, name, question) =>
  hide(counts, me.code, await secretsWith({ code: me.code, private: me.agree.private }, others), name, question);
const first = await hidden(keys[0], list, edition, "read");
const P = 2n ** 256n - 2n ** 224n + 2n ** 192n + 2n ** 96n - 1n; // the prime of the curve P-256
const negated = (key) => {
  const point = fromBase64Url(key),
    y = BigInt(`0x${Buffer.from(point.subarray(33)).toString("hex")}`);
  point.set(Buffer.from((P - y).toString(16).padStart(64, "0"), "hex"), 33);
  return toBase64Url(point);
};
const twin = { code: "D", agree: negated(keys[1].agree.public) };
const secretOf = async (other) => (await secretsWith({ code: "A", private: keys[0].agree.private }, [other]))[0].secret;
const sameSecret = Buffer.from(await secretOf(list[1])).equals(Buffer.from(await secretOf(twin)));
const only = (other, name = edition, question = "read") => hidden(keys[0], [list[0], other], name, question);
const again = {
  "another name of the edition": [first, await hidden(keys[0], list, { ...edition, epoch: "2027.2" }, "read")],
  "another list of desks": [first, await hidden(keys[0], list, { ...edition, roster: "cd".repeat(32) }, "read")],
  "another question": [first, await hidden(keys[0], list, edition, "steps")],
  "a desk with the key of B turned around": [await only(list[1]), await only(twin)],
};
console.log(`\n2. The same table hidden twice, one minus the other, in 20,000 cells:`);
for (const [what, [one, other]] of Object.entries(again)) {
  const left = Uint16Array.from(minus([...one], [...other]));
  console.log(
    `   ${what.padEnd(40)} ${chanceIfRandom(left) > UNEVEN ? "looks random, so nothing cancels" : "UNEVEN, so something cancels"}`,
  );
}
console.log(
  `   (The key turned around ${(await isPublicKey(twin.agree)) ? "is a proper public key, and gives A " : "is refused, and would give A "}${sameSecret ? "the very same secret as B's" : "another secret"}. The codes that are mixed in keep the runs apart.)`,
);

// 3. One wrong bit in every single file, and then every desk's whole folder from the edition before.
const files = readdirSync(region.at("site-only"), { recursive: true }).filter((file) => /\.(json|bin)$/.test(file));
const read = (changes) => async (file) => changes(file, new Uint8Array(region.read("site-only", file)));
const isNoticed = async (changes) => (await checkRegion(read(changes))).findings.some(({ ok }) => !ok);
let noticed = 0,
  tries = 0;
for (const target of files) {
  for (let i = 0; i < 3; i += 1) {
    const place = Math.random();
    tries += 1;
    noticed += (await isNoticed((file, bytes) => {
      if (file === target) bytes[Math.floor(place * bytes.length)] ^= 1;
      return bytes;
    }))
      ? 1
      : 0;
  }
}
console.log(
  `\n3. One bit changed in each of ${files.length} files, at three places: "verify" notices ${noticed} of ${tries}.`,
);
await region.publish("before", ten);
let old = 0;
for (const { code } of desks) {
  const folder = `${code.toLowerCase()}/`;
  old += (await isNoticed((file, bytes) =>
    file.startsWith(folder) ? new Uint8Array(region.read("site-before", file)) : bytes,
  ))
    ? 1
    : 0;
}
console.log(`   One desk's whole folder from another edition: it notices ${old} of ${desks.length}.`);
