// What the guide says in Chinese when it has counted a figure again for other people. See en.js.

import { groupOf } from "../../../count/groups.js";
import { Sentence } from "../../../ui/translate.js";
import page from "../../page/languages/zh.js";

const AFTERWARDS = {
  pain: "手术后不痛，或只有很轻微的疼痛",
  night: "手术后晚上不痛，或四个星期里只有一两个晚上痛",
  sudden: "手术后没有这种剧痛，或四个星期里只有一两天有",
  walk: "手术后能走一刻钟以上，没有剧烈的疼痛",
  stand: "手术后不痛或只有一点痛",
  limp: "手术后走路不会一瘸一拐，或只是偶尔这样",
  work: "手术后做这些事，疼痛没有妨碍或只有一点妨碍",
  giveway: "手术后没有这种感觉，或只是偶尔有",
};
const EASILY = "手术后能做到，没有困难或只有一点困难";
const AGES = { "under 60": "60岁以下", "60 to 69": "60到69岁", "70 to 79": "70到79岁", "80 or over": "80岁及以上" };
/** A group as the page calls it: "手术前不能跪下再站起来的人". */
const named = (question, match) => String(new Sentence(() => groupOf(question, { match }).say(page)));

export default {
  who: (question, fact, value) => (AGES[value] ? `${AGES[value]}的人` : named(question, { [fact]: value })),
  whoAll(question, { age, ...match }) {
    const who = named(question, match);
    return age ? `${AGES[age]}${who.includes("的") ? "、" : "的"}${who}` : who;
  },
  afterwards: ({ id, joint }) => AFTERWARDS[id.slice(joint.length + 1)] ?? EASILY,

  of: (who, n, could) => `${who}里，每100人中有${n}人${could}。`, // not read yet
  was: (who, n) => `${who}里，每100人中有${n}人。`, // not read yet
  both: (who, n, could, others, m) => `${who}里，每100人中有${n}人${could}；${others}里，每100人中有${m}人。`, // not read yet
  bothOfAll: (who, n, could, others, m) => `从所有人来看，${who}每100人中有${n}人${could}；${others}每100人中有${m}人。`, // not read yet
  everyone: (all) => `所有人里，每100人中有${all}人。`, // not read yet
  ages: (could, a, b, c, d) => `从所有人来看，60岁以下每100人中有${a}人${could}。60到69岁有${b}人，70到79岁有${c}人，80岁及以上有${d}人。`, // not read yet
  hardly: "几乎没有差别。",
  chance: "单是偶然因素，也可能造成这样的差别。",

  bothLikeYou: (who, n, could, others, m) => `手术前其他方面和您相近的人里，${who}每100人中有${n}人${could}；${others}每100人中有${m}人。`, // not read yet
  ofEveryone: (n, m) => `所有人里，分别是${n}人和${m}人。`, // not read yet
  whoLikeYou: (age) => `${AGES[age]}、手术前情况和您相近的人`, // not read yet
  everyoneLikeYou: (all) => `所有手术前情况和您相近的人里，每100人中有${all}人。`, // not read yet
  agesLikeYou: (could, a, b, c, d) => `60岁以下、手术前情况和您相近的人里，每100人中有${a}人${could}。60到69岁有${b}人，70到79岁有${c}人，80岁及以上有${d}人。`, // not read yet

  tooFew: (who) => `这里统计的${who}不到100人，人数太少，得不出可靠的数字。`,
  noAges: "现在不能按年龄比较。页面上的数字少了一个地区，而各年龄段只有所有地区合在一起的数字。",

  counted: (all) => `我又分别统计了一遍，每次只看在某一方面和您相同的人；页面上显示的是和所有人的数字（每100人中有${all}人）相差最大的那一项。没有人能说清是什么原因。`, // not read yet
  largest: "这是其中最大的差别，没有人能说清是什么原因。",
  equal: "这里没有更大的差别了，也没有人能说清是什么原因。",
  alone: "没有人能说清是什么原因。",
  butOf: (who, n) => `但${who}里，每100人中有${n}人。`, // not read yet
  butOfBoth: (who, n, others, m) => `但${who}里，每100人中有${n}人；${others}里，每100人中有${m}人。`, // not read yet
  asEveryone: "手术前情况和您相近的人，结果和所有人差不多。", // not read yet
  littleDifference: "每次只按一个方面来统计，结果也差不多。",
  untold: "关于这个问题，您没有说过自己的情况，所以页面上是所有人的数字。",
  onlyAges: (all) => `这个问题，本页只能按年龄分开统计。所有人里，每100人中有${all}人。`, // not read yet
  oneForAll: (all) => `这个问题只有一个数字，是所有人合在一起的：每100人中有${all}人。`,

  notBy: (topic, topics) => `这个问题不能按${topic}来比较，只能按${topics}来比较。`,
  age: "年龄",
  countsBy: (topics) => `这个问题，本页可以按${topics}来分开统计。`,
  notTold: (what) => `这些数字背后的记录里，没有提到${what}。`, // not read yet
  untoldOf: { weight: "人们的体重", smoking: "人们是否吸烟", drinking: "人们是否喝酒", job: "人们的工作或经济状况", skin: "人们的肤色或宗教信仰" }, // not read yet
  askThem: "可以问您的外科医生或家庭医生。",
  onTheirOwn: "当时问过人们是不是一个人住，但本页没有按这一项来统计。", // not read yet

  noCause: "没有人能说清这个差别是什么原因。",
  noPromise: "这是不同的人后来的情况，不代表您身上也会有这样的变化。", // not read yet
  noStick: "当时没有问过人们用不用拐杖，但问过有没有残疾。", // not read yet
  howManyIllnesses: "本页只知道人们有几种疾病，不知道具体是哪几种。", // not read yet
};
