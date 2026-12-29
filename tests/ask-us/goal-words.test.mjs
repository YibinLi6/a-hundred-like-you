// "With little or no pain" is how a goal is worded. It once became a second goal, or how somebody was
// before the operation, and then the figure was for other people. So here every goal with a word for
// pain, trouble or difficulty in it is asked in its own words, and the reply is held against the
// count for exactly the people it is about.

import assert from "node:assert/strict";
import { before, test } from "node:test";
import { describeGroup, sayFigure } from "../../shared/count/say.js";
import { catalogue, load } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, World } from "../count/world.mjs";

const { Count } = await load("shared/count/count.js");
const { Words } = await load("shared/agents/words.js");
const { factsIn } = await load("shared/agents/facts.js");
const { askedIn } = await load("sites/main/bridge/asked.js");
const { answerRequest } = await load("sites/main/bridge/answer.js");
const { unfold } = await load("sites/main/bridge/form.js");
const { inFull } = await load("sites/main/bridge/reply.js");
const words = new Words(catalogue);

const SITE = "http://main.test/";
let count;
before(async () => {
  if (!NEEDS_DATA) count = await Count.open({ base: SITE, fetch: (await World.open()).fetch });
});

const TROUBLE = [
  "with little or no difficulty",
  "without much difficulty",
  "with no trouble",
  "with hardly any trouble",
  "easily",
];
const PAIN = [
  "with little or no pain",
  "with no pain",
  "without much pain",
  "with less pain",
  "pain free",
  "with no or only mild pain",
  "with no pain or only very mild pain",
  "with hardly any pain or none",
];
/** How it is now, in the order of the answers in the catalogue. */
const able = (verb) => [
  `can't ${verb} at all`,
  `can ${verb} only with great difficulty`,
  `can ${verb} with some difficulty`,
  `can ${verb} with a little difficulty`,
  `can ${verb} easily`,
];

/** can and chance: what comes after "how many can" and "what is the chance of". well: how it should go. */
const GOALS = {
  kneel: {
    can: "kneel down and get up again",
    chance: "kneeling down and getting up again",
    well: [...TROUBLE, ...PAIN],
    now: able("kneel"),
  },
  wash: {
    can: "wash and dry themselves",
    chance: "washing and drying themselves",
    well: [...TROUBLE, ...PAIN],
    now: [
      null,
      "washes with extreme difficulty",
      "has moderate trouble washing",
      "has very little trouble washing",
      "has no trouble washing",
    ],
  },
  transport: {
    can: "get in and out of a car or use public transport",
    chance: "getting in and out of a car or using public transport",
    well: [...TROUBLE, ...PAIN],
    now: able("get into a car"),
  },
  walk: {
    can: "walk for more than a quarter of an hour",
    chance: "walking for more than a quarter of an hour",
    well: ["without severe pain", ...PAIN, ...TROUBLE],
    now: [
      "can't walk at all",
      "can only walk around the house",
      "can walk for ten minutes",
      "can walk for 25 minutes before the pain is severe",
      "can walk for more than half an hour",
    ],
  },
  stand: {
    can: "stand up from a chair",
    chance: "standing up from a chair",
    well: [...PAIN, ...TROUBLE],
    now: ["is unbearable", "hurts a lot", "hurts moderately", "hurts slightly", "doesn't hurt"].map(
      (how) => `standing up from a chair ${how}`,
    ),
  },
  work: {
    can: "do their usual work and housework",
    chance: "doing their usual work and housework",
    well: ["with little or no pain in the way", ...PAIN, ...TROUBLE],
    now: [
      "pain stops them doing housework",
      ...["a great deal", "moderately", "a little"].map((how) => `pain gets in the way of housework ${how}`),
      "pain doesn't get in the way of housework at all",
    ],
  },
  shop: {
    can: "do the household shopping on their own",
    chance: "doing the household shopping on their own",
    well: [...TROUBLE, ...PAIN],
    now: able("do the shopping"),
  },
  socks: {
    can: "put on their own socks",
    chance: "putting on their own socks",
    well: [...TROUBLE, ...PAIN],
    now: able("put on socks"),
  },
  night: {
    can: "sleep",
    chance: "sleeping",
    well: PAIN,
    now: [
      "pain wakes them every night",
      "pain in bed most nights",
      "pain in bed some nights",
      "pain in bed one or two nights a month",
      "no pain in bed, sleeps well",
    ],
  },
  sudden: {
    can: "be free of sudden sharp pain",
    chance: "having no sudden sharp pain",
    well: [""],
    now: ["every day", "most days", "some days", "on one or two days a month"]
      .map((when) => `gets a sudden sharp pain ${when}`)
      .concat("never gets a sudden sharp pain"),
  },
  pain: {
    can: "have",
    chance: "having",
    well: ["little or no pain", "no pain or only very mild pain", "hardly any pain", "no pain any more"],
    now: ["has severe pain", "has moderate pain", "has mild pain", "has very mild pain", "has no pain"],
  },
};
const STAIRS = {
  knee: ["walk down a flight of stairs", "walking down a flight of stairs", "walk down the stairs"],
  hip: ["climb a flight of stairs", "climbing a flight of stairs", "climb the stairs"],
};
const goalOf = ({ id, joint }) => {
  const [can, chance, verb] = STAIRS[joint];
  return id.endsWith("-stairs")
    ? { can, chance, well: [...TROUBLE, ...PAIN], now: able(verb) }
    : GOALS[id.split("-")[1]];
};

