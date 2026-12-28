// What must not go to another website: names, addresses, ages, dates and the like.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { isPersonal } = await load("shared/agents/personal.js");

test("a name, an age, an address, a date or a way to reach somebody is personal", () => {
  for (const [text, language] of [
    ["What did Dr Smith mean by that?"],
    ["what does dr smith mean"],
    ["Is Mr Patel any good with knees?"],
    ["Can Margaret kneel after it?"],
    ["My name is Joan, when can I drive?"],
    ["When can I drive? I live in Leeds"],
    ["i live in leeds and im alone"],
    ["LS1 3EX when can they come"],
    ["Can I go to Benidorm after it?"],
    ["I'm 71, when can I kneel?"],
    ["I was born in 1953. Can I still ski?"],
    ["My op is on 14 March, what do I need?"],
    ["ring me on 07700 900123"],
    ["mail joan@example.org"],
    ["¿Qué ayuda? Me llamo Ana"],
    ["Quand est-ce que Sophie pourra marcher ?", "fr"],
    ["Was hat Dr. Müller gemeint?", "de"],
    ["Frau Schmidt fragt, wann sie knien darf", "de"],
    ["王医生说我可以跪吗", "zh"],
  ])
    assert.ok(isPersonal(text, language), text);
});

test("an ordinary question is not", () => {
  for (const [text, language] of [
    ["When can I drive again?"],
    ["What do I need ready at home? I live on my own"],
    ["My dr said never to kneel. Is that right?"],
    ["Can I drive after 6 weeks?"],
    ["is the 90 degree rule proven"],
    ["Should I call 111 or 999?"],
    ["What does NICE say about exercises?"],
    ["My GP told me to wait. What helps?"],
    ["WHEN CAN I KNEEL AGAIN"],
    ["I'm in pain at night. What helps?"],
    ["I live in a flat with stairs. How do I manage?"],
    ["Can I sit in the garden by Easter?"],
    ["Is it OK to use a Zimmer frame?"],
    ["What helps? I've had it done in May."],
    ["Wann darf ich nach der Operation wieder Auto fahren?", "de"],
    ["¿Cuándo puedo conducir?", "es"],
    ["Kiedy mogę prowadzić samochód?", "pl"],
    ["Ameliyattan sonra ne zaman araba kullanabilirim?", "tr"],
    ["手术后我什么时候可以开车？", "zh"],
    ["Quand pourrai-je conduire ? J'habite seule.", "fr"],
  ])
    assert.ok(!isPersonal(text, language), text);
});
