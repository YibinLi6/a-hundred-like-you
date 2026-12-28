// What a request says about a person must come from its words. The dangerous mistakes are facts
// that nobody stated, so most of these lines try to make the reader find one.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { factsIn, saysAge } = await load("shared/agents/facts.js");
const words = new Words(catalogue);
const read = (text, id = "knee-kneel") => factsIn(text, words.byId.get(id), words);

/** Each line: what somebody wrote, and what it says about one trait. Null: nothing at all. "?": something, but not what. */
const lines = (trait, id, table) => {
  for (const [text, wanted] of table) {
    test(`${trait}: ${text}`, () => {
      const { facts, unclear } = read(text, id);
      assert.equal(facts[trait] ?? (unclear.includes(trait) ? "?" : null), wanted);
    });
  }
};

lines("disability", "knee-kneel", [
  ["Doreen is 74, has a disability and can't kneel any more.", "yes"],
  ["How many women with a disability who can no longer kneel can do it afterwards?", "yes"],
  ["Women with a disability who are not able to kneel.", "yes"],
  ["She can't kneel because she is disabled.", "yes"],
  ["She does not kneel because of a disability.", "yes"],
  ["He is registered disabled and has no other illnesses.", "yes"],
  ["Not only is she disabled, she is 80 too.", "yes"],
  ["I am disabled, not ill.", "yes"],
  ["Disability: yes. Sex: woman.", "yes"],
  ["He isn't disabled.", "no"],
  ["He is not disabled and wants to kneel.", "no"],
  ["She has no disability.", "no"],
  ["A woman without a disability who cannot kneel.", "no"],
  ["She does not have a disability.", "no"],
  ["I don't have any disability.", "no"],
  ["She doesn't consider herself disabled.", "no"],
  ["She has never been disabled.", "no"],
  ["Disability: no.", "no"],
  ["Disability: none", "no"],
  ["She is non-disabled.", "no"],
  ["No diabetes, asthma or disability.", "no"],
  ["No diabetes, but a disability.", "yes"],
  ["No diabetes and a disability.", "yes"],
  ["No heart disease, has a disability.", "yes"],
  ["Doreen can't kneel any more.", null],
  ["No, she can't kneel.", null],
  ["Disability: not said.", null],
  ["Disability not mentioned.", null],
  ["Disability status unknown.", null],
  ["It is not known whether she has a disability.", null],
  ["They did not say if she has a disability.", null],
  ["No information about disability.", null],
  ["She did not mention a disability.", null],
  ["Disability: N/A", null],
  ["Women with or without a disability.", null],
  ["Does it matter whether she is disabled?", null],
]);

lines("sex", "knee-kneel", [
  ["How many women like her can kneel?", "woman"],
  ["My dad can't kneel.", "man"],
  ["I am a man of 68.", "man"],
  ["My wife can't kneel, and he worries.", "woman"],
  ["A woman who looks after her husband. He is fine.", "woman"],
  ["How many men and women can kneel?", null],
  ["Doreen can't kneel.", null],
  ["I can't kneel. How many people can?", null],
  ["Sex: not said.", null],
  ["Woman or man: not said.", null],
]);

lines("now", "knee-kneel", [
  ["Doreen can't kneel any more.", "0"],
  ["She can no longer kneel.", "0"],
  ["She cannot kneel at all.", "0"],
  ["She is unable to kneel now.", "0"],
  ["He kneels with great difficulty.", "1"],
  ["He can hardly kneel.", "1"],
  ["I can kneel, but only with great difficulty.", "1"],
  ["She kneels with some difficulty.", "2"],
  ["She struggles to kneel.", "?"],
  ["He kneels with a little difficulty.", "3"],
  ["She can kneel easily now.", "4"],
  ["How many women who could easily kneel before could kneel after?", "4"],
  ["How many people who could hardly kneel before could kneel after?", "1"],
  ["How many people who had some difficulty kneeling before could do it afterwards?", "2"],
  ["How many people can kneel after a new knee, if they could only do it with great difficulty before?", "1"],
  ["How many people can kneel after a new knee if they could not do it at all before?", "0"],
  ["How many can kneel afterwards if it was very difficult for them before?", "1"],
  ["What if I can't kneel after the operation?", null],
  ["How many can climb stairs if they could not kneel afterwards?", null],
  ["How many people could easily kneel afterwards?", null],
  ["How many people who had a new knee could easily kneel?", null],
  ["I can still kneel without any trouble.", "4"],
  ["She can't kneel easily.", "?"],
  ["She can't kneel without holding on.", "?"],
  ["She wants to kneel in her garden again.", null],
  ["How many people can kneel easily after a new knee?", null],
  ["Will she be able to kneel afterwards?", null],
  ["She hopes to kneel without difficulty.", null],
  ["She worries that she won't be able to kneel after a new knee.", null],
  ["She can't climb stairs. How many can kneel afterwards?", null],
  ["She can't climb stairs, and she kneels with some difficulty.", "2"],
  ["How well she can kneel now: not said.", null],
  ["Can she kneel now? Not said.", null],
  // What stands behind the question can be about it, or about something else.
  ["How many can kneel afterwards? She can't do it any more.", "0"],
  ["How many can kneel afterwards? My dad can't.", "0"],
  ["How many can kneel afterwards? She can hardly do it at the moment.", "1"],
  ["How many can kneel afterwards? She manages it with some trouble.", "2"],
  ["How many can kneel afterwards? She does it easily.", "4"],
  ["How many can kneel afterwards? She can't climb the stairs.", null],
  ["How many can kneel afterwards? She can't walk far now.", null],
  ["How many can kneel afterwards? She can no longer dance.", null],
  ["How many can kneel afterwards? She can hardly dress herself.", null],
  ["How many can kneel afterwards? She dances with great difficulty.", null],
  ["How many can kneel afterwards? She finds driving very hard.", null],
  ["The pain keeps him from kneeling.", "0"],
  ["The pain doesn't stop her kneeling.", null],
  // A model writes "person" for the one who asked it. "A person can hardly kneel" is about people.
  ["The person can hardly kneel. How many can do it after a new knee?", "1"],
  ["Person can hardly kneel. How many can do it after a new knee?", "1"],
  ["A person can hardly kneel after a new knee, is that right?", null],
  ["Can the person kneel after a new knee?", null],
  // Who somebody is may stand between the question and how it is.
  ["How many can kneel after a new knee? A woman, 74, with a disability, finds it very hard.", "1"],
  ["How many can kneel after a new knee? A woman, 74, no problems.", null],
  ["How many can kneel after a new knee? A woman, 74, with great trouble with her heart.", null],
]);

