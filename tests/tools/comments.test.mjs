// The build empties the lines that only explain our code, and lets the others begin at the left edge. Nothing else may change, and no line may move.

import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { atTheEdge, emptyComments, readScript, staysAsItIs, withoutComments } from "../../tools/comments.mjs";
import { inRoot } from "../../tools/files.mjs";

const comments = (code) => readScript(code).comments.map(([start, end]) => code.slice(start, end));

test("a comment that has its lines to itself becomes as many empty lines", () => {
  const code = "// What it does.\nconst a = 1; // one\n  /**\n   * More.\n   */\nconst b = 2;\n/* c */ const c = 3;\n";
  assert.equal(withoutComments(code), "\nconst a = 1; // one\n\n\n\nconst b = 2;\n/* c */ const c = 3;\n");
  assert.equal(withoutComments("const a = 1;\n// The end."), "const a = 1;\n");
});

test("what only looks like a comment stays: in strings, templates and patterns", () => {
  assert.deepEqual(comments('const a = "// no", b = \'/* no */\', c = "\\"// no";'), []);
  assert.deepEqual(comments("const a = `\n// no\n${ b ? `// no ${ { c } /* yes */ }` : 1 }\n/* no */`; // yes"), [
    "/* yes */",
    "// yes",
  ]);
  assert.deepEqual(comments("const a = /[/*]\\/\\/ no/.test(b) || c / 2 / d; // yes"), ["// yes"]);
  assert.deepEqual(comments("return /'\"`/; // yes"), ["// yes"]);
  const template = "const text = `\n// Written into the page.\n`;\n";
  assert.equal(withoutComments(template), template);
});

test("the terms under which a file may be used stay", () => {
  const code = "// SPDX-License-Identifier: Apache-2.0\n// What it does.\nconst a = 1;\n";
  assert.equal(withoutComments(code), "// SPDX-License-Identifier: Apache-2.0\n\nconst a = 1;\n");
});

test("each line of a script begins at the left edge, but not those of a template", () => {
  const code = 'if (a) {\n  b = `\n    ${\n      c\n    }\n    d`;\n\n  \n\te = "  f";\n}\n';
  assert.equal(atTheEdge(code), 'if (a) {\nb = `\n    ${\nc\n}\n    d`;\n\n\ne = "  f";\n}\n');
});

test("in a style the same goes for /* */, and an address in it is no comment", () => {
  const style =
    "/* The page. */\n.a { color: red; } /* why */\n  /* Two\n     lines. */\n.b { background: url(https://example.org/b.png); }\n";
  assert.equal(
    withoutComments(style, { isStyle: true }),
    "\n.a { color: red; } /* why */\n\n\n.b { background: url(https://example.org/b.png); }\n",
  );
});

test("in a built website the runtime, the kit and the scripts of Check our work keep their comments", async (t) => {
  const folder = mkdtempSync(path.join(tmpdir(), "comments-")),
    code = "// Why.\nlet a;\n";
  t.after(() => rmSync(folder, { recursive: true }));
  const files = {
    "js/a.js": "\nlet a;\n",
    "guard/languages/a.js": "\nlet a;\n",
    "count/count.js": "\nlet a;\n",
    "count/compare.js": code,
    "agents/page-actions.js": code,
    "kit/lib/a.js": code,
    "check/js/a.js": code,
    "runtime/a.js": code,
    "js/a.json": code,
  };
  for (const file of Object.keys(files)) {
    mkdirSync(path.join(folder, path.dirname(file)), { recursive: true });
    writeFileSync(path.join(folder, file), code);
  }
  await emptyComments(folder);
  assert.deepEqual(
    Object.fromEntries(Object.keys(files).map((file) => [file, readFileSync(path.join(folder, file), "utf8")])),
    files,
  );
  writeFileSync(path.join(folder, "js", "a.js"), "const a = `never ends");
  await assert.rejects(emptyComments(folder), /a\.js: a template that never ends/);
});

test("a script that a page asks somebody to read keeps its comments", () => {
  const links = ["", "check/", "kit/"].flatMap((page) =>
    [
      ...readFileSync(inRoot("sites", "main", page, "index.html"), "utf8").matchAll(
        /<a [^>]*href="(?!https?:)([^"#]+\.m?js)"/g,
      ),
    ].map(([, file]) => new URL(file, `http://main.test/${page}`).pathname.slice(1)),
  );
  assert.ok(links.length >= 4, `${links.length} links`);
  assert.deepEqual(
    links.filter((file) => !staysAsItIs(file)),
    [],
  );
});

test("a real parser finds the same code in the same lines, in every script of ours", async (t) => {
  const script = fileURLToPath(new URL("same-code.mjs", import.meta.url));
  const { stdout } = await promisify(execFile)(process.execPath, ["--expose-internals", script], {
    maxBuffer: 1e8,
  }).catch((error) => {
    if (!/Cannot find module 'internal/.test(error.stderr)) throw error;
    return {};
  });
  if (!stdout) return t.skip("this version of Node doesn't hand out its parser");
  const { files, different } = JSON.parse(stdout);
  assert.ok(files > 300, `${files} files`);
  assert.deepEqual(different, []);
});
