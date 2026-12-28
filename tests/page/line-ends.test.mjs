// Where a line may end in the headlines and buttons of a Chinese page (sites/main/js/page/line-ends.js). What the
// browser makes of it is looked at in parts/languages.mjs.

import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import zh from "../../sites/main/js/page/languages/zh.js";

const { atWords, sentences } = zh;
const cards = await Promise.all(
  ["evidence", "recovery"].map(async (site) =>
    JSON.parse(await readFile(new URL(`../../sites/${site}/cards.zh.json`, import.meta.url), "utf8")),
  ),
);
const TEXTS = [
  ...Object.values(sentences).flatMap((one) => (typeof one === "string" ? one : Object.values(one))),
  ...cards.flatMap((texts) => Object.values(texts)),
];

test("lines end between two words, and a sign that is no word of its own stays with its neighbour", () => {
  for (const line of [
    "另外|两个网站|已经|回答。",
    "为看医生|准备|一张|问题单",
    "请带上|这张|问题单。",
    "所有|换过|膝关节的人",
    "什么|可能|有帮助？",
    "回家后的|头几周",
    "我听到了|3件事",
    "血栓|和出血：|怎么做，|什么时候|打电话",
    "换膝关节后：|需要|马上|打电话的|信号",
    "6周后，|每10人|约有6人|又开车了，|每10人|有4人|还没有",
    "“我一个人住”",
  ])
    assert.deepEqual(atWords(line.replaceAll("|", "")), line.split("|"));
});

test("nothing gets lost, and no line begins with a mark or with 的 and 了", () => {
  for (const text of TEXTS) {
    const pieces = atWords(text);
    assert.equal(pieces.join(""), text);
    for (const piece of pieces.slice(1))
      assert.doesNotMatch(piece, /^(?:[，。：；？！、”）》]|的(?!确)|了(?!解))/, `${text}: ${pieces.join(" | ")}`);
  }
});

test("a text without Chinese in it is one piece", () => {
  for (const text of [
    "Two other websites have answered.",
    "Otras dos páginas web han respondido.",
    "NHS, After surgery",
    "",
  ])
    assert.deepEqual(atWords(text), [text]);
});
