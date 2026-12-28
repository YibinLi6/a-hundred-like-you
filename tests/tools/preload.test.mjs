// Naming in a page all files that its scripts import.

import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { preload } from "../../tools/preload.mjs";

/** Writes these files into a folder, names what they import, and returns the pages. */
async function named(t, files) {
  const folder = await mkdtemp(path.join(tmpdir(), "preload-"));
  t.after(() => rm(folder, { recursive: true }));
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(folder, file)), { recursive: true });
    await writeFile(path.join(folder, file), text);
  }
  await preload(folder);
  const pages = Object.keys(files).filter((file) => file.endsWith(".html"));
  return {
    folder,
    pages: Object.fromEntries(
      await Promise.all(pages.map(async (file) => [file, await readFile(path.join(folder, file), "utf8")])),
    ),
  };
}

const link = (file) => `<link rel="modulepreload" href="${file}">`;

test("a page names everything its script imports, in the order in which a browser would learn of it", async (t) => {
  const { pages } = await named(t, {
    "index.html": '<head>\n<script type="module" src="js/main.js"></script>\n</head>',
    "js/main.js": 'import { a } from "./a.js";\nimport "../ui/b.js";\nimport {\n  c,\n  d,\n} from "./c.js";\n',
    "js/a.js": 'export { e } from "./deep/e.js";\nexport * from "./c.js";\n',
    "js/c.js": 'import { a } from "./a.js"; // in a circle\n',
    "js/deep/e.js": 'import { f } from "../../../../f.js";\n',
    "ui/b.js": "",
    "f.js": "",
  });
  const names = ["js/a.js", "ui/b.js", "js/c.js", "js/deep/e.js", "f.js"];
  assert.equal(
    pages["index.html"],
    `<head>\n<script type="module" src="js/main.js"></script>\n${names.map(link).join("\n")}\n</head>`,
  );
});

test("what is loaded later, or only looks like an import, is not named", async (t) => {
  const { pages } = await named(t, {
    "index.html": '<script type="module" src="main.js"></script>',
    "main.js":
      'const later = () => import("./later.js");\n// import "./never.js";\nconst text = "say import";\n  import { a } from "./a.js";\n',
    "a.js": 'const importance = "./never.js";\nexport const from = "./never.js";\n',
  });
  assert.equal(pages["index.html"], `<script type="module" src="main.js"></script>\n${link("a.js")}`);
});

test("scripts that the page names itself bring their own files, and no file is named twice", async (t) => {
  const files = {
    "index.html": `<script type="module" async src="early.js"></script>\n<template>${link("rest.js")}</template>\n<script type="module" src="main.js"></script>`,
    "early.js": "",
    "main.js": 'import "./early.js";\nimport "./shared.js";\n',
    "rest.js": 'import "./shared.js";\nimport "./more.js";\n',
    "shared.js": "",
    "more.js": 'import "./main.js";\n',
  };
  const { folder, pages } = await named(t, files);
  assert.equal(
    pages["index.html"],
    `<script type="module" async src="early.js"></script>\n<template>${link("rest.js")}\n${link("more.js")}</template>\n<script type="module" src="main.js"></script>\n${link("shared.js")}`,
  );
  await preload(folder);
  assert.equal(
    await readFile(path.join(folder, "index.html"), "utf8"),
    pages["index.html"],
    "a second time changes nothing",
  );
});

test("names lead from the page's own folder, and pages that aren't ours stay as they are", async (t) => {
  const script = '<script type="module" src="../js/desk.js"></script>',
    theirs = '<script type="module" src="../../js/desk.js"></script>';
  const { pages } = await named(t, {
    "r1h/index.html": script,
    "r1h/bridge/action-bridge.html": theirs,
    "sources.html": "<p>No script.</p>",
    "js/desk.js": 'import "./line.js";\n',
    "js/line.js": "",
  });
  assert.deepEqual(pages, {
    "r1h/index.html": `${script}\n${link("../js/line.js")}`,
    "r1h/bridge/action-bridge.html": theirs,
    "sources.html": "<p>No script.</p>",
  });
});
