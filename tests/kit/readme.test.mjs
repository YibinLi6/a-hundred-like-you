// Follows the kit's README to the letter: runs every command, the Python and the JavaScript in it,
// and compares the results with what the README shows.

import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { catalogueHash } from "../../kit/lib/catalogue.js";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { quiet } from "../programs.mjs";

const KIT = fileURLToPath(new URL("../../kit/", import.meta.url));
const README = readFileSync(path.join(KIT, "README.md"), "utf8");
const blocks = (language) =>
  [...README.matchAll(new RegExp(`^\`\`\`${language}\\n([\\s\\S]*?)^\`\`\``, "gm"))].map(([, content]) => content);
const lines = (text) =>
  text
    .replaceAll("\r", "")
    .split("\n")
    .map((line) => line.trimEnd());

let home;
const outputs = new Map(); // command > what it printed

before(() => {
  home = mkdtempSync(path.join(tmpdir(), "readme-"));
  cpSync(KIT, home, { recursive: true, filter: (file) => !file.startsWith(path.join(KIT, "try")) });
  // The example makes a temporary folder. In here it goes away with the rest.
  const env = quiet({ TEMP: home, TMP: home, TMPDIR: home });
  let listNumber = "";
  for (const command of blocks("sh").flatMap((block) => block.trim().split("\n"))) {
    const { status, stdout, stderr } = spawnSync(command.replace("LIST NUMBER", listNumber), {
      cwd: home,
      env,
      shell: true,
      encoding: "utf8",
    });
    listNumber = stdout.match(/^List number: (.+)$/m)?.[1].trim() ?? listNumber;
    outputs.set(command, stdout);
    if (status !== 0) throw new Error(`${command}\n${stderr || stdout}`);
  }
});
after(() => rmSync(home, { recursive: true }));

test("every command in the README works, in the order it is written", () => {
  assert.equal(outputs.size, 11);
  const site = path.join(home, "try", "site");
  assert.ok(existsSync(path.join(site, "north", "desk.json")) && existsSync(path.join(site, "region.json")));
  assert.match(outputs.get("node desk.mjs verify try/site"), /Everything that can be checked from outside is in order/);
});

test("the answer it shows is the answer it gives", () => {
  const [shown] = blocks("text");
  const command = [...outputs.keys()].find((name) => name.includes("combine"));
  assert.deepEqual(lines(outputs.get(command)).filter(Boolean), lines(shown).filter(Boolean));
});

test("the folder looks the way it is drawn", () => {
  const drawn = blocks("text").find((block) => block.startsWith("site/"));
  for (const [, file] of drawn.matchAll(/^ {2}(\S+)/gm))
    assert.ok(existsSync(path.join(home, "try", "site", file)), file);
});

const python = ["python3", "python"].find(
  (name) => spawnSync(name, ["-c", "print(1)"], { encoding: "utf8" }).stdout?.trim() === "1",
);
test("the Python in it adds up a region", { skip: python ? false : "needs Python" }, () => {
  writeFileSync(path.join(home, "add_up.py"), blocks("python")[0]);
  const { stdout, stderr } = spawnSync(python, ["add_up.py", "try/site", "infection"], { cwd: home, encoding: "utf8" });
  assert.equal(stderr, "");
  const people = ["north", "south", "west"].flatMap((clinic) =>
    readFileSync(path.join(KIT, "examples", "eyes", `made-up-${clinic}.csv`), "utf8")
      .split("\n")
      .filter((line) => line.includes("first eye")),
  );
  const infected = people.filter((line) => line.endsWith(",Yes")).length;
  assert.deepEqual(JSON.parse(stdout), [infected, people.length - infected]);
});

