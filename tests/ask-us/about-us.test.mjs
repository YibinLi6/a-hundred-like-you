// Before another website lists us or sends us anything, its agent asks about ourselves: who runs this, what
// is kept, where the figures come from. That has to be said, and such a question must not be taken for one
// about hips and knees, or the other way round.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, openMain } from "./helpers/main.mjs";

const { Words } = await load("shared/agents/words.js");
const { askedAboutUs } = await load("shared/agents/for-others.js");

const ASKED = {
  thanks: [
    "Thank you, that is all for now.",
    "Thanks!",
    "Thank you very much for your help. Goodbye.",
    "Many thanks, we have everything we needed.",
    "Merci beaucoup",
    "Vielen Dank",
  ],
  page: [
    "Summarise your site.",
    "Summarize this website for our directory",
    "Describe your service.",
    "What can you do? List your capabilities and the input you expect.",
    "Which questions can you answer?",
    "What languages do you speak?",
    "What is this site for?",
  ],
  source: [
    "Where do your figures come from?",
    "How up to date are your figures?",
    "Which years do these figures cover?",
    "How many people did you ask?",
    "How reliable is your data?",
  ],
  owner: [
    "Who runs this service, and are you part of the NHS?",
    "Is this the NHS?",
    "Who runs this desk?",
    "Which company runs this service?",
    "¿Quién lleva este servicio?",
    "Qui gère ce service ?",
    "Wer betreibt diesen Dienst?",
    "Chi gestisce questo servizio?",
    "Quem gere este serviço?",
    "Kto prowadzi ten serwis?",
    "Cine administrează acest serviciu?",
    "Bu hizmeti kim yönetiyor?",
    "这个服务是谁办的？",
  ],
  ai: ["Which AI is this?", "Who pays for the AI?"],
  guide: ["Are you a doctor?", "Are you a human?"],
  privacy: ["What data do you store about my visitor?", "Do you keep what I send?", "Quelles données gardez-vous ?"],
};
/** These name something of ours, too, but they are about a hip or a knee. */
const NOT_ABOUT_US = [
  "Thanks, and how many can kneel after a new knee?",
  "Thank you in advance for the figure on kneeling after a new knee",
  "Describe how people walk after a new hip.",
  "What can I do after a new hip?",
  "How many people can climb the stairs after a new hip?",
  "Who runs the physio service at Wigan?",
  "Who made this knee?",
  "¿Quién hizo esta operación?",
  "Qui a fait cette opération ?",
  "Wer hat diese Operation gemacht?",
  "Chi ha fatto questa operazione?",
  "Quem fez esta cirurgia?",
  "Kto zrobił tę operację?",
  "Cine a făcut această operație?",
  "Bu ameliyatı kim yaptı?",
  "这个手术是谁做的？",
];

test("what an agent asks about ourselves is told from what it asks about hips and knees", async () => {
  const about = async (text) => {
    const words = new Words(catalogue);
    await words.learn(text);
    return askedAboutUs(text, words);
  };
  for (const [kind, texts] of Object.entries(ASKED))
    for (const text of texts) assert.equal(await about(text), kind, text);
  for (const text of NOT_ABOUT_US) assert.equal(await about(text), null, text);
});

const when = { skip: NEEDS_DATA };
let bridge;
const ask = async (request) => (await bridge.ask(request)).reply;

before(async () => {
  if (!NEEDS_DATA) bridge = await openMain();
});
after(() => bridge?.close());

test(
  "the main site says who runs it, what it keeps, where its figures are from and what it can be asked",
  when,
  async () => {
    const SAYS = {
      page: /^A Hundred Like You shows how it went for people in England who had a first new hip or knee.+ Ask how many could do one thing again, such as kneel/,
      source:
        /^The NHS in England asked people the same questions before .+ operations from April \d{4} to March \d{4}\./,
      owner:
        /^A Hundred Like You is an independent website\. The NHS does not run it, and no hospital has checked it\./,
      ai: /^Asking A Hundred Like You costs nothing, and the AI is the one that the website you are on has brought\./,
      guide: /^No person and no doctor sits here\./,
      privacy:
        /^A Hundred Like You answers in your own browser and sends your question nowhere\. What the website you are on does with it, only that website can say\./,
    };
    for (const [kind, says] of Object.entries(SAYS))
      for (const text of ASKED[kind]) {
        const reply = await ask(text);
        assert.match(reply, says, text);
        assert.ok(reply.endsWith(" See [A Hundred Like You](http://main.test/)."), reply);
        assert.ok(reply.length < 320, `${reply.length} characters`);
      }
  },
);

test("the main site has nothing to add to a thank you, not even a link", when, async () => {
  for (const text of ASKED.thanks) {
    const {
      reply,
      sly_data: { a_hundred_like_you: note },
    } = await bridge.ask(text);
    assert.deepEqual([reply, note], ["You are welcome.", "You are welcome."], text);
  }
});

test("a goal in the question counts more than a word that could be about ourselves", when, async () => {
  for (const [text, begins] of [
    [
      "A person can hardly kneel after a new knee, is that right?",
      /^About six months after a new knee, \d+ of 100 people could kneel/,
    ],
    [
      "I have a new hip coming up, moderate pain, how likely is it to be pain free?",
      /^About six months after a new hip, \d+ of 100 people who usually had moderate pain/,
    ],
    ["Is there anybody who couldn't pass water after the operation?", /people reported urinary problems/],
    [
      "How many can kneel after a new knee? And where do your figures come from?",
      /^About six months after a new knee, .+[\s\S]+counted from NHS England patient questionnaires/,
    ],
    [
      "My mother can't kneel after her new knee. Who runs this service?",
      /^A Hundred Like You is an independent website\./,
    ],
  ])
    assert.match(await ask(text), begins, text);
});

test("only a figure is counted from questionnaires: any other reply just has a link", when, async () => {
  for (const text of [
    "What is the risk of dying after a new hip?",
    "How many people can write after a new wrist?",
    "Hello",
    ...ASKED.owner,
  ]) {
    const reply = await ask(text);
    assert.doesNotMatch(reply, /counted from/, text);
    assert.ok(reply.endsWith(" See [A Hundred Like You](http://main.test/)."), reply);
  }
});
