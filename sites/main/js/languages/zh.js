// What the guide says in Chinese. See en.js.

const JOINT = { knee: "膝关节", hip: "髋关节" };

const COULD = {
  kneel: () => "能跪下再站起来",
  pain: (joint) => `${joint}不痛，或只有很轻微的疼痛`,
  sudden: (joint) => `四周内最多有一两天${joint}突然剧痛`,
  night: (joint) => `四周内最多有一两个晚上在床上感到${joint}疼痛`,
  wash: (joint) => `能自己洗澡和擦干，${joint}几乎没有或完全没有带来困难`,
  transport: (joint) => `能上下汽车或乘坐公共交通，${joint}几乎没有或完全没有带来困难`,
  walk: () => "能走一刻钟以上疼痛才变得严重",
  stand: (joint) => `饭后能从椅子上站起来，${joint}几乎不痛或完全不痛`,
  limp: (joint) => `不会因为${joint}而跛行，或只是偶尔、只在刚开始走时跛行`,
  work: () => "能做平常的工作和家务，疼痛几乎没有或完全没有妨碍",
  giveway: () => "从不或只是偶尔觉得膝关节可能突然撑不住",
  socks: () => "能自己穿短袜、长袜或连裤袜",
  shop: () => "能独自完成家里的采购",
  stairs: (joint) => `能${joint === JOINT.knee ? "走下" : "爬上"}一层楼梯`,
  better: (joint) => `说自己的${joint}问题比以前好多了`,
  result: () => "认为手术结果好、很好或非常好",
  again: (joint) => `在同一个${joint}上又做过手术`,
  readmitted: () => "手术后又住过院",
  wound: () => "说伤口出过问题",
  urine: () => "说出现过排尿问题",
  bleeding: () => "说出现过出血",
  allergy: () => "说对某种药物有过敏或反应",
};

export default {
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ joint }) => `换${JOINT[joint]}约六个月后`,

  likeYou: (n, could, when) => `每100个起点和您相似的人中，${when}有${n}人${could}。`,
  everyone: (n, could, when) => `每100人中，${when}有${n}人${could}。`,
  there: (n, place, could, when) => `在${place}做手术的每100人中，${when}有${n}人${could}。`,
  england: (n) => `在整个英格兰，每100人中有${n}人。`,
  inEngland: (n, could) => `在整个英格兰，每100人中有${n}人${could}。`,
  compared: (n, could, all) => `每100个起点和您相似的人中，有${n}人${could}。在所有人中，每100人有${all}人。`,

  notAForecast: "这是其他人的情况，不代表您会怎样。",
  tooFew: "起点和您相似的人太少，无法得出可靠的数字，所以这是所有人的数字。",
  tooFewThere: (place) => `在${place}做手术的人中，回答这个问题的太少，无法得出可靠的数字。`,
  notUsed: (place) => `在${place}做手术的人的回答没有用在这里，因为记录时出了差错。`,
  unreadable: "现在无法读取那家医院的数字。请稍后再试。",
  noneReadable: "现在无法读取任何数字。请稍后再试。",

  helpNow: "如果现在有人有危险，请拨打999（在英国以外请拨打当地急救电话）；如果不确定，请拨打111。如果您想找人倾诉，可以拨打Samaritans的116 123，免费，日夜都有人接听。",
  whoSees: "您点选的内容只留在本页。您输入的文字会发给回答您的人工智能，而在向其他网站发送任何内容之前，我会先问您。",
  nobodyCounted: "这里没有人统计过这个。您的外科医生可以告诉您，以您的健康状况，风险有多大。",
  notOurs: "这由您和您的外科医生决定。本页只显示其他人的情况。",

  join: (quotes, last) => `${quotes.slice(0, -1).join("、")}${last}${quotes.at(-1)}`,
  and: "和",
  or: "或",
  heard: (words) => `我听到了${words}。`,
  heardBut: (words, others) => `我听到了${words}，但没有人被问过${others}。`,
  nobodyAsked: (others) => `没有人被问过${others}。`,
  notAsked: "没有人被问过这个。",
  closest: (question, could) => `最接近的问题是：有多少人${could}？`,
  whichJoint: "是膝关节还是髋关节？",
  choice: "是否做手术由您和您的外科医生决定。",
  keep: () => '请在正确的内容上点"Keep"。',
  nothingHeard: "我没有从中找到可以统计的内容，您想重新能够做什么？如果现在有人需要帮助，请拨打999；如果不确定，请拨打111。",
  thereAlready: "这已经在页面上了。",
  tapFirst: "请先在页面上点选回答关于您的问题。我永远看不到您点了什么。",
  sheetReady: "您的问题单已在页面上。请阅读，修改您想改的地方，然后打印。",
};