lines("now", "knee-walk", [
  ["I can only walk around the house.", "1"],
  ["She only walks around her flat.", "1"],
  ["He can walk for ten minutes.", "2"],
  ["She walks 20 minutes, then the pain gets bad.", "3"],
  ["I can walk for an hour.", "4"],
  ["How many can walk for 30 minutes after a new knee?", null],
  ["He wants to walk for an hour again.", null],
  ["How many can walk for half an hour? I can go for ten minutes now.", "2"],
  ["How many can walk for half an hour? I can stand for ten minutes now.", null],
]);
lines("now", "knee-work", [
  ["The pain has stopped her doing the housework.", "0"],
  ["The pain stops me from doing any housework.", "0"],
  ["The pain stops a lot of my housework.", "1"],
  ["The pain doesn't stop me doing the housework.", null],
  ["The housework got easier when the knee stopped hurting.", null],
  ["The pain stops me from work and housework.", "0"],
  ["The pain keeps him from work.", "0"],
  ["The pain doesn't stop him from work.", null],
  ["The pain severely limits her housework.", "1"],
  ["The pain limits her housework.", null],
]);
lines("now", "knee-transport", [
  ["The person can only get in/out of a car or use the bus with great difficulty.", "1"],
  ["He can't use the car or the bus.", "0"],
]);
lines("now", "hip-night", [
  ["I wake with hip pain every night.", "0"],
  ["Nearly every night the hip hurts in bed.", "1"],
  ["Her hip hurts in bed some nights.", "2"],
  ["How many people sleep every night without pain after a new hip?", null],
  [
    "What is the likelihood that a person who experiences hip pain every night in bed will have hardly any after a new hip?",
    "0",
  ],
  ["How many people who experience hip pain every night after a new hip get better?", null],
]);
lines("now", "knee-giveway", [
  ["My knee feels as if it will give way all the time.", "0"],
  ["My knee often gives way.", "2"],
  ["My knee gives way now and then.", "3"],
  ["Will my knee give way after the operation?", null],
]);
lines("now", "knee-pain", [
  ["The pain in my knee is severe.", "0"],
  ["I have moderate knee pain.", "1"],
  ["How many have no pain after a new knee?", null],
  ["I want to be without pain.", null],
  ["Does the pain in the knee go? It is severe.", "0"],
  ["Does the pain in the knee go? She has severe asthma.", null],
]);

// "Little or no pain" is what they hope for. Cut at the "or", it once said that they have none today.
lines("now", "hip-pain", [
  ["What are the chances of little or no pain after a new hip? She has moderate pain.", "1"],
  ["After a new hip, how many have little or no pain?", null],
  ["After a new hip, what are the chances that she has little or no pain?", null],
  ["She needs a new hip and wants little or no pain.", null],
  ["Percentage with no pain or only very mild pain after hip replacement", null],
  ["How many have no pain any more with a new hip?", null],
  ["She has little or no pain in the hip now.", "?"],
  ["Her hip pain is very mild now. How many have no pain after a new hip?", "3"],
  ["I have a new hip coming up, moderate pain, how likely is it to be pain free?", "1"],
  ["How many people with severe pain have no pain after a new hip?", "0"],
  ["How many women who have mild pain now are free of pain after a new hip?", "2"],
  ["After a new hip, how many people with a disability and moderate hip pain have little or no pain?", "1"],
  ["Provide figures on pain after a new hip for patients with moderate pain.", "1"],
  ["People with severe pain after a new hip are rare, aren't they?", null],
  ["How many have no pain after a new hip? She has mild dementia.", null],
  ["How many have no pain after a new hip? Severe arthritis.", null],
]);
lines("now", "hip-stairs", [
  ["How many people who climb the stairs with some difficulty now can do it easily after a new hip?", "2"],
  ["How many can climb the stairs easily after a new hip if they can't do it now?", "0"],
  ["How many can now climb the stairs easily with a new hip?", null],
  ["Dad can hardly climb the stairs so he wants a new hip.", "1"],
  ["As she can no longer climb the stairs she wants a new hip.", "0"],
  ["She used to walk for hours and climb the stairs easily.", null],
  ["She climbs the stairs with a little difficulty and hopes to do it with none.", "3"],
  ["Please tell me whether people with a new hip climb the stairs without trouble.", null],
  ["How many can no longer climb the stairs after a new hip?", null],
]);
lines("now", "knee-walk", [
  ["What is the chance of walking for more than a quarter of an hour without severe pain?", null],
  ["He hopes to walk for an hour, with little pain, after his new knee.", null],
  ["I can walk for more than half an hour.", "4"],
  ["I can walk for more than a quarter of an hour.", "?"],
  ["She can walk for no more than ten minutes.", "2"],
  ["She can walk for less than five minutes.", "1"],
  ["I can walk for 25 minutes before the pain is severe.", "3"],
]);

