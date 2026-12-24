// Whose hip or knee it is, when somebody writes in Chinese: "我妈妈爬不了楼梯了".
// The same as ../../openly/whose.js does for English, with fewer rules. No AI is asked, and in doubt it is the visitor.

/** Whom people ask for, and the English word that the page keeps for them. */
const PEOPLE = {
  妈妈: "mum", 老妈: "mum", 妈咪: "mum", 妈: "mum", 母亲: "mother", 家母: "mother", 爸爸: "dad", 老爸: "dad", 爸: "dad", 父亲: "father", 家父: "father",
  丈夫: "husband", 老公: "husband", 先生: "husband", 妻子: "wife", 老婆: "wife", 太太: "wife", 爱人: "partner", 老伴: "partner", 伴侣: "partner",
  奶奶: "grandma", 祖母: "grandmother", 外婆: "nan", 姥姥: "nana", 爷爷: "grandpa", 祖父: "grandfather", 外公: "grandad", 姥爷: "granddad",
  姐姐: "sister", 妹妹: "sister", 姐: "sister", 妹: "sister", 哥哥: "brother", 弟弟: "brother", 哥: "brother", 弟: "brother",
  姑妈: "aunt", 姨妈: "aunt", 舅妈: "aunt", 姑姑: "aunt", 阿姨: "aunt", 叔叔: "uncle", 伯伯: "uncle", 舅舅: "uncle",
  婆婆: "mother-in-law", 岳母: "mother-in-law", 丈母娘: "mother-in-law", 公公: "father-in-law", 岳父: "father-in-law", 嫂子: "sister-in-law", 姐夫: "brother-in-law", 妹夫: "brother-in-law",
};
/** These mean somebody's own family also without "my". "先生" can be any gentleman, so it needs one. */
const FAMILY = "妈妈|老妈|妈咪|母亲|家母|爸爸|老爸|父亲|家父|丈夫|老公|妻子|老婆|爱人|老伴|伴侣|奶奶|祖母|外婆|姥姥|爷爷|祖父|外公|姥爷";
const OTHERS = Object.keys(PEOPLE).filter((one) => !FAMILY.split("|").includes(one)).sort((one, other) => other.length - one.length).join("|");
const MY = "[我咱]们?家?的?";
const PERSON = `(${FAMILY}|(?<=${MY})(?:${OTHERS}))`;
/** Who does something, and not somebody with whom or for whom it is done: "和妈妈", "给老伴做饭". */
const WHO = `(?<!(?:[和跟陪帮给像同与带扶抱背替为把被比向对送接等让]|照顾|照料|伺候|看望|希望|担心)(?:${MY})?)${PERSON}`;
const AGED = "(?:今年|已经|快)*(?:\\d+|[六七八九]十[一二三四五六七八九]?)多?岁?了?";
/** "82岁", "一个人住": what is said of somebody before it comes to their knee. */
const FIRST = `(?:[，（]?${AGED}[，）]|(?:一个人|自己|独自)?住[^，。？！我咱]{0,12}，)?`;
/** What is said about somebody whose joint it is. */
const NEEDS = `(?:(?!以前|曾经|去世|过世|说|让|叫|喜欢)[^，。？！；我咱你您]){0,12}?(?:${[
  "疼|痛|酸|肿|僵|发软|变形|磨损|不好|不行|坏了|关节炎|瘸|跛|一拐|拐杖|不便|费劲|吃力|困难|辛苦",
  "不能|不了|不动|不下|不上|不起|不住|不远|不着|不好|没法|无法|没办法|很难|难以",
  "想|希望|盼|需要|打算|准备|考虑|能|可以|可不可以|应该|该不该|要(?:换|做|动|开刀|手术)|在等|等着|排队|换(?!过)",
  // "3月做膝盖手术". One that is over may be told by somebody whose turn it is now.
  "(?<!(?:去年|前年|上个?月|上周|刚|已经)[^，。？！；]{0,6})(?:[做动](?![过了完])[^，。？！；我咱你您]{0,8}手术|开刀)(?![过后]|以后|之后|很|成功)",
].join("|")})`;

