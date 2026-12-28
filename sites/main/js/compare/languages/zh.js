// What the guide says in Chinese when it has counted a figure again for other people. See en.js.

import { groupOf } from "../../../count/groups.js";
import { Sentence } from "../../../ui/translate.js";
import page from "../../page/languages/zh.js";

const AFTERWARDS = {
  pain: "手术后不痛，或只有很轻微的疼痛",
  night: "手术后不痛，或四周里只有一两个晚上痛",
  sudden: "手术后没有这种剧痛，或四周里只有一两天有",
  walk: "手术后能走路超过一刻钟而没有剧烈的疼痛",
  stand: "手术后不痛或只有一点痛",
  limp: "手术后走路不会一瘸一拐，或只是偶尔这样",
  work: "手术后做这些事，疼痛没有妨碍或只有一点妨碍",
  giveway: "手术后没有这种感觉，或只是偶尔有",
};
const EASILY = "手术后能做到，没有困难或只有一点困难";
const AGES = { "under 60": "60岁以下", "60 to 69": "60到69岁", "70 to 79": "70到79岁", "80 or over": "80岁及以上" };
/** A group as the page calls it: "手术前不能跪下再站起来的人". */
const named = (question, match) => String(new Sentence(() => groupOf(question, { match }).say(page)));

// not read yet
export default {
  who: (question, fact, value) => (AGES[value] ? `${AGES[value]}的人` : named(question, { [fact]: value })),
  whoAll(question, { age, ...match }) {
    const who = named(question, match);
    return age ? `${AGES[age]}${who.includes("的") ? "、" : "的"}${who}` : who;
  },
  afterwards: ({ id, joint }) => AFTERWARDS[id.slice(joint.length + 1)] ?? EASILY,

  of: (who, n, could) => `每100名${who}中，有${n}人${could}。`,
  was: (who, n) => `每100名${who}中，则有${n}人。`,
  both: (who, n, could, others, m) => `每100名${who}中，有${n}人${could}；每100名${others}中，有${m}人。`,
  everyone: (all) => `在所有人中，每100人有${all}人。`,
  ages: (could, a, b, c, d) => `60岁以下的人，每100人中有${a}人${could}。60到69岁有${b}人，70到79岁有${c}人，80岁及以上有${d}人。`,
  hardly: "几乎没有差别。",
  chance: "单凭偶然也可能有这样的差别。",

  bothLikeYou: (who, n, could, others, m) => `在其他方面和您一样的人中，每100名${who}有${n}人${could}；每100名${others}有${m}人。`,
  ofEveryone: (n, m) => `在所有人中，分别是${n}人和${m}人。`,
  whoLikeYou: (age) => `${AGES[age]}、像您这样的人`,
  everyoneLikeYou: (all) => `在所有像您这样的人中，每100人有${all}人。`,
  agesLikeYou: (could, a, b, c, d) => `60岁以下、像您这样的人，每100人中有${a}人${could}。60到69岁有${b}人，70到79岁有${c}人，80岁及以上有${d}人。`,

  tooFew: (who) => `这里统计的${who}不到100名，人数太少，得不出可靠的数字。`,
  noAges: "现在不能按年龄比较。页面上的数字少了一个地区，而各个年龄的数字只有所有地区合在一起的。",

  counted: (all) => `我又为那些和您只有一点相同的人分别数了一遍，页面上显示了其中和所有人（每100人中有${all}人）相差最大的是哪一点。没有人能说清是什么原因。`,
  largest: "这是这里最大的差别，没有人能说清是什么原因。",
  equal: "这里没有更大的差别了，也没有人能说清是什么原因。",
  alone: "没有人能说清是什么原因。",
  butOf: (who, n) => `但每100名${who}中，有${n}人。`,
  butOfBoth: (who, n, others, m) => `但每100名${who}中有${n}人，每100名${others}中有${m}人。`,
  asEveryone: "像您这样的人和所有人差不多。",
  littleDifference: "每次只按一个方面来数，结果也差不多。",
  untold: "关于这个问题，您没有说过自己的情况，所以页面上是所有人的数字。",
  onlyAges: (all) => `这个问题，本页只能按年龄分开统计。在所有人中，每100人有${all}人。`,
  oneForAll: (all) => `这个问题只有一个数字，是所有人合在一起的：每100人中有${all}人。`,

  notBy: (topic, topics) => `这个问题不能按${topic}来比较，只能按${topics}来比较。`,
  age: "年龄",
  countsBy: (topics) => `这个问题，本页可以按${topics}来分开统计。`,
  notTold: (what) => `这些数字所依据的记录里，没有提到${what}。`,
  untoldOf: { weight: "人们的体重", smoking: "吸烟", drinking: "喝酒", job: "人们的工作或收入", skin: "人们的肤色或信仰" },
  askThem: "可以问您的外科医生或家庭医生。",
  onTheirOwn: "当时问过人们是不是一个人住，但本页没有按这一点来统计。",

  noCause: "没有人能说清这个差别是什么原因。",
  noPromise: "这是不同的人后来的情况，不代表您会因此有什么变化。",
  noStick: "当时没有问过人们用不用拐杖，但问过有没有残疾。",
  howManyIllnesses: "本页只知道人们有几种疾病，不知道是哪些。",
};