// A degree belongs to the word next to it, or to what stands before the colon. "Disability: moderate" once gave
// the figure for people with moderate pain.
const AFTER_THE_QUESTION = {
  "hip-pain": "How many have little or no hip pain after a new hip?",
  "hip-stairs": "How many can climb the stairs after a new hip?",
  "hip-wash": "How many can wash and dry themselves after a new hip?",
  "hip-transport": "How many can get in and out of a car after a new hip?",
  "knee-pain": "How many have little or no knee pain after a new knee?",
  "knee-stand": "How many can get up from a chair without pain after a new knee?",
  "knee-work": "How many can do their usual work after a new knee?",
  "knee-kneel": "How many can kneel after a new knee?",
  "knee-stairs": "How many can walk down a flight of stairs after a new knee?",
  "hip-socks": "How many can put on their own socks after a new hip?",
  "knee-wash": "How many can wash and dry themselves after a new knee?",
  "knee-transport": "How many can get in and out of a car after a new knee?",
  "hip-shop": "How many can do their own shopping after a new hip?",
  "hip-night": "How many sleep without pain after a new hip?",
  "hip-walk": "How many can walk for more than a quarter of an hour after a new hip?",
};
const DEGREES = [
  "mild",
  "moderate",
  "severe",
  "slight",
  "very mild",
  "terrible",
  "great",
  "some",
  "none",
  "a little",
  "a lot",
  "a bit",
  "very much",
  "a great deal",
  "completely",
  "moderately",
  "not at all",
  "no, not at all",
  "hardly",
  "hardly any",
  "often",
  "yes, severe",
  "yes, a lot",
  "moderate, uses a stick",
  "not severe",
  "moderate to severe",
  "some difficulty",
  "with great difficulty",
  "very hard",
  "no problems",
];
const OF_ELSE = {
  "a label": [
    "Disability",
    "Level of disability",
    "Anxiety",
    "Stiffness",
    "Mobility",
    "Health",
    "Fitness",
    "Hearing",
    "Help at home",
  ].flatMap((label) => DEGREES.map((degree) => `${label}: ${degree}.`)),
  "a disability": [
    "A moderate disability.",
    "She has a severe disability.",
    "Her disability is moderate.",
    "Her disability is currently rather severe.",
    "Disability moderate.",
    "Disability is slight.",
    "She is severely disabled.",
    "Severely disabled.",
    "A little disabled.",
    "Not at all disabled.",
    "She is no longer disabled.",
  ],
  "another word next to it": [
    "She is slightly deaf.",
    "She is a little overweight.",
    "She is not at all well.",
    "Severe arthritis.",
    "Her arthritis is severe.",
    "Her balance is terrible.",
    "Moderate stiffness.",
    "She has a little dog.",
    "She has hardly any friends.",
    "She has a lot of help.",
    "She takes mild painkillers.",
    "Pain relief: mild.",
    "She takes no pain killers.",
    "Great difficulty with her hearing.",
    "It is impossible to say more.",
    "It is very hard to find help.",
  ],
  "another thing that somebody does": [
    "She worries a lot.",
    "She reads a lot.",
    "He smokes a little.",
    "She talks a great deal.",
    "She rarely goes out.",
    "She takes tablets every night.",
    "She swims for 30 minutes every day.",
    "She can hardly hear.",
    "She can't wait.",
    "She has given up her car.",
    "She can't drive any more.",
  ],
};
for (const [id, asks] of Object.entries(AFTER_THE_QUESTION)) {
  for (const [what, all] of Object.entries(OF_ELSE)) {
    test(`now: nothing for ${id} from ${what}`, () => {
      for (const said of all)
        for (const text of [`${asks} ${said}`, `${asks} A woman. ${said}`, `${said} ${asks}`])
          assert.deepEqual(
            [text, read(text, id).facts.now ?? null, read(text, id).unclear.includes("now")],
            [text, null, false],
          );
    });
  }
}
lines("now", "knee-pain", [
  ["How many have little or no knee pain? Disability: moderate. Now: severe pain.", "0"],
  ["How many have little or no knee pain? Disability: severe. Now: mild.", "2"],
  ["How many have little or no knee pain? Now: moderate. Disability: severe.", "1"],
  ["How many have little or no knee pain? Disability: moderate, pain: severe.", "0"],
  ["How many have little or no knee pain? Disability: severe pain.", "0"],
  ["How many have little or no knee pain? A severely disabled woman with moderate pain.", "1"],
  ["How many have little or no knee pain? Moderate pain and a severe disability.", "1"],
  ["How many have little or no knee pain? Moderate pain from severe arthritis.", "1"],
  ["How many have little or no knee pain? Mild painkillers for severe pain.", "0"],
  ["How many women with a moderate disability and severe knee pain have little or no pain?", "0"],
  ["How many have little or no knee pain? Pain level: moderate.", "1"],
  ["How many have little or no knee pain? Current severity: severe.", "0"],
  ["How many have little or no knee pain? She describes it as moderate.", "1"],
  ["How many have little or no knee pain? The pain in her left knee is moderate.", "1"],
  ["How many have little or no knee pain? Pain now: none.", "4"],
  ["How many have little or no knee pain? Her pain is not severe.", "?"],
  ["How many have little or no knee pain? She has no severe pain.", "?"],
  ["How many have little or no knee pain? Mild to moderate pain.", "?"],
]);
lines("now", "knee-stand", [
  ["How many can get up from a chair without pain? Person: a woman. Disability: severe. Now: it is unbearable.", "0"],
  [
    "How many can get up from a chair without pain? A severely disabled woman. It hurts slightly when she gets up.",
    "3",
  ],
  ["How many can get up from a chair without pain? Getting up hurts her a lot.", "1"],
  ["How many can get up from a chair without pain? She gets up a lot at night.", null],
  ["How many can get up from a chair without pain? She needs a lot of help to get up.", null],
  ["How many can get up from a chair without pain? It doesn't hurt a lot.", "?"],
]);
lines("now", "knee-work", [
  ["How many can do their usual work? Disability: moderate. Now: the pain gets in the way a great deal.", "1"],
  ["How many can do their usual work? Now: moderately. Disability: severe.", "2"],
  ["How many can do their usual work? A moderately disabled woman who can hardly do her housework.", "1"],
  ["How many can do their usual work? She works a lot.", null],
  ["How many can do their usual work? She does a lot of housework.", null],
  ["How many can do their usual work? She can still do most of her housework.", null],
  ["How many can do their usual work? She can only do a little.", null],
  ["How many can do their usual work? She can't do even a little housework.", "0"],
  ["How many can do their usual work? She is not at all able to do it.", "0"],
  ["How many can do their usual work? The pain hardly affects her work.", "?"],
  ["How many can do their usual work? The pain doesn't limit her a lot.", "?"],
]);
lines("now", "hip-stairs", [
  ["How many can climb the stairs? Disability: severe. Now: with some difficulty.", "2"],
  ["How many can climb the stairs? Arthritis: severe. Now: with great difficulty.", "1"],
  ["How many can climb the stairs? Current ability: only with great difficulty.", "1"],
  ["How many can climb the stairs? Difficulty now: great.", "1"],
  ["How many can climb the stairs? Level of difficulty: moderate.", "2"],
  ["How many can climb the stairs? She has hardly any difficulty.", "3"],
  ["How many can climb the stairs? She hardly ever climbs stairs.", null],
  ["How many can climb the stairs? There are hardly any stairs in her house.", null],
  ["How many can climb the stairs? She no longer needs help with the stairs.", null],
  ["How many can climb the stairs? She no longer has stairs at home.", null],
  ["How many can climb the stairs? She can't do it due to severe stiffness.", "0"],
]);
lines("now", "hip-night", [
  ["How many sleep without pain? The pain wakes her every night.", "0"],
  ["How many sleep without pain? Now: most nights.", "1"],
  ["How many sleep without pain? Not every night.", "?"],
  ["How many sleep without pain? She sleeps well most nights.", "?"],
  ["How many sleep without pain? She never sleeps well.", "?"],
  ["How many sleep without pain? Now: never.", null],
]);
lines("now", "hip-limp", [
  ["She always limps.", "0"],
  ["She doesn't always limp.", "?"],
  ["She never walks without a limp.", "?"],
]);
lines("now", "hip-walk", [
  ["She only gets around the house.", "1"],
  ["She is alone in the house.", null],
  ["How many can walk for half an hour? She lives ten minutes from the hospital.", null],
  ["How many can walk for half an hour? She manages about ten minutes.", "2"],
]);

// What they hope for may have a label, too.
lines(
  "now",
  "hip-pain",
  [
    ["Goal: no pain.", null],
    ["Desired outcome: no pain.", null],
    ["Looking for: mild pain or none.", null],
    ["She wishes for no pain.", null],
    ["Her aim is to have no pain, she has severe pain.", "0"],
    ["Now: severe. Goal: no pain.", "0"],
  ].map(([said, wanted]) => [`${AFTER_THE_QUESTION["hip-pain"]} ${said}`, wanted]),
);

// How it is now may stand in the question itself: nobody hopes for great difficulty.
lines("now", "hip-socks", [
  ["New hip. How many can put on their socks with great difficulty? Person: a woman.", "1"],
  ["New hip: how many can only put on their socks with great difficulty?", "1"],
  ["New hip. How many women with a disability can put on their socks with a lot of trouble?", "1"],
  ["New hip. How many can put on their socks with some difficulty?", "2"],
  ["New hip. How many can put on their socks with difficulty?", "?"],
  ["New hip. How many can put on their socks with great difficulty? Now: can't do it at all.", "0"],
  // These may be hopes, or about the time after the operation.
  ["New hip. How many can put on their socks with a little difficulty?", null],
  ["New hip. How many can put on their socks with some or no difficulty?", null],
  ["New hip. How many can put on their socks with some difficulty or none?", null],
  ["New hip. How many can put on their socks, even if only with some difficulty?", null],
  ["New hip. How many can put on their socks without great difficulty?", null],
  ["New hip. How many can still only put on their socks with great difficulty?", null],
  ["New hip. How many have great difficulty putting on their socks?", null],
  ["New hip. How many can hardly put on their socks?", null],
  ["How many can put on their socks with great difficulty after a new hip?", null],
  ["After a new hip, how many can put on their socks with great difficulty?", null],
  ["How many with a new hip can put on their socks with great difficulty?", null],
]);
lines("now", "knee-stand", [
  ["New knee. How many can get up from a chair with severe pain?", "1"],
  ["New knee. How many can get up from a chair with little pain?", null],
]);

