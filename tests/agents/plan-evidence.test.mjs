// What the evidence desk says to any website that asks what to do in the months around the operation: only
// where a study helped people do something, and that bad nights are common.

import assert from "node:assert/strict";
import test from "node:test";
import { openBridge } from "./helpers/bridge.mjs";

const { home, plan } = await openBridge("evidence");
const wants = (joint, goal) =>
  `What should somebody do before and after a new ${joint}, month by month? They want ${goal}.`;
const said = async (about) => (await plan(about)).lines.map(({ when, ref, do: { en } }) => `${ref} ${when}: ${en}`);

test("a goal that a study helped with has a line", async () => {
  const always = "E20 before: Ask for exercises now. They helped others a bit.";
  assert.deepEqual(await said(wants("knee", "to walk further")), [
    always,
    "E06 weeks 6 to 12: Ask a therapist to practise walking with you.",
  ]);
  assert.deepEqual(await said(wants("knee", "to trust the knee")), [
    always,
    "E09 weeks 6 to 12: Ask a therapist about training your balance.",
  ]);
  assert.deepEqual(await said(wants("knee", "to kneel")), [
    // Asked before the operation, and of the surgeon: whoever gets a full new knee is to ask, too.
    "E01 before: Ask your surgeon about a kneeling lesson. It was tested after a partial new knee, not a full one.",
    always,
  ]);
  assert.deepEqual(await said(wants("hip", "to walk further")), [
    "E11 weeks 6 to 12: Ask a therapist about walking lessons.",
  ]);
});

test("bad nights get better for knees. For hips alone the study was not clear, so the line says less", async () => {
  assert.ok(
    (await said(wants("knee", "to sleep at night"))).includes(
      "E16 weeks 2 to 6: Bad nights are common. Later there are fewer.",
    ),
  );
  assert.deepEqual(await said(wants("hip", "to sleep at night")), [
    "E16 weeks 2 to 6: Bad nights are still common a month after it.",
  ]);
});

test("where no study helped, the desk says so and names its page", async () => {
  const { report, lines } = await plan(wants("hip", "to put on socks"));
  assert.deepEqual(lines, []);
  assert.equal(
    report,
    `The evidence desk has nothing for the months around the operation that fits this. All it has: ${home}`,
  );
});
