// Signs as families and patients put them, and everyday sentences next to them that must stay quiet.

import assert from "node:assert/strict";
import { test } from "node:test";
import { urgentSign } from "../../shared/agents/urgent.js";

const HEARD = {
  attack: [
    "Dad's mouth is a bit droopy on and off today",
    "Sometimes her mouth droops, and then it is fine again",
    "He has a droopy right side of his mouth at times",
    "Since this morning I have had a facial palsy",
  ],
  confusion: [
    "Dad had a knee replacement on Monday and he is very spaced out",
    "My wife had hip surgery and she has become a bit delusional",
    "My husband is confused after his hip replacement",
    "She had a total knee replacement and she is very confused",
  ],
  wound: [
    "There are red streaks going up from the wound",
    "The redness is spreading down my leg",
    "Now there are thin red lines spreading from the incision",
  ],
  worse: ["It gets worse every day and I feel awful. I think it is an infection."],
  despair: ["My life feels like a prison I can't get out of", "I hate who I've become"],
};

const QUIET = [
  "I hate my life with this knee, I can't even garden",
  "I'm confused about when to stop my tablets before my hip replacement",
  "He is delusional if he thinks he will be dancing after his hip op",
  "She is confused by the leaflet about her knee replacement",
  "My mouth has been lopsided for years, can I still have the operation?",
  "The redness has gone now",
  "Does redness usually spread after a knee replacement?",
  "My knee gets a bit worse every day and I can't wait for the operation",
  "Being on crutches is like a prison",
  "Morphine made me feel spaced out",
];

test("what a family tells about somebody is heard", async () => {
  for (const [id, texts] of Object.entries(HEARD))
    for (const text of texts) assert.equal((await urgentSign(text))?.id, id, text);
});

test("everyday sentences next to them stay quiet", async () => {
  for (const text of QUIET) assert.equal((await urgentSign(text))?.id ?? null, null, text);
});

test("somebody who is not herself after an operation is for 999", async () => {
  assert.equal((await urgentSign("Gran had her hip operation yesterday and she is really not herself"))?.call, "999");
});