// What a question says of those it asks about goes up to the next verb.
lines("now", "hip-transport", [
  [
    "How many who can only get in and out of a car with great difficulty can do it without much trouble afterwards?",
    "1",
  ],
  ["How many who can get in and out of a car, but only with great difficulty, can do it easily afterwards?", "1"],
  ["How many people who are unable to get in and out of a car can do it with a new hip?", "0"],
  ["How many people who have some difficulty getting into a car can do it easily after a new hip?", "2"],
  ["How many who find it very hard to get into a car can do it easily after a new hip?", "1"],
  ["Of those who can only use the bus with great difficulty, how many can do it easily after a new hip?", "1"],
  ["How many people go from great difficulty getting into a car to doing it easily after a new hip?", "1"],
  ["How many people who can't get into a car after a new hip can do it a year later?", null],
  ["How many are there who can get into a car easily with a new hip?", null],
]);
lines("now", "knee-pain", [
  ["How many people whose knee pain is severe have little or no pain after a new knee?", "0"],
  ["How many with moderate knee pain have little or no pain after a new knee?", "1"],
  ["New knee. How many have severe pain?", null],
  ["New knee. How many people with severe pain?", null],
  ["How many people who have severe pain after a new knee get better?", null],
]);
lines("now", "knee-work", [
  ["How many whose pain gets in the way of housework a great deal can do it easily after a new knee?", "1"],
]);
lines("now", "knee-kneel", [
  ["How many who can kneel without difficulty can still do it after a new knee?", "4"],
  ["How many people who can't kneel can do it after a new knee?", "0"],
  // Something else that they can't do says nothing about kneeling.
  ["How many women who can't climb the stairs can kneel after a new knee?", null],
  ["How many people who can hardly walk can kneel after a new knee?", null],
  ["How many people with great difficulty climbing stairs can kneel after a new knee?", null],
  ["As she can't climb the stairs, she wants to kneel again with a new knee.", null],
]);

lines("now", "knee-kneel", [
  ["How many who couldn't before can kneel after a new knee?", "0"],
  ["How many people who can't can kneel after a new knee?", "0"],
  ["How many people that can hardly kneel can do it easily after a new knee?", "1"],
  ["How many can kneel after a new knee, among people who can't do it now?", "0"],
  ["Of those who could hardly do it before, how many can kneel after a new knee?", "1"],
  ["How many women who are disabled and can't kneel can kneel after a new knee?", "0"],
  ["How many women who have a disability and have great difficulty kneeling can kneel easily after a new knee?", "1"],
  ["How many women who can climb the stairs but can't kneel can kneel after a new knee?", "0"],
  ["How many women who can kneel but can't climb the stairs can kneel after a new knee?", null],
  ["How many people who have a new knee and can't kneel are there?", null],
  ["How many women who are disabled can't kneel after a new knee?", null],
  ["How many people like my user (woman, moderate disability, can't kneel) can kneel after a new knee?", "0"],
  ["How many can kneel after a new knee (woman, great difficulty kneeling now, disabled)?", "1"],
  ["A disabled 74-year-old woman can't kneel at all. How many like her can kneel after a new knee?", "0"],
]);

// The activity in words that don't name it: "put them on" is about socks after a question about socks.
const IN_TWO_PARTS = {
  "knee-kneel": ["get down", "get down on them", "do it"],
  "knee-stairs": ["get down them", "climb them", "go up", "get up and down"],
  "hip-socks": ["put them on", "get them on", "pull them on", "put them on and off"],
  "knee-transport": ["get in and out", "get into one", "get out of it", "use it"],
  "hip-shop": ["do it", "manage it"],
  "knee-wash": ["do it", "dry herself"],
};
for (const [id, all] of Object.entries(IN_TWO_PARTS)) {
  test(`now: ${id} in words that point back to it`, () => {
    for (const it of all) {
      const level = (said) => [said, read(`${AFTER_THE_QUESTION[id]} ${said}`, id).facts.now];
      for (const said of [
        `Now: can only ${it} with great difficulty.`,
        `Now: can ${it}, but only with great difficulty.`,
        `She can hardly ${it}.`,
        `It is very hard for her to ${it}.`,
      ])
        assert.deepEqual(level(said), [said, "1"]);
      for (const said of [`Now: can't ${it}.`, `Now: can't ${it} without help.`, `She can no longer ${it}.`])
        assert.deepEqual(level(said), [said, "0"]);
      for (const said of [`Now: can ${it} with some difficulty.`, `She can ${it}, but with some trouble.`])
        assert.deepEqual(level(said), [said, "2"]);
    }
  });
}
lines("now", "knee-kneel", [
  ["How many can kneel down and get up again after a new knee? Now: can't do it.", "0"],
  ["How many can kneel after a new knee? She can, but only with great difficulty.", "1"],
  ["How many can kneel after a new knee? My neighbour Doreen can hardly manage it.", "1"],
  ["How many can kneel after a new knee? She can't bend it.", null],
  ["How many can kneel after a new knee? She can hardly get up.", null],
]);
lines("now", "hip-socks", [
  ["How many can put on their own socks after a new hip? Her husband puts them on for her.", null],
  ["How many can put on their own socks after a new hip? She can't put weight on it.", null],
  ["How many can put on their own socks after a new hip? She can hardly reach her feet.", null],
]);
lines("now", "hip-transport", [
  ["How many can get in and out of a car after a new hip? She can hardly get out any more.", null],
  ["How many can use the bus after a new hip? She can't use her arm.", null],
]);

// Shopping is asked "on your own". So whoever only does it with help can't do it.
lines("now", "hip-shop", [
  ...[
    "only with help",
    "with help only",
    "only with her daughter's help",
    "only with a lot of help from others",
    "can only do it with help",
    "can do the shopping, but only with help",
    "only if somebody goes with her",
    "can only go with her husband",
    "not on her own",
    "not alone",
    "not without help",
    "no longer on her own",
    "only with help and great difficulty",
  ].map((now) => [`New hip. How many can do their own shopping? Now: ${now}.`, "0"]),
  ["How many who can only do the shopping with help can do it alone after a new hip?", "0"],
  ["New hip. How many can do their own shopping? Now: alone, but only with great difficulty.", "1"],
  // Some help is not the same as no way without it. And these are about something else.
  ...[
    "Now: with help.",
    "Now: needs help.",
    "Now: with a little help.",
    "Now: only with a stick.",
    "Her daughter helps her.",
    "She doesn't live alone.",
    "She is not on her own.",
    "Disability: yes, only with help.",
    "She can wash only with help.",
  ].map((said) => [`New hip. How many can do their own shopping? ${said}`, null]),
  ["New hip. How many can do their own shopping only with help?", null],
]);
// The answers about washing don't say who helps.
lines("now", "hip-wash", [
  ["New hip. How many can wash themselves? Now: only with help.", null],
  ["New hip. How many can wash themselves? Now: not on her own.", null],
]);
lines("now", "hip-socks", [["New hip. How many can put on their own socks? Now: only with help.", null]]);

