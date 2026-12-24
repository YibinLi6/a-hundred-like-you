// The traditional signs of Chinese, as many write them who grew up in Hong Kong or Taiwan, each with the simplified one
// that stands in our phrases, and a few words of Cantonese with the Chinese for them: "唔" is "不", not. The Chinese
// signs that need help now bring this file along, and they are the first thing that every message is read for.
// Nobody who writes in another language loads it.

import { PLAIN } from "./quotes.js";

const PAIRS = `
  丟丢並并亂乱來来個个們们倫伦側侧備备傢家傷伤僅仅儲储兒儿內内別别剎刹剛刚劃划劇剧勁劲動动務务勢势員员唸念問问喪丧喫吃單单嗎吗嘔呕噁恶嚇吓嚴严囑嘱國国園园塊块塗涂
  墊垫壓压壞坏壽寿夠够婦妇媽妈孫孙學学實实寫写尋寻對对導导層层屬属師师帶带幫帮幹干幾几廁厕廚厨廣广張张強强彆别彈弹彎弯復复悶闷惡恶態态慮虑憂忧應应懼惧戰战掃扫換换
  搖摇撐撑撥拨撲扑擇择擔担據据數数斷断時时暈晕暸了會会朮术東东枴拐條条業业樓楼樣样橋桥機机檯台歲岁殘残殺杀氣气沒没沖冲況况洩泄涼凉準准溫温滲渗滾滚滿满潔洁潟泻瀉泻
  為为烏乌無无煙烟熱热燒烧燙烫營营狀状獨独現现當当痳麻療疗癥症發发盤盘睏困矯矫確确種种穩稳箇个節节紀纪約约紅红紗纱絆绊結结絕绝絞绞給给經经網网緊紧線线練练縫缝纔才
  義义習习職职聽听脈脉脣唇脫脱脹胀腦脑腫肿腳脚腸肠膚肤膽胆膿脓臉脸臟脏臥卧臺台萬万著着蒼苍蓋盖藍蓝藥药號号術术衛卫衝冲衹只裏里裝装裡里複复襪袜見见規规親亲覺觉觔筋
  計计訓训記记許许診诊註注証证詐诈試试話话該该誌志認认語语誤误說说誰谁課课請请講讲謝谢證证識识護护變变讓让負负貨货責责買买費费資资賣卖購购踫碰車车軟软較较輔辅輕轻
  輪轮轉转辦办農农迴回這这週周運运過过遞递遠远遲迟選选遺遗還还邊边郃合郵邮鄰邻醫医釋释針针銀银銷销錢钱錯错鎖锁鐘钟鐵铁長长門门開开間间闌阑關关隊队階阶險险隱隐隻只
  雙双離离難难電电靜静頁页頂顶項项須须預预領领頭头題题顛颠類类顧顾顫颤風风飯饭餘余馬马駕驾駛驶騙骗驗验髒脏體体髖髋髮发鬚须鮮鲜麵面點点齒齿齡龄麼么麽么甚什乾干痠酸
  妳你嚨咙鬱郁後后週周處处夾夹盡尽儘尽總总達达癡痴鍛锻牀床瘀淤菸烟癢痒嘗尝嚐尝佔占鬆松
  佈布併并係系倣仿僱雇兩两厲厉嘍喽噹当嚮向塵尘慘惨懷怀揹背損损樂乐減减煉炼爾尔痲麻癱瘫瞭了祇只祕秘禮礼禱祷緩缓緻致
  繫系纍累華华葯药進进遊游適适閤合闆板陣阵霑沾顆颗願愿颱台飛飞騎骑鬍胡黴霉齣出
  詢询櫃柜枱台編编擺摆設设構构參参與与團团組组歡欢
  唔不冇没咗了佢他嘅的喺在瞓睡攰累嚟来
`;

for (const [traditional, simplified] of PAIRS.match(/\p{Script=Han}{2}/gu)) PLAIN[traditional] = simplified;
