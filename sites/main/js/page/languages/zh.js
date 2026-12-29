// This page in Chinese (simplified).
//
// Every line has a sentence of the page in English, a colon, and the same in Chinese. To correct one,
// change what stands behind the colon.
//
//   {1}, {2}       a number, a name or another sentence of this list goes there. They count in the order
//                  of the English sentence, and may stand in another order in the Chinese one.
//   other          a few sentences have more than one form. The word in front of each says for which number,
//                  or for which English words in a gap, it is. "other" is for all others.
//
// Chinese has no spaces between sentences, and none around numbers. Three things are not here, because
// the guide says them as well: what people could do, what became of the others, and what our other
// websites are called. They stand in ../../languages/zh.js. When a sentence has no line here, the page
// shows it in English. `npm test` names every sentence that is missing, and every line that the page no
// longer needs.

import { atWords } from "../line-ends.js";
import { asked } from "./zh-whose.js";

/** Who made this translation, and who has read it. It stands at the top of the page, so it has to stay true. */
const madeBy = "中文由人工智能（AI）翻译，还没有人检查过。";

const sentences = {
  // --- The first screen ---------------------------------------------------------------------------

  "Skip to the text": "跳到正文",
  "Skip to the guide": "跳到助手",
  "Chest pain, trouble breathing or a bad fall: call {1}. Anything else that can't wait: call {2}.": "胸口痛、呼吸困难或摔得很重：请拨打{1}。其他不能等的情况：请拨打{2}。",
  "How it works": "如何运作",
  "Set up the AI guide": "设置AI助手",
  "AI guide: on": "AI助手：已开",
  "AI guide: off": "AI助手：已关", // not read yet
  "Load it again": "重新加载",
  "If this page looks bare, some of its parts did not come. {1}": "如果本页看起来不完整，说明有些部分没有加载出来。{1}", // not read yet
  "Thinking about a new hip or knee?": "正在考虑换髋关节或膝关节吗？",
  "{1} you say yes,{2} meet{3} a hundred{4} people like you.": "{1}，{2}先见见{3}一百个{4}像您这样的人。",
  "Before": "点头之前",
  "After {1} hip and knee operations in England, people told the NHS what they could do again.": "英格兰{1}例换髋和换膝手术之后，人们告诉了NHS，自己能重新做些什么。",
  "An example: she can't kneel now": "举个例子：她现在跪不下来", // not read yet
  "{1} women like her, with a disability, could kneel again with little or no difficulty.": "像她这样有残疾的女性，{1}能重新跪下来，不费劲或只费一点劲。", // not read yet
  "Everyone with a new knee: {1}.": "所有换膝的人：{1}。", // not read yet
  "Added up from {1} websites.": "数字从{1}个网站汇总而来。", // not read yet
  "See her answer": "看看给她的答案", // not read yet
  "This isn't the NHS. {1}": "我们不是NHS。{1}",
  "Who made it?": "我们是谁？",
  "In an emergency, call 999.": "紧急情况请拨打999。", // not read yet
  "What do you want to do again?": "您希望能重新做什么？",
  "For example: kneel in my garden": "例如：在花园里跪下来种花", // not read yet
  "Write in any language. An AI reads what you type.": "用哪种语言写都行。您写的内容由人工智能（AI）来读。",
  "No AI here: the page goes by words it knows. What you type stays here.": "这里没有AI，本页只找它认识的词。您写的内容留在这里。", // not read yet
  "Write it here, or tap My knee or My hip.": "请写在这里，或直接点“我的膝关节”或“我的髋关节”。", // not read yet
  "Your text is too long for this box, so its end is missing. Please begin with what you want to do again.": "您写的文字太长，输入框放不下，后面的内容没有放进来。请先写您想重新做到的事。", // not read yet
  "Find people like me": "找像我这样的人",
  "Or tap": "或直接点",
  "My knee": "我的膝关节",
  "My hip": "我的髋关节",
  "You could say:": "您可以这样写：",
  "I live alone. I want to kneel in my garden again and sleep through the night. Is a new knee right for me?": "我一个人住。我想再跪在花园里种花，晚上睡个整觉。换膝关节适合我吗？",
  "My mum can't get her socks on any more. Will a new hip help?": "我妈妈已经穿不上袜子了。换髋关节会有帮助吗？",
  "You were here before, in this tab.": "您之前在这个标签页里打开过本页。",
  "Go on where you were": "接着上次继续",
  "Start again": "重新开始",
  "This clears everything you said and tapped, and your sheet.": "这会清除您说过和点过的所有内容，也包括您的问题单。",
  "Clear it": "清除",
  "Keep it": "保留",

  // --- How it works, below the first screen -------------------------------------------------------

  "Where the numbers come from": "这些数字从哪里来",
  "Before a new hip or knee, the NHS asks: does pain bother you in bed at night? And for a knee: can you kneel? About six months later it asks again.": "换髋关节或膝关节之前，NHS会问：晚上躺在床上，疼痛会影响您吗？换膝关节的人，还会被问：您能跪下吗？大约六个月后，再问一次。", // not read yet
  "NHS England publishes the answers without names. We count them: {1} operations from {2} to {3}. Of all who had the operation, {4} answered both times and are counted here.": "NHS England公布这些回答，不带姓名。我们来统计：{1}例手术，从{2}到{3}。所有做过手术的人里，{4}两次都回答了，这里统计的就是他们。",
  "About six months later": "大约六个月后",
  "Most hospitals know too few people like you": "大多数医院里，像您这样的人太少", // not read yet
  "A typical patient finds {1} people like them at their own hospital. In all of England there are {2}.": "通常，一位患者在自己的医院里能找到{1}个和自己相似的人。整个英格兰则有{2}个。",
  "about {1}": "约{1}",
  "So we made {1} small websites, one for each hospital. When you ask, your browser adds up the answers from all of them.": "所以我们做了{1}个小网站，每家医院对应一个。您提问时，您的浏览器会把所有网站的答案加在一起。", // not read yet
  "A few people wait at one desk. Behind them a crowd stands as far as the horizon.": "几个人在一个柜台前等候。他们身后站着一大群人，一直到天边。",
  "Why not one public list?": "为什么不用一份公开的总表？",
  "There is one. But where somebody could be recognised, NHS England has to blank out their age and sex. That is {1} of {2} people.": "其实有一份。但只要有可能认出某个人，NHS England就必须把年龄和性别留空。{2}人中有{1}人是这样。",
  "{1} blank": "{1}被留空",
  "{1} Hospitals with fewer than 30 people": "{1} 患者不到30人的医院",
  "{1} 100 to 299 people": "{1} 100到299人",
  "{1} 1,000 people or more": "{1} 1,000人或更多",
  "A hidden table needs no blanks": "表格隐藏起来，就不用留空", // not read yet
  "Each website hides its table under random numbers, and only the sum of a whole region can be read. Real hospitals would also blur that sum a little. Then nobody has to be left out.": "每个网站都用随机数把自己的表格隐藏起来，能看到的只有整个地区的总数。真正的医院还会让这个总数稍微不那么精确。这样就不用漏掉任何人。",
  "Check our work": "核对我们的计算（英文）",
  "This is a rehearsal": "这是一次演练",
  "We made all {1} websites ourselves, from the public list, blanks and all. So anyone can check the sums. No hospital runs one yet. Any hospital can try it.": "这{1}个网站都是我们自己做的，用的是那份公开的总表，留空的地方也照原样留空。所以谁都可以核对计算结果。现在还没有医院自己管理这样的网站。任何医院都可以试一试。", // not read yet
  "Run a desk of your own": "自己管理一个这样的网页（英文）",
  "An AI finds the words.": "AI只管文字。",
  "It never counts.": "它从不计数。",
  "It reads what you type and finds the questions that people were asked. It asks other websites only if you say yes, and you read every word before it goes there.": "它读您写的内容，从当时问过人们的问题里找出相关的。只有您同意，它才会去问别的网站；每个字您都先看到，然后才会发出去。", // not read yet
  "We asked six open AI models for figures like these. On average they were off by {1} to {2} people in 100, and this page by {3}. So here the page does the counting. It also looks for figures that the AI makes up, and crosses them out.": "我们问过六个开源AI模型，让它们给出这类数字。平均每100人里，它们会差{1}到{2}人，本页差{3}人。所以在这里，数字由本页自己来算。本页还会留意AI编造的数字，一发现就划掉。", // not read yet
  "Play the AI and try to make it lie": "您来当AI，试试能不能骗过本页（英文）",
  "Your website can ask, too.": "您的网站也可以来问。",
  "How to ask us": "怎样向我们提问（英文）",
  "See a made-up garden club do it": "看一个虚构的园艺俱乐部网站怎样提问（英文）", // not read yet
  "Another website": "另一个网站",
  "How many people can kneel after a new knee?": "换膝关节后，有多少人能跪下？",
  "{1} on this page": "本页的{1}",
  "About six months after a new knee, {1} people could kneel down and get up again with little or no difficulty. 41 more could, but with more difficulty. 29 could not.": "换膝关节约六个月后，{1}能跪下再站起来，没有困难或只有一点困难。另有41人能做到，但困难更大。29人做不到。",
  "Your answers stay here": "您的回答留在这里",
  "You can turn the AI off. There are no accounts and no cookies, and we don't count your visit.": "您可以关掉AI。这里不用注册，也没有Cookie，我们也不统计您的访问。", // not read yet
  "A woman at home in her armchair, with the newspaper and a cup of tea.": "一位女士坐在家里的扶手椅上，拿着报纸，旁边有一杯茶。",
  "We had good teachers.": "我们有好老师。",
  "Two websites showed us how to learn from the patients before you: {1}, by the University of York, and the {2}, by the Universities of Sheffield and Bristol.": "有两个网站教会了我们怎样向之前的患者学习：约克大学的{1}，以及谢菲尔德大学和布里斯托大学的{2}。",
  "We add three things. You say in your own words what you want to do again, and the answer is about that one thing. All the hospitals are added up, and nobody's record is shown. And other websites can ask, too.": "我们增加了三点。您用自己的话说出希望能重新做什么，答案就讲这一件事。所有医院的数字加在一起，不会显示任何人的记录。别的网站也可以来问。", // not read yet
  "A class of grown-ups puts its hands up. Two teachers stand in front.": "一班成年人举起了手。前面站着两位老师。",
  "This is not the NHS.": "这里不是NHS。",
  "It is an independent project for the Open Agentic Web Challenge, and not part of any hospital or company.": "这是为Open Agentic Web Challenge比赛做的独立项目，不属于任何医院或公司。",
  "Nobody here can tell you whether to have the operation. That's for you and your surgeon.": "这里没有人能告诉您该不该做手术。这由您和您的外科医生决定。",
  "Meet your hundred": "见见像您这样的一百个人",
  "Source code": "源代码",
  "Licences and sources": "许可和来源",
  "The answers: {1}, final data for operations from {2} to {3}, published by NHS England under the {4}.": "回答：{1}，{2}至{3}手术的最终数据，由NHS England按{4}公布。",
  "The questions: the NHS asks about hips and knees with the Oxford Hip Score and the Oxford Knee Score, and about health with the EQ-5D. The scores belong to Oxford University Innovation, the EQ-5D to EuroQol. This page asks in its own words. Some are close to the original ones, but this is not the official questionnaire.": "问题：NHS用Oxford Hip Score询问髋关节的情况，用Oxford Knee Score询问膝关节的情况，用EQ-5D询问健康状况。前两份问卷归Oxford University Innovation所有，EQ-5D归EuroQol所有。本页用自己的话提问，有些说法和原问卷相近，但这不是官方问卷。", // not read yet
  "The cards: every card of the evidence desk and the recovery desk names its own sources.": "卡片：医学研究网页和康复网页的每张卡片都写明了自己的来源。",
  "The agents run on the software of the {1} by Cognizant AI Labs, unchanged, under the Apache License 2.0.": "这些AI助手用的是Cognizant AI Labs的{1}软件，没有改动，许可为Apache License 2.0。",
  "The typefaces are Jost and Atkinson Hyperlegible, under the SIL Open Font License 1.1.": "字体是Jost和Atkinson Hyperlegible，许可为SIL Open Font License 1.1。",
  "Everything else, the drawn people included, is ours. It is free under the Apache License 2.0. The people show nobody in particular.": "其他一切，包括画出来的人，都是我们自己做的，可以按Apache License 2.0免费使用。画中的人不代表任何真人。",
  "Contains information from NHS England, licensed under the current version of the Open Government Licence.": "包含NHS England的信息，按现行版本的Open Government Licence使用。",
  "People walk on, one with a stick, some with a dog.": "人们继续往前走，有一个人拄着拐杖，有几个人牵着狗。",
  "knows the research": "了解医学研究",
  "What helps with kneeling after a new knee?": "换膝关节后，做什么有助于跪下来？",
  "knows the first weeks at home": "了解回家后的头几周",
  "When can someone drive again after a new knee?": "换膝关节后，什么时候可以重新开车？",
  "A hospital's desk": "关于一家医院的网页",
  "speaks for one hospital": "只讲一家医院的情况",
  "How did it go for people operated on at Epsom?": "在Epsom做手术的人后来怎么样？",
  "Someone sits up in bed, awake.": "有人坐在床上，睡不着。",
  "The same person is asleep.": "同一个人睡着了。",

  // --- Choosing pictures --------------------------------------------------------------------------

  "Which joint?": "哪个关节？",
  "Tap what you want to do again": "请点您希望能重新做的事",
  "Tap what your {1} wants to do again": "请点您{1}希望能重新做的事",
  "Choose up to {1}.": "最多选{1}项。",
  "{1} chosen, up to {2}.": "已选{1}项，最多{2}项。",
  "Tap at least one picture first.": "请先至少点一张图。",
  "That makes {1}, which is enough for one visit. Tap one of them again to take it out.": "已经选了{1}项，一次够了。想去掉哪一项，就再点它一下。",
  "Go on": "继续",

  // --- What the page understood -------------------------------------------------------------------

  "Listening": "正在听",
  "Here is what I heard": "我听到的是这个",
  "Here is what you chose": "您选的是这个",
  "I heard {1} things": "我听到了{1}件事",
  "You chose {1} things": "您选了{1}件事",
  "Below it is what others were asked.": "下面就是当时问别人的问题。", // not read yet
  "Below each is what others were asked.": "每一项下面就是当时问别人的问题。", // not read yet
  "Is that right?": "对吗？", // not read yet
  "Not this": "不是这个",
  "Left out: {1}": "已去掉：{1}",
  "Put it back": "放回来",
  "{1} more below": "下面还有{1}项",
  "Nobody was asked about this, so there is no number for it.": "当时没有问过人们这件事，所以没有数字。",
  "It goes on the page for the appointment, as a question for the surgeon.": "它会作为要问外科医生的问题，写进您的问题单。",
  "People were asked about going down, not up.": "当时问人们的是下楼，不是上楼。", // not read yet
  "People were asked about going up, not down.": "当时问人们的是上楼，不是下楼。", // not read yet
  "Nobody was asked about this.": "当时没有问过人们这件事。", // not read yet
  "Nobody was asked about these.": "当时没有问过人们这些事。", // not read yet
  "{1} more things you said": "您说的另外{1}件事", // not read yet
  "Closest question to {1} and {2} more": "最接近{1}和另外{2}件事的问题", // not read yet
  "The closest question:": "最接近的问题：", // not read yet
  "The closest question was asked only afterwards:": "最接近的问题，只在手术后问过：", // not read yet
  "Or is this closer?": "还是这个更接近？", // not read yet
  "Nobody was asked about {1}. This is the closest question.": "关于{1}，当时没有问过任何人。这是最接近的问题。", // not read yet
  "Closest question to {1}": "最接近{1}的问题", // not read yet
  "The closest question to {1}, which nobody was asked about.": "这是和{1}最接近的问题。问卷里没有直接问那件事。", // not read yet
  "The closest question is": "最接近的问题是",
  "The closest questions are": "最接近的问题是",
  "Is it a knee or a hip?": "是膝关节，还是髋关节（胯部）？",
  "People were asked different things about each.": "对这两个关节，当时问的问题不一样。",
  "No questions this time. Whatever people said before the operation, these numbers were much the same.": "这次没有问题要问您。人们手术前不管怎么回答，这些数字都差不多。",
  "No questions this time. Whatever people said before the operation, this number was much the same.": "这次没有问题要问您。人们手术前不管怎么回答，这个数字都差不多。",
  "Yes, go on: 1 short question": "对，继续：1个简短的问题", // not read yet
  "Yes, go on: {1} short questions": "对，继续：{1}个简短的问题", // not read yet
  "Yes, show me how it went": "对，让我看看他们后来怎么样", // not read yet
  "Something else": "说点别的",
  "Make a page for my appointment": "为看医生准备一张问题单",
  "Next: {1}": "下一步：{1}",

  // --- A few questions about the visitor ----------------------------------------------------------

  "About you": "关于您",
  "{1} of {2}": "第{1}题，共{2}题",
  "Question {1} of {2}.": "第{1}题，共{2}题。",
  "Answer for your {1}.": "请替您{1}回答。",
  "It's for me": "我是为自己问的",
  "Is this about you, or somebody else?": "这是关于您自己，还是关于别人？", // not read yet
  "It's for somebody else": "我是为别人问的", // not read yet
  "It's for my {1}": "我是为我{1}问的", // not read yet
  "Skip this one": "跳过这一题",
  "Back": "返回",
  "We ask only what changes the number most.": "我们只问对数字影响最大的几点。",
  "Why these?": "为什么问这些？",
  "We tried several things people tell the NHS before the operation, and kept what changed the number most: three for each goal at most. Age is not one of them. Below each answer you see what it was at four ages.": "人们手术前告诉NHS的事情，我们试过好几项，留下了对数字影响最大的：每个目标最多三项。年龄不在里面。每个答案下面，您可以看到四个年龄段各是什么情况。", // not read yet
  "Your answer stays on this page.": "您的回答留在本页。",
  "The AI reads what you type and the goals on your list. Your answers about yourself never leave this page.": "AI会读您写的内容和您清单上的目标。您关于自己的回答永远不会离开本页。",
  "Here are a hundred people who had {1}. Tap an answer, and those who gave it step forward.": "这里有一百个做过{1}手术的人。点一个回答，这样回答过的人就会向前走一步。", // not read yet
  "“{1}.”": "“{1}。”",
  "Of 100 people who had {1}, {2} said the same before the operation.": "每100个做过{1}手术的人中，有{2}人手术前也是这样回答的。",
  "Of 100 people who had {1}, {2} were women.": "每100个做过{1}手术的人中，有{2}人是女性。",
  "Of 100 people who had {1}, {2} were men.": "每100个做过{1}手术的人中，有{2}人是男性。",
  "Of 100 people who had {1}, {2} had none of these either.": "每100个做过{1}手术的人中，有{2}人也没有这些病。",
  "Of 100 people who had {1}, {2} had one of these too.": "每100个做过{1}手术的人中，有{2}人也有其中一种病。",
  "Of 100 people who had {1}, {2} had two or more of these too.": "每100个做过{1}手术的人中，有{2}人也有其中两种或更多的病。",

  "Do you consider yourself to have a disability?": "您认为自己有残疾吗？",
  "Yes": "是",
  "No": "否",
  "Do you feel anxious or low today?": "您今天感到焦虑或情绪低落吗？",
  "Yes, moderately or a lot": "是，中等程度或很严重",
  "Has a doctor told you that you have any of these?": "有没有医生说过您有下面这些病？",
  "Heart disease": "心脏病",
  "High blood pressure": "高血压",
  "Effects of a stroke": "中风后遗症",
  "Leg pain on walking from poor circulation": "血液循环不好，走路时腿痛",
  "Lung disease, such as asthma or COPD": "肺病，例如哮喘或慢阻肺",
  "Diabetes": "糖尿病",
  "Kidney disease": "肾病",
  "A disease of the nervous system, such as Parkinson's": "神经系统的病，例如帕金森病",
  "Liver disease": "肝病",
  "Cancer in the last five years": "最近五年内得过癌症",
  "Depression": "抑郁症",
  "None of them": "都没有",
  "One of them": "有一种",
  "Two or more": "有两种或更多",
  "Are you a woman or a man?": "您是女性还是男性？",
  "The records hold only these two.": "记录里只有这两种。",
  "A woman": "女性",
  "A man": "男性",
  "How long has this joint been a problem?": "这个关节有问题多久了？",
  "Up to five years": "不超过五年",
  "Six years or more": "六年或更久",

  // --- What people were asked: the goals, the questions and the answers ----------------------------

  "Kneel down and get up again": "跪下再站起来",
  "Can you kneel down and get up again now?": "您现在能跪下再站起来吗？",
  "Can you kneel down and get up again?": "您能跪下再站起来吗？",
  "Do my own shopping": "自己去买菜和日用品",
  "Can you do the household shopping on your own now?": "您现在能自己去买菜和日用品吗？",
  "Can you do the household shopping on your own?": "您能自己去买菜和日用品吗？",
  "Walk down a flight of stairs": "走一层楼梯下楼",
  "Can you walk down a flight of stairs now?": "您现在能走一层楼梯下楼吗？",
  "Can you walk down a flight of stairs?": "您能走一层楼梯下楼吗？",
  "Climb a flight of stairs": "走一层楼梯上楼",
  "Can you climb a flight of stairs now?": "您现在能走一层楼梯上楼吗？",
  "Can you climb a flight of stairs?": "您能走一层楼梯上楼吗？",
  "Put on my own socks or tights": "自己穿袜子",
  "Can you put on your own socks, stockings or tights now?": "您现在能自己穿短袜、长袜或连裤袜吗？",
  "Can you put on your own socks, stockings or tights?": "您能自己穿短袜、长袜或连裤袜吗？",
  "No, not at all": "不能，完全做不到",
  "Only with great difficulty": "能，但非常困难",
  "With some difficulty": "能，但有中等困难",
  "With a little difficulty": "能，有一点困难",
  "Yes, easily": "能，很容易",

  "Wash and dry myself": "自己洗澡和擦干",
  "Can you wash and dry yourself all over now?": "您现在能自己把全身洗净擦干吗？",
  "Can you wash and dry yourself all over?": "您能自己把全身洗净擦干吗？",
  "Get in and out of a car, or take the bus": "上下汽车或坐公交车",
  "Can you get in and out of a car, or use a bus or train, now?": "您现在能上下汽车，或坐公交车、火车吗？",
  "Can you get in and out of a car, or use a bus or train?": "您能上下汽车，或坐公交车、火车吗？",
  "Count only trouble because of your knee.": "只算膝关节带来的困难。",
  "Count only trouble because of your hip.": "只算髋关节带来的困难。",
  "No, I can't": "不能，我做不到",
  "With some trouble": "能，但有中等困难",
  "With very little trouble": "能，困难很小",
  "Yes, no trouble at all": "能，完全没有困难",

  "Have little or no pain in the knee": "膝关节不痛，或只有很轻微的疼痛",
  "How bad is the pain you usually have in your knee?": "您的膝关节平时有多痛？",
  "Have little or no pain in the hip": "髋关节不痛，或只有很轻微的疼痛",
  "How bad is the pain you usually have in your hip?": "您的髋关节平时有多痛？",
  "Severe": "重度疼痛",
  "Moderate": "中度疼痛",
  "Mild": "轻度疼痛",
  "Very mild": "很轻微的疼痛",
  "No pain": "不痛",

  "Sleep without pain": "晚上睡觉不痛",
  "In the last four weeks, how often did knee pain bother you in bed at night?": "最近四周，您有多少个晚上躺在床上时膝关节痛？",
  "In the last four weeks, how often did hip pain bother you in bed at night?": "最近四周，您有多少个晚上躺在床上时髋关节痛？",
  "Every night": "每晚",
  "Most nights": "大多数晚上",
  "Some nights": "有些晚上",
  "One or two nights": "一两个晚上",
  "No nights": "一个晚上也没有",

  "Be free of sudden sharp pains": "不再有突然的剧痛",
  "In the last four weeks, how often did you get a sudden, sharp pain in the hip?": "最近四周，您有多少天出现过髋关节突然剧痛？",
  "Every day": "每天",
  "Most days": "大多数日子",
  "Some days": "有些日子",
  "One or two days": "一两天",
  "No days": "一天也没有",

  "Walk for more than a quarter of an hour": "走路超过一刻钟",
  "How long can you walk now, with a stick if you use one, before the pain gets severe?": "您现在能走多久，疼痛才会变得剧烈？平时用拐杖的话，就按用拐杖算。",
  "How long can you walk, with a stick if you use one, before the pain gets severe?": "您能走多久，疼痛才会变得剧烈？平时用拐杖的话，就按用拐杖算。",
  "I can't, the pain is severe at once": "不能走，一走就剧痛",
  "Only around the house": "只能在家里走动",
  "5 to 15 minutes": "5到15分钟",
  "16 to 30 minutes": "16到30分钟",
  "More than 30 minutes, or no pain": "30分钟以上，或者不痛",

  "Stand up from a chair without it hurting": "从椅子上站起来不痛",
  "How much does your knee hurt now when you stand up from a chair after a meal?": "您现在吃完饭从椅子上站起来时，膝关节有多痛？",
  "How much does your knee hurt when you stand up from a chair after a meal?": "您吃完饭从椅子上站起来时，膝关节有多痛？",
  "How much does your hip hurt now when you stand up from a chair after a meal?": "您现在吃完饭从椅子上站起来时，髋关节有多痛？",
  "How much does your hip hurt when you stand up from a chair after a meal?": "您吃完饭从椅子上站起来时，髋关节有多痛？",
  "It's unbearable": "痛得受不了",
  "Very much": "很痛",
  "Moderately": "中等程度",
  "Slightly": "有一点",
  "Not at all": "完全没有",

  "Get on with my usual work, housework included": "做平常的工作，包括家务",
  "How much does the pain get in the way of your usual work now, housework included?": "疼痛现在对您平常的工作（包括家务）妨碍有多大？",
  "How much does the pain get in the way of your usual work, housework included?": "疼痛对您平常的工作（包括家务）妨碍有多大？",
  "Completely": "完全做不了",
  "A great deal": "妨碍很大",
  "A little": "妨碍一点",

  "Walk without a limp": "走路不跛",
  "How often do you limp now because of your knee?": "您现在走路时，有多少时候会因为膝关节而一瘸一拐？",
  "How often do you limp because of your knee?": "您走路时，有多少时候会因为膝关节而一瘸一拐？",
  "How often do you limp now because of your hip?": "您现在走路时，有多少时候会因为髋关节而一瘸一拐？",
  "How often do you limp because of your hip?": "您走路时，有多少时候会因为髋关节而一瘸一拐？",
  "Trust my knee not to give way": "不用担心膝关节突然发软",
  "How often does your knee feel as if it might give way now?": "您现在有多少时候会觉得膝关节可能突然发软、撑不住？",
  "How often does your knee feel as if it might give way?": "您有多少时候会觉得膝关节可能突然发软、撑不住？",
  "All the time": "一直",
  "Most of the time": "大部分时间",
  "Often": "经常",
  "Sometimes, or just at first": "有时，或只在刚开始时",
  "Rarely or never": "很少或从不",

  "Asked only afterwards:": "只在手术后问过：",
  "Feel much better overall": "总的来说感觉好多了",
  "Much better": "好多了",
  "A little better": "好了一点",
  "About the same": "差不多一样",
  "A little worse": "差了一点",
  "Much worse": "差多了",
  "Be pleased with the result": "对手术结果满意",
  "Excellent": "非常好",
  "Very good": "很好",
  "Good": "好",
  "Fair": "一般",
  "Poor": "差",
  "Needing another operation on the same knee": "同一个膝关节需要再做手术",
  "Needing another operation on the same hip": "同一个髋关节需要再做手术",
  "Going back into hospital": "再次住院",
  "Trouble with the wound": "伤口出问题",
  "Trouble passing water": "小便有问题",
  "Bleeding": "出血",
  "A reaction to a drug": "对药物有不良反应",
  "Back in hospital": "又住过院",
  "Another operation on the same knee": "同一个膝关节又做了手术",
  "Another operation on the same hip": "同一个髋关节又做了手术",

  // What the answer adds to a few of them.
  "Some never try it.": "有些人从来不试。",
  "Some people never try. In a study of 122 people with a full or partial new knee, more than twice as many could kneel when they tried as thought they could.": "有些人从来不试。有一项研究，参加的122人换了整个或部分膝关节：真正试的时候能跪下的人，是原先以为自己能跪下的人的两倍多。",
  "People under 60 said this a little less often.": "60岁以下的人这样说的稍少一些。",
  "People under 60 managed this a little less often.": "60岁以下的人能做到的稍少一些。",
  "People aged 80 or over managed this a little less often.": "80岁及以上的人能做到的稍少一些。",
  "People aged 80 or over managed this less often.": "80岁及以上的人能做到的较少。",
  "The true figure is probably about one point higher. Some people seem to have misread this question.": "真实的数字很可能还要多一人左右。有些人似乎看错了这个问题。",
  "The true figure is probably a few points higher. Some people seem to have described the pain they had before the operation.": "真实的数字很可能还要多几人。有些人说的似乎是手术前的疼痛。",

  // The same for other people, and at four ages.
  "Why {1} and not {2}?": "为什么是{1}，不是{2}？", // not read yet
  "Why {1} hospitals?": "为什么要看{1}家医院？", // not read yet
  "Most hospitals have too few people like you to tell. Added up, they are enough.": "大多数医院里像您这样的人太少，看不出来。加在一起就够了。", // not read yet
  "One hospital alone leaves more to chance than all of them together.": "只看一家医院，数字比所有医院加在一起更容易碰巧偏高或偏低。", // not read yet
  "At one hospital": "在一家医院", // not read yet
  "All {1} together": "{1}家加在一起", // not read yet
  "{1} people like you": "{1}个像您这样的人", // not read yet
  "about one person like you": "大约一个像您这样的人", // not read yet
  "about one person": "大约一个人", // not read yet
  "about {1} people like you": "大约{1}个像您这样的人", // not read yet
  "about {1} people": "大约{1}人", // not read yet
  "mostly nobody like you": "多半没有像您这样的人", // not read yet
  "mostly nobody like them": "多半没有这样的人", // not read yet
  "Chance could make it {1} of 100, or {2}.": "单是偶然因素，结果就可能是每100人中有{1}人，也可能是{2}人。", // not read yet
  "Added up, it is {1} to {2} of 100.": "加在一起看，每100人中有{1}到{2}人。", // not read yet
  "Each figure stands for {1} people.": "图中每个小人代表{1}人。", // not read yet
  "Some lines in a hospital's own table have very few people, and somebody could be recognised. So our website for each hospital hides its table, and only the sum of a whole region can be read.": "一家医院自己的表格里，有些行的人数很少，可能让人认出是谁。所以我们为每家医院做的网站把表格隐藏了起来，能看到的只有整个地区的总数。", // not read yet
  "Why {1} for you?": "为什么像您这样的人是{1}？", // not read yet
  "How was it for others?": "其他人怎么样？", // not read yet
  "See people who have one thing in common with you": "看看和您有一个共同点的人", // not read yet
  "See it at four ages": "看看四个年龄段的情况", // not read yet
  "Back to people like you": "回到像您这样的人", // not read yet
  "everyone": "所有人", // not read yet
  "Back to everyone": "回到所有人", // not read yet
  "{1}, like you": "和您一样：{1}", // not read yet
  "People like you otherwise": "其他方面和您一样的人", // not read yet
  "Nobody can say what caused it.": "没有人能说清是什么原因。", // not read yet
  "Compare each row with the first one.": "请把每一行和第一行比。", // not read yet
  "Nobody can say what caused the difference.": "没有人能说清这个差别是什么原因。", // not read yet
  "That is hardly a difference.": "几乎没有差别。", // not read yet
  "Chance alone could make that difference.": "单凭偶然也可能有这样的差别。", // not read yet
  "With few people, chance can change a number a lot.": "人数少的时候，数字会因为偶然而差很多。", // not read yet
  "Count again by": "换一种方式再数一遍：", // not read yet
  "How it was before the operation": "手术前的情况", // not read yet
  "how it was before": "手术前的情况", // not read yet
  "With and without a disability": "有残疾和没有残疾", // not read yet
  "With and without other illnesses": "有其他疾病和没有其他疾病", // not read yet
  "disability": "有无残疾", // not read yet
  "other illnesses": "其他疾病", // not read yet
  "Women and men": "女性和男性", // not read yet
  "women and men": "女性和男性", // not read yet
  "How long it had been a problem": "问题持续了多久", // not read yet
  "how long it had been a problem": "问题持续了多久", // not read yet
  "Anxious or low before the operation": "手术前是否焦虑或情绪低落", // not read yet
  "age": "年龄", // not read yet
  "{1} of 100 {2}": "每100个{2}中，有{1}人", // not read yet
  "could afterwards, with little or no difficulty": "手术后能做到，没有困难或只有一点困难", // not read yet
  "had little or no trouble with it afterwards": "手术后做这件事没有困难或只有一点困难", // not read yet
  "had none or only very mild pain afterwards": "手术后不痛，或只有很轻微的疼痛", // not read yet
  "had it on no more than one or two nights in four weeks afterwards": "手术后四周里最多有一两个晚上会痛", // not read yet
  "had it on no more than one or two days in four weeks afterwards": "手术后四周里最多有一两天会这样", // not read yet
  "could walk for more than a quarter of an hour without severe pain afterwards": "手术后能走一刻钟以上，没有剧烈疼痛", // not read yet
  "had little or none afterwards": "手术后不痛或只有一点痛", // not read yet
  "limped only now and then afterwards, or not at all": "手术后只是偶尔一瘸一拐，或完全不会", // not read yet
  "had little or no pain in the way afterwards": "手术后疼痛不再妨碍，或只妨碍一点", // not read yet
  "felt it only now and then afterwards, or not at all": "手术后只是偶尔有这种感觉，或完全没有", // not read yet
  "What was it at my age?": "和我同龄的人怎么样？", // not read yet
  "Under 60": "不到60岁", // not read yet
  "60 to 69": "60至69岁", // not read yet
  "70 to 79": "70至79岁", // not read yet
  "80 or over": "80岁及以上", // not read yet
  "Fewer than {1} people": "不到{1}人", // not read yet
  "These four come straight from NHS England's files.": "这四个数字直接来自NHS England的文件。", // not read yet
  "For {1} of 100 people with {2}, the files don't tell the age.": "{2}的人，每100人中有{1}人的年龄在文件里查不到。", // not read yet
  "These figures can't be loaded right now. Check your connection.": "现在无法加载这些数字。请检查网络连接。", // not read yet

  // The same goals in two or three words, for "Siguiente: dormir".
  "kneeling": "跪下",
  "pain": "疼痛",
  "sudden pain": "突然的剧痛",
  "sleep": "睡觉",
  "washing": "洗澡",
  "getting about": "坐车出行",
  "walking": "走路",
  "standing up": "站起来",
  "limping": "走路跛",
  "everyday work": "平常的工作",
  "a knee that gives way": "膝关节发软",
  "shopping": "买东西",
  "stairs": "楼梯",
  "socks": "穿袜子",
  "was it better?": "有没有好转？",
  "were they pleased?": "满不满意？",
  "another operation": "再次手术",
  "back in hospital": "再次住院",
  "the wound": "伤口",
  "passing water": "小便",
  "bleeding": "出血",
  "reactions to drugs": "药物不良反应",

  // --- The answer ---------------------------------------------------------------------------------

  "How it went": "他们后来怎么样",
  "a new knee": "换膝关节",
  "a new hip": "换髋关节",
  "from April 2022 to March 2025": "2022年4月至2025年3月",
  "Fewer than": "不到",
  "More than": "超过",
  "fewer than 1": "不到1",
  "more than 99": "超过99",
  "{1} of 100": "每100人中有{1}人",
  "{1} of 100 people like you": "每100个像您这样的人中，有{1}人",
  "{1} of 100 people": "每100人中有{1}人",
  "about six months after {1}": "{1}约六个月后",
  "asked about six months after {1}": "{1}约六个月后问起时",
  "About six months after {1}, {2} of 100 people like you {3}.": "{1}约六个月后，每100个像您这样的人中，有{2}人{3}。",
  "About six months after {1}, {2} of 100 people {3}.": "{1}约六个月后，每100人中有{2}人{3}。",

  // What people could do, and what became of the others. The words for more than one person come from the
  // guide's file. These are for one: "1 de cada 100 personas dijo haber tenido una hemorragia."
  "{1} answered {2}.": "{1}人回答{2}。",
  '"{1}"': "“{1}”",

  "You can do this now.": "您现在能做到这件事。",
  "Afterwards, {1} of 100 people like you could not, or not that well.": "手术后，每100个像您这样的人中，有{1}人做不到，或做得没有这么好。",
  "You have little or no trouble with this now.": "您现在在这方面没有困难，或困难很小。",
  "Afterwards, {1} of 100 people like you had more.": "手术后，每100个像您这样的人中，有{1}人的困难更大。",
  "Everyone: {1}.": "所有人：{1}。",
  "Of everyone who had {1}, it was {2}.": "所有做过{1}手术的人：{2}。",
  "Much the same as for everyone: {1}.": "和所有人差不多：{1}。",

  "Whom to show": "显示谁",
  "People like you": "像您这样的人",
  "{1}: {2}.": "{1}：{2}。", // not read yet
  "{1} who started out the same": "手术前情况相同的{1}", // not read yet
  "{1}: {2} of 100": "{1}：每100人中有{2}人", // not read yet
  "Like your {1}": "像您{1}这样的人",
  "Everyone": "所有人",
  "What might help?": "什么可能有帮助？",
  "1 card": "1张卡片",
  "{1} cards": "{1}张卡片",
  "We know the result of one operation in four.": "每四台手术里，我们只知道一台的结果。", // not read yet
  "How sure is this?": "这个数字有多可靠？",
  "Check it yourself": "自己核对（英文）", // not read yet
  "Give or take a few: {1} to {2}.": "大致在{1}到{2}之间。",
  "Read this aloud": "读给我听",
  "Stop reading": "停止朗读",

  // While the hospitals' tables are added up, and when they can't be reached.
  "Adding up {1} hospitals": "正在把{1}家医院的数字加起来",
  "Adding up {1} hospitals, region by region.": "正在把{1}家医院的数字加起来，一个地区接一个地区。",
  "Adding up {1} hospitals, region by region: {2}, {3}.": "正在把{1}家医院的数字加起来，一个地区接一个地区：{2}，{3}。",
  "{1} people like you so far": "目前有{1}个像您这样的人",
  "{1} people so far": "目前有{1}人",
  "One hospital alone has about one person like you. Too few.": "单独一家医院里，像您这样的人大约只有一个。太少了。",
  "One hospital alone has about {1} people like you. Too few.": "单独一家医院里，像您这样的人大约有{1}个。太少了。",
  "Most hospitals have nobody like you.": "大多数医院里，没有一个像您这样的人。",
  "Together {1}.": "加在一起：{1}。",
  "hospitals can be counted": "家医院可以统计", // not read yet
  "{1} hospitals can be counted.": "有{1}家医院可以统计。", // not read yet
  "Ask them again": "再问一次",
  "{1} So there is nothing to count at the moment.": "{1}所以现在没有可以统计的内容。",
  "{1} has answered.": "{1}已经回答。",
  "{1} is left out: it did not answer in time.": "{1}没有算进去：它没有及时回答。",
  "{1} is left out: it could not be reached.": "{1}没有算进去：连接不上。",
  "{1} is left out: the sum of its numbers makes no sense.": "{1}没有算进去：它的数字加起来不合理。",
  "{1} is left out, because its numbers don't fit those of all other regions.": "{1}没有算进去，因为它的数字和其他所有地区的对不上。",
  "{1} is left out, because its figures don't fit: {2} there, {3} in all other regions together.": "{1}没有算进去，因为它的数字对不上：那里{2}，其他所有地区合起来{3}。",
  "{1} is left out, because its figures for some people don't fit: {2} there, {3} in all other regions together.": "{1}没有算进去，因为它有一部分人的数字对不上：那里{2}，其他所有地区合起来{3}。",
  "{1} is left out: its numbers are not the ones it published.": "{1}没有算进去：它的数字和它公布的不一样。",
  "{1} is left out: the numbers of {2} are not the ones published there.": "{1}没有算进去：{2}的数字和那里公布的不一样。",
  "All {1} regions answered.": "全部{1}个地区都回答了。",
  "One region answered.": "有一个地区回答了。",
  "The other {1} regions answered.": "其他{1}个地区回答了。",
  "Only the other {1} regions are counted.": "只算了其他{1}个地区。",
  "With so few regions, nobody can see if one is wrong.": "地区这么少，没人能看出其中有没有错的。",
  "Our numbers may be changing right now, so none of them is used. Ask again in a minute, or load the page again.": "我们的数字可能正在更新，所以一个也没有用。请过一分钟再问，或重新加载本页。",
  "None of the regions can be reached right now. Check your connection and try again.": "现在一个地区也连接不上。请检查网络连接，然后再试一次。",
  "none": "零",
  "one": "一",
  "two": "两",
  "three": "三",
  "four": "四",
  "five": "五",
  "six": "六",
  "seven": "七",
  "eight": "八",
  "nine": "九",
  "North East": "东北部",
  "the North East": "东北部地区",
  "North West": "西北部",
  "the North West": "西北部地区",
  "Yorkshire and the Humber": "约克郡和亨伯",
  "East Midlands": "东米德兰兹",
  "the East Midlands": "东米德兰兹地区",
  "West Midlands": "西米德兰兹",
  "the West Midlands": "西米德兰兹地区",
  "East of England": "东英格兰",
  "the East of England": "东英格兰地区",
  "London": "伦敦",
  "South East": "东南部",
  "the South East": "东南部地区",
  "South West": "西南部",
  "the South West": "西南部地区",

  // --- Who is counted -----------------------------------------------------------------------------

  "Counted from {1} {2}.": "统计了{1}位{2}。",
  "Counted from {1} in England who had {2}.": "统计了英格兰做过{2}手术的{1}。",
  "1 person": "1人",
  "{1} people": "{1}人",
  "Not quite you? Tap to change it.": "不太像您？点一下就能改。", // not read yet
  "Not quite right? Tap to change it.": "不太对？点一下就能改。", // not read yet
  "{1}, change this": "{1}，更改这一项", // not read yet

  // These follow each other: "mujeres", "con una discapacidad", "que antes de la operación no podían ...".
  "people": "人",
  "women": "女性",
  "men": "男性",
  "{1} with {2}": "{2}的{1}",
  "{1} {2}": { "without a disability": "{2}的{1}", other: "{1}位{2}" },
  "{1} with {2} but {3}": "{2}但{3}的{1}",
  "{1} with {2} and {3}": "{2}且{3}的{1}",
  "a disability": "有残疾",
  "no disability": "没有残疾",
  "without a disability": "没有残疾",
  "no other health condition": "没有其他疾病",
  "one other health condition": "有一种其他疾病",
  "two or more other health conditions": "有两种或更多其他疾病",
  "{1} who {2} before the operation": "手术前{2}的{1}",
  "{1} and {2}": "{1}、并且{2}",
  "felt anxious or low": "感到焦虑或情绪低落",
  "did not feel anxious or low": "没有感到焦虑或情绪低落",
  "had had the problem for six years or more": "有这个问题已经六年或更久",
  "had had the problem for up to five years": "有这个问题不超过五年",

  "could not kneel down and get up again": "不能跪下再站起来",
  "could kneel down and get up again only with great difficulty": "跪下再站起来非常困难",
  "could kneel down and get up again with some difficulty": "跪下再站起来有中等困难",
  "could kneel down and get up again with a little difficulty": "跪下再站起来有一点困难",
  "could easily kneel down and get up again": "能很容易地跪下再站起来",
  "could not do the household shopping on their own": "不能自己去买菜和日用品",
  "could do the household shopping on their own only with great difficulty": "自己去买菜和日用品非常困难",
  "could do the household shopping on their own with some difficulty": "自己去买菜和日用品有中等困难",
  "could do the household shopping on their own with a little difficulty": "自己去买菜和日用品有一点困难",
  "could easily do the household shopping on their own": "能很容易地自己去买菜和日用品",
  "could not put on their own socks, stockings or tights": "不能自己穿短袜、长袜或连裤袜",
  "could put on their own socks, stockings or tights only with great difficulty": "自己穿短袜、长袜或连裤袜非常困难",
  "could put on their own socks, stockings or tights with some difficulty": "自己穿短袜、长袜或连裤袜有中等困难",
  "could put on their own socks, stockings or tights with a little difficulty": "自己穿短袜、长袜或连裤袜有一点困难",
  "could easily put on their own socks, stockings or tights": "能很容易地自己穿短袜、长袜或连裤袜",
  "could not walk down a flight of stairs": "不能走一层楼梯下楼",
  "could walk down a flight of stairs only with great difficulty": "走一层楼梯下楼非常困难",
  "could walk down a flight of stairs with some difficulty": "走一层楼梯下楼有中等困难",
  "could walk down a flight of stairs with a little difficulty": "走一层楼梯下楼有一点困难",
  "could easily walk down a flight of stairs": "能很容易地走一层楼梯下楼",
  "could not climb a flight of stairs": "不能走一层楼梯上楼",
  "could climb a flight of stairs only with great difficulty": "走一层楼梯上楼非常困难",
  "could climb a flight of stairs with some difficulty": "走一层楼梯上楼有中等困难",
  "could climb a flight of stairs with a little difficulty": "走一层楼梯上楼有一点困难",
  "could easily climb a flight of stairs": "能很容易地走一层楼梯上楼",
  "could not wash and dry themselves because of the knee": "因为膝关节而不能自己洗澡和擦干",
  "could wash and dry themselves only with great difficulty because of the knee": "洗澡和擦干时膝关节带来很大困难",
  "had some trouble washing and drying themselves because of the knee": "洗澡和擦干时膝关节带来中等困难",
  "had very little trouble from the knee when washing and drying themselves": "洗澡和擦干时膝关节只带来很小的困难",
  "had no trouble from the knee when washing and drying themselves": "洗澡和擦干时膝关节没有带来困难",
  "could not wash and dry themselves because of the hip": "因为髋关节而不能自己洗澡和擦干",
  "could wash and dry themselves only with great difficulty because of the hip": "洗澡和擦干时髋关节带来很大困难",
  "had some trouble washing and drying themselves because of the hip": "洗澡和擦干时髋关节带来中等困难",
  "had very little trouble from the hip when washing and drying themselves": "洗澡和擦干时髋关节只带来很小的困难",
  "had no trouble from the hip when washing and drying themselves": "洗澡和擦干时髋关节没有带来困难",
  "could not get in and out of a car or use public transport because of the knee": "因为膝关节而不能上下汽车或乘坐公共交通",
  "could get in and out of a car or use public transport only with great difficulty because of the knee": "上下汽车或乘坐公共交通时膝关节带来很大困难",
  "had some trouble getting in and out of a car or using public transport because of the knee": "上下汽车或乘坐公共交通时膝关节带来中等困难",
  "had very little trouble from the knee when getting in and out of a car or using public transport": "上下汽车或乘坐公共交通时膝关节只带来很小的困难",
  "had no trouble from the knee when getting in and out of a car or using public transport": "上下汽车或乘坐公共交通时膝关节没有带来困难",
  "could not get in and out of a car or use public transport because of the hip": "因为髋关节而不能上下汽车或乘坐公共交通",
  "could get in and out of a car or use public transport only with great difficulty because of the hip": "上下汽车或乘坐公共交通时髋关节带来很大困难",
  "had some trouble getting in and out of a car or using public transport because of the hip": "上下汽车或乘坐公共交通时髋关节带来中等困难",
  "had very little trouble from the hip when getting in and out of a car or using public transport": "上下汽车或乘坐公共交通时髋关节只带来很小的困难",
  "had no trouble from the hip when getting in and out of a car or using public transport": "上下汽车或乘坐公共交通时髋关节没有带来困难",
  "usually had severe pain in the knee": "平时膝关节有重度疼痛",
  "usually had moderate pain in the knee": "平时膝关节有中度疼痛",
  "usually had mild pain in the knee": "平时膝关节有轻度疼痛",
  "usually had very mild pain in the knee": "平时膝关节有很轻微的疼痛",
  "usually had no pain in the knee": "平时膝关节不痛",
  "usually had severe pain in the hip": "平时髋关节有重度疼痛",
  "usually had moderate pain in the hip": "平时髋关节有中度疼痛",
  "usually had mild pain in the hip": "平时髋关节有轻度疼痛",
  "usually had very mild pain in the hip": "平时髋关节有很轻微的疼痛",
  "usually had no pain in the hip": "平时髋关节不痛",
  "had knee pain in bed every night": "每晚在床上膝关节都痛",
  "had knee pain in bed most nights": "大多数晚上在床上膝关节痛",
  "had knee pain in bed on some nights": "有些晚上在床上膝关节痛",
  "had knee pain in bed on one or two nights in four weeks": "四周里有一两个晚上在床上膝关节痛",
  "had no knee pain in bed": "在床上膝关节不痛",
  "had hip pain in bed every night": "每晚在床上髋关节都痛",
  "had hip pain in bed most nights": "大多数晚上在床上髋关节痛",
  "had hip pain in bed on some nights": "有些晚上在床上髋关节痛",
  "had hip pain in bed on one or two nights in four weeks": "四周里有一两个晚上在床上髋关节痛",
  "had no hip pain in bed": "在床上髋关节不痛",
  "had sudden, sharp hip pain every day": "每天髋关节都有突然的剧痛",
  "had sudden, sharp hip pain most days": "大多数日子髋关节有突然的剧痛",
  "had sudden, sharp hip pain on some days": "有些日子髋关节有突然的剧痛",
  "had sudden, sharp hip pain on one or two days in four weeks": "四周里有一两天髋关节有突然的剧痛",
  "had no sudden, sharp hip pain": "髋关节没有突然的剧痛",
  "could not walk without severe pain": "一走路就剧痛",
  "could walk only around the house": "只能在家里走动",
  "could walk for 5 to 15 minutes": "能走5到15分钟",
  "could walk for 16 to 30 minutes": "能走16到30分钟",
  "could walk for more than 30 minutes": "能走30分钟以上",
  "had unbearable pain in the knee when standing up from a chair": "从椅子上站起来时膝关节痛得受不了",
  "had a lot of pain in the knee when standing up from a chair": "从椅子上站起来时膝关节很痛",
  "had moderate pain in the knee when standing up from a chair": "从椅子上站起来时膝关节有中等程度的疼痛",
  "had slight pain in the knee when standing up from a chair": "从椅子上站起来时膝关节有一点痛",
  "had no pain in the knee when standing up from a chair": "从椅子上站起来时膝关节不痛",
  "had unbearable pain in the hip when standing up from a chair": "从椅子上站起来时髋关节痛得受不了",
  "had a lot of pain in the hip when standing up from a chair": "从椅子上站起来时髋关节很痛",
  "had moderate pain in the hip when standing up from a chair": "从椅子上站起来时髋关节有中等程度的疼痛",
  "had slight pain in the hip when standing up from a chair": "从椅子上站起来时髋关节有一点痛",
  "had no pain in the hip when standing up from a chair": "从椅子上站起来时髋关节不痛",
  "limped all the time because of the knee": "走路一直因为膝关节而一瘸一拐",
  "limped most of the time because of the knee": "走路大部分时间因为膝关节而一瘸一拐",
  "often limped because of the knee": "走路经常因为膝关节而一瘸一拐",
  "limped only sometimes or just at first because of the knee": "走路只是有时或刚开始时因为膝关节而一瘸一拐",
  "rarely or never limped because of the knee": "走路很少或从不因为膝关节而一瘸一拐",
  "could not do their usual work because of the pain": "因为疼痛而不能做平常的工作",
  "were held back a great deal in their usual work by the pain": "疼痛对平常的工作妨碍很大",
  "were held back moderately in their usual work by the pain": "疼痛对平常的工作有中等程度的妨碍",
  "were held back a little in their usual work by the pain": "疼痛对平常的工作有一点妨碍",
  "were not held back in their usual work by pain": "疼痛没有妨碍平常的工作",
  "felt all the time that the knee might give way": "一直觉得膝关节可能突然发软",
  "felt most of the time that the knee might give way": "大部分时间觉得膝关节可能突然发软",
  "often felt that the knee might give way": "经常觉得膝关节可能突然发软",
  "felt sometimes or just at first that the knee might give way": "有时或只在刚开始时觉得膝关节可能突然发软",
  "rarely or never felt that the knee might give way": "很少或从不觉得膝关节可能突然发软",

  // Why somebody's own answers are not all in it.
  "Too few people started out like you to say something fair, so this is everyone. {1}": "手术前情况和您相似的人太少，得不出可靠的数字，所以这是所有人的数字。{1}",
  "Too few women said the same as you, so this figure counts women and men together.": "和您回答相同的女性太少，所以这个数字把女性和男性合在一起算。",
  "Too few men said the same as you, so this figure counts women and men together.": "和您回答相同的男性太少，所以这个数字把女性和男性合在一起算。",
  "Too few people {1}, so we left that answer out.": "{1}的人太少，所以我们没有考虑这一项。", // not read yet
  "Too few people {1}, so we left out that answer and what you said about {2}.": "{1}的人太少，所以我们没有考虑这一项，也没有考虑您说的{2}。", // not read yet
  "The number is for women and men together.": "这个数字是把女性和男性合在一起算的。", // not read yet
  "said the same about today as you": "关于现在的情况，回答和您相同",
  "today": "现在的情况",
  "said the same about having a disability as you": "关于有没有残疾，回答和您相同",
  "having a disability": "有没有残疾",
  "said the same about feeling anxious or low as you": "关于是否焦虑或情绪低落，回答和您相同",
  "feeling anxious or low": "是否焦虑或情绪低落",
  "said the same about other health conditions as you": "关于其他疾病，回答和您相同",
  "other health conditions": "其他疾病",
  "said the same as you about how long it has been a problem": "关于问题持续了多久，回答和您相同",
  "how long it has been a problem": "问题持续了多久",

  // --- All the answers people gave, and how it was before the operation ----------------------------

  "How much pain?": "有多痛？",
  "How often?": "有多频繁？",
  "How long?": "能走多久？",
  "How painful?": "有多痛？",
  "How much?": "妨碍有多大？",
  "How much better?": "好了多少？",
  "How good?": "结果怎么样？",
  "How easily?": "做起来难不难？",
  "How many?": "有多少人？",
  "Of 100 people": "每100人中",
  "That counts everyone who answered {1}.": "这个数字包括所有回答{1}的人。",
  "For {1} of 100 it was the same as before the operation.": "每100人中有{1}人和手术前一样。",
  "For {1} of 100 it was the same as before the operation, and {2}.": "每100人中有{1}人和手术前一样，{2}。",
  "For {1} it was the same.": "{1}人和手术前一样。",
  "For {1} it was the same, and {2}.": "{1}人和手术前一样，{2}。",
  "{1} of 100 found it easier than before the operation.": "每100人中有{1}人觉得比手术前容易了。",
  "{1} found it harder": "{1}人觉得更难了",
  "{1} of 100 had less pain than before the operation.": "每100人中有{1}人的疼痛比手术前轻了。",
  "{1} had more pain": "{1}人痛得更厉害了",
  "{1} of 100 had pain in bed on fewer nights than before the operation.": "每100人中有{1}人在床上疼痛的夜晚比手术前少了。",
  "{1} had pain on more nights": "{1}人疼痛的夜晚变多了",
  "{1} of 100 had sudden pain on fewer days than before the operation.": "每100人中有{1}人突然剧痛的日子比手术前少了。",
  "{1} had sudden pain on more days": "{1}人突然剧痛的日子变多了",
  "{1} of 100 could walk for longer than before the operation.": "每100人中有{1}人能走的时间比手术前长了。",
  "{1} could not walk for as long": "{1}人走不了以前那么久了",
  "{1} of 100 found it less painful than before the operation.": "每100人中有{1}人觉得没有手术前那么痛了。",
  "{1} found it more painful": "{1}人觉得更痛了",
  "{1} of 100 limped less often than before the operation.": "每100人中有{1}人走路一瘸一拐的情况比手术前少了。",
  "{1} limped more often": "{1}人一瘸一拐的情况变多了",
  "{1} of 100 had less pain in the way than before the operation.": "每100人中有{1}人受疼痛的妨碍比手术前小了。",
  "{1} had more pain in the way": "{1}人受疼痛的妨碍变大了",
  "{1} of 100 felt it less often than before the operation.": "每100人中有{1}人这种感觉比手术前少了。",
  "{1} felt it more often": "{1}人这种感觉变多了",

  "And the pain?": "那疼痛呢？",
  "Pain?": "疼痛呢？",
  "Of everyone, {1} had less than before.": "所有人里，{1}痛得比手术前轻。", // not read yet
  "{1} people like you had less than before.": "像您这样的人里，{1}痛得比手术前轻。", // not read yet
  "had less pain than before the operation": "的疼痛比手术前轻了",
  "Then these are people who started out like you.": "这样，这里统计的就是手术前情况和您相似的人。",
  "Counted from {1} people who said before and after how bad the pain was.": "统计了{1}人，他们在手术前和手术后都说过痛得有多厉害。",
  "Everyone: {1}": "所有人：{1}",
  "Back to {1}": "回到{1}",

  // --- How sure the number is ---------------------------------------------------------------------

  "Counted in another year, the figure would most likely be between {1} and {2}.": "如果统计的是另一年的手术，这个数字很可能在{1}到{2}之间。", // not read yet
  "We checked ranges like this against a later year, and they held for 96 of 100 people. They can't say anything about people who did not answer.": "我们用后来的一年检验过这样的范围，每100人中有96人符合。对没有回答的人，它说明不了什么。", // not read yet
  "This has gone down a little each year. Of everyone it was {1} of 100, then {2}, then {3}. So here the range held for only {4} of 100 people.": "这个数字每年都下降一点。所有人里，每100人中有{1}人，后来是{2}人，再后来是{3}人。所以在这里，符合这个范围的人比较少：每100人中有{4}人。", // not read yet
  "In studies, a range like this is called a “confidence interval”.": "在研究论文里，这样的范围叫“置信区间”。", // not read yet
  "{1} explains words like that.": "{1}能解释这类词。", // not read yet
  "What does “confidence interval” mean in medical research?": "在医学研究里，“置信区间”是什么意思？", // not read yet
  "Ask {1}": "问{1}", // not read yet
  "It is what happened to other people, not a forecast for you.": "这是其他人的情况，不是对您的预测。",
  "About one in four who had the operation are counted. The others did not answer both times, or could not be matched to their hospital record. Nobody knows how they did.": "做过手术的人中，大约每四个有一个被统计在内。其他人没有两次都回答，或者他们的回答对不上医院的记录。没有人知道他们恢复得怎么样。", // not read yet
  "People who needed help with the form did worse than others who started out alike. If the missing people did worse by as much, the number for everyone would be {1} of 100, not {2}.": "填表时需要别人帮忙的人，恢复得比手术前情况相似的人差一些。如果没有统计到的人也差这么多，那么所有人的数字就是每100人中有{1}人，而不是{2}人。", // not read yet
  "It is about six months after the operation. The records say nothing about later.": "这是手术约六个月后的情况。之后怎样，记录里没有。", // not read yet
  "More about the limits": "这些数字还有哪些局限",
  "Many who reached one of your goals reached the others, too. These figures don't say how many.": "达到您其中一个目标的人，很多也达到了别的目标。这些数字没有说有多少人。", // not read yet
  "In a study of 2009/10, younger people, people from poorer areas and people who are not white answered less often.": "一项2009/10年度的研究发现，较年轻的人、来自较贫困地区的人和非白人回答得较少。", // not read yet
  "Everybody here had the operation. So this can't say what happens if you wait.": "这里的人都做了手术，所以看不出如果再等一等会怎么样。",
  "We count operations, so someone with two new knees can be in here twice.": "我们统计的是手术，所以两个膝关节都换过的人，在这里可能出现两次。",
  "We count operations, so someone with two new hips can be in here twice.": "我们统计的是手术，所以两个髋关节都换过的人，在这里可能出现两次。",
  "It was the first time that joint was replaced.": "他们都是第一次换那个关节。",
  "The records don't say whether a knee was full or partial.": "记录里没有说明，膝关节是全部换了，还是只换了一部分。",
  "They were asked about kneeling down and getting up again. Nobody asked on what ground or for how long, so it isn't a question about gardening.": "当时问的是能不能跪下再站起来。没有问在什么样的地面上、跪多久，所以这个问题问的不是种花种菜。",
  "The same question for wider groups": "同一个问题，换成范围更大的人群",
  "{1}: everyone who answered": "{1}：所有回答过的人",
  "Don't take our word for it. {1}.": "不必只听我们说。{1}。",

  // --- What went well, what went wrong ------------------------------------------------------------

  "What went well, what went wrong": "哪些顺利，哪些不顺利",
  "This is everyone who had {1}, not only people like you.": "这是所有做过{1}手术的人，不只是像您这样的人。",
  "{1} of 100 said their knee was much better than before.": "每100人中有{1}人说自己的膝关节比以前好多了。",
  "{1} of 100 said their hip was much better than before.": "每100人中有{1}人说自己的髋关节比以前好多了。",
  "{1} more said a little better. {2} said the same or worse.": "另有{1}人说好了一点。{2}人说一样或更差。",
  "What went wrong for some": "有些人遇到的问题",
  "Of 100 people. One person can be in more than one line.": "每100人中的人数。同一个人可能不止出现在一行里。",
  "People said this themselves, about six months after the operation. Those who died or did not answer are not in it.": "这些是人们在手术约六个月后自己说的。去世的人和没有回答的人不在里面。",
  "Ask your surgeon for your own risk.": "请问问外科医生，您自己的风险有多大。",
  "Ask the surgeon for your {1}'s own risk.": "请问问外科医生，您{1}自己的风险有多大。",
  "Go back": "返回",

  // --- The visitor's hospital ---------------------------------------------------------------------

  "Your hospital": "您的医院",
  "See how it went at your hospital. Most have a page here.": "看看您的医院情况怎么样。大多数医院在这里都有一个网页。", // not read yet
  "Type its name or town": "用英文输入医院名称或城镇",
  "Hospitals": "医院",
  "Is it this one?": "是这一家吗？",
  "Is it one of these?": "是其中一家吗？",
  "Did you mean one of these?": "您是指其中一家吗？",
  "1 hospital fits.": "有1家医院符合。",
  "{1} hospitals fit.": "有{1}家医院符合。",
  "{1} hospitals fit. Type a little more, or choose one of these.": "有{1}家医院符合。请再多输入几个字母，或从下面选一家。",
  "No hospital here has that name. Try the town, or part of the name.": "这里没有叫这个名字的医院。请试试城镇的名字，或名称的一部分。",
  "The list of hospitals can't be loaded right now. Check your connection and type again.": "现在无法加载医院列表。请检查网络连接，然后重新输入。",
  "You wrote {1}.": "您写的是{1}。",
  "She wrote {1}.": "她写的是{1}。", // not read yet
  "Not this one": "不是这一家",
  "Choose another hospital": "选另一家医院",
  "Which hospital is yours?": "您的医院是哪一家？",
  "Never mind": "不用了",
  "Asking its desk.": "正在问我们为它做的网页。",
  "Open this desk": "打开这个网页（英文）",
  "the {1}": "{1}",
  "About six months after {1}, {2} of 100 people operated on at {3} {4}.": "{1}约六个月后，在{3}做手术的每100人中，有{2}人{4}。",
  "{1} of 100 people operated on at {2}": "在{2}做手术的每100人中，有{1}人", // not read yet
  "Before the operation it was {1} of 100.": "手术前，每100人中有{1}人。",
  "About {1} people answered there.": "那里约有{1}人回答了。",
  "Give or take {1}. This hospital blurs its figures a little, so that nobody can be picked out.": "上下可能相差{1}人。这家医院把数字稍微模糊了一点，这样谁也不会被认出来。", // not read yet
  "About {1} people answered there, not only people like you.": "那里大约有{1}人回答，不只是像您这样的人。", // not read yet
  "of 100 there": "那里每100人中的人数",
  "Under 1": "不到1",
  "Over 99": "超过99",
  "under 1": "不到1",
  "over 99": "超过99",
  "{1} to {2}": "{1}到{2}",
  "would be usual for people who were much the same before the operation": "是手术前情况差不多的人通常的结果", // not read yet
  "is usual across England": "是整个英格兰通常的结果", // not read yet
  "{1} would be usual": "通常是{1}",
  "{1} is usual across England": "整个英格兰通常是{1}",
  "{1} is nothing unusual. Chance alone makes hospitals with this many answers differ by that much.": "{1}并不奇怪。回答人数和这里差不多的医院，单是偶然因素，彼此也会相差这么多。", // not read yet
  "{1} is outside what chance usually does: {2}, and chance alone puts most hospitals with this many answers between {3} and {4}. More of the {5} hospitals lie outside than chance explains.": "{1}超出了偶然因素通常会造成的范围：{2}，而在回答人数和这里差不多的医院里，单看偶然因素，大多数医院的数字会在{3}到{4}之间。这{5}家医院里，超出这个范围的，比单靠偶然因素能解释的要多。", // not read yet
  "These figures can't say why.": "为什么会这样，这些数字说不出来。", // not read yet
  "Chance alone hardly explains the difference: {1}, and chance puts most hospitals with this many answers between {2} and {3}.": "仅靠偶然很难解释这个差别：{1}，而有这么多人回答的医院，因为偶然，大多数会在{2}到{3}之间。",
  "These figures can't say what does.": "真正的原因是什么，这些数字说不出来。",
  "Many of this hospital's forms seem to have been collected in another way than at most hospitals. Where that is so, people report this less often. So the difference may come from the form.": "这家医院的许多问卷，收集方式似乎和大多数医院不同。在这样的医院里，说自己有这种情况的人比较少。所以差别可能来自问卷。",
  "We can't tell right now what would be usual there. Without that, this number says little.": "我们现在说不出那里通常是多少。不知道这一点，这个数字就说明不了什么。",
  "For this hospital we can't say what would be usual. Many forms give the same answer to all twelve questions, and the same sets of answers come back again and again. We do not know why. This is about the records. It says nothing about care.": "对这家医院，我们说不出通常是多少。许多问卷对十二个问题的回答全都一样，而且同样的几组回答一再出现。我们不知道为什么。这说的是记录，不说明那里的治疗怎么样。",
  "The hospital does not run this desk and has not checked it. It is built from records NHS England publishes.": "这个网页不是医院做的，医院也没有检查过。它用的是NHS England公布的记录。",
  "The desk for {1} did not answer in time, so its figure is not shown.": "我们为{1}做的网页没有及时回答，所以不显示它的数字。",
  "The desk for {1} could not be reached, so its figure is not shown.": "我们为{1}做的网页连接不上，所以不显示它的数字。",
  "The desk for {1} sent something else than it published, so its figure is not shown.": "我们为{1}做的网页发来的内容和它公布的不一样，所以不显示它的数字。",
  "The answers to this question from {1} are not used, because something seems to have gone wrong when they were recorded.": "没有采用{1}对这个问题的回答，因为记录时似乎出了差错。",
  "Fewer than {1} people operated on at {2} answered this. That is too few to say something fair. It is why we add up all the hospitals.": "在{2}做过手术的人中，回答这个问题的不到{1}人。人数太少，得不出可靠的数字。所以我们把所有医院的数字加在一起算。", // not read yet

  // --- What the guide offers to ask our other websites ---------------------------------------------

  // Whoever reads this has to know exactly what goes out. {1} is "una prótesis de rodilla", for example.
  "It goes out in English:": "发出去的是英文：",
  "a new hip or knee": "换髋关节或膝关节",
  "new knee": "换膝关节",
  "new hip": "换髋关节",
  "new hip or knee": "换髋关节或膝关节",
  "What should somebody who {1} and {2} know before {3}?": "{1}、{2}的人，{3}之前应该知道什么？",
  "lives alone": "一个人住",
  "has stairs at home": "家里有楼梯",
  "can't take some painkillers": "不能吃某些止痛药",
  "has a helper at home": "家里有人帮忙",
  "has to drive": "需要开车",
  "has a job": "有工作",
  "What should somebody who lives alone get ready before {1}?": "一个人住的人，{1}之前应该准备好什么？",
  "What free help can a carer get before their own {1}?": "照顾别人的人，自己{1}之前能得到哪些免费帮助？",
  "How do people manage stairs in the first days after {1}?": "{1}后的头几天，人们怎么上下楼梯？",
  "What should somebody who can't take some painkillers do before {1}?": "不能吃某些止痛药的人，{1}之前该怎么办？",
  "What can a helper at home do after {1}?": "{1}后，在家帮忙的人能做些什么？",
  "When can people drive again after {1}?": "{1}后，什么时候可以重新开车？",
  "When can people go back to work after {1}?": "{1}后，什么时候可以回去工作？",
  "Can people choose another hospital when the wait for {1} is long?": "{1}要等很久时，可以选另一家医院吗？",
  "What should people get ready at home before {1}?": "{1}之前，家里应该准备好什么？",
  "What helps people kneel after {1}?": "{1}后，什么有助于跪下？",
  "When can people try kneeling on {1}?": "{1}后，什么时候可以试着跪下？",
  "What helps people with pain after {1}?": "{1}后，什么有助于减轻疼痛？",
  "What should people know about pain relief after {1}?": "{1}后，关于止痛应该知道什么？",
  "What helps people with sudden sharp pains after {1}?": "{1}后，什么有助于缓解突然的剧痛？",
  "Which movements should people avoid after {1}?": "{1}后，应该避免哪些动作？", // not read yet
  "What helps people sleep at night after {1}?": "{1}后，什么有助于晚上睡好？",
  "How do people sleep best in the first weeks after {1}?": "{1}后的头几周，怎样睡最好？",
  "How do people wash and dress in the first weeks after {1}?": "{1}后的头几周，人们怎么洗澡和穿衣？",
  "What helps people wash and dress after {1}?": "{1}后，什么有助于洗澡和穿衣？",
  "How do people get into a car after {1}?": "{1}后，怎么坐进汽车？",
  "What helps people get in and out of a car or onto a bus after {1}?": "{1}后，什么有助于上下汽车或坐上公交车？",
  "What helps people walk further after {1}?": "{1}后，什么有助于走得更远？",
  "How far should people walk in the first weeks after {1}?": "{1}后的头几周，应该走多远？",
  "What helps people stand up from a chair after {1}?": "{1}后，什么有助于从椅子上站起来？",
  "How do people get up from a chair in the first weeks after {1}?": "{1}后的头几周，人们怎么从椅子上站起来？", // not read yet
  "What helps people walk without a limp after {1}?": "{1}后，什么有助于走路不跛？",
  "When can people walk without a stick after {1}?": "{1}后，什么时候可以不用拐杖走路？",
  "What helps people get back to their usual work after {1}?": "{1}后，什么有助于重新做平常的工作？",
  "When can people do housework again after {1}?": "{1}后，什么时候可以重新做家务？",
  "What helps people keep their balance after {1}?": "{1}后，什么有助于保持平衡？",
  "How do people walk safely in the first weeks after {1}?": "{1}后的头几周，怎样走路才安全？", // not read yet
  "When can people carry shopping again after {1}?": "{1}后，什么时候可以重新自己提买的东西？",
  "What helps people do their own shopping after {1}?": "{1}后，什么有助于自己去买东西？",
  "What helps people with stairs after {1}?": "{1}后，什么有助于上下楼梯？",
  "How do people put on socks and shoes after {1}?": "{1}后，人们怎么穿袜子和鞋？",
  "What helps people put on socks and tights after {1}?": "{1}后，什么有助于穿短袜和长袜？",
  "How many years does {1} last?": "{1}能用多少年？",
  "How long does it take to get over {1}?": "{1}后，要多久才能恢复？",
  "How do people get on without {1}?": "不{1}的话，人们过得怎么样？", // not read yet
  "What helps people be pleased with {1}?": "{1}后，怎样才能对结果更满意？", // not read yet
  "What should people do when {1} is slow to get better?": "{1}后，恢复得慢该怎么办？", // not read yet
  "What protects people from another operation on {1}?": "{1}后，什么有助于避免再做一次手术？", // not read yet
  "What helps people stay out of hospital after {1}?": "{1}后，怎样才能不用再住院？", // not read yet
  "How do people look after the wound after {1}?": "{1}后，怎么护理伤口？",
  "What helps with trouble passing water after {1}?": "{1}后，小便困难时什么有帮助？",
  "What should people know about bleeding after {1}?": "{1}后，关于出血应该知道什么？",
  "What helps with swelling after {1}?": "{1}后，怎么消肿？", // not read yet
  "How long do people have bruising after {1}?": "{1}后，瘀青要多久才消？", // not read yet
  "How long does the skin stay numb after {1}?": "{1}后，皮肤会麻木多久？", // not read yet
  "Is clicking usual after {1}?": "{1}后，有咔嗒声正常吗？", // not read yet

  // --- What might help, and the first weeks at home ------------------------------------------------

  "The evidence desk is our own website about the research: what has been tested, and who took part.": "我们的医学研究网页能告诉您：研究过哪些办法，参加研究的是哪些人。", // not read yet
  "Ask the evidence desk": "去问我们的医学研究网页", // not read yet
  "Ask the recovery desk": "去问我们的康复网页", // not read yet
  "Our other websites can't be reached right now.": "现在连接不上我们的其他网站。", // not read yet
  "This card is in English.": "这张卡片是英文的。", // not read yet
  "Translated by an AI. No person has checked it.": "由人工智能（AI）翻译，还没有人检查过。", // not read yet
  "Read it in English": "看英文原文", // not read yet
  "This is the original, in English.": "这是英文原文。", // not read yet
  "Read the translation": "看中文翻译", // not read yet
  "Ask the guide, and it tells you what it says.": "可以问助手，它会告诉您里面说了什么。",
  "Tried on:": "在哪些人身上试过：",
  "For:": "适用于：", // not read yet
  "Advice from:": "建议来自：", // not read yet
  "{1} more": "另外{1}家", // not read yet
  "Keep in mind:": "请注意：",
  "{1}, {2} people": "{1}，{2}人",
  "Ask: {1}": "可以问：{1}",
  "Read more": "了解更多",
  "We have not looked for research on this. You can ask about it at your appointment.": "我们没有找过这方面的研究。看医生时可以问一问。",
  "The evidence desk has found no good research on this yet. That is worth asking about too.": "我们的医学研究网页还没有找到这方面的好研究。这一点也值得问一问。",
  "The evidence desk can't be reached right now.": "现在连接不上我们的医学研究网页。",
  "The first weeks at home": "回家后的头几周",
  "The recovery desk is our own website. It knows what the NHS and some of its hospitals advise. Your hospital's own instructions come first.": "我们的康复网页讲的是手术后头几周，内容来自NHS和它的一些医院的建议。请以您自己医院的说明为准。", // not read yet
  "before": "手术前",
  "first days": "头几天",
  "weeks 1 to 2": "第1到2周",
  "weeks 2 to 6": "第2到6周",
  "weeks 6 to 12": "第6到12周",
  "later": "以后",
  "The recovery desk can't be reached right now.": "现在连接不上我们的康复网页。",
  "1 card from {1}": "来自{1}的1张卡片",
  "{1} cards from {2}": "来自{2}的{1}张卡片",
  // What can be sown once the knee may kneel again. The two sentences of the question go to the guide as they stand here.
  "And then": "之后",
  "What could you sow then?": "那时您可以播种什么？",
  "My operation is in {1}.": "我的手术在{1}。",
  "What could I sow once I may kneel again?": "等我可以重新跪下时，能播种什么？",
  "What could my {1} sow once kneeling is allowed again?": "等我{1}可以重新跪下时，能播种什么？",
  "Month of the operation": "手术的月份",
  "{1} has nothing on its list for {2}. The list is about what goes in around the last spring frost.": "{1}的清单里没有{2}可以播种的植物。那份清单讲的是春季最后一次霜冻前后播种什么。", // not read yet
  "It belongs to another team in this challenge. We don't run it and haven't checked it.": "它是参加这次比赛的另一个团队的网站，不由我们管理，我们也没有检查过。", // not read yet
  "Asking Sow Clock.": "正在问Sow Clock。", // not read yet
  "{1} didn't answer just now. Its page may open all the same.": "{1}刚才没有回答。它的网页也许仍然能打开。", // not read yet
  "Ask once more": "再问一次", // not read yet
  "Ask Sow Clock": "问Sow Clock", // not read yet
  "{1} has a list of what can be sown when.": "{1}有一份清单，列出什么时候可以播种什么。", // not read yet
  "We only ask for its list, and send nothing about you.": "我们只向它要清单，不会发送任何关于您的信息。", // not read yet
  "To sow in {1}, before the last frost": "最后一次霜冻之前，{1}可以播种的", // not read yet
  "To sow in {1}, after the last frost": "最后一次霜冻之后，{1}可以播种的", // not read yet
  "This is from the list of {1}, another team's website, with the days until the first harvest. The quickest comes first.": "这些来自{1}的清单，那是另一个团队的网站。天数算到第一次收获为止，长得最快的排在最前面。", // not read yet
  "{1} days": "{1}天", // not read yet
  "{1} to {2} days": "{1}到{2}天", // not read yet
  "ready in {1}": "{1}收获", // not read yet
  "ready in {1} or {2}": "{1}或{2}收获", // not read yet
  "ready between {1} and {2}": "{1}到{2}之间收获", // not read yet
  "The months of the harvest are our own sum, for seeds sown in the middle of {1}.": "收获的月份是我们自己算的，按{1}中旬播种计算。", // not read yet
  "We don't run Sow Clock and haven't checked its list.": "Sow Clock不由我们管理，它的清单我们也没有检查过。", // not read yet
  "Courgettes are called “Zucchini” there.": "西葫芦在那里叫“Zucchini”。", // not read yet
  "What came back": "收到的回答",
  "Two other websites have answered.": "另外两个网站已经回答。", // not read yet
  "{1} other websites have answered.": "另外{1}个网站已经回答。", // not read yet
  "Card {1} of {2}": "第{1}张卡片，共{2}张", // not read yet
  "Next card": "下一张卡片", // not read yet
  // What the recovery desk asks back. A tap sends the one sentence that stands there.
  "Will somebody be with you at home in the first days?": "头几天，家里会有人陪您吗？", // not read yet
  "Do you have stairs at home?": "您家里有楼梯吗？", // not read yet
  "Do you have a job to go back to?": "您以后还要回去上班吗？", // not read yet
  "Do you drive a car yourself?": "您自己开车吗？", // not read yet
  "The recovery desk asks: {1}": "我们的康复网页问：{1}", // not read yet
  "If you say yes, we send only this: {1}": "您点“是”，我们只发这句话：{1}", // not read yet
  "If you say no, we send only this: {1}": "您点“否”，我们只发这句话：{1}", // not read yet
  "If you say no, nothing is sent.": "您点“否”，就什么也不发。", // not read yet
  "Somebody will be there at home in the first days.": "头几天家里会有人。", // not read yet
  "Nobody will be there at home in the first days.": "头几天家里没有别人。", // not read yet
  "There are stairs at home.": "家里有楼梯。", // not read yet
  "There is a job to go back to.": "以后还要回去上班。", // not read yet
  "There is a car to drive again.": "以后还要开车。", // not read yet
  "Then take this card, too.": "那请把这张卡片也带上。", // not read yet
  "Then you don't need the card on stairs.": "那您不需要关于楼梯的卡片。", // not read yet
  "Then you don't need the card on going back to work.": "那您不需要关于重新上班的卡片。", // not read yet
  "Then you don't need the card on driving.": "那您不需要关于开车的卡片。", // not read yet
  "The recovery desk wanted to know whether somebody will be at home in the first days.": "我们的康复网页想知道，头几天家里会不会有人。", // not read yet
  "The recovery desk wanted to know whether there are stairs at home.": "我们的康复网页想知道，家里有没有楼梯。", // not read yet
  "The recovery desk wanted to know whether there is a job to go back to.": "我们的康复网页想知道，以后还要不要回去上班。", // not read yet
  "The recovery desk wanted to know whether there is a car to drive again.": "我们的康复网页想知道，以后还要不要开车。", // not read yet
  "Your guide passed it on.": "您的助手把这个问题转给了您。", // not read yet
  "This page passed it on.": "本页把这个问题转给了您。", // not read yet
  "Your guide kept it back: you had written “{1}”.": "您的助手没有转给您，因为您写过“{1}”。", // not read yet
  "This page kept it back: you had written “{1}”.": "本页没有转给您，因为您写过“{1}”。", // not read yet
  "This page kept it back: one question is enough.": "本页没有转给您，因为问一个问题就够了。", // not read yet
  "This page kept it back: there was no good place for it.": "本页没有转给您，因为当时没有合适的地方。", // not read yet
  "This page kept it back: you had stopped.": "本页没有转给您，因为您已经按了停止。", // not read yet
  "From the desk for your hospital": "来自我们为您医院做的网页",
  "Our guide asked: {1}": "我们的助手问的是：{1}", // not read yet
  "We sent these words and nothing else.": "我们只发了这些文字，别的都没发。", // not read yet
  "The agent of another team": "另一个团队的AI助手", // not read yet
  "The website of another team": "另一个团队的网站", // not read yet
  "We sent only this:": "我们只发了这些：", // not read yet
  "Its agent answered in {1} seconds.": "它的AI助手用{1}秒作出了回答。", // not read yet
  "It answered in {1} seconds.": "它用{1}秒作出了回答。", // not read yet
  "CiteGuard, another team's website": "另一个团队的网站CiteGuard", // not read yet
  "We sent only its number.": "我们只发了它的编号。", // not read yet
  "We sent only their numbers.": "我们只发了它们的编号。", // not read yet
  "We sent only the numbers of the studies.": "我们只发了这些研究的编号。", // not read yet
  "Three other websites have answered.": "另外三个网站已经回答。", // not read yet
  "{1} has answered.": "{1}已经回答。", // not read yet
  "CiteGuard can't be reached right now.": "现在连接不上CiteGuard。", // not read yet
  "That says nothing about the studies.": "这不说明这些研究有没有被撤回。", // not read yet
  "The study has not been withdrawn.": "这项研究没有被撤回。", // not read yet
  "Neither of the {1} studies has been withdrawn.": "这{1}项研究都没有被撤回。", // not read yet
  "None of the {1} studies has been withdrawn.": "这{1}项研究都没有被撤回。", // not read yet
  "{1} of the {2} studies was looked up, and it has not been withdrawn.": "{2}项研究中，查了{1}项，这一项没有被撤回。", // not read yet
  "{1} of the {2} studies were looked up, and none of them has been withdrawn.": "{2}项研究中，查了{1}项，查过的都没有被撤回。", // not read yet
  "One study has been withdrawn. Its card says so.": "一项研究已被撤回，它的卡片上写明了。", // not read yet
  "{1} studies have been withdrawn. Their cards say so.": "{1}项研究已被撤回，它们的卡片上写明了。", // not read yet

  // --- After the operation: the signs that can't wait. Every word counts here -----------------------

  "After the operation: when to call 999 or 111": "手术后：什么时候拨打999或111",
  "After a new knee: signs that need a call at once": "换膝关节后：需要马上打电话的信号",
  "After a new hip: signs that need a call at once": "换髋关节后：需要马上打电话的信号",
  "Call {1} or go to A&E if": "如果出现下面的情况，请拨打{1}或去急诊（A&E）",
  "it gets hard to breathe, or you are breathing very fast": "呼吸变得困难，或呼吸非常快",
  "your leg hurts or swells and you feel short of breath": "腿痛或腿肿，并且觉得气短",
  "your hip or leg hurts or swells and you feel short of breath": "髋部或腿疼痛或肿胀，并且觉得气短",
  "your chest or upper back hurts": "胸口或上背部疼痛",
  "your heart is beating very fast, or you have passed out": "心跳非常快，或晕倒过",
  "you have a very high or very low temperature, or can't stop shivering": "体温非常高或非常低，或止不住地发抖",
  "your new hip suddenly hurts very badly, with or without a fall": "新换的髋关节突然剧烈疼痛（不管有没有摔倒）",
  "your leg suddenly looks shorter, or turned in or out": "腿突然看起来变短了，或向内、向外歪了",
  "you can't move the hip, can't walk any more, or can't put weight on the leg, even without a fall": "髋关节动不了，或不能走路了，或那条腿撑不住身体，即使没有摔倒过",
  "you have very bad hip pain after a fall or an injury": "摔倒或受伤后，髋关节剧烈疼痛",
  "your hip or leg tingles or has lost feeling after a fall or an injury": "摔倒或受伤后，髋部或腿发麻，或失去知觉",
  "your leg looks bent or twisted after a fall or an injury": "摔倒或受伤后，腿看起来弯了或扭歪了",
  "you are confused or not making sense, or your speech is slurred": "神志不清、说胡话，或口齿不清",
  "your skin turns blue, pale or blotchy (on black or brown skin, look at the palms or soles)": "皮肤发青发紫、苍白或出现斑块（肤色较深的人，请看手掌或脚底）",
  "you have a rash that does not fade when you press it": "身上有皮疹，按压时不褪色",
  "you feel unwell and think that something is seriously wrong": "感觉很不舒服，并觉得出了严重的问题",
  "It could be a blood clot in the lungs, a broken bone, or an infection that has spread. Older people can have such an infection without a fever. Don't drive yourself. Ask someone to take you, or ask 999 for an ambulance. Take your medicines with you.": "这可能是肺部有血栓、骨折，或感染已经扩散。年纪大的人有这种感染时，可能并不发烧。不要自己开车。请别人送您去，或打999叫救护车。带上您的药。",
  "It could be a blood clot in the lungs or an infection that has spread. Older people can have such an infection without a fever. It could also be a broken bone, or a new hip that has slipped out of place. Don't drive yourself. Ask someone to take you, or ask 999 for an ambulance. If you can't stand on the leg, call 999. Take your medicines with you.": "这可能是肺部有血栓，或感染已经扩散。年纪大的人有这种感染时，可能并不发烧。也可能是骨折，或新换的髋关节脱位了。不要自己开车。请别人送您去，或打999叫救护车。如果那条腿撑不住身体，请拨打999。带上您的药。",
  "Call {1} if": "如果出现下面的情况，请拨打{1}",
  "you have fallen and can't get up": "您摔倒了，起不来",
  "you have fallen and may have hurt your head, neck, back or hip": "您摔倒了，可能伤到了头、颈、背或髋部",
  "Nobody should try to lift you. Keep warm until help comes.": "不要让别人试着把您抬起来或扶起来。请注意保暖，等待救援。",
  "Ask for an urgent GP appointment or call {1} if": "如果出现下面的情况，请向家庭医生（GP）要求紧急看诊，或拨打{1}",
  "your leg throbs or cramps": "腿一跳一跳地痛，或抽筋",
  "your hip or leg throbs or cramps": "髋部或腿一跳一跳地痛，或抽筋",
  "one leg, often the calf, swells more than before, feels hot, or turns red, blue or darker (harder to see on black or brown skin)": "一条腿（常常是小腿肚）比之前更肿、摸起来发热，或变红、变青、颜色变深（肤色较深时不容易看出来）",
  "you have a high temperature, or feel hot, cold or shivery, but are not very ill": "发烧，或觉得发热、发冷或打寒战，但没有感到病得很重",
  "the wound leaks or has pus coming out": "伤口渗液或流脓",
  "redness, soreness, swelling or pain in the knee gets worse or does not get better": "膝关节发红、酸痛、肿胀或疼痛，越来越重或没有好转",
  "redness, soreness, swelling or pain in the hip or leg gets worse or does not get better": "髋部或腿发红、酸痛、肿胀或疼痛，越来越重或没有好转",
  "your hip is swollen and hot, or the skin around it changes colour": "髋部又肿又热，或周围的皮肤变了颜色",
  "you are coughing up blood": "咳血",
  "It could be an infection or a blood clot. You can also use 111 online.": "这可能是感染或血栓。您也可以使用网上的111服务。",
  "the knee locks, gives way or clicks painfully": "膝关节卡住、突然发软，或一动就响并且疼痛",
  "you can't move the knee, or can't put any weight on it": "膝关节动不了，或完全撑不住身体",
  "the knee is very painful, badly swollen or has changed shape": "膝关节非常痛、肿得厉害或变了形",
  "you have had a fall and are hurt or feel unwell": "您摔倒后受了伤，或感觉不舒服",
  "you have knocked your head without falling, and you take blood thinners": "您没有摔倒，但撞到了头，并且正在用抗凝血药（防血栓的药）",
  "you are not sure whether to call 999": "您不确定该不该拨打999",
  "They can tell you where to get help.": "他们会告诉您可以去哪里求助。",
  "They can tell you where to get help. Call 111 too if you are not sure whether to call 999.": "他们会告诉您可以去哪里求助。如果您不确定该不该拨打999，也请拨打111。",
  "Not sure?": "不确定？",
  "This list can't cover everything. If you are worried and not sure whether to call 999, call 111. Your hospital may have given you its own number too.": "这份清单不可能包括所有情况。如果您担心，又不确定该不该拨打999，请拨打111。您的医院可能也给过您一个可以拨打的电话号码。",

  // --- A sign that needs help now -----------------------------------------------------------------

  "Call {1}": "拨打{1}",
  "Call {1} now": "请马上拨打{1}",
  "Please talk to someone now": "请现在就找人谈谈",
  "NHS 111, mental health option": "NHS 111，心理健康（mental health）选项",
  "If something bad could happen now": "如果现在可能会出事", // not read yet
  "Go on with this page": "继续使用本页",
  "It is not happening now. Go on": "现在没有这种情况，继续",

  // --- The sheet for the appointment --------------------------------------------------------------

  "The same page in English comes with it, for the surgeon.": "后面还附有同一页的英文版，给外科医生看。",
  "The same in English, for the surgeon": "同样内容的英文版，给外科医生看",
  "For my appointment": "我看医生用的问题单",
  "About a new knee": "关于换膝关节",
  "About a new hip": "关于换髋关节",
  "About a new joint": "关于换关节",
  "What matters to me": "我在意的事",
  "What matters to me, and how it went for others after about six months": "我在意的事，以及别人大约六个月后怎么样",
  "Of everyone, it was {1}.": "如果算上所有人，是{1}。",
  "Nobody has counted this, so I am asking you.": "没有人统计过这个，所以我想问您。",
  "“{1}”": "“{1}”",
  "Everyone with a new knee": "所有换过膝关节的人",
  "Everyone with a new hip": "所有换过髋关节的人",
  "What went wrong for some, of 100:": "有些人遇到的问题（每100人中的人数）：",
  "What I want to ask": "我想问的问题",
  "All of these": "以上几件事",
  "Also": "还有",
  "What can go wrong": "可能会出什么问题",
  "What is my own risk of these?": "这些问题，我自己的风险有多大？",
  "The first weeks": "头几周",
  "This hospital": "这家医院",
  "These are other people's results, not a forecast for me.": "这些是别人的结果，不是对我的预测。",
  "In the drawings, black is the first number, striped the next, and empty the rest.": "图里黑色的小人是第一个数字，带条纹的是下一个，空心的是其余的人。", // not read yet
  "In the drawings, black is the first number, and empty the rest.": "图里黑色的小人是第一个数字，空心的是其余的人。", // not read yet
  "Counted from answers NHS England publishes about first operations {1}. Only people who answered both times are in it.": "根据NHS England公布的回答统计，都是首次手术，时间为{1}。只包括两次都回答的人。",
  "Questions and advice from: {1}.": "问题和建议来自：{1}。",
  "Made with A Hundred Like You, {1}.": "用A Hundred Like You制作，{1}。",

  "Take this with you.": "请带上这张问题单。",
  "It is only on this screen, and this page sends it nowhere. If others use this phone or computer, tap “Start again” when you are done.": "它只在这个屏幕上，本页不会把它发到任何地方。如果别人也用这部手机或电脑，用完后请点“重新开始”。",
  "Print": "打印",
  "Send or save it": "发送或保存",
  "Copy the words": "复制文字",
  "The words are copied. Paste them where you want them.": "文字已复制。请粘贴到您需要的地方。",
  "This browser does not let us copy the words. You can print the page.": "这个浏览器不允许我们复制文字。您可以打印本页。",
  "Change something": "修改内容",
  "Leave this out": "去掉这个",
  "Left out.": "已去掉。", // not read yet
  "{1} more you could ask": "还可以问{1}个问题",
  "Put it on": "加到问题单上",
  "This may need a second page. Leave something out to get it back on one.": "这样可能需要第二页。去掉一些内容，就能回到一页。",
  "The numbers are here now.": "数字出来了。",
  "One moment. The hospitals are still being added up.": "请稍等。正在把各家医院的数字加在一起。", // not read yet
  "Some numbers are missing, because some of our websites can't be reached right now.": "我们有些网站现在连不上，所以缺少一些数字。", // not read yet
  "{1} may know more questions worth asking.": "{1}也许还知道可以问什么。", // not read yet
  "It's one of our own websites. The questions it sends will be added here.": "这也是我们自己的网站。它发来的问题会加到这张单子上。", // not read yet
  "Our two other websites may know more questions worth asking.": "我们的另外两个网站也许还知道可以问什么。", // not read yet
  "The questions they send will be added here.": "它们发来的问题会加到这张单子上。", // not read yet

  // Whether the studies behind the questions have been withdrawn: another team's website can look that up.
  "Has the study behind your questions been withdrawn?": "您的问题依据的那项研究被撤回了吗？", // not read yet
  "Has one of the {1} studies behind your questions been withdrawn?": "您的问题依据的{1}项研究中，有被撤回的吗？", // not read yet
  "CiteGuard, another team's website, can look it up. We send it only the number of the study.": "另一个团队的网站CiteGuard可以查。发给它的只有这项研究的编号。", // not read yet
  "CiteGuard, another team's website, can look it up. We send it only the numbers of the studies.": "另一个团队的网站CiteGuard可以查。发给它的只有这些研究的编号。", // not read yet
  "Ask CiteGuard": "问CiteGuard", // not read yet
  "CiteGuard is looking.": "CiteGuard正在查。", // not read yet
  "CiteGuard has looked up {1} of {2}.": "{2}项中，CiteGuard已经查了{1}项。", // not read yet
  "The study behind these questions has not been withdrawn.": "这些问题依据的那项研究没有被撤回。", // not read yet
  "The study behind your questions has not been withdrawn.": "您的问题依据的那项研究没有被撤回。", // not read yet
  "Neither of the {1} studies behind these questions has been withdrawn.": "这些问题依据的{1}项研究都没有被撤回。", // not read yet
  "Neither of the {1} studies behind your questions has been withdrawn.": "您的问题依据的{1}项研究都没有被撤回。", // not read yet
  "None of the {1} studies behind these questions has been withdrawn.": "这些问题依据的{1}项研究都没有被撤回。", // not read yet
  "None of the {1} studies behind your questions has been withdrawn.": "您的问题依据的{1}项研究都没有被撤回。", // not read yet
  "{1} of the {2} studies behind these questions was looked up, and it has not been withdrawn.": "这些问题依据的{2}项研究中，查了{1}项，这一项没有被撤回。", // not read yet
  "{1} of the {2} studies behind your questions was looked up, and it has not been withdrawn.": "您的问题依据的{2}项研究中，查了{1}项，这一项没有被撤回。", // not read yet
  "{1} of the {2} studies behind these questions were looked up, and none of them has been withdrawn.": "这些问题依据的{2}项研究中，查了{1}项，查过的都没有被撤回。", // not read yet
  "{1} of the {2} studies behind your questions were looked up, and none of them has been withdrawn.": "您的问题依据的{2}项研究中，查了{1}项，查过的都没有被撤回。", // not read yet
  "CiteGuard, another team's website, looked on {1}.": "CiteGuard是另一个团队的网站，它在{1}查过。", // not read yet
  "The page says so, too.": "问题单上也写了这一点。", // not read yet
  "{1}: one of the {2} works that it cites has been withdrawn.": "{1}：它引用的{2}篇论文中，有一篇已被撤回。", // not read yet
  "{1}: {2} of the {3} works that it cites have been withdrawn.": "{1}：它引用的{3}篇论文中，有{2}篇已被撤回。", // not read yet
  "That alone does not make a study wrong.": "仅凭这一点，不能说明一项研究是错的。", // not read yet
  "It could only look in one of two registers of research.": "有两个研究数据库，它只能查其中一个。", // not read yet
  "For {1} of them it could only look in one of two registers of research.": "其中有{1}项，它只能查两个研究数据库里的一个。", // not read yet
  "It gave no answer about the other one. That says nothing about it.": "另外一项它没有回答。这不说明那项研究有没有被撤回。", // not read yet
  "It gave no answer about the other {1}. That says nothing about them.": "另外{1}项它没有回答。这不说明那些研究有没有被撤回。", // not read yet
  "Ask about the other one": "再问另外一项", // not read yet
  "Ask about the other {1}": "再问另外{1}项", // not read yet
  "CiteGuard can't be reached right now. That says nothing about the studies.": "现在连接不上CiteGuard。这不说明这些研究有没有被撤回。", // not read yet
  "This study has been withdrawn. Don't rely on it.": "这项研究已被撤回。请不要相信它。", // not read yet
  "These studies have been withdrawn. Don't rely on them.": "这些研究已被撤回。请不要相信它们。", // not read yet
  "Its question is not on the page any more.": "由它而来的问题已不在问题单上。", // not read yet
  "Their questions are not on the page any more.": "由它们而来的问题已不在问题单上。", // not read yet
  "This study has been withdrawn: {1}. Don't rely on it. Its question is not on this page.": "这项研究已被撤回：{1}。请不要相信它。由它而来的问题不在这张单子上。", // not read yet
  // The same on a single card.
  "Has this study been withdrawn?": "这项研究被撤回了吗？", // not read yet
  "Has one of the {1} studies behind this card been withdrawn?": "这张卡片依据的{1}项研究中，有被撤回的吗？", // not read yet
  "Ask CiteGuard, another team's website": "问另一个团队的网站CiteGuard", // not read yet
  "This study has not been withdrawn.": "这项研究没有被撤回。", // not read yet
  "Neither of the {1} studies behind this card has been withdrawn.": "这张卡片依据的{1}项研究都没有被撤回。", // not read yet
  "None of the {1} studies behind this card has been withdrawn.": "这张卡片依据的{1}项研究都没有被撤回。", // not read yet
  "{1} of the {2} studies behind this card was looked up, and it has not been withdrawn.": "这张卡片依据的{2}项研究中，查了{1}项，这一项没有被撤回。", // not read yet
  "{1} of the {2} studies behind this card were looked up, and none of them has been withdrawn.": "这张卡片依据的{2}项研究中，查了{1}项，查过的都没有被撤回。", // not read yet
  "A study behind this card has been withdrawn. Don't rely on the card.": "这张卡片依据的一项研究已被撤回。请不要相信这张卡片。", // not read yet

  // --- The guide's bar at the foot of the page ----------------------------------------------------

  "The guide": "助手",
  "You": "您",
  "You: {1}": "您：{1}", // not read yet
  "This page": "本页",
  "Ask the guide, for example “When can I drive again?”": "问问助手，比如“我什么时候能重新开车？”", // not read yet
  "Ask the guide": "问助手",
  "Send": "发送",
  "Please stop": "请停止",
  "Try again": "再试一次",
  "Everything said so far": "全部对话",
  "Nothing has been said yet.": "还没有对话。",
  "more": "展开",
  "Hide": "收起",
  "Close": "关闭",
  "One moment.": "请稍等。",
  "One moment. The guide is still loading": "请稍等。助手还在加载",
  "The guide is reading what you wrote": "助手正在读您写的内容",
  "The guide is reading what you wrote: “{1}”": "助手正在读您写的话：“{1}”",
  "The goal finder is looking for what you want to do again": "找目标的助手正在看您想重新做什么",
  "The sheet writer is writing your questions": "写问题单的助手正在写您的问题",
  "Adding up how it went for others": "正在汇总别人后来的情况", // not read yet
  "Counting it again for other people": "正在换一群人，重新数一遍", // not read yet
  "The evidence desk is looking through its research": "我们的医学研究网页正在查它的研究资料",
  "The recovery desk is looking through its advice": "我们的康复网页正在查它的建议",
  "Your hospital's desk is looking up its figure": "我们为您医院做的网页正在查它的数字",
  "{1} is writing its answer": "{1}正在写回答",
  "Asking {1}: {2}": "正在问{1}：{2}",
  "Asking {1}": "正在问{1}",
  "This one takes a while. You can go on by tapping in the meantime.": "这次要花一点时间。等的时候，您可以继续点选。",
  "You said no, so nothing was sent": "您选择了不发送，所以什么也没有发出去",
  "{1} says:": "{1}说：",
  "See the card": "看这张卡片",
  "Show me": "带我去看", // not read yet
  "See the {1} cards": "看这{1}张卡片",
  "See what came back": "看收到的回答", // not read yet
  "{1}, at {2}": "{1}，{2}",

  // What it crosses out, and why: "Tachado: un número sin fuente y un plazo sin fuente."
  "Crossed out: {1}.": "已划掉：{1}。",
  "a percentage without a source": "没有来源的百分比",
  "a share without a source": "没有来源的比例",
  "a number of people without a source": "没有来源的人数",
  "odds without a source": "没有来源的几率",
  "a number without a source": "没有来源的数字",
  "a time without a source": "没有来源的时间",
  "a web address nobody checked": "没有人核对过的网址",
  "a phone number nobody checked": "没有人核对过的电话号码",
  "a story nobody told this page": "没有人对本页讲过的经历",
  "a study or an expert without a source": "没有来源的研究或专家",
  "the word of a hospital or a doctor without a source": "没有来源的医院或医生的说法",
  "a claim about risk without a source": "没有来源的关于风险的说法",
  "advice on a medicine, a wound or the first days without a source": "没有注明来源的建议（关于药物、伤口或头几天）", // not read yet
  "something about your data that no AI can know": "关于您的数据、AI不可能知道的说法", // not read yet
  "something about this page that isn't true": "关于本页的不实说法", // not read yet
  "a sign called harmless without a source": "没有来源就把某个信号说成没事",
  "a chance without a source": "没有来源的可能性",
  "praise or blame without a source": "没有来源的称赞或指责",
  "a comparison without a source": "没有来源的比较",
  "The guide named a source this page doesn't have, so it was left out.": "助手提到的一个来源，本页上没有，所以省去了。",

  // --- Before something goes to another website ---------------------------------------------------

  "Shall I ask {1}?": "要我去问{1}吗？",
  "It's one of our own websites.": "这也是我们自己的网站。", // not read yet
  "the first weeks at home": "回家后的头几周", // not read yet
  "what research has found": "医学研究发现了什么", // not read yet
  "To say yes or no, use the link “{1}” at the top of the page.": "要说“是”或“否”，请用页面顶部的链接“{1}”。", // not read yet
  "Hear the words and say yes or no.": "听一听原话，再说“是”或“否”。", // not read yet
  "What exactly?": "具体问什么？",
  "Ask": "去问",
  "Ask both": "两个都问",
  "Read on": "继续往下看", // not read yet
  "{1}:": "{1}：",
  "two other websites": "另外两个网站",
  "The answer may be in English.": "回答可能是英文的。", // not read yet
  "our own website about what research has found": "我们自己的网站，讲医学研究发现了什么",
  "our own website about the first weeks at home": "我们自己的网站，讲回家后的头几周",
  "our own website, not run by the hospital": "我们自己的网站，不是医院的",
  "somebody else's website. We don't run it and haven't checked it.": "别人的网站，不由我们管理，我们也没有检查过。",
  "May the guide send this?": "助手可以发送这个吗？",
  "on this page": "在本页",
  "We send these words and nothing else.": "我们只发这些文字，别的都不发。", // not read yet
  "Send it": "发送",
  "Don't send": "不发送",
  "our two other websites": "我们的另外两个网站", // not read yet
  "We send only these words.": "我们只发这些文字。", // not read yet
  "Then CiteGuard, by another team, checks the studies by number.": "然后，另一个团队的CiteGuard会按编号核查这些研究。", // not read yet
  "Ask our two other websites": "问我们的另外两个网站", // not read yet
  "Ask our other website": "问我们的另一个网站", // not read yet
  "Ask two other websites": "问另外两个网站", // not read yet
  "Ask another team's website": "问另一个团队的网站", // not read yet
  "Tips for {1}": "建议：{1}", // not read yet
  "Tips for living alone": "一个人住的建议", // not read yet
  "Help for carers": "给照顾者的帮助", // not read yet
  "Tips for stairs": "建议：楼梯", // not read yet
  "Advice on painkillers": "建议：止痛药", // not read yet
  "Tips for a helper at home": "给家里帮手的建议", // not read yet
  "When people drive again": "什么时候能再开车", // not read yet
  "When people work again": "什么时候能再上班", // not read yet
  "Choosing another hospital": "选另一家医院", // not read yet
  "Getting ready at home": "在家里做好准备", // not read yet
  "Care for the wound": "伤口的护理", // not read yet
  "Help with swelling": "消肿的办法", // not read yet
  "How long bruises last": "瘀青多久会退", // not read yet
  "How long skin stays numb": "皮肤会麻木多久", // not read yet
  "Is clicking usual?": "有响声正常吗？", // not read yet
  "How long a new joint lasts": "新关节能用多久", // not read yet
  "May the guide do this?": "助手可以做这件事吗？",
  "Do it": "可以",
  "Don't do it": "不要",

  // --- Who did what --------------------------------------------------------------------------------

  "Who did what": "谁做了什么", // not read yet
  "You write, tap and allow. An AI reads and answers. This page checks, counts and crosses out.": "您负责写、点和同意。人工智能（AI）负责读和回答。本页负责核对、计算，该划掉的就划掉。", // not read yet
  "the desk for your hospital": "您医院的网页", // not read yet
  "the goal finder": "找目标的助手", // not read yet
  "the sheet writer": "写问题单的助手", // not read yet
  "a website of another team": "另一个团队的网站", // not read yet
  "Tapped {1}.": "点了{1}。", // not read yet
  "Answered 1 question with a tap.": "点一下回答了1个问题。", // not read yet
  "Answered {1} questions with a tap.": "用点选回答了{1}个问题。", // not read yet
  "Skipped 1 question.": "跳过了1个问题。", // not read yet
  "Skipped {1} questions.": "跳过了{1}个问题。", // not read yet
  "Changed an answer.": "改了一个回答。", // not read yet
  "No AI has read the answers. They stayed on this page.": "没有AI读过这些回答。它们只留在本页。", // not read yet
  "Let this page ask one website.": "允许本页询问一个网站。", // not read yet
  "Let this page ask both websites.": "允许本页询问两个网站。", // not read yet
  "Let this page ask {1} websites.": "允许本页询问{1}个网站。", // not read yet
  "Answered “{1}” Only the answer went out.": "回答了“{1}”，发出的只有这个回答。", // not read yet
  "Said no. Nothing was sent.": "没有同意。什么都没有发出。", // not read yet
  "It answered in its own words.": "它用自己的话回答了。", // not read yet
  "It sent its figure.": "它发来了它的数字。", // not read yet
  "It sent cards.": "它发来了卡片。", // not read yet
  "It asked back: “{1}”": "它回复时问：“{1}”", // not read yet
  "Heard {1}.": "听出了{1}。", // not read yet
  "Heard a sign that may need help now.": "听出了可能需要马上求助的迹象。", // not read yet
  "Heard no wish in it.": "没有从中听出愿望。", // not read yet
  "Listener": "留意求助的助手", // not read yet
  "Checked whether this was a call for help.": "检查了这是不是紧急求助。", // not read yet
  "It was.": "是紧急求助。", // not read yet
  "It was not.": "不是紧急求助。", // not read yet
  "Was asked, and gave an answer.": "被问到，并作了回答。", // not read yet
  "Put that into your language.": "把它译成了您的语言。", // not read yet
  "Kept that question back, because you had written “{1}”.": "没有转达那个问题，因为您写过“{1}”。", // not read yet
  "Wrote questions for your appointment.": "写了看医生时可以问的问题。", // not read yet
  "Chose to ask {1}.": "决定去问{1}。", // not read yet
  "Chose what this page does next.": "选了本页下一步做什么。", // not read yet
  "Brought {1} of its {2} cards.": "从它的{2}张卡片中拿来了{1}张。", // not read yet
  "Found no card on this.": "没有找到这方面的卡片。", // not read yet
  "Answered in its own words.": "用自己的话回答了。", // not read yet
  "Crossed out: you never wrote that.": "已划掉：您没有写过这句话。", // not read yet
  "Went by the words it knows.": "按它认识的词来找。", // not read yet
  "Found the rest in your own words.": "其余的在您写的话里都找到了。", // not read yet
  "Found that in your own words.": "在您写的话里找到了。", // not read yet
  "It fits one of the questions that patients were asked.": "这对应患者被问过的一个问题。", // not read yet
  "It fits {1} of the questions that patients were asked.": "这对应患者被问过的{1}个问题。", // not read yet
  "Nobody was asked about {1}.": "关于{1}，当时没有问过任何人。", // not read yet
  "Added up {1} hospitals and found {2} people like you.": "把{1}家医院的数据加在一起，找到了{2}位像您这样的人。", // not read yet
  "Added up {1} hospitals, with the answers of {2} people.": "把{1}家医院的数据加在一起，共有{2}人的回答。", // not read yet
  "Saw {1} and offered to ask {2}.": "看到{1}，提出可以去问{2}。", // not read yet
  "Offered to ask {1}.": "提出可以去问{1}。", // not read yet
  "Asked {1}, without an AI.": "问了{1}，没有用AI。", // not read yet
  "It sent {1} of its {2} cards.": "它从{2}张卡片中发来了{1}张。", // not read yet
  "It has no card on this.": "它没有这方面的卡片。", // not read yet
  "Put in the number itself. The AI only said where it goes.": "数字是本页自己填的。AI只标出了位置。", // not read yet
  "Put in {1} numbers itself. The AI only said where they go.": "本页自己填上了{1}个数字。AI只标出了位置。", // not read yet
  "Did not let that stand, and used words of its own.": "没有采用那些话，换成了自己的话。", // not read yet
  "Answered by itself, without an AI.": "自己回答了，没有用AI。", // not read yet
  "an AI": "AI", // not read yet
  "an AI on another website": "另一个网站上的AI", // not read yet
  "an AI on somebody else's website": "别人网站上的AI", // not read yet
  "{1} seconds": "{1}秒", // not read yet
  "Word for word": "逐字查看", // not read yet
  "What the AI wrote": "AI写了什么", // not read yet
  "What the page made of it": "本页怎么处理", // not read yet
  "which nobody was asked about": "没有人被问过这件事", // not read yet
  "which you never wrote": "您没有写过", // not read yet
  "To {1}:": "发给{1}：", // not read yet
  "In square brackets the AI names a figure that it doesn't have. This page put the figure in.": "方括号里写的是某个数字的名称，AI自己并没有这个数字。具体数字是本页填上的。", // not read yet
  "This page asked at its address for other websites:": "本页通过它留给其他网站的地址提问：", // not read yet
  "This page fetched the file that describes its agents:": "本页读取了介绍对方AI助手的文件：", // not read yet
  "your answers to the short questions": "您对那几个简短问题的回答", // not read yet
  "No AI took part.": "没有用到AI。", // not read yet
  "the rest of what you wrote": "您写的其他内容", // not read yet
  "Not sent to it: {1}.": "没有发给它的有：{1}。", // not read yet
  "Where the figures come from": "数字从哪里来", // not read yet
  "{1}, all hospitals in one file:": "{1}，所有医院都在一个文件里：", // not read yet
  "Adding them up needs no AI. Each hospital's website has an agent, too, for questions in words.": "把它们加起来不需要AI。每家医院对应的网站也有一个AI助手，用来回答文字提问。", // not read yet
  "No AI took part. The page went by the words it knows.": "没有用到AI。本页是按它认识的词来做的。", // not read yet
  "And {1} more steps": "还有{1}步", // not read yet
  "And 1 more question": "还有1个问题", // not read yet
  "And {1} more questions": "还有{1}个问题", // not read yet

  // --- Who was asked ------------------------------------------------------------------------------

  "Who was asked": "问了谁",
  "1 website": "1个网站",
  "1 silent website": "1个没有回答的网站", // not read yet
  "{1} of {2} sites": "{2}个网站中的{1}个", // not read yet
  "{1} websites": "{1}个网站",
  "{1} websites, one for each hospital": "{1}个网站，每家医院对应一个", // not read yet
  "{1} hospitals, {2}": "{1}家医院，{2}", // not read yet
  "added up": "已加在一起",
  "left out": "没有算进去",
  "For each question, your browser fetched one file, one for each region that answered.": "对于每个问题，您的浏览器取了一个文件，每个回答了的地区一个。",
  "For each question, your browser fetched {1} files, one for each region that answered.": "对于每个问题，您的浏览器取了{1}个文件，每个回答了的地区一个。",
  "For each question, your browser fetched one file, one for each region.": "对于每个问题，您的浏览器取了一个文件，每个地区一个。",
  "For each question, your browser fetched {1} files, one for each region.": "对于每个问题，您的浏览器取了{1}个文件，每个地区一个。",
  "Each holds the hidden tables of all its hospitals, and your browser added them up.": "每个文件里存着那个地区所有医院的隐藏表格，您的浏览器把它们加在了一起。", // not read yet
  "You can add up all {1} yourself on {2}.": "您可以在{2}那一页，自己把全部{1}个加起来。",
  "We built all {1} websites ourselves, from public records. No hospital runs one yet. {2}.": "全部{1}个网站都是我们根据公开的记录自己做的。现在还没有医院自己管理这样的网站。{2}。", // not read yet
  "Any hospital can try it": "任何医院都可以试一试", // not read yet
  "{1} other website": "另外{1}个网站",
  "{1} other websites": "另外{1}个网站",
  "The guide asks you before it sends anything to one.": "向别的网站发送任何内容之前，助手都会先问您。",
  "somebody else's website": "别人的网站",
  "The desk for answers from people operated on at {1}": "我们为{1}做的网页，内容是在那里做过手术的人的回答",
  "It answered:": "它回答说：",
  "No AI took part. This page sent the words, and the website found the answer by itself.": "没有用到AI。本页发出了这些文字，对方的网站自己找到了答案。",
  "The AI gave no answer we could use. So this page sent the words without it, and the website found the answer by itself.": "AI没有给出我们能用的回答。所以本页没有用AI，直接发出了这些文字，对方的网站自己找到了答案。",
  "Its exact words": "它的原话",
  "Where you see dots, we left something out.": "有省略号的地方，我们省去了一些内容。",
  "{1} call to an AI": "向AI发送了{1}次",
  "{1} calls to an AI": "向AI发送了{1}次",
  "The AI reads what you type.": "AI会读您写的内容。",
  "All that went out and came back is {1} tokens, the units AI companies charge by.": "发出和收到的全部内容是{1}个词元（token），AI公司按这个计费。", // not read yet
  "All that went out and came back is about {1} tokens, the units AI companies charge by.": "发出和收到的全部内容大约是{1}个词元（token），AI公司按这个计费。", // not read yet
  "No answer came back.": "没有收到回答。",
  "One of them got no answer.": "其中一次没有收到回答。",
  "{1} of them got no answer.": "其中{1}次没有收到回答。",
  "Guide": "助手",
  "Goal finder": "找目标的助手",
  "Listener": "留意求助的助手", // not read yet
  "Sheet writer": "写问题单的助手",
  "answered in {1} seconds": "用了{1}秒回答", // not read yet
  "What went out": "发出了什么",

  // --- Which AI answers ---------------------------------------------------------------------------

  "AI settings": "AI设置",
  "Which AI should answer you?": "让哪个AI来回答您？",
  "You can use this page without an AI, too, by tapping.": "不用AI，您也可以靠点选来使用本页。", // not read yet
  "No AI is on. The page matches your words one by one.": "现在没有用AI。本页自己一个词一个词地比对您写的内容。",
  "Our free AI": "我们的免费AI", // not read yet
  "It runs on our account and costs you nothing.": "它用的是我们的账户，您不用花钱。", // not read yet
  "This one is on now.": "现在用的就是这个。",
  "It gives no answer just now.": "它现在没有回应。", // not read yet
  "It is used up for today.": "今天的已经用完了。",
  "Use it": "使用这个",
  "The AI guide is on, with our free allowance.": "AI助手已打开，用的是我们的免费额度。",
  "Sign in": "登录",
  "With an account of your own. Nothing to copy, and you can end it there at any time.": "用您自己的账号。不需要复制任何东西，您随时可以在那里取消。",
  "Sign in with {1}": "用{1}登录",
  "The sign-in with OpenRouter was not finished. Nothing was changed.": "用OpenRouter登录没有完成。什么都没有改变。",
  "The sign-in with Otari was not finished. Nothing was changed.": "用Otari登录没有完成。什么都没有改变。",
  "The sign-in with OpenRouter did not work. Please try again, or use a key.": "用OpenRouter登录没有成功。请再试一次，或使用密钥。",
  "The sign-in with Otari did not work. Please try again, or use a key.": "用Otari登录没有成功。请再试一次，或使用密钥。",
  "You are signed in with OpenRouter. The guide can answer now.": "您已用OpenRouter登录。助手现在可以回答了。",
  "You are signed in with Otari. The guide can answer now.": "您已用Otari登录。助手现在可以回答了。",
  "Signing in needs this page to be open in its own tab, at its https address.": "要登录，本页必须在单独的标签页里打开，并使用https地址。",
  "The sign-in could not start, because this browser blocks storage for this page.": "无法开始登录，因为这个浏览器不允许本页保存数据。",
  "Paste a key": "粘贴密钥",
  "It stays in this browser and goes only to the company you choose.": "它留在这个浏览器里，只发给您选的那家公司。",
  "Company": "公司",
  "Key": "密钥",
  "Model (may stay empty)": "模型（可以不填）",
  "Choose the company": "选择公司",
  "No key yet? Choose a company, and a link shows where to get one.": "还没有密钥？选一家公司，就会出现获取密钥的链接。",
  "Get a key from {1}": "从{1}获取密钥",
  "Unless you write another model, the guide uses {1}, an open one by {2}.": "如果您不填别的模型，助手就用{2}的开放模型{1}。", // not read yet
  "Unless you write another model, the guide uses {1} by {2}.": "如果您不填别的模型，助手就用{2}的{1}。", // not read yet
  "In our tests a visit took about {1} calls: the AI read {2} tokens and wrote {3}.": "在我们的测试中，一次访问大约向AI发出{1}次请求：AI读了{2}个词元（token），写了{3}个。", // not read yet
  "free tier": "有免费额度",
  "billing may be required": "可能需要付费",
  "Keep it on this computer after I close the page": "关闭本页后，仍保存在这台电脑上",
  "Save and use it with {1}": "保存并用于{1}",
  "Save and use it": "保存并使用",
  "Please choose the company first. The key goes only there.": "请先选择公司。密钥只发给它。",
  "Please choose the provider this key is from.": "请选择这个密钥来自哪家公司。",
  "That does not look like a whole key. Copy it again from the company's page.": "这看起来不是完整的密钥。请从那家公司的网页上重新复制。",
  "That does not look like a whole key. Copy it again from the provider's page.": "这看起来不是完整的密钥。请从提供它的公司的网页上重新复制。",
  "This looks like a key from {1}, not from {2}. It was not saved.": "这看起来是{1}的密钥，不是{2}的。没有保存。",
  "This looks like a key from {1}. The guide can't use that company, so the key was not saved.": "这看起来是{1}的密钥。助手不能使用那家公司，所以没有保存密钥。",
  "There is a key in the field for the model. Please take it out. Nothing was saved.": "模型一栏里填的是密钥。请把它删掉。什么都没有保存。",
  "A model on this computer": "这台电脑上的模型",
  "The AI runs on your computer, so what you type goes to no company. The program has to run already, and allow this page to use it.": "AI就在您的电脑上运行，所以您写的内容不会传给任何公司。程序必须已经在运行，并允许本页使用它。", // not read yet
  "Ollama on this computer": "这台电脑上的Ollama",
  "LM Studio on this computer": "这台电脑上的LM Studio",
  "Another program on this computer": "这台电脑上的另一个程序",
  "Program": "程序",
  "Address": "地址",
  "Please give the address of a program on this computer, such as http://localhost:11434/v1.": "请填写这台电脑上某个程序的地址，例如http://localhost:11434/v1。",
  "Show its models": "显示它的模型",
  "Tap the one to use:": "请点要用的那一个：",
  "That program has no model yet. Get one there first.": "那个程序还没有模型。请先在那里下载一个。",
  "All its models run on Ollama's servers and not on your computer, so none is offered here.": "它的模型都在Ollama的服务器上运行，不在您的电脑上，所以这里一个也不列出。",
  "Please choose the model, by the name that program uses for it.": "请选择模型，用那个程序里的名称。",
  "Stop using it": "停止使用",
  "Go on without an AI": "不用AI继续",
  "Go on by tapping": "用点选的方式继续",
  "The AI is off. The page matches your words one by one.": "AI已关闭。本页自己一个词一个词地比对您写的内容。",
  "The AI guide is on: {1}, {2}.": "AI助手已打开：{1}，{2}。",
  "The page no longer uses the AI on this computer.": "本页不再使用这台电脑上的AI。",
  "The key is deleted from this browser.": "密钥已从这个浏览器中删除。",
  "This part could not be loaded. Check your connection, then load the page again.": "这一部分无法加载。请检查网络连接，然后重新加载本页。",

  // --- When something went wrong ------------------------------------------------------------------

  "Without an AI this page can't read that language. Please tap what matters to you.": "没有AI，本页读不懂这种语言。请点选对您重要的事。",
  "No AI is set up. You can go on by tapping, or set one up in the AI settings.": "还没有设置AI。您可以用点选的方式继续，或在“AI设置”里设置一个。",
  "That looks like it holds a key or a password, so it was not sent. Keys belong in the AI settings only.": "这里面好像有密钥或密码，所以没有发送。密钥只能填在“AI设置”里。",
  "Please type something first.": "请先写点什么。",
  "The guide is still answering. Please wait a moment, or press Stop.": "助手还在回答。请稍等，或点“请停止”。",
  "The AI provider did not accept the key. Check it in the AI settings, or sign in again.": "AI公司没有接受这个密钥。请在“AI设置”里检查，或重新登录。",
  "Your account with the AI provider has no credit left. Add some there, or choose another provider in the AI settings.": "您在AI公司的账户里没有余额了。请在那里充值，或在“AI设置”里选另一家公司。",
  "The AI provider does not have this model. Choose another one in the AI settings.": "AI公司没有这个模型。请在“AI设置”里选另一个。",
  "The AI provider is busy, or your limit there is used up. Wait a minute and try again.": "AI公司现在很忙，或您在那里的额度用完了。请等一分钟再试。",
  "The AI provider refused the request. Try again, or choose another model in the AI settings.": "AI公司拒绝了这次请求。请再试一次，或在“AI设置”里选另一个模型。",
  "The AI provider has a problem right now. Please try again in a moment.": "AI公司现在出了问题。请过一会儿再试。",
  "The page could not reach the AI provider. Check your internet connection and try again.": "本页连接不上AI公司。请检查您的网络连接，然后再试一次。",
  "The page could not reach the AI on this computer. Check that it is running and that it allows this page to use it.": "本页连接不上这台电脑上的AI。请检查它是否在运行，以及是否允许本页使用它。",
  "The AI took too long. Try again, or choose a faster model in the AI settings.": "AI用的时间太长。请再试一次，或在“AI设置”里选一个更快的模型。",
  "The AI got stuck on this one. Please ask again in other words.": "AI这次卡住了。请换个说法再问一次。",
  "The AI gave no answer. Please try again.": "AI没有给出回答。请再试一次。",
  "The page could not load all of its own files. Check your connection and try again.": "本页没能加载自己的全部文件。请检查网络连接，然后再试一次。", // not read yet
  "Something went wrong with the AI. Please try again, or go on by tapping.": "AI出了点问题。请再试一次，或用点选的方式继续。",
  "Our free AI can't be reached just now. You can go on by tapping, or add your own key.": "现在连接不上我们的免费AI。您可以用点选的方式继续，或填写自己的密钥。",
  "Our free AI allowance for today is used up. You can go on by tapping, or add your own key.": "我们今天的免费AI额度用完了。您可以用点选的方式继续，或填写自己的密钥。",
  "Our free AI is busy just now. Please try again in a minute, go on by tapping, or add your own key.": "我们的免费AI现在很忙。请过一分钟再试，用点选的方式继续，或填写自己的密钥。",
  "You have sent a lot in a short time. Please wait a minute, or go on by tapping.": "您在短时间内发送了很多内容。请等一分钟，或用点选的方式继续。",
  "Our free AI gave no answer that time. Please try again, or go on by tapping.": "我们的免费AI这次没有给出回答。请再试一次，或用点选的方式继续。",
  "Our free AI is not working just now. You can go on by tapping, or add your own key.": "我们的免费AI现在不能用。您可以用点选的方式继续，或填写自己的密钥。",
  "The site did not answer.": "那个网站没有回答。",
  "The site wanted more of the AI than a question is worth.": "那个网站要消耗太多AI资源，只为一个问题不值得。", // not read yet
  "It took too long, so nobody waited for it.": "用的时间太长，所以没有再等。",
  "It was stopped before it had answered.": "它还没有回答，就被叫停了。", // not read yet
  "The page was loaded again before an answer came.": "还没有收到回答，页面就重新加载了。", // not read yet

  // --- For whom somebody asks: "su madre" ---------------------------------------------------------

  "mum": "妈妈",
  "mummy": "妈妈",
  "mam": "妈妈",
  "mom": "妈妈",
  "mommy": "妈妈",
  "mother": "母亲",
  "dad": "爸爸",
  "daddy": "爸爸",
  "father": "父亲",
  "husband": "丈夫",
  "wife": "妻子",
  "partner": "伴侣",
  "gran": "奶奶",
  "granny": "奶奶",
  "grandma": "奶奶",
  "grandmother": "祖母",
  "nan": "外婆",
  "nana": "姥姥",
  "nanna": "外婆",
  "grandad": "外公",
  "granddad": "姥爷",
  "grandpa": "爷爷",
  "grandfather": "祖父",
  "sister": "家人",
  "brother": "家人",
  "aunt": "家人",
  "auntie": "家人",
  "uncle": "家人",
  "mother-in-law": "家人",
  "father-in-law": "家人",
  "sister-in-law": "家人",
  "brother-in-law": "家人",
  "them": "家人", // not read yet
  "her": "她", // not read yet

  // --- The page for the fridge -------------------------------------------------------------------

  "live alone": "一个人住", // not read yet
  "look after somebody": "要照顾别人", // not read yet
  "have to use stairs": "要走楼梯", // not read yet
  "have help at home": "家里有人帮忙", // not read yet
  "have to drive": "需要开车", // not read yet
  "have to go back to work": "要回去上班", // not read yet
  "to kneel": "跪下", // not read yet
  "to have less pain": "少疼一些", // not read yet
  "to have no sudden pain": "不再突然疼", // not read yet
  "to sleep at night": "夜里睡好觉", // not read yet
  "to wash and dry themselves": "自己洗澡、擦干身体", // not read yet
  "to get in and out of a car": "上下汽车", // not read yet
  "to walk further": "走得更远", // not read yet
  "to stand up from a chair": "从椅子上站起来", // not read yet
  "to walk without a limp": "走路不跛", // not read yet
  "to do their usual work": "做平常的活儿", // not read yet
  "to trust the knee": "膝关节靠得住，不会突然发软", // not read yet
  "to do the shopping": "出门买东西", // not read yet
  "to use the stairs": "上下楼梯", // not read yet
  "to put on socks": "穿袜子", // not read yet
  "What should somebody do before and after {1}, month by month?": "{1}之前和之后，每个月应该做什么？", // not read yet
  "They {1}.": "这个人的情况：{1}。", // not read yet
  "They want {1}.": "这个人希望：{1}。", // not read yet
  "beans": "豆角", // not read yet
  "sunflowers": "向日葵", // not read yet
  "basil": "罗勒", // not read yet
  "courgettes": "西葫芦", // not read yet
  "cucumbers": "黄瓜", // not read yet
  "pumpkins": "南瓜", // not read yet
  "sweetcorn": "甜玉米", // not read yet
  "peas": "豌豆", // not read yet
  "carrots": "胡萝卜", // not read yet
  "lettuce": "生菜", // not read yet
  "radishes": "樱桃萝卜", // not read yet
  "spinach": "菠菜", // not read yet
  "kale": "羽衣甘蓝", // not read yet
  "After the last frost, sow {1}.": "最后一次霜冻之后，播种{1}。", // not read yet
  "Before the last frost, sow {1}.": "最后一次霜冻之前，播种{1}。", // not read yet
  "In May or June, sow {1}.": "5月或6月，播种{1}。", // not read yet
  "Ask one website": "问一个网站", // not read yet
  "Ask two websites": "问两个网站", // not read yet
  "Ask three websites": "问三个网站", // not read yet
  "The hospitals are still being added up.": "正在把各家医院的数字加在一起。", // not read yet
  "One website is on it.": "一个网站正在准备回答。", // not read yet
  "Two websites are on it.": "两个网站正在准备回答。", // not read yet
  "Three websites are on it.": "三个网站正在准备回答。", // not read yet
  "For the fridge": "贴在冰箱上", // not read yet
  "For my fridge": "贴在我的冰箱上", // not read yet
  "Which month?": "哪个月？", // not read yet
  "I don't know yet": "还不知道", // not read yet
  "our websites for the hospitals": "我们为各家医院做的网站", // not read yet
  "{1} is writing.": "{1}正在填写。", // not read yet
  "{1} websites, one for each hospital, are writing.": "{1}个网站正在填写，每家医院对应一个。", // not read yet
  "It is another team's website.": "它是另一个团队的网站。", // not read yet
  "What to do before and after, month by month.": "手术前后，每个月该做什么。", // not read yet
  "What to do before and after, month by month. Which joint is it?": "手术前后，每个月该做什么。是哪个关节？", // not read yet
  "Only this goes to them:": "发给它们的只有这些：", // not read yet
  "{1} only gets asked for its list of plants. It is another team's website.": "只向{1}要它的植物清单。它是另一个团队的网站。", // not read yet
  "Nobody answered. Ask again, or print the page and write on it yourself.": "没有收到任何回答。可以再问一次，也可以把这一页打印出来自己写。", // not read yet
  "No answer came from {1}. The page is good without it.": "没有收到回答：{1}。没有它，这一页也能用。", // not read yet
  "No answer came from {1}. The page is good without them.": "没有收到回答：{1}。没有它们，这一页也能用。", // not read yet
  "Ask again": "再问一次", // not read yet
  "Before it": "手术前", // not read yet
  "before it": "手术前", // not read yet
  "At first": "刚开始", // not read yet
  "2 weeks": "2周", // not read yet
  "first 2 weeks": "前2周", // not read yet
  "Weeks 2 to 6": "第2到6周", // not read yet
  "weeks 2 to 6": "第2到6周", // not read yet
  "Weeks 6 to 12": "第6到12周", // not read yet
  "weeks 6 to 12": "第6到12周", // not read yet
  "3 months": "3个月", // not read yet
  "after 3 months": "3个月后", // not read yet
  "6 months": "6个月", // not read yet
  "after 6 months": "6个月后", // not read yet
  "after {1} months": "{1}个月后", // not read yet
  "Now": "现在", // not read yet
  "A new knee": "换膝关节", // not read yet
  "A new hip": "换髋关节", // not read yet
  "A new knee in {1}": "{1}换膝关节", // not read yet
  "A new hip in {1}": "{1}换髋关节", // not read yet
  "Chest pain, trouble breathing, a bad fall, can't stop shivering, or something feels seriously wrong": "胸口痛、呼吸困难、摔得很重、一直发抖停不下来，或觉得出了严重的问题", // not read yet
  "Leg throbs or swells more, more pain, wound leaks, fever, the knee gives way, or anything else that can't wait": "腿一跳一跳地痛、肿得更厉害、更痛了、伤口渗液、发烧、膝关节突然发软，或其他不能等的情况", // not read yet
  "Chest pain, trouble breathing, a bad fall, can't stop shivering, sudden very bad hip pain, can't stand on that leg, or it looks shorter or turned": "胸口痛、呼吸困难、摔得很重、一直发抖停不下来、髋关节突然剧痛、那条腿撑不住身体，或腿看起来变短或歪了", // not read yet
  "Hip or leg throbs or swells more, more pain, wound leaks, fever, or anything else that can't wait": "髋部或腿一跳一跳地痛、肿得更厉害、更痛了、伤口渗液、发烧，或其他不能等的情况", // not read yet
  "Leg throbs or swells more, more pain, wound leaks, fever, or anything else that can't wait": "腿一跳一跳地痛、肿得更厉害、更痛了、伤口渗液、发烧，或其他不能等的情况", // not read yet
  "Recovery desk": "康复网页", // not read yet
  "Evidence desk": "医学研究网页", // not read yet
  "another team's website": "另一个团队的网站", // not read yet
  "our recovery desk": "我们的康复网页", // not read yet
  "our evidence desk": "我们的医学研究网页", // not read yet
  "One website filled it in.": "已由一个网站填好。", // not read yet
  "Two websites filled it in.": "已由两个网站填好。", // not read yet
  "Three websites filled it in.": "已由三个网站填好。", // not read yet
  "{1} websites filled it in.": "已由{1}个网站填好。", // not read yet
  "{1} is another team's.": "{1}是另一个团队的。", // not read yet
  "{1} hospitals, added up": "{1}家医院合计", // not read yet
  "our websites for {1} hospitals": "我们为{1}家医院做的网站", // not read yet
  "This page was filled in by {1}.": "填写这一页的有：{1}。", // not read yet
  "{1} is another team's website. We don't run it and haven't checked it.": "{1}是另一个团队的网站，不由我们管理，我们也没有检查过。", // not read yet
  "Your hospital's own advice comes first.": "请以您自己医院的建议为准。", // not read yet
  "Made on {1} at {2}.": "{1}制作，网址{2}。", // not read yet
  "And one for the fridge.": "冰箱上也贴一张。", // not read yet
  "And one for the fridge": "冰箱上也贴一张", // not read yet
  "This page did not load.": "这一页没有加载出来。", // not read yet
  "One for the fridge, too": "也做一张贴在冰箱上", // not read yet

  // --- What has no words in it, but other signs in Chinese ----------------------------------------

  ".": "。",
  ", ": "，",
  "{1}.": "{1}。",
  "{1}, {2}": "{1}，{2}",
  "{1}: {2}": "{1}：{2}",
  "{1}, {2}.": "{1}。这是{2}的情况。", // "could kneel down, about six months after a new knee."
  "{1} {2}.": "{1}人{2}。", // "74 had less pain."
};

// How a sentence changes with whoever speaks or is spoken of. On the left what stands in a sentence
// above, on the right what becomes of it, with the person at {1}. Of two that fit, the first counts.

/** To a daughter who asks for her mother. What she said is still what she said. */
const forWhom = { "您说的": "您说的", "您": "您{1}" };
/** On the sheet it is the visitor who speaks, for themselves or for their mother. */
const asMe = { "您说的": "我说的", "您": "我" };
const asTheirs = { "您说的": "我说的", "您": "我{1}" };
/** What a patient says or asks, when their daughter says it. Those that stay are what she says of herself. */
const fromMe = {
  "我会在家里帮忙。我应该做什么，什么不要去做，谁可以教我？": "我会在家里帮忙。我应该做什么，什么不要去做，谁可以教我？",
  "所以我想问您": "所以我想问您",
  "我想问的问题": "我想问的问题",
  "我们": "我们",
  "为看医生": "为我{1}看医生",
  "我": "我{1}",
};
/** And what of that becomes of the two before "她", in the example. */
const hers = { "您她": "她", "我她": "她" };

export default { region: "zh-CN", madeBy, sentences, between: "", atWords, asked, forWhom, asMe, asTheirs, fromMe, hers };