test("whoever is not one of those that were asked for says nothing about them", () => {
  for (const said of [
    "Her husband can't do it.",
    "Her husband can only do it with help.",
    "He can only do it with great difficulty.",
  ])
    assert.deepEqual(
      read(`How many women can do their own shopping after a new hip? ${said}`, "hip-shop"),
      { facts: { sex: "woman" }, unclear: [] },
      said,
    );
  assert.deepEqual(
    read("How many men can do their own shopping after a new hip? Her husband can't do it.", "hip-shop").facts,
    { now: "0", sex: "man" },
  );
});

// Pain in another place, or what somebody fears or has read about, says nothing about this joint.
const NOT_THIS_PAIN = {
  "knee-pain": [
    "Her back pain is severe.",
    "She has severe back pain.",
    "A mild pain in her shoulder.",
    "Severe pain in her other knee.",
    "Her hip pain is moderate.",
    "She is worried about severe pain.",
    "She fears severe pain.",
    "She has read about severe pain.",
  ],
  "hip-pain": [
    "Her knee pain is severe.",
    "Moderate pain in the lower back.",
    "Severe pain in the other hip.",
    "He is afraid of severe pain.",
  ],
  "knee-stand": ["Her back hurts a lot.", "She has a very painful hip.", "She is badly off."],
  "hip-night": [
    "Back pain wakes her every night.",
    "Her knee hurts every night.",
    "She wakes every night to go to the toilet.",
  ],
  "knee-work": ["Her back pain stops her doing the housework.", "Her hip pain limits her housework a great deal."],
};
for (const [id, all] of Object.entries(NOT_THIS_PAIN))
  lines(
    "now",
    id,
    all.map((said) => [`${AFTER_THE_QUESTION[id]} ${said}`, null]),
  );
lines("now", "knee-pain", [
  ["How many have little or no knee pain after a new knee? Severe pain at the back of her knee.", "0"],
  ["How many have little or no knee pain after a new knee? Her pain is unbearable at night.", "0"],
  // How it is sometimes, or how it has changed, isn't how it usually is.
  ["How many have little or no knee pain after a new knee? The pain is sometimes severe.", "?"],
  ["How many have little or no knee pain after a new knee? The pain is anything but mild.", "?"],
  ["How many have little or no knee pain after a new knee? The pain is slightly worse on stairs.", null],
  ["How many have little or no knee pain after a new knee? The pain has got a little better.", null],
]);
lines("now", "knee-stand", [
  ["How many can get up from a chair without pain after a new knee? It hurts a bit.", "3"],
  ["How many can get up from a chair without pain after a new knee? It hurts a lot more than it did.", null],
]);
lines("now", "hip-limp", [["How many walk with little or no limp after a new hip? She has a constant limp.", "0"]]);
lines("now", "knee-giveway", [
  ["How many can trust their knee not to give way after a new knee? It has never given way.", "4"],
]);

// Two degrees that don't go together, or one for some hours of the day, leave open how it usually is.
lines(
  "now",
  "hip-pain",
  [
    ["Pain that is severe at night and mild by day.", "?"],
    ["Now: mild pain at rest, severe pain on the stairs.", "?"],
    ["Now: mild pain at rest and severe pain when walking.", "?"],
    ["He has no pain when he sits.", "?"],
    ["No pain unless she walks far.", "?"],
    ["He has mild pain when sitting.", "?"],
    ["Now: severe pain, even at rest.", "0"],
    ["He has a little pain and rests a lot.", "2"],
    ["Pain severe enough to wake her.", "0"],
    ["She has a moderate level of pain.", "1"],
    ["Pain is currently at a moderate level.", "1"],
    ["She has a severe degree of disability.", null],
  ].map(([said, wanted]) => [`${AFTER_THE_QUESTION["hip-pain"]} ${said}`, wanted]),
);
lines("now", "hip-stand", [
  ["New hip. How many can get up from a chair without pain? Now: great pain.", "1"],
  ["New hip. How many can get up from a chair without pain? Now: extremely painful.", "1"],
]);
lines("now", "hip-work", [
  ["New hip. How many can do their usual work and housework? Now: pain does not interfere at all.", "4"],
]);

// People climb the stairs, and they can't carry something else up them. That says nothing about climbing.
const WITH_THE_SAME_THING = {
  "hip-stairs": [
    "She can't carry the washing up the stairs.",
    "She can hardly see the stairs.",
    "She can no longer live in a house with stairs.",
    "She can hardly wait to climb the stairs.",
    "She has great difficulty carrying things up the stairs.",
  ],
  "hip-shop": [
    "She can't carry heavy shopping.",
    "She can't walk to the shops.",
    "She can hardly carry the shopping home.",
    "She can no longer work in her shop.",
  ],
  "hip-wash": ["She can't stand long in the shower.", "She has great difficulty getting to the bathroom."],
  "hip-socks": ["She can't find her socks.", "She can hardly reach her feet for her socks."],
  "hip-transport": [
    "She can't walk to the bus stop.",
    "She can't stand on the bus.",
    "She can no longer afford a car.",
    "She can't drive her car any more.",
  ],
};
for (const [id, all] of Object.entries(WITH_THE_SAME_THING))
  lines(
    "now",
    id,
    all.map((said) => [`${AFTER_THE_QUESTION[id]} ${said}`, null]),
  );
lines("now", "hip-socks", [
  ["How many can put on their own socks after a new hip? She can't reach her feet to put on her socks.", "0"],
  ["How many can put on their own socks after a new hip? She can hardly bend down to put on her socks.", "1"],
]);
lines("now", "hip-stairs", [
  ["How many can climb the stairs after a new hip? She can't lift her leg enough to climb the stairs.", "0"],
]);

// Whoever can't do all of it can do some of it, and "not easily" may be anything.
lines(
  "now",
  "knee-kneel",
  [
    "She can't kneel on hard floors.",
    "She can kneel, but not easily.",
    "It isn't easy for her to kneel.",
    "She can kneel easily, but not get up.",
    "She kneels with ease, but gets up with great difficulty.",
  ].map((said) => [`How many can kneel after a new knee? ${said}`, "?"]),
);
lines(
  "now",
  "hip-stairs",
  [
    "She can't climb steep stairs.",
    "She can't climb more than one flight of stairs.",
    "She can no longer climb them easily.",
    "Now: not easily.",
  ].map((said) => [`How many can climb the stairs after a new hip? ${said}`, "?"]),
);
lines("now", "hip-stairs", [
  ["How many can climb the stairs after a new hip? She can climb the stairs more easily now.", null],
]);
lines(
  "now",
  "knee-work",
  ["She can't do heavy housework.", "She can no longer do all her housework.", "She can't do much housework."].map(
    (said) => [`How many can do their housework after a new knee? ${said}`, "?"],
  ),
);
lines("now", "hip-transport", [
  ["How many can get in and out of a car after a new hip? She can get into a car easily, but not out.", "?"],
]);

