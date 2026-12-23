// People tell stories: about the sister who kneels again, the husband who is disabled, and what
// they used to do. None of that is a fact about the person they ask for. Each line here has a
// message, the question it is about, and everything it says about that person.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { factsIn } = await load("sites/main/bridge/facts.js");
const words = new Words(catalogue);

function says(topic, lines) {
  for (const [message, id, expected] of lines) {
    test(`${topic}: ${message}`, () => assert.deepEqual(factsIn(message, words.byId.get(id), words).facts, expected));
  }
}

says("other people", [
  ["My sister had her knee done last year and she can kneel easily now. How about me? I'm getting a new knee too.", "knee-kneel", {}],
  ["My sister had her knee done and kneels easily. I can't kneel at all. How many can after a new knee?", "knee-kneel", { now: "0" }],
  ["My mum looks after my disabled dad and needs a new knee. How many can kneel after it?", "knee-kneel", { sex: "woman" }],
  ["My mother, who looks after my disabled father, can't kneel any more. How many can after a new knee?", "knee-kneel", { now: "0", sex: "woman" }],
  ["I care for my husband, who has Parkinson's and can't walk. I need a new hip. How far do people walk afterwards?", "hip-walk", {}],
  ["My husband died six years ago. I need a new knee. How many can kneel afterwards?", "knee-kneel", {}],
  ["My wife is a nurse and says I should wait. I can't put on my socks. How many can after a new hip?", "hip-socks", { now: "0" }],
  ["My daughter lives far away and I can't get my socks on. How is that after a new hip?", "hip-socks", { now: "0" }],
  ["My father had diabetes and died of a stroke. I need a new hip. How many can do their shopping afterwards?", "hip-shop", {}],
  ["My neighbour is disabled and swears by her new hip. I am thinking about one. How many can climb the stairs afterwards?", "hip-stairs", {}],
  ["My brother is disabled. I'm not. How many can kneel after a new knee?", "knee-kneel", {}],
  ["My mother-in-law is 80 and has a disability. My husband worries about her. She can't kneel. How many women like her can after a new knee?", "knee-kneel", { now: "0", disability: "yes", sex: "woman" }],
  ["My dad can't do his shopping, so my mum does it. She is disabled too. How many men can do it after a new hip?", "hip-shop", { now: "0", sex: "man" }],
  ["I'm asking for my friend Tom. He has asthma and I have diabetes. How do people like him manage the stairs after a new hip? He climbs them with great difficulty.", "hip-stairs", { now: "1", conditions: "1", sex: "man" }],
  ["My grandson wants me to kneel on the floor with him. He is 4. How many can after a new knee?", "knee-kneel", {}],
  ["The surgeon told her she'd be fine. She has a disability and can't kneel. How many can after a new knee?", "knee-kneel", { now: "0", disability: "yes", sex: "woman" }],
  ["My doctor is worried because he thinks my heart disease is a risk. How is the shopping for others after a new hip?", "hip-shop", { conditions: "1" }],
  ["My partner feels low since I can't walk any more. How far do people walk after a new hip?", "hip-walk", { now: "0" }],
  ["My wife and I both need new knees. She can't kneel, I can with some difficulty. How many can afterwards?", "knee-kneel", {}],
  ["Our member Joan asked: my husband is disabled, will he manage the stairs after his new hip?", "hip-stairs", { disability: "yes", sex: "man" }],
]);

says("what used to be", [
  ["I used to kneel easily. How many can after a new knee?", "knee-kneel", {}],
  ["I used to walk for an hour, now I only manage five minutes. How far do people walk after a new knee?", "knee-walk", { now: "2" }],
  ["She could kneel easily before her fall. Now it's impossible. How many women can after a new knee?", "knee-kneel", { now: "0", sex: "woman" }],
  ["I was depressed when my husband died ten years ago. I'm fine now. My hip hurts badly. Does pain go after a new hip?", "hip-pain", {}],
  ["Last year I could still do my shopping on my own without any trouble. How many can after a new hip?", "hip-shop", {}],
  ["Two years ago he climbed stairs easily. Today he can't climb them at all. How is it after a new hip?", "hip-stairs", { now: "0", sex: "man" }],
]);

says("how long something else has been", [
  ["I retired 8 years ago and love my garden. How many can kneel after a new knee?", "knee-kneel", {}],
  ["I've been a member for 12 years. My knee is bad. How is it with the stairs after a new knee?", "knee-stairs", {}],
  ["We have been married for 40 years. He limps because of his hip. How many stop limping?", "hip-limp", { sex: "man" }],
  ["My knee has hurt for ten years. Does the pain go after a new knee?", "knee-pain", { long: "yes" }],
  ["I've had this pain in my hip for two years. Does the pain go after a new hip?", "hip-pain", { long: "no" }],
  ["It's been a problem since 2010. How many can kneel after a new knee?", "knee-kneel", { long: "yes" }],
]);

