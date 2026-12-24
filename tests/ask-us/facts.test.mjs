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
  ["What is the likelihood that a person who experiences hip pain every night in bed will have hardly any after a new hip?", "0"],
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
const DEGREES = ["mild", "moderate", "severe", "slight", "very mild", "terrible", "great", "some", "none", "a little", "a lot", "a bit", "very much", "a great deal", "completely", "moderately", "not at all", "no, not at all", "hardly", "hardly any", "often", "yes, severe", "yes, a lot", "moderate, uses a stick", "not severe", "moderate to severe", "some difficulty", "with great difficulty", "very hard", "no problems"];
const OF_ELSE = {
  "a label": ["Disability", "Level of disability", "Anxiety", "Stiffness", "Mobility", "Health", "Fitness", "Hearing", "Help at home"].flatMap((label) => DEGREES.map((degree) => `${label}: ${degree}.`)),
  "a disability": ["A moderate disability.", "She has a severe disability.", "Her disability is moderate.", "Her disability is currently rather severe.", "Disability moderate.", "Disability is slight.", "She is severely disabled.", "Severely disabled.", "A little disabled.", "Not at all disabled.", "She is no longer disabled."],
  "another word next to it": ["She is slightly deaf.", "She is a little overweight.", "She is not at all well.", "Severe arthritis.", "Her arthritis is severe.", "Her balance is terrible.", "Moderate stiffness.", "She has a little dog.", "She has hardly any friends.", "She has a lot of help.", "She takes mild painkillers.", "Pain relief: mild.", "She takes no pain killers.", "Great difficulty with her hearing.", "It is impossible to say more.", "It is very hard to find help."],
  "another thing that somebody does": ["She worries a lot.", "She reads a lot.", "He smokes a little.", "She talks a great deal.", "She rarely goes out.", "She takes tablets every night.", "She swims for 30 minutes every day.", "She can hardly hear.", "She can't wait.", "She has given up her car.", "She can't drive any more."],
};
for (const [id, asks] of Object.entries(AFTER_THE_QUESTION)) {
  for (const [what, all] of Object.entries(OF_ELSE)) {
    test(`now: nothing for ${id} from ${what}`, () => {
      for (const said of all) for (const text of [`${asks} ${said}`, `${asks} A woman. ${said}`, `${said} ${asks}`]) assert.deepEqual([text, read(text, id).facts.now ?? null, read(text, id).unclear], [text, null, []]);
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
  ["How many can get up from a chair without pain? A severely disabled woman. It hurts slightly when she gets up.", "3"],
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
]);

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
]);

test("an age is noticed, a number of minutes is not", () => {
  for (const text of ["Doreen is 74.", "a 74-year-old woman", "I'm a woman of 68", "He is in his seventies.", "aged 81"]) assert.equal(saysAge(text), true, text);
  for (const text of ["He walks for 20 minutes.", "She has had it for 10 years.", "13 of 100"]) assert.equal(saysAge(text), false, text);
});

test("a request in another language says nothing we could check", () => {
  assert.deepEqual(read("Ich habe eine Behinderung und kann nicht mehr knien."), { facts: {}, unclear: [] });
});