// On some days, for some others, once or with help: that isn't how it usually is for this person.
const NOT_CLEAR = [
  "On bad days she can't do it.",
  "She sometimes can't do it.",
  "She can't do it often.",
  "She can't do it when it hurts.",
  "She has great difficulty with it at times.",
  "She can climb the stairs with great difficulty on bad days.",
  "It is easy only with help.",
  "She does it easily, but only with help.",
  "She can climb the stairs easily with help.",
  "It is easy going down but hard going up.",
  "It is no easy task.",
  "It is anything but easy.",
  "It can't be easy.",
  "It was easy once.",
  "She found it easy.",
  "She never does it without difficulty.",
  "It is not very difficult.",
  "It is not impossible.",
  "It is becoming impossible.",
];
const NOT_ABOUT_HER = [
  "It is easy to say that.",
  "He takes it easy.",
  "He can't be the only one.",
  "Most things are very difficult.",
  "Many can't do it.",
  "Everybody can do it easily.",
  "Her friends can do it easily.",
  "It is very hard for others.",
  "It is easy for most people.",
  "It is very hard for some.",
  "For most people it is very hard.",
  "For others it is very hard.",
  "People her age can't do it.",
];
lines(
  "now",
  "hip-stairs",
  NOT_CLEAR.map((said) => [`${AFTER_THE_QUESTION["hip-stairs"]} ${said}`, "?"]),
);
lines(
  "now",
  "hip-stairs",
  NOT_ABOUT_HER.map((said) => [`${AFTER_THE_QUESTION["hip-stairs"]} ${said}`, null]),
);
lines(
  "now",
  "hip-stairs",
  [
    ["It is easy for her.", "4"],
    ["Now: not possible.", "0"],
    ["It isn't impossible, just very hard.", "1"],
    ["It can't be done.", "0"],
    ["She usually has great difficulty with it.", "1"],
  ].map(([said, wanted]) => [`${AFTER_THE_QUESTION["hip-stairs"]} ${said}`, wanted]),
);
lines("now", "hip-walk", [
  ["How many can walk for half an hour after a new hip? She can walk for 20 minutes on good days.", "?"],
]);
lines(
  "now",
  "hip-walk",
  ["The operation takes 60 minutes.", "The hospital is 20 minutes away.", "He sat for 20 minutes."].map((said) => [
    `How many can walk for half an hour after a new hip? ${said}`,
    null,
  ]),
);
lines("now", "hip-walk", [
  ["How many can walk for half an hour after a new hip? Now: has to sit down after ten minutes.", "2"],
]);
lines(
  "now",
  "hip-sudden",
  [
    ["every day", "0"],
    ["most days", "1"],
    ["some days", "2"],
    ["painkillers every day", null],
  ].map(([said, wanted]) => [`New hip. How many have no sudden pain? Now: ${said}.`, wanted]),
);
test("whoever it is hard for is the one it is about", () => {
  assert.deepEqual(
    read("How many can climb the stairs after a new hip? It is very hard for her husband.", "hip-stairs").facts,
    { now: "1", sex: "man" },
  );
  assert.deepEqual(
    read("How many can climb the stairs after a new hip? For her husband it is very hard.", "hip-stairs").facts,
    { now: "1", sex: "man" },
  );
  assert.deepEqual(
    read("New hip. How many can climb the stairs? Person: a woman. It is very hard for her.", "hip-stairs").facts,
    { now: "1", sex: "woman" },
  );
});

// Whoever does it for them is not the one it is about. "Her husband does the shopping" once made her a man.
const HELPERS = {
  "knee-shop": [
    ["Her husband does the shopping.", { sex: "woman" }],
    ["His wife has to do it for him.", { sex: "man" }],
    ["My husband helps me with it.", {}],
    ["Now: son does it. Disability: yes.", { disability: "yes" }],
    ["My mother does the shopping with great difficulty.", { now: "1", sex: "woman" }],
    ["My mother does the shopping. She has diabetes.", { sex: "woman", conditions: "1" }],
  ],
  "knee-kneel": [
    ["Her husband looks after her. Can't do it.", { sex: "woman" }],
    ["Her husband helps her but can hardly do it himself.", {}],
    ["Her husband helps her and she can hardly do it.", { now: "1", sex: "woman" }],
    ["My mum looks after my dad and can hardly kneel.", { now: "1", sex: "woman" }],
    ["My father does the gardening and can hardly kneel.", { now: "1", sex: "man" }],
  ],
};
for (const [id, all] of Object.entries(HELPERS)) {
  for (const [said, wanted] of all)
    test(`helpers: ${said}`, () =>
      assert.deepEqual(
        read(`${AFTER_THE_QUESTION[id] ?? "New knee. How many can shop on their own?"} ${said}`, id).facts,
        wanted,
      ));
}

// In a list the beginning goes for all: "can't climb the stairs or kneel".
lines("now", "knee-kneel", [
  ["How many can kneel after a new knee? She can't climb the stairs or kneel.", "0"],
  ["How many can kneel after a new knee? Now: can't climb stairs/kneel.", "0"],
  ["How many can kneel after a new knee? She can't shop, climb the stairs or kneel.", "0"],
  ["How many can kneel after a new knee? She can neither climb the stairs nor kneel.", "0"],
  ["How many can kneel after a new knee? She can hardly climb the stairs or kneel.", "1"],
  ["How many can kneel after a new knee? She finds it very hard to climb the stairs or kneel.", "1"],
  ["How many can kneel after a new knee? She has some difficulty walking, climbing stairs and kneeling.", "2"],
  ["How many can kneel after a new knee? She can't climb the stairs, but kneels easily.", "4"],
  ["How many can kneel after a new knee? She can climb the stairs but not kneel.", null],
  ["How many can kneel after a new knee? She has great difficulty climbing stairs and kneeling is easy.", "4"],
]);

