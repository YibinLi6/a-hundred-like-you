// Our own form asks how it is today and offers five answers. An assistant that repeats one of them to us,
// word for word or in a sentence of its own, has to be understood: these are our words.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { factsIn } = await load("shared/agents/facts.js");
const { describeGroup } = await load("shared/count/groups.js");
const { unfold } = await load("sites/main/bridge/form.js");
const words = new Words(catalogue);
const asked = catalogue.questions.filter(({ nowQuestion, traits }) => nowQuestion && traits);
const LEVELS = ["0", "1", "2", "3", "4"];

/** The ways in which a request can put it. */
const REQUESTS = {
  "in the form": ({ joint, can }, now) =>
    `New ${joint}. Question: how many ${can}? ${now}. Person: a man. Disability: yes.`,
  "without the word Question": ({ joint, can }, now) =>
    `New ${joint}. How many ${can}? ${now}. Person: a man. Disability: yes.`,
  "before the question": ({ joint, can }, now) =>
    `New ${joint}. ${now}. Question: how many ${can}? Person: a man. Disability: yes.`,
  "in front of it all": ({ joint, can }, now) =>
    `New ${joint}. ${now}. Person: a man. Disability: yes. How many ${can}?`,
};
function reads(question, now, level) {
  for (const [way, request] of Object.entries(REQUESTS)) {
    const text = request(question, now);
    assert.deepEqual(
      factsIn(unfold(text), question, words),
      { facts: { now: level, disability: "yes", sex: "man" }, unclear: [] },
      `${way}: ${text}`,
    );
  }
}

/** The form's question as somebody else would put it: "How long can he walk now, with a stick if he uses one?" */
const ofHim = (text) =>
  [
    [/\bdo you\b/g, "does he"],
    [/\bdid you\b/g, "did he"],
    [/\bCan you\b/g, "Can he"],
    [/\bcan you\b/g, "can he"],
    [/\bif you use one\b/g, "if he uses one"],
    [/\byou usually have\b/g, "he usually has"],
    [/\byou stand\b/g, "he stands"],
    [/\bbother you\b/g, "bother him"],
    [/\byourself\b/g, "himself"],
    [/\byour\b/g, "his"],
  ].reduce((same, [you, he]) => same.replace(you, he), text);

for (const question of asked) {
  test(`${question.id}: the form's question with each of its answers is read`, () => {
    question.answers.forEach((answer, i) => {
      reads(question, `Now: ${question.nowQuestion} ${answer}`, LEVELS[i]);
      reads(question, `Now: ${ofHim(question.nowQuestion)} ${answer}`, LEVELS[i]);
    });
  });

  test(`${question.id}: what our replies say of others is read, too`, () => {
    for (const now of LEVELS) {
      const [, how] = /^people who (.*) before the operation$/.exec(describeGroup(question, { match: { now } }));
      for (const label of ["Now", "Before", "Before the operation"]) reads(question, `${label}: ${how}`, now);
    }
  });
}

/** The five answers in a sentence, from the worst to the best. A "~" stands for the joint. */
const easy = (act, does) => [
  `can't ${act} at all`,
  `can ${act} only with great difficulty`,
  `${does} with some difficulty`,
  `can ${act} with a little difficulty`,
  `can ${act} easily`,
];
const free = (act, does) => [
  `can't ${act} because of the ~`,
  `can only ${act} with great difficulty`,
  `${does} with some trouble from the ~`,
  `can ${act} with very little trouble`,
  `${does} with no trouble at all`,
];
const each = (answers, says) => answers.map(says);
const PAINS = ["severe", "moderate", "mild", "very mild", "no"];
const OFTEN = ["all the time", "most of the time", "often", "sometimes, or just at first", "rarely or never"];
const WAY = ["completely", "a great deal", "moderately", "a little", "not at all"];
const STATED = {
  kneel: [easy("kneel down and get up again", "kneels down and gets up again"), easy("kneel", "kneels")],
  shop: [easy("do the household shopping on his own", "does the household shopping on his own")],
  stairs: [
    easy("walk down a flight of stairs", "walks down a flight of stairs"),
    easy("climb a flight of stairs", "climbs a flight of stairs"),
  ],
  socks: [
    easy("put on his own socks, stockings or tights", "puts on his own socks, stockings or tights"),
    easy("put his socks and shoes on", "puts his socks and shoes on"),
  ],
  wash: [free("wash and dry himself all over", "washes and dries himself all over")],
  transport: [
    free("get in and out of a car, or use a bus or train", "gets in and out of a car, or uses a bus or train"),
    free("get in and out of a car and use public transport", "gets in and out of a car and uses public transport"),
  ],
  pain: [each(PAINS, (pain) => `usually has ${pain} pain in the ~`), each(PAINS, (pain) => `${pain} ~ pain`)],
  night: [
    each(
      ["every night", "most nights", "some nights", "one or two nights", "no nights"],
      (nights) => `~ pain bothers him in bed ${nights}`,
    ),
  ],
  sudden: [
    each(
      ["every day", "most days", "some days", "one or two days", "no days"],
      (days) => `gets a sudden, sharp pain in the ~ ${days}`,
    ),
  ],
  walk: [
    [
      "can't walk, the pain is severe at once",
      "only around the house",
      "5 to 15 minutes",
      "16 to 30 minutes",
      "more than 30 minutes, or no pain",
    ],
    [
      "can't walk without severe pain",
      "can walk only around the house",
      "can walk for 5 to 15 minutes before the pain gets severe",
      "walks 16 to 30 minutes with a stick",
      "can walk for more than 30 minutes",
    ],
  ],
  stand: [
    ["is unbearable", "hurts very much", "hurts moderately", "hurts slightly", "doesn't hurt at all"].map(
      (hurts) => `standing up from a chair after a meal ${hurts}`,
    ),
  ],
  limp: [each(OFTEN, (often) => `limps ${often}`), each(OFTEN, (often) => `limping: ${often}`)],
  giveway: [each(OFTEN, (often) => `the ~ feels as if it might give way ${often}`)],
  work: [
    each(WAY, (much) => `pain gets in the way of usual work and housework ${much}`),
    each(WAY, (much) => `pain gets in the way of work and housework ${much}`),
    each(WAY, (much) => `the pain gets in the way of his usual work, housework included: ${much}`),
    each(WAY, (much) =>
      much === "not at all"
        ? "not held back in the usual work by the pain"
        : `held back ${much} in the usual work by the pain`,
    ),
  ],
};

