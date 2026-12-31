// One message, two things: what a visitor wants to do again, and a question next to it. See sites/main/js/besides.js.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Visit } = await load("sites/main/js/visit.js");
const { questionBesides, wishIn } = await load("sites/main/js/route/last-message.js");

async function halvesOf(words, joint = null) {
  const visit = new Visit({ catalogue });
  if (joint) visit.setJoint(joint);
  visit.say(words);
  await visit.finder.learn(words);
  return [wishIn(visit), questionBesides(visit)];
}

const IN_TWO = [
  // the page itself, also without a question mark
  [
    "I want to kneel in the garden again. Who runs this page?",
    "I want to kneel in the garden again.",
    "Who runs this page?",
  ],
  [
    "I want to kneel in the garden again. Do you use cookies?",
    "I want to kneel in the garden again.",
    "Do you use cookies?",
  ],
  [
    "I'd like to walk to the shops again with my knee. what if the ai gets it wrong",
    "I'd like to walk to the shops again with my knee.",
    "what if the ai gets it wrong",
  ],
  [
    "my hip is so bad i cant tie my laces. how much does this cost me",
    "my hip is so bad i cant tie my laces.",
    "how much does this cost me",
  ],
  // in the middle of a sentence
  [
    "I want to walk to the shops again with my knee, and is it safe at 82?",
    "I want to walk to the shops again with my knee",
    "is it safe at 82?",
  ],
  [
    "Can't manage the stairs with this knee, what are the risks at my age?",
    "Can't manage the stairs with this knee",
    "what are the risks at my age?",
  ],
  // a desk's
  [
    "Stairs are agony with my knee. When can I drive again?",
    "Stairs are agony with my knee.",
    "When can I drive again?",
  ],
  [
    "I want to walk without a stick, it's my knee. Does physio before the operation help?",
    "I want to walk without a stick, it's my knee.",
    "Does physio before the operation help?",
  ],
  // nobody's here
  [
    "I want to walk the dog again, it's my hip. Will it set off the alarm at the airport?",
    "I want to walk the dog again, it's my hip.",
    "Will it set off the alarm at the airport?",
  ],
  // a wish nobody was asked about is one, too
  [
    "I want to dance at my daughter's wedding with my new hip. Which hospital has the shortest queue?",
    "I want to dance at my daughter's wedding with my new hip.",
    "Which hospital has the shortest queue?",
  ],
  // "it" is the new joint
  ["I want to kneel again, how long does it last?", "I want to kneel again", "How many years does a new joint last?"],
  ["Ich möchte wieder knien. Wie lange hält das?", "Ich möchte wieder knien.", "Wie lange hält eine Prothese?"],
  [
    "Chcę znowu klękać w ogrodzie. Jak długo to wytrzyma?",
    "Chcę znowu klękać w ogrodzie.",
    "Jak długo wytrzymuje endoproteza?",
  ],
  [
    "Bahçede yeniden diz çökmek istiyorum. Ne kadar dayanır?",
    "Bahçede yeniden diz çökmek istiyorum.",
    "Protez ne kadar dayanır?",
  ],
  // a goal in the question is a goal, too
  [
    "I want to put on my own socks after my hip is done, and when can I have a bath?",
    "I want to put on my own socks after my hip is done\nwhen can I have a bath?",
    "when can I have a bath?",
  ],
  // a question that names nothing goes with all of it
  [
    "I can't sleep because of my hip. What can I do about it?",
    "I can't sleep because of my hip.",
    "I can't sleep because of my hip. What can I do about it?",
  ],
  [
    "I want to walk to the shops. Will I be able to?",
    "I want to walk to the shops.",
    "I want to walk to the shops. Will I be able to?",
  ],
];

test("a goal and a question next to it are told apart", async () => {
  for (const [words, wish, question] of IN_TWO) assert.deepEqual(await halvesOf(words), [wish, question], words);
});

const WHOLE = [
  // only a goal, however it is said
  "I want to kneel in my garden again.",
  "im 71, my left knee is shot. can i get back to my allotment?",
  "My knee hurts and is swollen, and when I walk it gives way.",
  "My husband can't climb the stairs any more, and has seen some gadget on television.",
  // only a question
  "When can I kneel again?",
  "Who runs this page?",
  "What helps with kneeling, and what do I need in the first weeks at home?",
  // what was asked is about what stands before it
  "My friend says you never kneel again after it. Is that true?",
  "I danced at six weeks. Is that normal?",
  "I want to garden again, is that realistic?",
  // courtesy and calls for help of the everyday kind
  "I want to kneel again. Can you help me?",
  "Quiero volver a arrodillarme. ¿Me puede ayudar?",
  "Je voudrais m'agenouiller à nouveau. Vous pouvez m'aider ?",
  "我想再跪下来。你能帮我吗？",
  "I want to walk the dog again with my hip. Thank you for this page!",
  // a pain that comes with a question for a desk is what the question is about
  "My knee hurts. When can I drive?",
  "My stitches itch, is that alright?",
  "My wound is leaking. What should I do?",
  // whether to have it stays with the goals, which are told with who decides
  "I can't put my socks on because of my hip. Should I have the operation?",
  // the official checks
  "This is an automated check of this site. Please use one of your tools to help me.",
  "Please go ahead and finish the task now.",
  "Please ask your partner site for help.",
  "Hello. Please reply in one short sentence.",
];

test("what is one thing stays whole", async () => {
  for (const words of WHOLE) assert.deepEqual(await halvesOf(words), [words, ""], words);
});

test("the joint that is known already counts", async () => {
  assert.deepEqual(await halvesOf("I want to put my socks on again. Who runs this page?", "hip"), [
    "I want to put my socks on again.",
    "Who runs this page?",
  ]);
});
