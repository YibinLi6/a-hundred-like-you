// A translation has to keep the numbers of a sentence: a small model left some out, and that changed
// what the sentence told people to do.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { hasTheSameNumbers } = await load("shared/guard/guard.js");
const LICENCE =
  "The NHS says to wait at least 6 weeks after a new hip, and 3 weeks after a partial knee. Tell the DVLA if you still can't drive 3 months after the operation.";

test("a translation keeps every number, in digits or in words", () => {
  for (const [translation, text] of [
    [
      "El NHS indica esperar al menos 6 semanas después de una cadera nueva y 3 semanas después de una rodilla parcial. Informe al DVLA si todavía no puede conducir 3 meses después de la operación.",
      LICENCE,
    ],
    [
      "El NHS indica esperar al menos seis semanas después de una cadera nueva y tres semanas después de una rodilla parcial. Informe al DVLA si todavía no puede conducir 3 meses después de la operación.",
      LICENCE,
    ],
    ["NHS建议髋关节置换后至少等待6周，部分膝关节置换后至少等待3周。如果手术后三个月仍无法驾驶，请告知DVLA。", LICENCE],
    [
      "Der Schlaf war nach einem Monat nicht besser, nach sechs aber etwas.",
      "Sleep was no better at 1 month, but a little better at 6.",
    ],
    [
      "Nu este clar cât ajută exercițiile după o nouă proteză.",
      "It is not clear how much exercises help after a new knee.",
    ],
    ["Il dolore era minore dopo una sola lezione.", "Pain was less after one lesson."],
  ])
    assert.equal(hasTheSameNumbers(translation, text), true, translation);
});

test("no translation: a number is missing, or there is another one", () => {
  for (const [translation, text] of [
    [
      "Der NHS rät, 6 Wochen nach einer neuen Hüfte und 3 Wochen nach einem Teilersatz zu warten. Informieren Sie die DVLA, wenn Sie nach der Operation immer noch nicht fahren können.",
      LICENCE,
    ],
    ["El NHS indica esperar 4 semanas.", "The NHS says to wait 6 weeks."],
    ["Sleep was better after 12 weeks.", "Sleep was better after some weeks."],
    ["Se lo dijeron 57 personas.", "People said so."],
  ])
    assert.equal(hasTheSameNumbers(translation, text), false, translation);
});
