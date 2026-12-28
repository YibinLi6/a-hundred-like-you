// In a list some words go for all of it: "pain gets in the way of work and housework a great deal". And
// some go only for the last: "pain gets in the way of work and her daughter helps a great deal".

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { factsIn } = await load("shared/agents/facts.js");
const { unfold } = await load("sites/main/bridge/form.js");
const words = new Words(catalogue);

/** What comes behind "Now:", and which of the five answers it is. Null: nobody can tell from it. */
const LISTS = {
  "knee-work: how many can do their usual work and housework": [
    ["pain gets in the way of usual work and housework a great deal", "1"],
    ["pain gets in the way of work and housework a great deal", "1"],
    ["pain gets in the way of her job and hobbies a little", "3"],
    ["pain gets in the way of her job and everything else completely", "0"],
    ["pain gets in the way of cooking, cleaning and gardening a great deal", "1"],
    ["pain gets in the way of housework and shopping moderately", "2"],
    ["pain gets in the way of shopping and housework moderately", "2"],
    ["pain and stiffness get in the way of housework a great deal", "1"],
    ["pain gets in the way of everyday life a great deal", "1"],
    ["pain affects her work and family life a lot", "1"],
    ["pain affects her work and her family helps a lot", null],
    ["pain affects work and daughter helps a little", null],
    ["pain gets in the way of work and she reads a great deal", null],
    ["pain gets in the way of work and reads a great deal", null],
    ["pain gets in the way of work, lives alone and sleeps a little", null],
    ["pain gets in the way of work and knee swells a lot", null],
  ],
  "knee-kneel: how many can kneel": [
    ["kneels and climbs stairs with great difficulty", "1"],
    ["kneeling and bending are very hard", "1"],
    ["kneeling, squatting and bending are very hard", "1"],
    ["kneeling or squatting is impossible", "0"],
    ["great difficulty bending and kneeling", "1"],
    ["can kneel and climbs the stairs with great difficulty", null],
    ["kneeling and her marriage is very hard", null],
    ["pain and stairs are very hard", null],
  ],
  "hip-pain: how many have no pain": [
    ["pain and stiffness are severe", "0"],
    ["pain, stiffness and swelling are severe", "0"],
    ["pain in the hip and groin is severe", "0"],
    ["hip and groin pain is severe", "0"],
    ["hip pain and her asthma is severe", null],
    ["hip pain and severe asthma", null],
    ["pain in the hip and her mood is terrible", null],
    ["pain in the hip and swelling is mild", null],
  ],
  "hip-night: how many sleep without pain": [
    ["pain wakes her and her husband every night", "0"],
    ["pain and stiffness wake her most nights", "1"],
    ["pain or stiffness wakes her most nights", "1"],
    ["pain wakes her and takes a tablet every night", null],
    ["pain wakes her and the dog barks every night", null],
  ],
  "hip-stand: how many can get up from a chair without pain": [
    ["getting up from chairs and the toilet hurts very much", "1"],
    ["standing up and walking hurts a lot", "1"],
    ["standing up and her back hurts a lot", null],
  ],
  "hip-shop: how many can do their own shopping": [
    ["does shopping and housework with great difficulty", "1"],
    ["does housework and shopping with great difficulty", "1"],
    ["does the shopping and her son drives with some difficulty", null],
  ],
  "hip-wash: how many can wash and dry themselves": [
    ["washes and dresses with great difficulty", "1"],
    ["can wash and dress only with great difficulty", "1"],
    ["washing and dressing are very hard", "1"],
  ],
  "hip-limp: how many walk without a limp": [
    ["limping and in pain all the time", "0"],
    ["limps and reads all the time", null],
    ["limping and her knee hurts all the time", null],
  ],
};

for (const [about, rows] of Object.entries(LISTS)) {
  const [id, asks] = about.split(": "),
    question = words.byId.get(id);
  for (const [now, wanted] of rows) {
    test(`${id}: ${now}`, () => {
      for (const label of ["Question: ", ""]) {
        const { facts } = factsIn(
          unfold(`New ${question.joint}. ${label}${asks}? Now: ${now}. Person: a woman. Disability: no.`),
          question,
          words,
        );
        assert.deepEqual(
          facts,
          {
            ...(wanted && { now: wanted }),
            disability: "no",
            sex: "woman",
            ...(/asthma/.test(now) && { conditions: "1" }),
          },
          label,
        );
      }
    });
  }
}