// Before a colon the word itself says nothing yet. What stands behind it does, if it is a yes, a no or a degree.
const DISABILITY = {
  yes: [
    "Disability: yes.",
    "Disability: Moderate.",
    "Disability: slight.",
    "Disability: some.",
    "Disability: moderate to severe.",
    "Disability: yes, a slight one.",
    "Disability - moderate.",
    "Disability? Yes.",
    "Disability: she has one.",
    "Disability: considers herself disabled.",
    "Disability: severe, uses a wheelchair.",
    "Disability: moderate (walks with a stick).",
    "Disability status: disabled.",
    "Has a disability: yes.",
    // Whoever says there what it is says that there is one.
    "Disability: uses a stick.",
    "Disability: walks with two sticks.",
    "Disability: wheelchair user.",
    "Disability: limited mobility.",
    "Disability: moderate mobility problems.",
    "Disability: blind.",
    "Disability: hard of hearing.",
    "Disability: cannot leave the house alone.",
  ],
  no: [
    "Disability: no.",
    "Disability: None.",
    "Disability: no known disability.",
    "Disability: no other disability.",
    "Disability: does not consider herself disabled.",
    "Disability: isn't disabled.",
    "Disability: she has none.",
    "Disability: she says no.",
    "Disability: no, but anxious.",
    "Disability - none known.",
    "Disability? No.",
    "Disabled? No.",
    "Disabled: no.",
    "Any disability: no.",
    "Whether she has a disability: no.",
  ],
  "": [
    "Disability: none mentioned.",
    "Disability: none reported.",
    "Disability: no information given.",
    "Disability: no one asked.",
    "Disability: she didn't say.",
    "Disability: unknown.",
    "Disability: N/A.",
    "Disability: ?",
    "Disability: maybe.",
    "Disability: only the knee.",
    "Disability: knee osteoarthritis.",
    "Disability: severe arthritis.",
    "Disability: moderate difficulty walking.",
    "Disability: trouble with stairs.",
    "Disability: cannot kneel.",
    "Disability: limited mobility of the knee.",
    "Disability: walks without a stick.",
    "Disability: may need a wheelchair.",
    "Disability: good mobility.",
    "Disability: her husband is in a wheelchair.",
  ],
};
// What somebody can't do stands there, too. It counts for how it is today, if it is what was asked about.
lines("now", "hip-wash", [
  ["New hip. How many can wash themselves? Disability: unable to wash himself.", "0"],
  ["New hip. How many can wash themselves? Disability: cannot do washing on own at all.", "0"],
  ["New hip. How many can wash themselves? Disability: unable to climb the stairs.", null],
  ["New hip. How many can wash themselves? Disability: unable.", null],
]);
for (const [answer, all] of Object.entries(DISABILITY)) {
  lines(
    "disability",
    "knee-kneel",
    all.map((said) => [`New knee. How many can kneel? Now: can't kneel. Person: female. ${said}`, answer || null]),
  );
  test(`disability: ${answer || "not known"} takes nothing from how it is now`, () => {
    for (const said of all)
      assert.equal(
        read(`New knee. How many can kneel? Now: can't kneel. Person: female. ${said}`, "knee-kneel").facts.now,
        "0",
        said,
      );
  });
}
// The mood stands behind many headings, and two words for it can have an answer each.
const MOOD = {
  yes: [
    "Anxious: yes.",
    "Anxiety: moderate.",
    "Anxiety level: high.",
    "Anxiety/depression: yes.",
    "Low mood: yes.",
    "Mood: low.",
    "Anxious or low mood? Yes.",
    "Anxiety: yes. Low mood: no.",
    "Anxious but not low.",
    "She often feels low.",
    "A bit low at times.",
  ],
  no: [
    "Anxious: no.",
    "Anxiety/low mood: no.",
    "Anxiety level: none.",
    "Low mood: none.",
    "Anxiety: absent.",
    "Anxiety, stress or low mood: no.",
    "Is she anxious? No.",
    "Anxious or low mood? No.",
    "Anxiety: no. Low mood: no.",
    "No anxiety. No low mood.",
    "Not anxious, not low.",
    "Anxiety level: not anxious or low.",
    "Mood: not anxious, not low.",
    "Not anxious and doesn't feel low.",
  ],
  "?": ["Anxiety level: low.", "Anxiety level: normal.", "Anxiety: 2/10."],
  "": [
    "Anxiety or low mood: none reported.",
    "Anxiety/low mood: not mentioned.",
    "Mood: good.",
    "She wants low or no pain after it.",
    "Pain now: low.",
    "Her pain has been low lately.",
    "The chair is low.",
  ],
};
for (const [answer, all] of Object.entries(MOOD))
  lines(
    "anxious",
    "knee-kneel",
    all.map((said) => [`New knee. How many can kneel? ${said}`, answer || null]),
  );
lines("anxious", "knee-pain", [
  ["New knee. How many have low or no pain? Now: low.", null],
  ["New knee. How many have low to no pain?", null],
]);
lines("anxious", "knee-kneel", [
  ["New knee. How many can kneel? Person: a woman, 74, disability: yes, anxious or low: no.", "no"],
  ["New knee. How many can kneel? Person: a woman, 74, disability: no, anxious or low: yes.", "yes"],
]);

// How it is now in the question, in more ways: "if they now have ...", "men climbing the stairs with ...", "given that he ...".
lines("now", "hip-stairs", [
  ["How many can climb the stairs easily after a new hip if they now have great difficulty?", "1"],
  ["How many can climb the stairs easily after a new hip when they have great difficulty now?", "1"],
  ["New hip. How many can climb the stairs easily given that he has great difficulty?", "1"],
  ["New hip. How many men climbing stairs with great difficulty can climb them easily later?", "1"],
  ["New hip. How many can climb the stairs? Before: with great difficulty. Person: a man.", "1"],
  ["New hip. How many can climb the stairs? Starting point: great difficulty. Person: a man.", "1"],
  [
    "New hip: chances of climbing the stairs with little or no difficulty for a woman who now finds it extremely difficult.",
    "1",
  ],
  ["New hip. How many can climb the stairs? Now: finds it easy.", "4"],
  // It may also be the outcome that they ask for.
  ["New hip. How many can climb the stairs with great difficulty or not at all?", null],
  ["New hip. How many can climb the stairs easily if they have great difficulty afterwards?", null],
  ["New hip. How many can climb the stairs? Before: easily. Now: with great difficulty.", "1"],
  ["New hip. How many can climb the stairs? Now: finds it fairly easy.", null],
]);

// "Now", "Great" and "Cannot" are no names, although they stand where a name can stand.
const ALL_OF_IT = [
  ["Now: can't kneel. Person: my father. Disability: no.", { now: "0", sex: "man", disability: "no" }],
  ["Now: can't kneel. Person: the user's mother. Disability: yes.", { now: "0", sex: "woman", disability: "yes" }],
  [
    "Now: can't kneel. Person: man, has had it for 3 years. Disability: yes.",
    { now: "0", sex: "man", disability: "yes", long: "no" },
  ],
  ["Now: can't kneel. Person: a nurse, she is 70. Disability: no.", { now: "0", sex: "woman", disability: "no" }],
  ["Now: can't kneel. Person: a woman with a disabled son.", { now: "0", sex: "woman" }],
  ["Now: Great difficulty. Person: Female, 74. Disability: Yes.", { now: "1", sex: "woman", disability: "yes" }],
  ["Current ability: Cannot kneel. Gender: Male. Age: 74. Disability: No.", { now: "0", sex: "man", disability: "no" }],
  [
    "Current ability: Very difficult. Patient: Woman. Disability: Slight.",
    { now: "1", sex: "woman", disability: "yes" },
  ],
  ["Woman can hardly kneel. Disabled.", { now: "1", sex: "woman", disability: "yes" }],
  ["A disabled woman finds it very hard.", { now: "1", sex: "woman", disability: "yes" }],
  ["She hasn't been able to kneel for ten years.", { now: "0", sex: "woman" }],
];
for (const [said, wanted] of ALL_OF_IT)
  test(`all of it: ${said}`, () =>
    assert.deepEqual(read(`New knee. How many can kneel? ${said}`, "knee-kneel"), { facts: wanted, unclear: [] }));

