// A caption with more words than it has room for. shared/ui/guide-caption.js measures the room, and this
// decides where the words end.

import assert from "node:assert/strict";
import { test } from "node:test";
import { cutAt, piecesOf } from "../../shared/ui/cut.js";

/** What stays of a text when only so many words have room, and so many if the bar grows. */
const kept = (text, most, grown = most) => {
  const pieces = piecesOf(text);
  return pieces
    .slice(
      0,
      cutAt(pieces, most, (count) => count <= grown),
    )
    .join("");
};

test("a sentence with a number is shown whole or not at all", () => {
  const text = "All hospitals together: 17 of 100 could. 36 more could, but with more difficulty. 47 could not.";
  for (const most of [7, 8, 10, 13])
    assert.equal(kept(text, most), "All hospitals together: 17 of 100 could. ", `${most} words`);
  assert.equal(kept(text, 14), "All hospitals together: 17 of 100 could. 36 more could, but with more difficulty. ");
  assert.equal(kept("Yes. In a study of 122 people more than twice as many could, but with help.", 9), "Yes. ");
  assert.equal(
    kept(text, 7, 100),
    "All hospitals together: 17 of 100 could. ",
    "that says enough, and the bar stays low",
  );
});

test("a short first sentence doesn't stand there alone when there is room for the next one", () => {
  const text =
    "Yes. It can be tried when the wound has healed and the knee bends well enough. Ask your physiotherapist first.";
  assert.equal(kept(text, 9, 16), "Yes. It can be tried when the wound has healed and the knee bends well enough. ");
  assert.equal(kept(text, 9), "Yes. ");
  assert.equal(kept(text, 17), "Yes. It can be tried when the wound has healed and the knee bends well enough. ");
});

test("a sentence without room is there whole if the bar can grow, or it ends behind a clause", () => {
  const blocked = "The evidence desk did not answer, so I don't know what it would say. Please try again in a moment.";
  assert.equal(kept(blocked, 9, 14), "The evidence desk did not answer, so I don't know what it would say. ");
  assert.equal(kept(blocked, 9, 13), "The evidence desk did not answer, ");
  const heard = "I heard “kneel in my garden again” and “sleep through the night”. If that is right, go on.";
  assert.equal(kept(heard, 10), "I heard “kneel in my garden again” ");
  assert.equal(kept("Ich habe „im Garten knien“ und „wieder tanzen“ gehört.", 6), "Ich habe „im Garten knien“ ");
  assert.equal(kept("我们的医学研究网页没有回答，所以我不知道它会说什么。", 16), "我们的医学研究网页没有回答，");
});

test("no caption ends in the middle of somebody's own words, even where a sentence of theirs does", () => {
  const riding =
    "Nobody was asked about “I love riding. Can I go on after a new hip?”. The closest question is about walking.";
  assert.equal(kept(riding, 9, 15), "Nobody was asked about “I love riding. Can I go on after a new hip?”. ");
  assert.equal(kept(riding, 9), "Nobody was asked about “I love riding. Can I ");
  const reiten = "Danach wurde niemand gefragt: „Ich reite gern. Geht das wieder?“ Am nächsten kommt das Gehen.";
  assert.equal(kept(reiten, 8, 10), "Danach wurde niemand gefragt: „Ich reite gern. Geht das wieder?“ ");
  assert.equal(
    kept("没有人被问过“我喜欢骑马。还能骑吗？”。最接近的是走路。", 14, 19),
    "没有人被问过“我喜欢骑马。还能骑吗？”。",
  );
});

test("where none of that has room, the first sentence is cut anywhere", () => {
  assert.equal(kept("The figure on this page is for everybody operated on here.", 5), "The figure on this page ");
  assert.equal(
    kept("After that, nobody knows how many people could still do it.", 9),
    "After that, nobody knows how many people could still ",
    "two words say nothing",
  );
  assert.equal(kept("有多少残疾女性能跪下？", 0), "");
});

test("Chinese has no spaces: a text ends behind any sign, but not in front of a comma or inside a number", () => {
  const text = "有些人从来不试。每100个像您这样的人中，有12人能跪下再站起来。请先问问您的理疗师（physiotherapist）。";
  assert.equal(piecesOf(text).join(""), text);
  for (const piece of piecesOf(text)) assert.doesNotMatch(piece, /^[，。）]/, piece);
  assert.ok(piecesOf(text).includes("有12人"));
  assert.equal(kept(text, 5), "有些人从来");
  for (const most of [8, 12, 20]) assert.equal(kept(text, most), "有些人从来不试。", `${most} signs`);
});
