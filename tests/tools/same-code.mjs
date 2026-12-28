// Reads every script of ours with the parser that Node itself uses, once as we wrote it and once as the build leaves
// it, and says where the code or one of its lines is not the same. That parser can only be had with --expose-internals,
// so comments.test.mjs starts this in a process of its own.

import { createRequire } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { atTheEdge, withoutComments } from "../../tools/comments.mjs";
import { inRoot } from "../../tools/files.mjs";

const { parse } = createRequire(import.meta.url)("internal/deps/acorn/acorn/dist/acorn");
const isPosition = (key) => key === "start" || key === "end" || key === "column";
/** The code as a tree, with the line of each part and without its place in the file. */
const tree = (code) =>
  JSON.stringify(parse(code, { ecmaVersion: "latest", sourceType: "module", locations: true }), (key, value) => {
    if (isPosition(key)) return typeof value === "object" ? { line: value.line } : undefined;
    return typeof value === "bigint" || value instanceof RegExp ? String(value) : value;
  });

const files = ["shared", "sites"]
  .flatMap((folder) => readdirSync(inRoot(folder), { recursive: true }).map((file) => path.join(folder, file)))
  .filter((file) => file.endsWith(".js"));
const different = files.filter((file) => {
  const code = readFileSync(inRoot(file), "utf8");
  return tree(code) !== tree(atTheEdge(withoutComments(code)));
});
console.log(JSON.stringify({ files: files.length, different }));