for (const question of asked) {
  test(`${question.id}: each answer in a sentence is read`, () => {
    const rows = STATED[question.id.split("-")[1]];
    for (const row of rows)
      row.forEach((how, i) => reads(question, `Now: ${how.replaceAll("~", question.joint)}`, LEVELS[i]));
  });
}

/** An answer alone. "Rarely or never" after "how many walk without a limp?" can mean both, and so can "not at all". */
const ALONE = {
  "0": {
    limp: "all the time",
    giveway: "all the time",
    night: "every night",
    sudden: "every day",
    work: "completely",
    pain: "severe",
    stand: "it's unbearable",
    kneel: "no, not at all",
    wash: "no, I can't",
  },
  "1": {
    limp: "most of the time",
    giveway: "most of the time",
    night: "most nights",
    sudden: "most days",
    work: "a great deal",
    pain: "moderate",
    stand: "very much",
    kneel: "only with great difficulty",
    wash: "only with great difficulty",
  },
  "2": {
    limp: "often",
    giveway: "often",
    night: "some nights",
    sudden: "some days",
    work: "moderately",
    pain: "mild",
    stand: "moderately",
    kneel: "with some difficulty",
    wash: "with some trouble",
  },
  "3": {
    limp: "sometimes, or just at first",
    giveway: "sometimes, or just at first",
    night: "one or two nights",
    sudden: "one or two days",
    work: "a little",
    pain: "very mild",
    stand: "slightly",
    kneel: "with a little difficulty",
    wash: "with very little trouble",
  },
  "4": { pain: "no pain", kneel: "yes, easily", wash: "yes, no trouble at all" },
};
for (const question of asked) {
  test(`${question.id}: an answer alone is read where it can only mean one thing`, () => {
    const kind = question.id.split("-")[1],
      same = { shop: "kneel", stairs: "kneel", socks: "kneel", transport: "wash" }[kind] ?? kind;
    for (const level of LEVELS) if (ALONE[level][same]) reads(question, `Now: ${ALONE[level][same]}`, level);
  });
}

test("a good answer alone could also be a bad one, so it stays open", () => {
  const says = {
    "knee-limp": "rarely or never",
    "knee-giveway": "rarely or never",
    "hip-night": "no nights",
    "hip-sudden": "no days",
    "knee-stand": "not at all",
    "knee-work": "not at all",
  };
  for (const [id, now] of Object.entries(says)) {
    const question = words.byId.get(id);
    for (const request of Object.values(REQUESTS)) {
      const text = request(question, `Now: ${now}`);
      assert.equal(factsIn(unfold(text), question, words).facts.now, undefined, text);
    }
  }
});

test("two requests that an assistant wrote, with the form's own words in them", () => {
  for (const text of [
    "New knee. Question: can do usual work and housework with little or no pain? Now: pain gets in the way of usual work and housework a great deal. Person: a man. Disability: yes.",
    "New knee. Question: what are the chances that he can do his usual work and the housework with little or no pain after that? Now: pain gets in the way of work and housework a great deal. Person: a man. Disability: yes.",
  ])
    assert.deepEqual(
      factsIn(unfold(text), words.byId.get("knee-work"), words),
      { facts: { now: "1", disability: "yes", sex: "man" }, unclear: [] },
      text,
    );
});
