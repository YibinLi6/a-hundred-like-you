// The lines about each try to ask another team's website: how they are written, read again, and added up. A stand-in
// answers for GitHub.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { inRoot } from "../../tools/files.mjs";
import { addUp, fetchTries, JOB, plain, readTry, report, sayTry, TITLE } from "../../tools/strangers-log.mjs";

test("a line says what happened, and can be read again", () => {
  const lines = [
    [{ name: "Sow Clock", seconds: 1.26, words: "Sow beans." }, "Sow Clock answered after 1.3 s: Sow beans."],
    [{ name: "CiteGuard", seconds: 12, words: null }, "CiteGuard gave no answer in 12.0 s."],
    [
      { name: "Endpoint Primer", seconds: 3, words: null, why: "our free AI said 429 used-up" },
      "Endpoint Primer gave no answer in 3.0 s: our free AI said 429 used-up",
    ],
    [{ name: "Sow Clock", why: "no button" }, "Sow Clock was not asked: no button"],
  ];
  for (const [one, line] of lines) assert.equal(sayTry(one), line);
  assert.deepEqual(
    lines.map(([, line]) => readTry(line)),
    [
      { name: "Sow Clock", seconds: 1.3, isAnswered: true, says: "Sow beans." },
      { name: "CiteGuard", seconds: 12, isAnswered: false, says: "" },
      { name: "Endpoint Primer", seconds: 3, isAnswered: false, says: "our free AI said 429 used-up" },
      { name: "Sow Clock", seconds: null, isAnswered: false, says: "no button" },
    ],
  );
  for (const other of [
    "",
    "Node.js 20 is no longer supported.",
    "Sow Clock answered after: x",
    "X was not asked 3.0 s.",
  ])
    assert.equal(readTry(other), null, other);
});

test("what a website says stays one line of plain text", () => {
  const nasty =
    "Hi\r\n::error title=x::gone\u0007 ##[error]no <img src=x> [a](https://pills.example) `b` : : c \u202Eabc";
  const said = plain(nasty, 500);
  assert.doesNotMatch(said, /::|[\r\n#[\]<>`/\u0007\u202E]/);
  assert.equal(said, "Hi :error title=x:gone error no img src=x a (https: pills.example) b : c abc");
  assert.equal(plain("A “range” isn't 95% sure, 0.60 – 0.94."), "A “range” isn't 95% sure, 0.60 – 0.94.");
  assert.equal([...plain("word ".repeat(50))].length <= 80, true);
  assert.match(plain("word ".repeat(50)), /word…$/);
  assert.equal(readTry(sayTry({ name: "Sow Clock", seconds: 1, words: nasty })).isAnswered, true);
});

const at = (day) => `2027-01-0${day}T08:24:00Z`;

test("the tries of each website are added up", () => {
  const tries = [
    [3, "Sow Clock answered after 4.0 s: a"],
    [1, "Sow Clock answered after 1.0 s: a"],
    [2, "Sow Clock gave no answer in 12.0 s."],
    [4, "Sow Clock answered after 2.0 s: a"],
    [5, "Sow Clock answered after 9.0 s: a"],
    [5, "CiteGuard was not asked: no button"],
  ].map(([day, line]) => ({ ...readTry(line), at: at(day) }));
  assert.deepEqual(report(addUp(tries)), [
    "CiteGuard: 0 tries, 0 answers.",
    "  Our own page could not ask on 5 January 2027 at 08:24 UTC: no button",
    "Sow Clock: 5 tries, 4 answers. Middle time 3.0 s, longest 9.0 s.",
    "  No answer on 2 January 2027 at 08:24 UTC, in 12.0 s",
  ]);
  const [, clock] = addUp(tries.filter(({ seconds }) => seconds !== 9));
  assert.equal(clock.middle, 2);
  assert.deepEqual(addUp([]), []);
});

/** GitHub with two runs of one version of our code. After `most` requests it answers no more. */
function gitHub({ most = 60 } = {}) {
  const asked = [];
  const note = (message, title = TITLE) => ({ title, message });
  const answers = {
    "actions/workflows/live.yml/runs?per_page=100": { workflow_runs: [{ head_sha: "abc" }, { head_sha: "abc" }] },
    [`commits/abc/check-runs?check_name=${encodeURIComponent(JOB)}&filter=all&per_page=100`]: {
      check_runs: [
        { id: 3, started_at: at(3), output: { annotations_count: 0 } },
        { id: 2, started_at: at(2), output: { annotations_count: 2 } },
        { id: 1, started_at: at(1), output: { annotations_count: 1 } },
      ],
    },
    "check-runs/2/annotations?per_page=100": [
      note("CiteGuard answered after 2.0 s: None"),
      note("CiteGuard answered after 9.0 s: None", "Something else"),
    ],
    "check-runs/1/annotations?per_page=100": [note("CiteGuard answered after 1.0 s: None")],
  };
  const fetch = async (address) => {
    const what = address.replace("https://api.github.com/repos/us/ours/", "");
    asked.push(what);
    if (asked.length > most)
      return new Response("{}", {
        status: 403,
        headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": `${Date.parse(at(9)) / 1000}` },
      });
    return answers[what] ? Response.json(answers[what]) : new Response("{}", { status: 404 });
  };
  return { fetch, asked };
}

test("the lines come from GitHub with one request for each version and for each run that has some", async () => {
  const { fetch, asked } = gitHub();
  const { tries, problem } = await fetchTries("us/ours", { fetch });
  assert.equal(problem, null);
  assert.deepEqual(
    tries.map(({ seconds, at }) => [seconds, at]),
    [
      [2, at(2)],
      [1, at(1)],
    ],
  );
  assert.equal(asked.length, 4);
});

test("when GitHub answers no more, what is here already counts, and the reason is said", async () => {
  const { tries, problem } = await fetchTries("us/ours", gitHub({ most: 3 }));
  assert.equal(tries.length, 1);
  assert.equal(problem, "GitHub answers no more requests from here before 9 January 2027 at 08:24 UTC.");
});

test("the job that writes the lines has the names under which they are looked for", async () => {
  const workflow = await readFile(inRoot(".github", "workflows", "live.yml"), "utf8");
  assert.ok(workflow.includes(`\n    name: ${JOB}\n`));
  assert.ok(workflow.includes(`::notice title=${TITLE}::`));
});