/** What tells of somebody else. Each has the person in its first group. */
const ABOUT_THEM = [
  `${WHO}${FIRST}${NEEDS}`, // "我妈，82岁，爬不了楼梯"
  `${WHO}${AGED}。[^。？！；我咱你您]{0,12}[她他]${NEEDS}`, // "我妈妈82岁。手术后她还能上下楼梯吗？"
  `${WHO}的?[左右两双]?[个边条侧]?(?:膝|髋|胯|腿|关节|手术)`, // "我爸的膝盖"
  `[帮替为代](?:${MY})?${PERSON}(?:来|先|再)?(?:问|咨询|了解|打听|查|看看|准备|写)`, // "想帮我妈问一下"
  `(?:让|希望|盼着?)(?:${MY})?${PERSON}(?:也|还)?(?:能|可以|重新|再|早日|不再|不用|睡|走)`, // "想让妈妈能再去买菜"
  `(?:[和跟与同]|照顾|照料|担心|陪)(?:${MY})?${PERSON}[^。？！我咱]{0,16}[，。]?[她他]${FIRST}${NEEDS}`, // "我和妈妈一起住，她站不起来"
  `(?:^|[，。：])(?:这)?(?:是|关于)(?:${MY})?${PERSON}`, // "是我妈妈"
].map((pattern) => new RegExp(pattern, "g"));

/** What people say of themselves while they ask for somebody else. */
const THEY = `(?:[她他]|(?:${MY})?${PERSON})`;
const NEUTRAL = [
  `我们?[很有点非常真的一直都也]*(?:担心|想知道|想问|想了解|想咨询|想打听|想请教|想查|不知道|不清楚|不确定|不懂|听说|怕|照顾|在照顾|照料|替|代|是[她他]的)`,
  `我们?[很非常真的都也]*(?:想要?|希望|盼着?)(?=让?${THEY})|我们?[想能可以该应要怎么样如何]*[帮为替](?=${THEY})`,
  `[和跟与同]我们?(?:一起|同)?住|住在?我们?(?:家|这里|这儿)|我们?(?=[和跟与同](?:${MY})?${PERSON}(?:一起|同)?住)`,
  "(?:告诉|问|请教|[跟和对]我?说|[帮给]我(?:看看|查|问|想想|写|准备|讲|介绍|分析|做一?张))我?|跟我说|对我说",
  `${MY}(?=${PERSON})|我们?的?(?:问题|女儿|儿子|孩子|家)`,
].map((pattern) => new RegExp(pattern, "g"));
const THEMSELVES = /[我咱]|本人/;

/** The rules are in simplified characters. These of them look different in traditional ones. */
const SIMPLIFIED = Object.fromEntries(["媽妈", "親亲", "愛爱", "侶侣", "爺爷", "嶽岳", "們们", "個个", "邊边", "條条", "側侧", "兩两", "雙双", "歲岁", "獨独", "關关", "節节", "術术", "軟软", "變变", "壞坏", "費费", "勁劲", "難难", "動动", "沒没", "無无", "辦办", "準准", "備备", "慮虑", "應应", "該该", "換换", "開开", "陪陪", "幫帮", "給给", "帶带", "為为", "對对", "與与", "讓让", "顧顾", "擔担", "問问", "諮咨", "詢询", "聽听", "寫写", "來来", "還还", "過过", "說说", "歡欢", "這这", "髖髋", "確确", "訴诉", "請请", "講讲", "紹绍", "張张", "題题", "兒儿", "孫孙", "樣样", "麼么", "會会", "體体", "從从", "倆俩"].map(([one, other]) => [one, other]));

/** Whom a text asks for: "mum", or null when it is about whoever wrote it, or can be. */
export function asked(text) {
  const plain = [...text.normalize("NFKC")].map((one) => SIMPLIFIED[one] ?? one).join("").replace(/\s*\n\s*/g, "。").replace(/\s+|[“”"「」『』]/g, "")
    .replaceAll(",", "，").replaceAll("?", "？").replaceAll("!", "！").replaceAll(";", "；").replaceAll(":", "：").replaceAll("(", "（").replaceAll(")", "）").replace(/\./g, "。");
  const people = new Set(ABOUT_THEM.flatMap((pattern) => [...plain.matchAll(pattern)].map(([, person]) => PEOPLE[person])));
  if (people.size !== 1 || THEMSELVES.test(NEUTRAL.reduce((left, pattern) => left.replace(pattern, " "), plain))) return null;
  const all = new Set([...plain.matchAll(new RegExp(PERSON, "g"))].map(([, person]) => PEOPLE[person]));
  return all.size === 1 ? [...people][0] : null;
}
