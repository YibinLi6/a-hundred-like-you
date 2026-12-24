// What the guide says in Chinese. See en.js.

const JOINT = { knee: "膝关节", hip: "髋关节" };

const COULD = {
  kneel: () => "能跪下再站起来，几乎没有或完全没有困难",
  pain: (joint) => `${joint}不痛，或只有很轻微的疼痛`,
  sudden: (joint) => `${joint}没有突然的剧痛，或四周内只有一两天有`,
  night: (joint) => `晚上在床上${joint}不痛，或四周内只有一两个晚上痛`,
  wash: (joint) => `能自己洗澡和擦干，${joint}几乎没有或完全没有带来困难`,
  transport: (joint) => `能上下汽车或乘坐公共交通，${joint}几乎没有或完全没有带来困难`,
  walk: () => "能走一刻钟以上而没有剧烈疼痛",
  stand: (joint) => `饭后能从椅子上站起来，${joint}几乎不痛或完全不痛`,
  limp: (joint) => `不会因为${joint}而跛行，或只是偶尔跛行`,
  work: () => "能做平常的工作和家务，疼痛几乎没有或完全没有妨碍",
  giveway: () => "不觉得膝关节突然撑不住，或只是偶尔有这种感觉",
  socks: () => "能自己穿短袜、长袜或连裤袜，几乎没有或完全没有困难",
  shop: () => "能独自完成家里的采购，几乎没有或完全没有困难",
  stairs: (joint) => `能${joint === JOINT.knee ? "走下" : "爬上"}一层楼梯，几乎没有或完全没有困难`,
  better: (joint) => `说自己的${joint}问题比以前好多了`,
  result: () => "认为手术结果好、很好或非常好",
  again: (joint) => `在同一个${joint}上又做过手术`,
  readmitted: () => "手术后又住过院",
  wound: () => "说伤口出过问题",
  urine: () => "说出现过排尿问题",
  bleeding: () => "说出现过出血",
  allergy: () => "说对某种药物有过敏或反应",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["另有{n}人能做到，但更困难", "{n}人做不到"];
const NOT_SO = ["{n}人没有"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["另有{n}人有轻度疼痛", "{n}人有中度或重度疼痛"],
  night: ["{n}人有些晚上会痛", "{n}人大多数晚上或每晚都痛"],
  sudden: ["{n}人有些天会有", "{n}人大多数天或每天都有"],
  walk: ["另有{n}人能走5到15分钟", "{n}人只能在家里走动，或完全不能走"],
  stand: ["另有{n}人能做到，但有中度疼痛", "{n}人痛得很厉害"],
  limp: ["{n}人经常跛行", "{n}人大部分时间或一直跛行"],
  work: ["{n}人受到疼痛的中等妨碍", "{n}人受到很大或完全的妨碍"],
  giveway: ["{n}人经常有这种感觉", "{n}人大部分时间或一直有这种感觉"],
  better: ["另有{n}人说好了一点", "{n}人说一样或更差"],
  result: ["{n}人认为一般", "{n}人认为差"],
};

// How the age mattered, where it did.
const FEWER = { young: "60岁以下的人这个数字稍低一些", old: "80岁及以上的人这个数字稍低一些" };

export default {
  label: { knee: "人工膝关节", hip: "人工髋关节" },
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ joint }) => `换${JOINT[joint]}约六个月后`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `每100个起点和您相似的人中，${when}有${n}人${could}。`,
  everyone: (n, could, when) => `每100人中，${when}有${n}人${could}。`,
  there: (n, place, could, when) => `在${place}做手术的每100人中，${when}有${n}人${could}。`,
  inEngland: (n, could) => `在整个英格兰，每100人中有${n}人${could}。`,
  compared: (n, could, all) => `每100个起点和您相似的人中，有${n}人${could}。在所有人中，每100人有${all}人。`,

  between: ["，", "，", "。"],
  thanBefore: ["每100人中有{n}人比手术前好", "{n}人和手术前一样", "{n}人比手术前差", "每100人中有{n}人和手术前一样", "没有人比手术前差"],

  within: (usual, low, high) => `这在偶然因素能造成的范围之内：${usual}，仅仅因为偶然，回答数量这么多的医院会落在${low}到${high}之间。`,
  outside: (usual, low, high) => `这稍微超出了偶然因素通常造成的范围：${usual}，仅仅因为偶然，回答数量这么多的大多数医院会落在${low}到${high}之间，但不是全部。`,
  far: (usual, low, high) => `仅靠偶然很难解释这个差别：${usual}，因为偶然，回答数量这么多的大多数医院会落在${low}到${high}之间。`,
  usual: (n, alike) => `${alike ? "起点相同的人中" : "在整个英格兰"}通常是每100人中有${n}人`,
  form: (usual) => `${usual}，但差别可能来自问卷：这家医院的许多问卷似乎是用另一种方式收集的。`,
  noUsual: "本页无法说明那里通常是多少，所以单看这个数字说明不了什么。",

  topics: { now: "手术前的情况", disability: "有没有残疾", conditions: "其他疾病", sex: "性别", long: "问题持续了多久", anxious: "是否焦虑或情绪低落" },
  sameAnswers: (n, topics) => `这是${n}位在以下方面和您回答相同的人：${topics}。`,
  everybody: (n, joint) => `这是所有换了${JOINT[joint]}并回答了这个问题的人，共${n}人。`,
  ages: ({ joint, fewer }) => `换${JOINT[joint]}的人大多在60到79岁之间，${FEWER[fewer] ?? "年龄对这个数字影响不大"}。`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when}，每100人中有${wound}人说伤口出过问题，${urine}人有排尿问题，${allergy}人对药物有反应，${bleeding}人出血；${readmitted}人又住过院，${again}人在同一个${JOINT[joint]}上又做过手术。`,
  withHips: (figures) => `换髋关节的人中分别是${figures}人，这里没有人统计过有多少人去世。`,
  notCounted: "这里没有人统计过有多少人去世，也没有统计没回答的人的情况。",

  notAForecast: "这是其他人的情况，不代表您会怎样。",
  tooFew: "起点和您相似的人太少，无法得出可靠的数字，所以这是所有人的数字。",
  tooFewThere: (place) => `在${place}做手术的人中，回答这个问题的太少，无法得出可靠的数字。`,
  notUsed: (place) => `在${place}做手术的人的回答没有用在这里，因为记录时出了差错。`,
  unreadable: "现在无法读取那家医院的数字。请稍后再试。",
  noneReadable: "现在无法读取任何数字。请稍后再试。",
  notSent: (site) => `没有发送任何内容，所以我不知道那个网站会怎么说。您可以再问我一次，或自己打开它的页面：${site}。`,
  noAnswer: (site) => `那个网站没有回答，所以我不知道它会怎么说。请稍后再试，或自己打开它的页面：${site}。`,
  noHospital: "您没有选择医院，所以没有询问任何人。想选择医院时，请再问我一次。",

  desks: { evidence: "研究咨询台", recovery: "康复咨询台", hospital: (place) => `${place}咨询台` },
  says: (site) => `${site}说：`,
  othersSay: (site) => `${site}（不是我们的网站）说：`,
  nothingThere: (site) => `${site}没有这方面的内容。`,
  noCard: (site, card) => `${site}没有这方面的卡片。最接近的是${card}。`,

  whenIsIt: "手术在哪个月？",
  whichMonth: "您指的是哪个月？",
  byThen: (planned, then) => `${planned}做手术的话，最早可以在${then}试着跪下。`,
  askAgain: { knee: "换了新膝关节后，什么时候可以试着跪下？", hip: "换了新髋关节后，什么时候可以重新做园艺？" },

  helpNow: "如果现在有人有危险，请拨打999（在英国以外请拨打当地急救电话）；如果不确定，请拨打111。如果您想找人倾诉，可以拨打Samaritans的116 123，免费，日夜都有人接听。",
  whatThisIs: "本页显示在英格兰换了新髋关节或新膝关节的人后来怎么样。请告诉我您想重新能够做什么，看看每100个和您情况相似的人中有多少人做得到。",
  whereFrom: "英格兰的NHS在首次髋关节或膝关节置换手术之前和大约六个月之后，向患者问了同样的问题。NHS England公布不含姓名的回答，本页对它们进行统计：2022年4月至2025年3月的手术。",
  whoseIsIt: "这不是NHS：这是一个独立的网页，没有任何医院运营或审核过它。它统计的是患者提供给NHS的回答，不卖任何东西。",
  whoAmI: "我是一个电脑程序，是人工智能，不是真人，也不是医生。我可以让您看到其他人的情况，并帮您写下要问外科医生的问题。",
  whoSees: "人工智能会读您输入的文字和您清单上的目标。您关于自己的回答永远不会离开本页，而在向其他网站发送任何内容之前，我会先问您。",
  aboutDesks: "每个咨询台都是我们做的一个小网站，代表在一家医院做过手术的人。您查看一个目标时，它们一起统计。",
  slow: "人工智能现在比较慢，所以我先按我认识的词来找。",
  noAi: "没有设置人工智能，所以我逐个比对了您的用词，可能有遗漏。",
  needsAi: "没有人工智能，我无法回答这个问题。",
  askLater: "请稍后再问我。",
  setOneUp: "您可以设置一个，或继续点选。",
  inEnglish: "这段内容是英文。没有人工智能，我无法翻译。",
  byWords: "我在您写的内容里找了关键词。",
  keepRest: "请保留符合的，去掉其余的。",
  nothingNew: "我在您写的内容里找了关键词，没有找到新的内容。",
  noGoal: "我没有从中找到目标。请点选对您重要的内容，或换一种说法。",
  nobodyCounted: "这里没有人统计过这个。您的外科医生可以告诉您，以您的健康状况，风险有多大。",
  notOurs: "这由您和您的外科医生决定。本页只显示其他人的情况。",
  noRanking: "本页面没有关于个别外科医生的信息，也不给医院排名。请告诉我您去的是哪家医院，我可以去问问在那里做手术的人情况如何。",
  noCoward: "对手术多想一想并不是胆小。谁对谁错我不能说，但我可以让您看到其他人的情况，或帮您写下要问外科医生的问题。",
  afraid: "害怕手术没有什么可羞愧的。我可以让您看到其他人的情况，或帮您写下要问外科医生的问题。",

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
  tapFirst: "请先在页面上点选回答关于您的问题。这些回答永远不会离开本页。",
  sheetReady: "您的问题单已在页面上。请阅读，修改您想改的地方，然后打印。",
  whatAgain: "您想重新能够做什么？",
  whatNext: "您可以看另一个目标，问我什么有帮助，或您的医院情况如何，也可以让我为您的预约写一张问题单。",

  askGoal: "就我的情况来说，什么会让这件事更有可能或更不可能做到？",
  askHospital: "在你们这里做过手术、情况和我相似的人，后来怎么样？",
  askNever: (quote) => `我说过：${quote}。这对我来说现实吗？什么时候可以？`,
};