/** Both shapes in which other sites ask, with how it is now behind the question, in front of it, and not at all. */
function* formsFor(question, wells) {
  const { can, chance, now } = goalOf(question);
  for (const well of wells) {
    for (const ask of [
      `how many can ${can} ${well}?`,
      `can ${can} ${well}.`,
      `what is the chance of ${chance} ${well}?`,
    ]) {
      const form = (...parts) => [`New ${question.joint}.`, ...parts, "Person: a woman. Disability: no."].join(" ");
      yield { form: form(`Question: ${ask}`), level: undefined };
      for (const [level, words] of now.entries()) {
        if (!words) continue; // "can't wash without help" is no answer that everybody reads alike
        yield { form: form(`Question: ${ask}`, `Now: ${words}.`), level: String(level) };
        yield { form: form(`Now: ${words}.`, `Question: ${ask}`), level: String(level) };
      }
    }
  }
}

const WITH_SUCH_WORDS = catalogue.questions.filter(
  ({ can, nowQuestion }) => nowQuestion && /pain|trouble|difficulty/.test(can),
);

test("no goal with a word for pain, trouble or difficulty is left out here", () => {
  assert.ok(WITH_SUCH_WORDS.length > 15);
  assert.deepEqual(
    WITH_SUCH_WORDS.filter((question) => !goalOf(question)).map(({ id }) => id),
    [],
  );
});

for (const question of WITH_SUCH_WORDS) {
  test(`${question.id}: its own words are no second goal, and not how it is today`, () => {
    for (const { form, level } of formsFor(question, goalOf(question).well)) {
      const request = unfold(form);
      assert.deepEqual(askedIn(request, question.joint, words).asked, [question.id], form);
      assert.equal(factsIn(request, question, words).facts.now, level, form);
    }
  });

  test(`${question.id}: the reply has one figure, the one for exactly these people`, { skip: NEEDS_DATA }, async () => {
    await count.table(question.id);
    for (const { form, level } of formsFor(question, goalOf(question).well.slice(0, 1))) {
      const about = Object.fromEntries(
        Object.entries({ now: level, sex: "woman", disability: "no" }).filter(
          ([trait, value]) => value && question.traits.includes(trait),
        ),
      );
      const answer = count.answer(question.id, about),
        step = answer.steps[answer.chosen] ?? answer.everyone;
      // "Person: a woman. Disability: no." is in every form, and not every figure goes by that.
      const together = [
        !step.match.sex && ", women and men together",
        !step.match.disability && ", with and without a disability",
      ].filter(Boolean);
      const [, people, start = ""] = /^(.+?)( who .+)?$/.exec(describeGroup(question, step)),
        whom = together.length ? `${people}${together.join("")},${start}` : `${people}${start}`;
      const reply = inFull(await answerRequest(form, { count, words, site: SITE }));
      assert.ok(
        reply.startsWith(`About six months after a new ${question.joint}, ${sayFigure(step)} ${whom} ${question.can}.`),
        `${form}\n${reply}`,
      );
      assert.equal(reply.split("About six months after").length, 2, `one figure: ${form}\n${reply}`);
      assert.equal(/how it is for them today/.test(reply), !level || !step.traits.includes("now"), `${form}\n${reply}`);
    }
  });
}