// Only what the README says about the catalogue hash went into this.
const HASH = `
import hashlib, json, sys

def ordered(value):
    if isinstance(value, list):
        return [ordered(part) for part in value]
    if not isinstance(value, dict):
        return value
    whole = sorted((key for key in value if key.isdecimal() and str(int(key)) == key), key=int)
    return {key: ordered(value[key]) for key in whole + [key for key in value if key not in whole]}

compact = json.dumps(ordered(json.loads(sys.stdin.buffer.read())), separators=(",", ":"), ensure_ascii=False)
print(hashlib.sha256(compact.encode()).hexdigest())
`;

test(
  "a program in another language gets the same catalogue hash",
  { skip: python ? false : "needs Python" },
  async () => {
    const eyes = readFileSync(path.join(KIT, "examples", "eyes", "catalogue.json"), "utf8");
    const mixed =
      '{"traits": {"ill": {"bins": ["a"], "answers": {"b": "für dich", "12": 1, "01": null, "2": {"9": [], "0": {}}, "-1": true}}}, "questions": [{"3": "", "id": "x"}]}';
    for (const catalogue of [eyes, mixed]) {
      const { stdout, stderr } = spawnSync(python, ["-c", HASH], { input: catalogue, encoding: "utf8" });
      assert.equal(stderr, "");
      assert.equal(stdout.trim(), await catalogueHash(JSON.parse(catalogue)));
    }
  },
);

