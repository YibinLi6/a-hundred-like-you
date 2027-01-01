// What the guide says in Chinese. See en.js.

const JOINT = { knee: "膝关节", hip: "髋关节" };

const COULD = {
  kneel: () => "能跪下再站起来，没有困难或只有一点困难",
  pain: (joint) => `${joint}不痛，或只有很轻微的疼痛`,
  sudden: (joint) => `${joint}没有突然的剧痛，或四个星期里只有一两天有`,
  night: (joint) => `晚上在床上${joint}不痛，或四个星期里只有一两个晚上痛`,
  wash: (joint) => `能自己洗澡和擦干身体，${joint}没有带来困难，或带来的困难很小`,
  transport: (joint) => `能上下汽车或乘坐公共交通，${joint}没有带来困难，或带来的困难很小`,
  walk: () => "能走一刻钟以上，没有剧烈的疼痛",
  stand: (joint) => `吃完饭能从椅子上站起来，${joint}不痛或只有一点痛`,
  limp: (joint) => `走路不会因为${joint}而一瘸一拐，或只是偶尔这样`,
  work: () => "能做平常的工作和家务，疼痛没有妨碍或只有一点妨碍",
  giveway: () => "不觉得膝关节可能突然发软，或只是偶尔有这种感觉",
  socks: () => "能自己穿短袜、长袜或连裤袜，没有困难或只有一点困难",
  shop: () => "能自己去买菜和日用品，没有困难或只有一点困难",
  stairs: (joint) => `能走楼梯${joint === JOINT.knee ? "下" : "上"}一层楼，没有困难或只有一点困难`,
  better: (joint) => `说自己的${joint}问题比以前好多了`,
  result: () => "说手术结果好、很好或非常好",
  again: (joint) => `已经在同一个${joint}上又做过手术`,
  readmitted: () => "手术后又住过院",
  wound: () => "说伤口出过问题",
  urine: () => "说小便有过问题",
  bleeding: () => "说出过血",
  allergy: () => "说用药后有过敏或其他反应",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["另有{n}人能做到，但困难更大", "{n}人做不到"];
const NOT_SO = ["其他{n}人没有"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["另有{n}人有轻度疼痛", "{n}人有中度或重度疼痛"],
  night: ["{n}人有些晚上会痛", "{n}人大多数晚上或每晚都痛"],
  sudden: ["{n}人有些天会有", "{n}人大多数日子或每天都有"],
  walk: ["另有{n}人能走5到15分钟", "{n}人只能在家里走动，或完全不能走"],
  stand: ["另有{n}人能做到，但有中度疼痛", "{n}人痛得很厉害"],
  limp: ["{n}人经常这样", "{n}人大部分时间或一直这样"],
  work: ["{n}人受到中等程度的妨碍", "{n}人受到很大妨碍，或完全做不了"],
  giveway: ["{n}人经常有这种感觉", "{n}人大部分时间或一直有这种感觉"],
  better: ["另有{n}人说好了一点", "{n}人说一样或更差"],
  result: ["{n}人说一般", "{n}人说差"],
};

// How the age mattered, where it did.
const BY_AGE = { young: "，而在60岁以下的人中，这个数字稍低一些", old: "，而在80岁及以上的人中，这个数字稍低一些", each: "，本页可以按年龄分别统计这个数字", none: "" };

export default {
  label: { knee: "换膝关节", hip: "换髋关节" },
  labelled: (about, text) => `${about.join("，")}：${text}`,
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `换${JOINT[joint]}约六个月后${kind === "worry" ? "问起时" : ""}`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `手术前情况和您相近的人里，每100人中有${n}人${could}（${when}）。`, // not read yet
  everyone: (n, could, when) => `${when}，每100人中有${n}人${could}。`,
  there: (n, place, could, when) => `${when}，在${place}做手术的每100人中，有${n}人${could}。`,
  inEngland: (n, could) => `在整个英格兰，每100人中有${n}人${could}。`,
  compared: (n, could, all) => `手术前情况和您相近的人里，每100人中有${n}人${could}。所有人里，每100人中有${all}人。`, // not read yet

  between: ["；", "；", "。"],
  thanBefore: ["每100人中有{n}人比手术前好", "{n}人和手术前一样", "{n}人比手术前差", "每100人中有{n}人和手术前一样", "没有人比手术前差"],
  worseFirst: (joint) => [`说自己的${JOINT[joint]}问题和以前一样或更差`, "{n}人说好多了"],

  within: (usual, low, high) => `单是因为偶然因素，就可能出现这样的数字：${usual}，而在回答人数和这里差不多的医院里，单看偶然因素，大多数医院的数字会在${low}到${high}之间。`,
  outside: (usual, low, high) => `单靠偶然因素很少会差这么多：${usual}，而在回答人数和这里差不多的医院里，单看偶然因素，大多数医院的数字会在${low}到${high}之间，不过也有例外。`,
  far: (usual, low, high) => `单靠偶然因素很难解释这个差别：${usual}，而在回答人数和这里差不多的医院里，单看偶然因素，大多数医院的数字会在${low}到${high}之间。`,
  usual: (n, alike) => `${alike ? "手术前情况差不多的人里" : "在整个英格兰"}，通常每100人中有${n}人`, // not read yet
  form: (usual) => `${usual}，但差别可能来自问卷：这家医院的许多问卷似乎是用另一种方式收集的。`,
  noUsual: "本页无法说明那里通常是多少，所以单看这个数字说明不了什么。",
  everybodyThere: "这个数字是把那里所有回答了问卷的人合在一起算的。没有哪家医院的网站会单独显示其中一部分人的情况，因为那样可能会让人认出是谁。",

  topics: { now: "手术前的情况", disability: "有没有残疾", conditions: "其他疾病", sex: "性别", long: "问题持续了多久", anxious: "是否焦虑或情绪低落" },
  sameAnswers: (n, topics) => `这是${n}位在以下方面和您回答相同的人：${topics}。`,
  everybody: (n, joint) => `这是所有换过${JOINT[joint]}并回答了这个问题的人，共${n}人。`,
  ages: ({ joint, byAge }) => `换${JOINT[joint]}的人大多在60到79岁之间${BY_AGE[byAge]}。`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when}，每100人中有${wound}人说伤口出过问题，${urine}人小便有问题，${allergy}人用药后有过敏或其他反应，${bleeding}人出过血；${readmitted}人又住过院，${again}人已经在同一个${JOINT[joint]}上又做过手术。`,
  withHips: (figures) => `换髋关节的人中分别是${figures}人，这里没有人统计过有多少人去世。`,
  notCounted: "这里没有人统计过有多少人去世，也没有统计没回答的人后来怎么样。",

  notAForecast: "这是其他人的情况，不代表您会怎样。",
  tooFew: "手术前情况和您相近的人太少，得不出可靠的数字，所以这是所有人的数字。", // not read yet
  tooFewThere: (place) => `在${place}做手术的人中，回答这个问题的太少，得不出可靠的数字。`,
  notUsed: (place) => `在${place}做手术的人的回答没有用在这里，因为记录时出了差错。`,
  unreadable: "现在读不到那家医院的数字。请过一会儿再试。",
  noneReadable: "现在读不到任何数字。请过一会儿再试。",
  missing: (regions) => `这里没有算上${regions}：那里的数字现在不能用。`,
  notSent: (site) => `什么也没有发给${site}，所以我不知道那里会怎么说。您可以再问我一次，或自己打开那个网页。`,
  noAnswer: (site) => `${site}没有回答，所以我不知道那里会怎么说。请过一会儿再试，或自己打开那个网页。`,
  tooMuch: (site) => `${site}要用掉太多AI额度，只为一个问题不值得，所以我把它停掉了。您可以自己打开那个网页。`,
  noHospital: "您没有选择医院，所以没有去问。想选择医院时，请再问我一次。",
  takeToo: "那请把这张卡片也带上。",
  notNeeded: "那您不需要那张卡片。",

  desks: { evidence: "我们的医学研究网页", recovery: "我们的康复网页", hospital: (place) => `我们为${place}做的网站` },
  says: (site) => `${site}说：`,
  othersSay: (site) => `${site}（不是我们的网站）说：`,
  nothingThere: (site) => `${site}没有这方面的内容。`,
  mayKnow: "您的外科医生或理疗师也许知道。", // not read yet

  whenIsIt: "手术在几月？",
  whichMonth: "您指的是哪个月？",
  byThen: (planned, then) => `在${planned}做手术的人，最早在${then}可以试着跪下。`,
  askSowClock: "Sow Clock是另一个团队的网站，有一份清单，列出什么时候可以播种什么，发过去的只有索取清单的请求。要我去问吗？",
  isAskingSowClock: "我正在问Sow Clock。",
  sown: (month, isBefore, plants) => `${month}，最后一次霜冻${isBefore ? "之前" : "之后"}，Sow Clock的清单里有这些，括号里是到第一次收获的天数：${plants.join("、")}。`,
  plant: (name, from, to) => `${name}（${from}到${to}）`,
  plants: { "bush-bean": "豆角", sunflower: "向日葵", basil: "罗勒", zucchini: "西葫芦", cucumber: "黄瓜", pumpkin: "南瓜", "sweet-corn": "甜玉米", pea: "豌豆", carrot: "胡萝卜", lettuce: "生菜", radish: "樱桃萝卜", spinach: "菠菜", kale: "羽衣甘蓝" },

  whomToCall: "胸口痛、呼吸困难或摔得很重：请拨打999。其他不能等的情况：请拨打111。", // written by an AI, checked by another one, no person has read it
  whatThisIs: "本页显示英格兰换过髋关节或膝关节的人后来怎么样。请告诉我您想重新做什么，看看手术前情况和您相近的人里，每100人中有多少人后来能做到。", // not read yet
  whereFrom: "人们第一次换髋关节或膝关节之前，以及手术后大约六个月，英格兰的NHS都问了他们同样的问题。NHS England公布这些回答，不带姓名，本页统计的是2022年4月至2025年3月的手术。",
  whoseIsIt: "这里不是NHS，而是一个独立的网页，没有哪家医院管理或检查过它。它统计的是患者给NHS的回答，不卖任何东西。",
  whoAmI: "我是一个电脑程序，是人工智能（AI），不是真人，也不是医生。我可以让您看到其他人后来怎么样，也可以帮您写下要问外科医生的问题。",
  whoSees: "AI开着的时候，会读您写的内容和您清单上的目标。您关于自己的回答永远不会离开本页，向别的网站发送任何内容之前，我都会先问您。",
  aboutDesks: "我们为每家医院做了一个小网站，讲的是在那里做过手术的人后来怎么样。您查看一个目标时，所有这些网站的表格会加在一起。",
  whoRuns: (all) => `目前还没有医院自己管理这些小网站。${all ? `这${all}个` : "它们"}全部是我们根据公开的总表做的，所以每张表里有什么，我们都知道。等医院自己管理的时候，谁也看不到其中任何一张表，我们也看不到。`,
  neverCounts: "AI可能会编造内容，所以在这里它只管措辞，从不计数：人们的回答由本页自己来统计。", // not read yet
  crossesOut: "本页会留意AI编造的数字，一发现就划掉。", // not read yet
  withoutAi: "您可以关掉AI，继续点选：本页照样统计。", // not read yet
  hidesTables: "每家医院的网站都用随机数把自己的表格隐藏起来，能看到的只有整个地区的总数。", // not read yet
  whatAgentsAre: "智能体就是专做一件事的AI助手：找目标的助手找出您的目标，听急事的助手留意有没有人马上需要帮助，写问题单的助手写要问医生的问题，我负责去问其他网站的智能体。", // not read yet
  othersCanAsk: "其他网站的智能体也可以来问我们：把我们的网址告诉它，我们的智能体就会在那边、在访客的浏览器里回答。做法见首页的“怎样向我们提问”。", // not read yet
  codeIsOpen: "这里的一切都是开源的：首页最下面的“源代码”通向代码，任何人都可以按Apache许可证使用。", // not read yet
  assistants: "能使用 MCP 服务器的 AI 助手也可以来问我们，做法写在我们的源代码里。用两个 AI 试过，可以用，但还没有人用 ChatGPT 或 Claude 试过。", // not read yet
  whoToTalkTo: "您的家庭医生和医院就是为此而在的：请问问医院，有事担心时该打电话给谁。如果拿不准能不能等，请打 111。", // not read yet
  howToJoin: "想加入的话，先用工具包统计病人的回答，再开一个小网站。做法见首页的“自己管理一个这样的网站”。", // not read yet
  areReal: "医院是真实的，数字来自病人告诉 NHS 的情况。这些医院的小网站是我们做的，目前还没有医院自己管理。", // not read yet
  checkIt: "您可以自己检验：在首页的“核对我们的计算”里，把一个数字重新数一遍，或者让一家医院撒谎试试。", // not read yet
  falseTable: "如果某家医院给出假的表格，而它所在地区与其他地区对不上，本页就把这个地区排除在外。较小的谎言仍然会混过去。", // not read yet
  sheetToSend: "您的问题单已经在页面上了。请看一看，修改您想改的地方，然后复制或分享里面的文字。", // not read yet
  changeAnswers: "在数字旁边，点一下不对的词，本页就会重新统计。要退回一步，请用浏览器的返回按钮。", // not read yet
  howToStartAgain: "请点最上面的“A Hundred Like You”，再点“重新开始”。这样会清除您说过和点过的一切。", // not read yet
  howToListen: "请点数字下面的“读给我听”。如果没有这个按钮，说明您的浏览器没有这种语言的声音。", // not read yet
  howToEnlarge: "在手机上，用两根手指在页面上向外张开；在电脑上，按住Ctrl或Cmd，再按加号键。", // not read yet
  anyLanguage: "请直接用您自己的语言写，我就用它回答。用西班牙文和中文时，整个页面也会跟着变；用波兰文等另一些语言时，最重要的句子会显示在英文下面。", // not read yet
  oneMoreGoal: "请告诉我您还想重新做什么，我就把它加进您的清单。", // not read yet
  thePicture: "图上有一百个人，全彩色的就是数字统计的那些人。做起来更吃力的人颜色淡一些，其余的人在暗处。", // not read yet
  howAgentsTalk: "问我手术后什么有帮助，就能看到：我会写信给另一个更懂行的网站的智能体，每个字发出去之前您都看得见。它的回答会带着出处回来。", // not read yet
  whyAHundred: "一百个人比百分比更容易想象，所以本页显示其中有多少人做得到。", // not read yet
  leaveOneOut: "请用浏览器的返回按钮退回到您的清单，再点目标旁边的“不是这个”。", // not read yet
  anyDevice: "本页在手机、平板或电脑的浏览器里就能用，不需要安装任何东西。", // not read yet
  otherSites: (all) => `我们为${all ? `${all}家医院各` : "每家医院"}做了一个小网站，另外还有一个讲医学研究，一个讲康复。如果您同意，我还可以去问其他团队的三个网站：CiteGuard查研究，Endpoint Primer解释研究术语，Sow Clock查播种。`, // not read yet
  noCookies: "这里没有账号，也没有Cookie，我们也不统计您的访问。", // not read yet
  slow: "AI现在比较慢，所以我先按关键词来找。",
  noAi: "没有AI，我按认识的词来找。",
  needsAi: "没有AI，我回答不了这个问题。",
  askLater: "请过一会儿再问我。",
  setOneUp: "您可以设置一个AI，也可以继续点选。",
  inEnglish: "这段内容是英文。没有AI，我无法翻译。",
  byWords: "我在您写的内容里找了关键词。",
  check: "请核对一下。",
  leaveOut: "请去掉不对的，然后继续。",
  nothingNew: "我在您写的内容里找了关键词，没有找到新的内容。",
  noGoal: "我没有从中找到目标。请点选您在意的事，或换一种说法。",
  otherFigure: "您说的那个数字是怎么算出来的，从这里没法知道。",
  onlyThen: "手术后只在大约六个月时问过一次，所以更早或更晚怎么样，这里看不出来。",
  whateverHealth: "这些数字看不出有某种病的人会怎么样。您的外科医生可以告诉您，以您的健康状况会怎样。",
  ownWords: "这些是人们自己的回答，不是医生检查的结果，也没有问过他们原因。",
  abroad: "这里只统计由英格兰的NHS付费的手术，所以看不出在别的国家怎么样。",
  partial: "记录里没有说明哪些膝关节只换了一部分，所以这里没法统计。您的手术是哪一种，您的外科医生知道。",
  both: "本页统计的是手术，所以做过两次的人可能在这里出现两次。记录里没有说明是哪些人。",
  otherJoint: "没有问过大家别的关节疼不疼。这些数字说的是做了手术的那个关节。",
  redone: "这里只统计第一次手术，所以看不出换过的关节再换一次会怎么样。",
  paid: "这里只统计由NHS付费的手术，不管是在哪里做的。",
  waiting: "这里统计的人都做了手术，所以看不出如果再等一等会怎么样。",
  whoAnswered: "每四个人中，约有一人把恢复情况告诉了NHS；这里只统计这些人，其他人恢复得怎么样，没有人知道。", // not read yet
  ifTheyDidWorse: (worse, everyone) => `如果他们差的程度和填表时需要帮忙的人一样，那么所有人里，每100人中有${worse}人，而不是${everyone}人。`,
  howSure: "更多说明见本页的“这个数字有多可靠”。",
  itsRange: "这个数字的范围，以及我们怎么算出来的，见本页的“这个数字有多可靠”。", // not read yet
  nobodyCounted: "这里没有人统计过这个。您的外科医生可以告诉您，以您的健康状况，风险有多大。",
  sorry: "请您节哀。",
  lasts: "当时没有问过人们新关节能用多久。您的外科医生可以告诉您目前所知的情况。",
  notOurs: "这由您和您的外科医生决定。本页只显示其他人后来怎么样。",
  noRanking: "本页没有关于个别外科医生的信息，也不给医院排名。请告诉我您去的是哪家医院，我可以去问问在那里做手术的人后来怎么样。",
  noCoward: "对手术多想一想并不是胆小。谁对谁错我不能说，但我可以让您看到其他人后来怎么样，或帮您写下要问外科医生的问题。",
  afraid: "害怕手术并不丢人。我可以让您看到其他人后来怎么样，或帮您写下要问外科医生的问题。",

  onTheCards: "每张卡片都写着研究了多少人，以及要注意什么。",
  askCiteGuard: "CiteGuard是另一个团队的网站，可以查一项研究有没有被撤回，发给它的只有研究的编号。要我去问吗？",
  isLooking: "CiteGuard正在查。",
  notWithdrawn: (n, name) => (n === 1 ? `这项研究没有被撤回：${name}。` : `这${n}项研究都没有被撤回。`),
  withdrawn: (name) => `这项研究已被撤回：${name}。请不要相信它。`,
  lookedOn: (day) => `CiteGuard是另一个团队的网站，它在${day}查过。`,
  citesWithdrawn: (name) => `${name}：这项研究引用了一篇已被撤回的论文，但仅凭这一点，不能说明一项研究是错的。`,
  halfLooked: "有两个研究数据库，它有时只能查其中一个。",
  noWordOn: (n) => `另外${n}项它没有回答，这不说明${n === 1 ? "那项" : "那些"}研究有没有被撤回。`,
  noCiteGuard: "现在连接不上CiteGuard，这不说明这些研究有没有被撤回。",

  join: (quotes, last) => `${quotes.slice(0, -1).join("、")}${last}${quotes.at(-1)}`,
  and: "和",
  or: "或",
  heard: (words) => `我听到了${words}。`,
  heardBut: (words, others) => `我听到了${words}，但关于${others}，当时没有问过任何人。`,
  nobodyAsked: (others) => `关于${others}，当时没有问过任何人。`,
  notAsked: "关于这一点，当时没有问过任何人。",
  onlyThere: { kneel: "能不能跪下", giveway: "膝关节会不会突然发软", sudden: "有没有突然的剧痛", socks: "能不能自己穿短袜、长袜或连裤袜" },
  notWith: (joint, topics) => `当时没有问过换${JOINT[joint]}的人${topics}。`,
  whatElse: "还有什么是您在意的？",
  closest: (question, could) => `最接近的问题是：有多少人${could}？`,
  whichJoint: "是膝关节，还是髋关节（胯部）？",
  choice: "做不做手术由您和您的外科医生决定。",
  ifRight: "如果没错，请继续。",
  onePerson: "我一次只能看一个人的情况。", // not read yet
  forAnother: "如果是另一个人，请重新开始，只写那个人的情况。", // not read yet
  nothingHeard: "我没有从中找到可以统计的内容，您希望能重新做什么？",
  ifHelpIsNeeded: "如果现在有人需要帮助，请拨打999。其他不能等的情况：请拨打111。", // not read yet
  thereAlready: "这已经在页面上了。",
  ofEveryone: "这是所有人的情况。",
  thenLikeYou: "想看手术前情况和您相近的人后来怎么样，请在页面上点选，回答关于您自己的问题。", // not read yet
  tapFirst: "请先在页面上点选，回答关于您自己的问题。这些回答永远不会离开本页。",
  sheetReady: "您的问题单已经在页面上了。请看一看，修改您想改的地方，然后打印。",
  whatAgain: "您希望能重新做什么？",
  whatNext: "您可以看另一个目标，问我什么有帮助，或问问在您的医院做手术的人后来怎么样，也可以让我为您看医生准备一张问题单。",

  askGoal: "就我的情况来说，什么会让这件事的可能性变大或变小？",
  askHospital: "在你们这里做过手术、情况和我相似的人，在这方面后来怎么样？",
  askNever: (quote) => `我说过：${quote}。这对我来说现实吗？什么时候可以？`,
};