lines("conditions", "hip-stairs", [
  ["He has diabetes and high blood pressure.", "2+"],
  ["She has asthma.", "1"],
  ["No other illnesses.", "0"],
  ["He has no other health conditions.", "0"],
  ["She is otherwise healthy.", "0"],
  ["No diabetes, asthma or cancer.", null],
  ["One other health condition.", "1"],
  ["Several other conditions.", "2+"],
  ["She has other illnesses.", "?"],
  ["Other illnesses: none.", "0"],
  ["Other illnesses: not said.", null],
  ["Her hip is worn out.", null],
  // Our own replies count them, "with two or more other illnesses", so whoever asks again may say it that way.
  ["Two or more other illnesses.", "2+"],
  ["A woman with two or more other illnesses.", "2+"],
  ["Other illnesses: two or more.", "2+"],
  ["Other illnesses: yes, three.", "2+"],
  ["Number of other illnesses: 1.", "1"],
  ["Other illnesses: 0.", "0"],
  ["Other illnesses: she has none.", "0"],
  ["Other health conditions? None.", "0"],
  ["No long-term conditions.", "0"],
  ["Comorbidities: none.", "0"],
  ["Other illnesses: yes.", "?"],
  // Behind the name of an illness, too, "no" is no yes.
  ["Diabetes: yes. Asthma: no.", "1"],
  ["Diabetes: absent.", null],
  ["Diabetes? Not known.", null],
  // One or none, one or more: that could be either of our answers.
  ...[
    "Fewer than two other illnesses.",
    "Other illnesses: fewer than two.",
    "At least one other illness.",
    "One or more other illnesses.",
    "Other illnesses: one or two.",
    "Other illnesses: 1-2.",
    "Up to two other illnesses.",
    "Other illnesses: no more than one.",
  ].map((said) => [said, "?"]),
  ["At least two other illnesses.", "2+"],
  ["Other illnesses: more than two.", "2+"],
  ["Other illnesses: 2 or 3.", "2+"],
  ["Only one other illness.", "1"],
  ["She has two sons and one other illness.", "1"],
  // What is said of one illness goes for those beside it, and what may be denied is no yes.
  ["No diabetes, asthma.", null],
  ["No diabetes, asthma, cancer.", null],
  ["Never had cancer, stroke, diabetes.", null],
  ["No diabetes, has asthma.", "1"],
  ["No diabetes, severe asthma.", "1"],
  ["No diabetes. Asthma.", "1"],
  ["Woman, 72, no disability, diabetes.", "1"],
  ["Asthma, diabetes.", "2+"],
  ["Family history of diabetes and stroke.", null],
  ["Family history: diabetes, stroke.", null],
  ["FH: diabetes, stroke.", null],
  ["Diabetes and stroke run in her family.", null],
  ["Family history of diabetes. She has asthma.", "1"],
  ["She has diabetes and a family history of stroke.", "1"],
  // An illness that somebody only "had", and nothing else is said of them: that is not who gets the new joint.
  ["Her mother had diabetes and asthma.", null],
  ["Her mother had diabetes and she has asthma.", "1"],
  ["Her mother has diabetes and asthma.", "2+"],
  ["My mother had asthma as a child and needs a new hip.", "1"],
]);

// What somebody is afraid of, or asks about, is nothing that they have.
const ONLY_ASKED = {
  conditions: [
    "What is the risk of a stroke?",
    "Could I get a stroke from the operation?",
    "How many have a heart attack after a new knee?",
    "How many develop diabetes?",
    "She worries about a heart attack.",
    "She has been tested for diabetes.",
    "She works at a diabetes clinic.",
    "She cares for people with diabetes.",
    "She is a nurse for people with diabetes and asthma.",
  ],
  anxious: [
    "How many get depressed afterwards?",
    "Will I be depressed afterwards?",
    "How many feel anxious or low after a new knee?",
    "Is it normal to feel low after surgery?",
    "Is depression common after it?",
    "She is afraid of getting depressed.",
    "She may get depressed.",
  ],
  disability: [
    "How many are left with a disability?",
    "Will the operation leave me disabled?",
    "How many have a disability afterwards?",
    "She is afraid of ending up disabled.",
    "She worries about becoming disabled.",
    "Could it end in a disability?",
    "She lives in a house for disabled people.",
    "Works with people with a disability.",
    "She works with people who have a disability.",
    "She teaches children with a learning disability.",
    "She cares for a man with a disability.",
  ],
};
const ASKED_WITH_IT = {
  conditions: [
    ["How many people with diabetes can kneel after a new knee?", "1"],
    ["How many people who have diabetes and heart trouble can kneel after a new knee?", "2+"],
  ],
  anxious: [
    ["How many people who feel anxious or low can kneel after a new knee?", "yes"],
    ["How many women with depression can kneel after a new knee?", "yes"],
    ["Can an anxious woman kneel after a new knee?", "yes"],
    ["She is worried because of her anxiety. How many can kneel after a new knee?", "yes"],
  ],
  disability: [
    ["How many people who have a disability can kneel after a new knee?", "yes"],
    ["I work with a woman with a disability. How many can kneel after a new knee?", "yes"],
    ["She works in a shop and has a disability. How many can kneel after a new knee?", "yes"],
    ["Would a woman with a disability kneel after a new knee?", "yes"],
    ["Could a disabled woman kneel after a new knee?", "yes"],
    ["Can I kneel after a new knee when I have a disability?", "yes"],
  ],
};
for (const [trait, all] of Object.entries(ONLY_ASKED))
  lines(
    trait,
    "knee-kneel",
    all.map((said) => [`How many can kneel after a new knee? ${said}`, null]),
  );
for (const [trait, all] of Object.entries(ASKED_WITH_IT)) lines(trait, "knee-kneel", all);

lines("anxious", "hip-pain", [
  ["How many people with anxiety could walk without pain?", "yes"],
  ["How many people who were anxious had no pain?", "yes"],
  ["Mum feels anxious and low.", "yes"],
  ["I don't feel anxious or low.", "no"],
  ["No disability, feels anxious or low.", "yes"],
  ["She is not anxious.", "no"],
  ["He sits on a low chair.", null],
  ["She worries about the stairs.", null],
  ["Anxious or low: not said.", null],
  ["She has low blood pressure.", null],
]);

lines("long", "hip-sudden", [
  ["She has had it for ten years.", "yes"],
  ["It has hurt for 2 years.", "no"],
  ["She is 74 years old.", null],
  ["It has hurt for years.", "?"],
  ["It started 8 years ago.", "yes"],
  ["Hip trouble for less than six years.", "no"],
  ["Hip trouble for almost six years.", "no"],
  ["Hip trouble for almost ten years.", "yes"],
  ["Hip trouble for less than ten years.", "?"],
  ["Hip trouble for over five years.", "?"],
  ["It has been a problem for six years or more.", "yes"],
  // Behind such a heading the years need no word for the trouble.
  ["How long it has been a problem: six years or more.", "yes"],
  ["How long it has been a problem: less than six years.", "no"],
  ["Duration: 12 years.", "yes"],
  ["How long: since 2010.", "yes"],
  ["How long after the operation: 6 years.", null],
  ["Widowed for ten years.", null],
]);

test("an age is noticed, a number of minutes is not", () => {
  for (const text of [
    "Doreen is 74.",
    "a 74-year-old woman",
    "I'm a woman of 68",
    "He is in his seventies.",
    "aged 81",
  ])
    assert.equal(saysAge(text), true, text);
  for (const text of ["He walks for 20 minutes.", "She has had it for 10 years.", "13 of 100"])
    assert.equal(saysAge(text), false, text);
});

test("a request in another language says nothing we could check", () => {
  assert.deepEqual(read("Ich habe eine Behinderung und kann nicht mehr knien."), { facts: {}, unclear: [] });
});
