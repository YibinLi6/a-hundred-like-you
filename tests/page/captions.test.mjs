// How the parts of a caption become what stands in the guide's bar and what a screen reader hears. The
// browser's part is small here: elements that hold others.

import assert from "node:assert/strict";
import test from "node:test";
import { inTheirLanguage, inWords, nodesOf, spokenOf, textOf } from "../../shared/ui/parts.js";
import { Sentence } from "../../shared/ui/translate.js";

class Element {
  nodeType = 1;
  childNodes = [];
  constructor(tag) {
    this.tag = tag;
  }
  append(...nodes) {
    this.childNodes.push(...nodes);
  }
  setAttribute() {}
  addEventListener() {}
  get textContent() {
    return this.childNodes.map((node) => node.data ?? node.textContent ?? node).join("");
  }
}
globalThis.document = {
  createElement: (tag) => new Element(tag),
  createTextNode: (data) => ({ nodeType: 3, data, after() {}, remove() {} }),
};

const TITLE = "If you live alone, plan the first days early";
const card = (ref) => (ref === "H04" ? { title: TITLE, href: "#H04" } : null);
const text = (words, lang) => ({ type: "text", text: words, ...(lang && { lang }) });
/** Nodes as a test can read them: "words", "en: words" when they are marked as English, and "<a> words". */
const read = (nodes) =>
  nodes
    .flatMap((node) => {
      if (node instanceof Sentence)
        return node.pieces.map((piece) => (piece.pieces ? `${piece.lang}: ${piece.pieces.join("")}` : piece));
      return node.nodeType ? `<${node.tag}> ${node.textContent}` : node;
    })
    .filter(Boolean);

const SPANISH = [
  text("El mostrador de recuperación dice: "),
  text("Plan early ", "en"),
  { type: "card", ref: "H04" },
  text(". ", "en"),
  text("Esto está en inglés."),
];

test("English words in a caption of another language are marked, and what is around them isn't", () => {
  assert.deepEqual(read(nodesOf(SPANISH, { card })), [
    "El mostrador de recuperación dice: ",
    "en: Plan early ",
    "(",
    `<a> ${TITLE}`,
    ")",
    "en: . ",
    "Esto está en inglés.",
  ]);
});

test("a title in front of its reference is shown once, as the link, whichever language it is marked with", () => {
  for (const lang of [undefined, "en"]) {
    const nodes = nodesOf([text(`Dice: "${TITLE}" `, lang), { type: "card", ref: "H04" }, text(".", lang)], { card });
    assert.deepEqual(read(nodes), lang ? ["en: Dice: ", `<a> ${TITLE}`, "en: ."] : ["Dice: ", `<a> ${TITLE}`, "."]);
  }
});

test("behind other words a title has brackets of its own, and behind brackets, too", () => {
  for (const words of [
    "Ask your surgeon first ",
    "Tell the DVLA (they keep the licences) ",
    "请告诉DVLA（管驾照的机构） ",
  ]) {
    assert.deepEqual(read(nodesOf([text(words), { type: "card", ref: "H04" }], { card })), [
      words,
      "(",
      `<a> ${TITLE}`,
      ")",
    ]);
  }
});

test("what an agent writes in a language that the page doesn't speak is marked, however short a part of it is, and a title isn't", () => {
  const german = [
    text("Von 100 Menschen konnten "),
    { type: "number", value: "12" },
    text(" wieder knien. "),
    { type: "card", ref: "H04" },
    text("."),
  ];
  assert.deepEqual(read(nodesOf(inTheirLanguage(german), { card })), [
    "de: Von 100 Menschen konnten ",
    "<b> 12",
    "de:  wieder knien. ",
    `<a> ${TITLE}`,
    "de: .",
  ]);
  for (const plain of [[text("Of 100 people 12 could kneel again.")], [text("OK")]])
    assert.equal(inTheirLanguage(plain), plain, "nothing to mark, or nobody can tell");
  assert.deepEqual(
    inTheirLanguage(SPANISH).map(({ lang }) => lang),
    ["es", "en", undefined, "en", "es"],
    "what is marked already stays as it is",
  );
});

test("a reference that stands for nothing on the page leaves no trace", () => {
  assert.deepEqual(read(nodesOf([text("Plan early "), { type: "card", ref: "H99" }, text("and rest.")], { card })), [
    "Plan early ",
    "and rest.",
  ]);
});

test("a caption can end behind any word, and what is left keeps its mark", () => {
  assert.deepEqual(read(inWords(nodesOf(SPANISH, { card })).slice(0, 7)), [
    "El ",
    "mostrador ",
    "de ",
    "recuperación ",
    "dice: ",
    "en: Plan ",
    "en: early ",
  ]);
  assert.equal(
    inWords(nodesOf(SPANISH, { card }))
      .map((one) => one.textContent ?? String(one))
      .join(""),
    nodesOf(SPANISH, { card })
      .map((one) => one.textContent ?? String(one))
      .join(""),
  );
});

test("a screen reader gets the same words without a link, and knows which are English", () => {
  assert.deepEqual(
    read(spokenOf(SPANISH, { card }))
      .filter((one) => !one.startsWith?.("<"))
      .slice(0, 3),
    ["El mostrador de recuperación dice: ", "en: Plan early ", "("],
  );
  assert.equal(
    spokenOf([text("Plan early "), { type: "card", ref: "H04" }], { card }),
    `Plan early (${TITLE})`,
    "nothing is marked: a text will do",
  );
  assert.equal(
    textOf(SPANISH, { card }),
    `El mostrador de recuperación dice: Plan early (${TITLE}). Esto está en inglés.`,
  );
});

test("what is left out of a caption joins nothing, to the eye or to the ear", () => {
  const missing = { type: "card", ref: "H99" },
    five = { type: "number", value: 5 };
  const heard = (...parts) => textOf(parts, { card });
  for (const between of [missing, { type: "unknown", ref: "x" }]) {
    assert.equal(heard(text("Around 8"), between, text("5 had")), "Around 8 5 had");
    assert.equal(heard(text("Around 8"), between, five, text(" of 100")), "Around 8 5 of 100");
    assert.equal(heard(five, between, five), "5 5");
    assert.equal(heard(text("It may help"), between, text(".")), "It may help.");
  }
  assert.equal(heard(text("Around 8"), { type: "struck", text: "2" }, five, text(" of 100")), "Around 8 5 of 100");
  assert.equal(heard(five, missing, { type: "card", ref: "H04" }), `5 ${TITLE}`);
  assert.equal(heard(text("Plan early"), missing, { type: "card", ref: "H04" }), `Plan early(${TITLE})`);
});