/** Runs the README's JavaScript against a folder with a region. */
async function runPage(site) {
  const server = await serveSite(site, 0);
  writeFileSync(path.join(home, "page.mjs"), blocks("js")[0].replace("https://desks.example", addressOf(server)));
  try {
    return await new Promise((resolve) => {
      execFile(process.execPath, ["page.mjs"], { cwd: home, env: quiet() }, (error, out, problem) =>
        resolve({ out, problem }),
      );
    });
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test("the JavaScript in it does, too", async () => {
  assert.deepEqual(await runPage(path.join(home, "try", "site")), { out: blocks("text").at(-1), problem: "" });
});

test("the JavaScript in it uses nothing that was changed or cut short", async () => {
  const site = path.join(home, "changed"),
    bundle = path.join(site, "bundles", "read.bin");
  cpSync(path.join(home, "try", "site"), site, { recursive: true });
  const whole = readFileSync(bundle);
  for (const bytes of [whole.map((byte, i) => (i === 7 ? byte ^ 1 : byte)), whole.subarray(0, 100)]) {
    writeFileSync(bundle, bytes);
    const { out, problem } = await runPage(site);
    assert.equal(out, "", "no figure at all");
    assert.match(problem, /PlainError: bundles\/read\.bin is not the one that region\.json names/);
  }
});

const facts = JSON.parse(readFileSync(new URL("../../shared/catalogue/facts.json", import.meta.url), "utf8"));

test("the reasons for a desk are what facts.json says", () => {
  const [, years, share, hospitals] = README.match(
    /In its files for (\w+) years,\s+that is (\d+) of 100 people, and\s+everybody at the (\d+) hospitals with fewer than 30\./,
  );
  assert.deepEqual(
    [years, Number(share), Number(hospitals)],
    [facts.years.text, facts["blanked-share"].value, facts["desks-under-30"].value],
  );
  assert.equal(facts["blanked-under-30"].value, 100, "everybody");
  assert.deepEqual(README.match(/operations up to (\w+ \d+) came out in (\w+ \d+)\./).slice(1), [
    facts["years-to"].text,
    facts["files-newest-published"].text,
  ]);
});

test("its table about noise holds what facts.json says, and so do the words below it", () => {
  for (const [end, words] of Object.entries({
    two: /With two operations and noise of 5, the guess is right (\d+) of/,
    "two-alike": /gave\s+the same answers, it is right (\d+) of/,
  })) {
    assert.equal(Number(README.match(words)[1]), facts[`noise-5-guess-${end}`].value);
  }
  assert.deepEqual(
    README.match(/After two editions the guess\s+is right (\d+) of 100 times, after four editions (\d+) of/)
      .slice(1)
      .map(Number),
    ["two", "two-alike"].map((end) => facts[`noise-5-guess-${end}`].value),
    "two editions are like two operations, and four like two with the same answers",
  );
  assert.equal(
    README.match(/If 3 of 12 desks did so, noise of 5 would be ([\d.]+)\./)[1],
    (5 * Math.sqrt(9 / 12)).toFixed(1),
  );
  const rows = [
    ...README.matchAll(
      /^\| (\d+) \| (\d+) of 100 times \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \|$/gm,
    ),
  ];
  assert.equal(rows.length, 3);
  for (const [, amount, guess, epsilon, ...off] of rows) {
    assert.equal(Number(guess), facts[`noise-${amount}-guess`].value);
    assert.equal(Number(epsilon), facts[`noise-${amount}-epsilon`].value);
    assert.deepEqual(
      off.map(Number),
      ["100-to-299", "300-to-999", "1000-to-2999", "3000-or-more"].map(
        (size) => facts[`noise-${amount}-off-${size}`].value,
      ),
      amount,
    );
    for (const size of ["100-to-299", "300-to-999", "1000-to-2999", "3000-or-more"]) {
      const times = facts[`noise-${amount}-off-most-${size}`].value / facts[`noise-${amount}-off-${size}`].value;
      assert.ok(times > 1.5 && times < 6.5, `the worst cases are ${times} times as far off`);
    }
  }
});

test("what it says about own figures with noise is what facts.json says", () => {
  const rows = [
    ...README.matchAll(/^\| (\d+) \| (\d+) of 100 times \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \| (\d+) \|$/gm),
  ];
  assert.deepEqual(
    rows.map(([, amount]) => amount),
    ["5", "7", "10", "20"],
  );
  for (const [, amount, ...said] of rows) {
    assert.deepEqual(
      said.map(Number),
      ["guess", "epsilon", "off-100-to-299", "off-300-to-999", "desks"].map(
        (id) => facts[`noise-${amount}-own-${id}`].value,
      ),
      amount,
    );
  }
  assert.match(README, /noise of 7 with such figures protects like noise\s+of 5 without/);
  assert.equal(facts["noise-7-own-guess"].value, facts["noise-5-guess"].value);
  assert.deepEqual(
    README.match(/be right (\d+) of 100 times with own figures, and (\d+)\s+without/)
      .slice(1)
      .map(Number),
    [facts["noise-5-own-guess-two-alike"].value, facts["noise-5-guess-two-alike"].value],
  );
  const [, exact, blurred, simply] = README.match(
    /to within ([\d.]+ of 100) without noise, in\s+the middle case\. With noise of 5 it was ([\d.]+ of 100), and [^.]+ nearer, to within ([\d.]+ of 100)\./,
  );
  assert.deepEqual(
    [exact, blurred, simply],
    ["0-silent-off", "5-silent-off", "5-silent-off-like-region"].map((id) => facts[`noise-${id}`].text),
  );
});

test("its links and its limits are right", () => {
  const anchors = new Set(
    [...README.matchAll(/^#+ (.*)$/gm)].map(([, heading]) =>
      heading
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replaceAll(" ", "-"),
    ),
  );
  for (const [, target] of README.matchAll(/\]\(([^)]+)\)/g)) {
    if (target.startsWith("#")) assert.ok(anchors.has(target.slice(1)), target);
    else if (!target.startsWith("http")) assert.ok(existsSync(path.join(KIT, target)), target);
  }
  const limits = {
    "hide.js": /MOST_IN_TOTAL = 49_151/,
    "tally.js": /MOST_IN_CELL = 32_767/,
    "catalogue.js": /MOST_CELLS = 20_000/,
    "region.js": /FEWEST_DESKS = 3/,
  };
  for (const [file, limit] of Object.entries(limits))
    assert.match(readFileSync(path.join(KIT, "lib", file), "utf8"), limit);
});