says("words with another meaning", [
  ["My blood pressure is low. How many can climb the stairs after a new hip?", "hip-stairs", {}],
  ["I have low back pain as well. Does the pain go after a new hip?", "hip-pain", {}],
  ["Is the risk low? How many need another operation on the same hip?", "hip-again", {}],
  ["I'm low on money, but I could go private. Does the pain go after a new knee?", "knee-pain", {}],
  ["He is anxious to get it done. Does the pain go after a new hip?", "hip-pain", { sex: "man" }],
  ["Is there disabled parking at the library? And how many can walk for longer after a new hip?", "hip-walk", {}],
  ["The walk on Friday takes an hour. How far can people walk after a new hip?", "hip-walk", {}],
  ["I'd like to do your 30 minute walk. How many can walk that far after a new knee?", "knee-walk", {}],
  ["Heart disease runs in the family. How many can climb the stairs after a new hip?", "hip-stairs", {}],
  ["I'm worried about my weight. How many can do their shopping after a new hip?", "hip-shop", {}],
  ["The pain wakes me every night. How many sleep without it after a new hip?", "hip-night", { now: "0" }],
  ["My mum is in agony with her knee, but she says it isn't a disability. How many can kneel after a new knee?", "knee-kneel", { disability: "no", sex: "woman" }],
]);

says("long stories", [
  ["Well where do I start. My husband passed two years ago and I've got the dog, Bertie, he's a terrier and he needs his walk twice a day. I used to manage the whole common, now I'm lucky if I get to the postbox. The doctor says it's bone on bone in the left knee. My sister had hers done and says it was the best thing she ever did, but then our neighbour was in agony for months. Anyway I'm 68. How far do people walk after a new knee?", "knee-walk", {}],
  ["Hello, I'm writing for my aunt, she's 77 and lives on her own. She was a teacher for 30 years. Her hip is so bad that she can't put her socks on without my help. She's not disabled, she says, just stubborn. She has high blood pressure, nothing else. How many can do their socks after a new hip?", "hip-socks", { now: "0", disability: "no", conditions: "1", sex: "woman" }],
  ["Good morning. I am 71, a man, I've got angina and diabetes. I climb stairs very slowly and with great difficulty, one step at a time. My wife had a new hip in 2019 and now she runs up them. What about people like me after a new hip?", "hip-stairs", { now: "1", conditions: "2+", sex: "man" }],
  ["Hi! Me and my husband love your walks. He's fit as a fiddle but my knee gives way all the time and I feel quite low about it. How many still have that after a new knee?", "knee-giveway", { now: "0", anxious: "yes" }],
  ["A quick one for a friend of mine. She's registered disabled. Kneeling is impossible for her. Her sister can kneel after a new knee. How many women like her can?", "knee-kneel", { now: "0", disability: "yes", sex: "woman" }],
  ["My mate Dave reckons he'll be dancing. He limps most of the time because of his hip, no disability. How many limp after a new hip?", "hip-limp", { now: "1", disability: "no", sex: "man" }],
]);

says("the way an agent puts it", [
  ["User is a 74-year-old woman with a disability, cannot kneel, considering knee replacement. How many like her can kneel afterwards?", "knee-kneel", { now: "0", disability: "yes", sex: "woman" }],
  ["A visitor asks about their mother: she is 80, has diabetes and a disability, and can kneel only with great difficulty. How many can kneel after a new knee?", "knee-kneel", { now: "1", disability: "yes", sex: "woman", conditions: "1" }],
  ["Person: woman, 74. Disability: yes. Kneeling now: not at all. How many can kneel after a new knee?", "knee-kneel", { now: "0", disability: "yes", sex: "woman" }],
  ["I am asking on behalf of a member. The member is a man of 70 who can kneel with a little difficulty. No disability. What happened to others after a new knee?", "knee-kneel", { now: "3", disability: "no", sex: "man" }],
  ["How many women with a disability who can no longer kneel can do it after a new knee?", "knee-kneel", { now: "0", disability: "yes", sex: "woman" }],
]);

says("several people could be meant", [
  ["My wife and I both need new knees. We are disabled. How many can kneel afterwards?", "knee-kneel", {}],
  ["My mum is disabled and my dad has asthma. How many can climb the stairs after a new hip?", "hip-stairs", {}],
]);

says("somebody who has the new joint already", [
  ["I had my new knee last month and can't kneel. How many can after half a year?", "knee-kneel", {}],
  ["My dad had his hip replaced and can't put his socks on. He has no disability. How many can do that after a new hip?", "hip-socks", { disability: "no", sex: "man" }],
]);

says("others who can't do it, either", [
  ["I was wondering if others can walk down the stairs after a new knee, or if they can't manage them at all.", "knee-stairs", {}],
  ["Others can't kneel, either. How many can after a new knee?", "knee-kneel", {}],
]);
