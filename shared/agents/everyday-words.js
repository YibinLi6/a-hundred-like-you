// The words that words.js and match-goals.js look for. The English ones for the goals come from the catalogue. This file
// adds more ways to say them, and the company they must keep: "again" is about a second operation only next to an
// operation, and "blood" is not about bleeding in "blood clot". other-languages.js has fewer words, for nine more languages.
//
// Each pattern reads folded text: small letters without accents (fold() in quotes.js).

import { long } from "./phrases.js";

// --- Goals -------------------------------------------------------------------------------------------

const THEIR = "(?:the|a|an|my|your|his|her|our|their)";
// To get in and out of one of these is no journey.
const NO_CAR = "(?:bed|cot|bunk|bath\\w*|tub|shower|jacuzzi|sauna|pool|sea|water|lake|boat|kayak|canoe|tent|caravan|chairs?|armchairs?|wheelchairs?|sofa|settee|recliner|hammock|house|home|flat|building|doors?|rooms?|kitchen|toilet|loo|garden|shed|greenhouse|attic|loft|cellar|lift|shops?|church|town|school|work|jobs?|clothes|clothing|trousers|jeans|pants|tights|socks|stockings|shoes|boots|dress\\w*|underwear|hospitals?|clinics?|a e|casualty|doctors?|care|theatre|surgery|prison|trouble|sleep|consciousness|position|places?|things?|it|them|that|those|these|this|one)";
// "Getting him in and out of my Corsa": a car goes by many names. They count only for whoever gets into it,
// because a golf is a game besides, and "van" and "corsa" are everyday words in Spanish and Italian.
const A_CAR = new RegExp([
  `(?<!\\b(?:be|been|is|are|was|were|always) )\\bin and out of (?!(?:(?!(?:at|to|for|by|with|without|after|and|or|in|on)\\b)\\w+ ){0,5}?${NO_CAR}\\b)\\w`,
  `\\b(?:in|into|out of|inside) ${THEIR} (?:\\w+ ){0,2}(?:(?:corsa|fiesta|astra|micra|yaris|clio|mondeo|qashqai|ford|vauxhall|toyota|nissan|honda|volvo|skoda|audi|bmw|mercedes|peugeot|renault|citroen|fiat|volkswagen|rover|jeep|suv|minibus|van)\\b|(?:mini|golf|polo|focus|jazz|beetle)(?=$| (?:again|easily|comfortably|alone|unaided|and|or|but|now|after|before|with|without|by|for|on|at|to|is|takes|took|has|hurts)\\b))`,
].join("|"));

// More ways to say the same thing than the catalogue lists: words, or a pattern for folded text.
export const MORE = {
  kneel: ["on my knees", "hands and knees", "down on one knee", "all fours", "crawl", "crawling", "carpet", "rug", "playmat", "ground"],
  pain: ["painkiller", "painkillers", "throbbing", "pain free"],
  night: ["sleepless", "good night s rest"],
  wash: ["wash myself", "clean myself"],
  stand: ["armchair", "settee", "out of a chair", "out of my chair", "rise from", "rising from", "from a seat", "out of a seat"],
  walk: ["wander", "on my feet", "walk far", "go far", "get far", "walker", "footpath", "postbox", "post box", "get about", "getting about", "out and about", "round the block", "a mile", "miles", "few steps", "bus stop", "out of the house", "out of my house", "leave the house", "leave my house", "housebound"],
  limp: ["limps", "waddle", "hobble", "hobbles", "hobbling"],
  work: ["chores", "vacuum", "ironing", "decorating", "back to work", "my work", "laundry", "the washing", "washing up", "dishes", "make the bed", "making the bed", "make my bed", "make their bed"],
  giveway: ["gave way", "lets me down", "let me down", "collapse", "falls"],
  shop: ["grocery", "food shopping"],
  transport: ["cars", "buses", "trains", "taxi", "taxis", "coach", A_CAR],
  stairs: ["staircase", "stairwell", "no lift", "without a lift"],
  socks: ["put my shoes on", "toenail", "boots", "bend down", "reach my feet", "reach my toes", "touch my toes"],
  sudden: ["stabs", "stab", "jolt", "jolts", "sudden pain", "sudden pains", "sharp pain", "sharp pains"],
  urine: ["pass water", "passing water", "urinate", "urinating", "urination"],
  readmitted: ["back into hospital", "hospital again", "in hospital", "in and out of hospital", "ward", "back in", "back in a e", "back to a e", "back in casualty", "readmission", "readmissions", "re admitted", "re admission", "admitted again", "hospitalised again", "hospitalized again"],
  again: ["another replacement", "operated on again", "operation again", "re operated", "reoperated", "re operation", "redo", "redoing", "redone", "to be done again", "needs doing again", "need doing again"],
};

// Words that count only in some company (only), or not in some (not). A weak word gives way
// to any other match in the same clause: "walk round the garden" is about walking.
const IN_CASE = /\b(?:im|den|dem|der|diesem|jedem|einem|jeden|keinen|diesen|einen|welchem) fall\b|\bfalls (?:ich|sie|er|es|man|wir|ihr|du|die|der|das|ein|eine|mein|meine|jemand|notig|etwas|nicht)\b/; // in German
// "Down on the carpet with the train set" is kneeling. But some only slip there.
const ON_THE_FLOOR = { only: new RegExp(`\\b(?:on|onto|off|to|from) (?:${THEIR} )?(?:\\w+ )?(?:carpet|rug|playmat)\\b`), not: /\b(?:trip\w*|slip\w*|stumbl\w*|catch\w*|caught|falls?|falling|fell|walk\w*|stains?)\b/ };
// "Front crawl" is a way to swim, and "my skin is crawling" is something else again.
const ON_ALL_FOURS = { weak: true, not: /\b(?:front|swim\w*|nag\w*|pool|strokes?|lengths?|skin|traffic|into bed)\b/ };
// What is washed besides people: "wash the car", "do the washing".
const NOT_THEMSELVES = "(?:cars?|vans?|dishes|pots|pans|plates|windows?|floors?|walls?|clothes|curtains|sheets|dogs?)";
export const COMPANY = {
  car: { only: new RegExp(`(?<!\\b(?:(?:toy|model) |(?:wash|clean|polish|hoover|repair)\\w* (?:${THEIR} )?))\\bcar\\b(?! (?:parks?|keys?|boot sales?|wash)\\b)`) },
  cars: { only: /(?<!\b(?:(?:toy|model|wash\w*|clean\w*|repair\w*) |play\w* (?:\w+ )?|with (?:the|his|her|their|my|toy) (?:\w+ )?))\bcars\b/ },
  bus: { only: /(?<!\btoy )\bbus\b(?! (?:stops?|shelter|pass|drivers?)\b)/ },
  train: { only: /(?<!\b(?:toy|model|electric|wooden) )\btrain\b(?! (?:sets?|tracks?)\b)/, not: /\b(?:to|can|could|will|i|we|they|he|she) (?:(?:still|even|ever) )?train\b(?! station)/ },
  trains: { only: /(?<!\b(?:(?:toy|model|electric|wooden) |play\w* (?:\w+ )?|with (?:the|his|her|their|my|toy) (?:\w+ )?))\btrains\b/ },
  coach: { only: /\b(?:by|on|onto|off|into|out of|tak\w*|catch\w*|board\w*) (?:(?:the|a|our) )?(?:\w+ )?coach\b|\bcoach (?:trips?|tours?|holidays?|journeys?|stations?|travel)\b/ },
  "bus stop": { only: /\b(?:to|as far as|reach\w*|from) (?:(?:the|my|a|our|his|her|their|nearest|next) ){1,2}bus stop\b/ },
  carpet: ON_THE_FLOOR, rug: ON_THE_FLOOR, playmat: ON_THE_FLOOR,
  ground: { only: /\b(?:down (?:on|to|onto)|(?:get|gets|getting|got|stand\w*|back) (?:back )?up (?:off|from)) the ground\b(?! floor)/ },
  crawl: ON_ALL_FOURS, crawling: ON_ALL_FOURS,
  wash: { not: new RegExp(`\\bwash (?:up|(?:${THEIR} )?(?:\\w+ )?${NOT_THEMSELVES})\\b`) },
  washing: { not: new RegExp(`\\bwashing (?:up|machine|line|powder|(?:${THEIR} )?(?:\\w+ )?${NOT_THEMSELVES})\\b|\\b(?:the|some|do|does|doing|did|hang\\w*) (?:\\w+ )?washing\\b(?! (?:and|or) (?:dry|shower|bath|dress)\\w*)`) },
  laundry: { not: /\b(?:to|at|in|into|from) (?:(?:the|a|my|our|her|his|their|basement|cellar|downstairs|local|shared) )*laundry\b|\blaundry (?:rooms?|bags?|baskets?|(?:is|was) (?:\w+ )?(?:in|on|at|down\w*|up\w*|outside|across|next|through))\b/ }, // a place
  "the washing": { not: /\bthe washing (?:and|or) (?:dry|shower|bath|dress)\w*/ },
  // "Do many end up back on the ward?" But they also walk back to it, on the first day.
  ward: { only: /(?<!\bwalk\w* )\b(?:back|return\w*) (?:on|onto|in|into|to) (?:(?:the|a|that|his|her|their|my|your) )?(?:same )?ward\b|\bon (?:the|a) ward again\b/ },
  "hospital again": { only: /\b(?:in|into|to) (?:the )?hospital again\b/ },
  "back in": { only: /\b(?:be|been|is|are|was|were|go|goes|going|gone|went|sent|taken|rushed|called|kept|brought|end\w* up|land\w*) back in(?= (?:after|within|because|again|with|once|during|inside|later|at all|when|if|as)\b|$)/ },
  "in hospital": { only: /\b(?:(?:second|another|further) (?:stay|spell|time|night)|end\w* up|land\w*) in hospital\b/ },
  again: { only: /(?:operat\w*|surgery|replace\w*|theatre|under|open\w*)(?: \w+){0,3} again\b|\b(?:to be done|needs? doing) again\b/ }, // and not "My surgeon said I can kneel again"
  // Which of two operations or hospitals is better is another question than how people feel.
  better: { weak: true, not: /better (?:off|not|to)|had better|know better|better than (?!(?:before|now|ever|expected|i|we|you|he|she|they|it|that)\b)|\bwhich (?:\w+ ){0,3}better|\b(?:robot\w*|keyhole|(?:un)?cement\w*|resurfacing|approach|implants?|surgeons?|hospitals?) (?:\w+ )?better/ },
  stockings: { not: /(?:compression|surgical|support|pressure|embolism|ted|flight) stockings/ },
  worth: { only: /(?!)/ },
  improve: { weak: true },
  improvement: { weak: true },
  happy: { weak: true, only: /happy with|happy about|be happy/ },
  success: { weak: true },
  knees: { only: /(?:on|onto|off|down on) (?:my |his |her |their |there |your |both |the )?knees/ },
  floor: { only: /(?:on|off|onto|to|from) the floor/ },
  garden: { weak: true },
  grandchildren: { weak: true },
  grandkids: { weak: true },
  // "I can't trust it on the stairs" is about the knee, and "Can I trust that?" about what the page shows.
  trust: { only: /trust (?:(?:my|her|his|your)(?! (?:\w+ )?(?:surgeons?|doctors?|consultant|hospital|gp|physio\w*|nurses?|numbers?|figures?|page|site|results?|answers?)\b)|(?:the|this|that) (?:\w+ )?(?:knee|leg|hip|joint|side)\b|(?:it|this|that) (?:on|to|with|again|when|going|outside|down|up|any ?more|yet|not)\b)|\b(?:cant|cannot|couldnt|dont|doesnt|didnt|wont|never|not|longer|hardly|barely) (?:\w+ ){0,2}trust it\b/ },
  fall: { not: new RegExp(`fall asleep|fall ill|${IN_CASE.source}`) },
  falls: { not: IN_CASE },
  falling: { not: /falling asleep/ },
  stick: { weak: true },
  cane: { weak: true },
  shop: { not: /work\w* (?:in|at) (?:a|the|my) (?:\w+ )?shop|shop (?:assistant|floor)/ },
  dog: { only: /walk|\bout\b/ },
  golf: { not: A_CAR },
  floors: { not: /\b(?:lay\w*|mop\w*|scrub\w*|clean\w*|wash\w*|sweep\w*|sand\w*|polish\w*|hoover\w*|vacuum\w*) (?:\w+ ){0,2}floors\b/ },
  // "I can't walk three steps", but "there are three steps up to my door".
  steps: { not: /(?:next|first|small|baby) steps|(?<!\b(?:there are|got|have|has|with|the|my|our|those|these) )(?:few|couple of|two|three|\d) steps(?! (?:up|down|to|at|into|outside|leading|in)\b)|steps a day/ },
  "few steps": { not: /few steps (?:up|down|to|at|into|outside|leading|in)\b/ },
  work: { not: /(?:it|this|that|operation|surgery|knee|hip|they|one|anything|nothing) (?:\w+ )?work\b|\b(?:do|does|did) (?!i\b|we\b|you\b|he\b|she\b|mum\b|mom\b|dad\b|people\b|patients\b|(?:my|your|his|her|our|their) (?:(?:usual|normal|own|everyday|daily|regular|old) )?work\b)(?:\w+ ){1,4}work\b/ },
  drug: { only: /allerg|react|sick|side effect/ },
  reaction: { only: /allerg|drug|medicine|tablet|anaesthetic|anesthetic|to the/ },
  painkiller: { not: /allerg|react|sick/ },
  morphine: { only: /allerg|react|sick|side effect/ },
  blood: { not: /blood (?:clot|pressure|test|sugar|thinner)/ },
  // "This bleeding knee is killing me": somebody swears, and nothing bleeds.
  bleeding: { not: /^(?!.*\b(?:blood|wounds?|dressings?|bandages?|plasters?|stitches|scar|soak\w*|stop\w*)\b).*\b(?:this|that|these|those|the|my|your|his|her|our|their) bleeding (?:(?:left|right|other|old|new|bad) )?(?:knees?|hips?|legs?|joints?)\b/ },
  bed: { weak: true, not: /(?:in|into|out of|under|behind|beside) (?:\w+ )?bed|\b(?:mak|chang|strip)\w* (?:\w+ ){0,2}bed/ },
  night: { not: /hospital|\bwards?\b/ }, // and not "afterwards"
  nights: { not: /hospital|\bwards?\b|some nights/ },
  "get up": { not: /get up (?:(?:and|or) down )?(?:(?:the|those|these|my|a) )?(?:stairs|steps|hill)|get up (?:in|at|during)|get up (?:a |the )?ladder/ },
  toilet: { weak: true },
  pain: { weak: true }, painful: { weak: true }, hurt: { weak: true }, hurts: { weak: true }, hurting: { weak: true },
  ache: { weak: true }, aching: { weak: true }, sore: { weak: true }, painkillers: { weak: true }, "pain free": { weak: true },
  sharp: { weak: true }, sudden: { weak: true },
};

// A pain somewhere else is not the joint's.
export const PAINS = new Set(["pain", "sudden"]);
export const ELSEWHERE = /\b(?:chest|heart|(?:my|her|his|the) back|back (?:pain|aches?|hurts?)|backache|neck|head|headaches?|shoulders?|stomach|tummy|arms?|hands?|wrists?)\b/;

// Nobody counted this here, in any language we know words of. In German "die" is only an article, "plane"
// a plan and "falls" an if, so that such words count where an English sentence would have them.
export const DIE = long(/(?<=\b(?:to|could|can|might|may|would|should|i|you|he|she|they|we|it|people|patients|persons?|anyone|anybody|someone|somebody|ever|never|not|cant|dont|doesnt|didnt|did|does|do|many|women|men|mum|mom|dad|mother|father|husband|wife|who|often|or) )die\b|\bdie(?= (?:from|of|on|during|after|if|when|because|under|within|young|early|sooner|anyway|in (?:the |my |her |his |their )?(?:operation|surgery|hospital|theatre|sleep))\b|$)/);
export const DYING = long(/\b(?:dies|dying(?! to\b)|died|deaths?|mortality|fatalit(?:y|ies)|(?<=\b(?:be|is|are|was|were|it|this|that) )fatal|surviv(?:e|es|ed|al|ing)|kill(?:s|ed)? (?:me|us|her|him|them|you|people|patients)|morir\w*|muer(?:e|en|o|te|tes|tos?)|fallec\w*|mourir|meurt|meurent|mort(?:e|s|alite)?|deces|sterb\w*|stirbt|tod|todes\w*|mori(?:re|ro)|muoi\w*|morr(?:er|o|e|em)\w*|umrz\w*|umier\w*|smierc\w*|zgon\w*|muri(?:m|t)?|mor|moare|moarte\w*|olum(?!lu|suz)\w*|olmek\w*|olecek\w*)\b|死|去世|[过過]世/);
// Nobody dies of these: "I'm dying for a proper bath", "Me muero de ganas", "痛死了".
export const ONLY_SAID = new RegExp([
  "\\bd(?:ying|ied) (?:to|for|laughing|of (?:boredom|thirst|hunger|shame|embarrassment|curiosity|heat))\\b|\\b(?:scared|frightened|bored|worried|tired|sick) to death\\b|\\bzu tode (?:erschrocken|gelangweilt|betrubt)\\b",
  "\\bme (?:muero|moria) (?:de (?:ganas|dolor|dolores|hambre|sed|sueno|miedo|risa|verguenza|calor|frio|aburrimiento|cansancio)|por \\w+[aei]r)\\b",
  "\\bmeurs (?:d|de) (?:envie|ennui|impatience|faim|soif|fatigue|peur|honte|rire|chaud|froid)\\b|\\bmorte?s? de (?:fatigue|faim|soif|rire|peur|honte|trouille|froid)\\b",
  "\\bmuoio (?:dalla|dal|di) (?:voglia|fame|sete|sonno|noia|paura|caldo|freddo|vergogna|ridere|stanchezza|dolore|male)\\b|\\bda morire\\b",
  "\\bmorr\\w+ de (?:vontade|fome|sede|sono|medo|dor|dores|frio|calor|cansaco|rir|vergonha|tedio|saudades)\\b|\\bsterb\\w* vor\\b|\\bsterbens\\w+",
  "\\bumier\\w* ze? (?:nudow|glodu|ciekawosci|strachu|bolu|pragnienia|zmeczenia|smiechu)\\b|\\bmor de (?:dor|foame|sete|somn|frica|plictiseala|ras|curiozitate|nerabdare|durere|oboseala|frig|cald)\\b",
  "[累痛疼困饿餓渴急烦煩热熱冷忙吓嚇气氣笑闷悶]死|得要死|死板|死角|死活",
].join("|"), "g");
// "Ölür müyüm?" without its dots is "Is that all right?", so it is read as it was written.
export const DIES_IN_TURKISH = /(?<!(?:sıkıntı|merak|açlık|susuzluk|ağrı|acı|yorgunluk|korku|gülmek|utanç)[dt][ae]n )(?<!\p{L})öl(?:ür|üyor|dü|en|ebil|ece)/iu;
// The recovery desk can say whether they will sleep, and nobody here how dangerous that is.
export const ANAESTHETIC = /\bana?esthetic\b/, ITS_DANGER = /\b(?:risks?|risky|dangers?|dangerous|safe|wak(?:e|ing) up|wont wake|brain|dementia)\b/;

// Things people often ask about that the NHS never did, and the nearest questions it did.
export const NEVER_ASKED = [
  { find: /danc(?:e|es|ing)\b|ballroom|\bbail(?:ar|e|es|o|ando)\b|\bdans(?:er|en|ez|eze)\b|\bdans et\w*|\btanz(?:en|t)?\b|\bball(?:are|o)\b|\bdan[cs]ar\b|\btanczy|\btaniec|跳[^ ]{0,3}舞|[广廣][场場]舞/, closest: ["walk", "stand"] },
  { find: /\bswim|\bnadar\b|\bnager\b|\bschwimmen\b|\bnuotare\b|\bplywa|\binot\b|\bsa inot|\byuz(?:me|mek)\b|游[^ ]{0,3}泳/, closest: ["walk"] },
  { find: /\b(?:run|running(?! (?:hot|late|low|out|short|a (?:fever|temperature|high)))|runner|jog|jogging|marathon|correr|courir|joggen|correre|biega\w*|alerg|kosmak)\b|跑[^ ]{0,3}步|跑不[了動动]|慢跑/, closest: ["walk", "limp"] },
  { find: /\b(?:cycle|cycling|bike|bicycle|bicicletta|bicicleta|bici|velo|fahrrad|rad fahren|radfahren|rower\w*|bisiklet\w*)\b|自行[车車]|[骑騎](?:不[了成])?[车車]|[单單][车車]|[脚腳]踏[车車]/, closest: ["walk", "stairs"] },
  { find: /\b(?:tennis|tenis|badminton|bowls|bowling|football|futbol|futebol|fussball|calcio|cricket|squash|pickleball|sports?|deportes?|petanca|padel)\b|太[极極]|打[^ ]{0,3}球|踢球/, closest: ["walk", "limp"] },
  { find: /\b(?:ski|skiing|skate|skating|surf|surfing|sail|sailing|esquiar)\b|滑[雪冰]/, closest: ["walk", "stairs"] },
  { find: /\b(?:horse|riding|caballo|cabalgar|cheval|\w*equitation|reite[nt]?|pferde?n?|cavallo|\w*equitazione|cavalo|equitacao|cavalgar|kon(?:no|na|nej|iu|iach|iem)|calari\w*|ata? bin\w*)\b|[骑騎][马馬]/, closest: ["walk", "stand"] },
  { find: /\bladders?\b|climb(?:ing)? (?:a |the |up )?(?:mountain|hill|tree)|爬[^ ]{0,3}山|登山|爬梯子/, closest: ["stairs", "walk"] },
  { find: /\b(?:yoga|pilates|gym|squat|squatting|crouch|crouching|cuclillas|sentadillas|agach\w*)\b|蹲|瑜[伽珈]/, closest: { knee: ["kneel"], hip: ["socks"] } },
  { find: /\b(?:drive|driving|conducir|manejar|conduire|autofahren|auto fahren|guidare|conduzir|dirigir|prowadzic|conduc)\b|araba kullan|[开開](?:不了)?[车車]/, closest: ["transport"] },
  { find: /\b(?:fly|flying|flight to|(?<=\b(?:a|the|by|my|our|next) )plane|aeroplane|holiday|cruise|avion|volar|viaj(?:ar|e|es|o)|vacaciones|voyag(?:e|er|es)|(?:ver)?reisen|viaggi(?:o|are)?|podroz\w*|calator\w*|seyahat\w*)\b|[飞飛][机機]|旅[游遊行]|度假|出[国國]/, closest: ["transport", "walk"] },
  // English has a longer list for such wishes, in openly/wishes.js of the main page.
  { find: /\b(?:a (?:la )?(?:misa|iglesia|messe)|a leglise|in die kirche|zur (?:kirche|messe)|(?:a|in) (?:messa|chiesa)|a (?:missa|igreja)|do kosciola|na msze|la biserica|camiye)\b|教堂|[寺庙廟]/, closest: ["walk", "transport"] },
  { find: /\b(?:al (?:cine|teatro|cinema)|au (?:cinema|theatre)|ins (?:kino|theater|konzert)|a teatro|ao (?:cinema|teatro)|do (?:kina|teatru)|la (?:cinema|teatru)|sinemaya|tiyatroya|pescar(?:e)?|pesca|peche(?:r)?|angeln|lowic|wedkowac|na ryby|pescui\w*|balik tut\w*)\b|看(?:[电電]影|[戏戲])|[钓釣][鱼魚]/, closest: ["walk", "transport"] },
  { find: /\b(?:(?:salir|quedar) con (?:\w+ )?amig[oa]s|sortir avec (?:\w+ )?amie?s|mit (?:\w+ )?freund\w* (?:aus|weg|treff)\w*|uscire con (?:\w+ )?amic\w*|sair com (?:\w+ )?amig[oa]s|wychodzic z (?:\w+ )?przyjac\w*|ies cu (?:\w+ )?priet\w*|arkadas\w* (?:\w+ )?cik\w*)\b|朋友[^ ]{0,2}(?:出去|聚)/, closest: ["walk", "stand"] },
  { find: /麻[将將]|打牌|下棋/, closest: ["stand", "walk"] },
  { find: /\b(?:sex(?! only)|love life|make love|intimate|intimacy|sexo|tener relaciones|hacer el amor)\b|性生活|同房/, closest: ["pain", "night"] },
  { find: /cross my legs|sit cross|cruzar las piernas|[盘盤][^ ]{0,3}腿|二郎腿/, closest: ["pain", "stand"] },
  { find: /\b(?:carry|carrying|lifting|lift(?= (?:my|her|his|our|their|the|a|an|up|him|them|it|heavy|things|weights|boxes|shopping|bags|anything|something|some|grand\w*|children|kids|babies)\b)|(?<=\b(?:to|can|cant|cannot|couldnt|could|i|and|or|still|again|ever) )lift|en brazos|levantar (?:peso|cosas)|cargar)\b|抱(?:着|著|起|[不得]?[动動了])?(?:小|外)?[孙孫孩娃]|[提搬拎扛](?:[不得][动動了起])?(?:重|[东東]西|菜)|(?:[东東]西|菜)[也都就]?[提搬拎扛]不/, closest: ["shop", "work"] },
  { find: /\b(?:clots?|dvt|thrombosis)\b/, closest: ["readmitted"] },
  { find: DYING, closest: [] },
  { find: DIE, closest: [] },
  { find: ANAESTHETIC, closest: [] },
  { find: /\b(?:kneel|kneeling|pray|praying|arrodill\w*|de rodillas|rezar|\w?agenouill\w*|a genoux|hinknien|knien|inginocchi\w*|in ginocchio|ajoelh\w*|de joelhos|u?klek\w*|klecz\w*|ingenunch\w*|in genunchi|diz cok\w*|namaz\w*|secde\w*)\b|跪|拜佛|[祷禱]告/, joint: "hip", closest: ["socks", "stand"] },
  { find: /\ball fours\b|\bcrawl(?:ing)?\b|(?<=\b(?:on|onto|off|from) (?:the|a|my|our|his|her) )(?:carpet|rug|playmat)\b/, not: /trip|slip|stumbl|stain|caught|catch|\bfall|\bfell\b|walk|into bed|traffic|swim|\bfront\b|\bpool\b|\bstrokes?\b|\bskin\b/, joint: "hip", closest: ["socks", "stand"] },
  { find: /\b(?:garden|gardening|allotment|weeding|jardin\w*|huerto|potager|garten\w*|giardin\w*|orto|jardim|horta|ogrod\w*|gradin\w*|bahce\w*)\b|花[园園]|[园園][艺藝]|菜[园園地]|[种種](?:不[了成])?[花菜]/, joint: "hip", closest: ["work", "stand"], weak: true },
  { find: /\bgive way|gives way|giving way|\bfalling\b(?! asleep)|\bfalls?\b(?! asleep)|\bme falla\b|\bse me dobla\b|\bcaer(?:me|se)\b|\b(?:se derob\w*|tomber|\w*knicken|hinfallen|sturzen|cadere|cair|przewroc\w*|upasc|sa cad|dusmek\w*)\b|打[软軟]|(?:[髋髖胯腿]|[关關][节節])[^ ]{0,5}[软軟](?!骨)|[摔跌]倒/, not: IN_CASE, joint: "hip", closest: ["walk", "stairs"] },
  { find: /\b(?:grandchildren|grandkids|grandson|granddaughter|niet[oa]s?|petite?s? (?:enfants|fils|filles?)|enkel\w*|nipot\w*|net[oa]s?|wnu\w*|nepot\w*|torun\w*)\b|[孙孫][子女儿兒]/, joint: "hip", closest: ["stand", "walk"], weak: true },
  { find: /\b(?:socks?|tights|(?<!(?:compression|surgical|support|pressure|embolism|ted|flight) )stockings|shoes?|laces|dressed|toenails?|calcetin\w*|zapat\w*|cordones|vestir(?:me|se|mi|si)|pantalon\w*|chaussettes?|chaussures?|lacets|enfiler|socken|strumpf\w*|schuhe?|schnursenkel|anziehen|calzin[io]|calze|scarp[ae]|meias|sapatos?|calcar|skarpet\w*|buty|butow|ubrac|ubierac|sosete\w*|pantof\w*|imbrac\w*|cora[pb]\w*|ayakkabi\w*|giyin\w*)\b|[袜襪]子|穿(?:不[了上]|[個个])?[鞋衣]|鞋[也都]?穿不|鞋[带帶]|[裤褲]子|[剪修][^ ]{0,4}[趾指]甲/, not: /\bin (?:my|your|his|her|our|their) shoes\b/, joint: "knee", closest: ["wash"] },
];

// --- Whether to have the operation -------------------------------------------------------------------

// Whether to have it, and whether it is worth it, are not goals. The guide answers those.
export const ABOUT_THE_CHOICE = long(/\bwill (?:a |the |this |my |her |his )?(?:new )?(?:knee|hip|operation|surgery|it|that|this) (?:change|help|fix|make|give|let|do|be)\b|\bknow (?:what|if|whether)\b|\bwhat to (?:think|do)\b|\bnot sure\b|\bworth\b|\bshould (?:i|we|she|he|they|mum|mom|dad|my \w+)\b(?! (?:\w+ )?(?:ask|bring|expect|know|wear|eat|tell|say|prepare|practi[cs]e)\b)|good idea|right (?:thing|decision|choice)|\brecommend\w*(?! (?:me )?(?:an?|some|any|the|good) (?!(?:\w+ )?(?:knee|hip|operation|surgery|replacement)\b))|\bgo ahead\b(?! and\b| with (?!(?:it|this|that|surgery|(?:an?|the|my|her|his) (?:new )?(?:knee|hip|operation|op|surgery|replacement))\b))|what would you do|\bwould you (?:have|get|do) (?:it|the|a|this)\b|\bi should (?:have|get|do) (?:it|the|a|this)\b|\bdo i (?:really |even |actually )?need (?:it|(?:an?|the|this) (?:new )?(?:knee|hip|operation|op|replacement)|surgery)\b|\bam i (?:too|not too) (?:old|young|late|early)\b|\bsay (?:yes|no) to (?:it|the|this|surgery)\b|\bme opero\b|\bdebo (?:operar|poner)\w*|\b(?:necesito|tengo que|hace falta) (?:que me )?oper\w*|\bnecesito (?:la|esta|una) (?:operacion|protesis|(?:rodilla|cadera) nueva)\b|\bdemasiado (?:mayor|viej[oa]|joven|pronto|tarde)\b|\besper(?:ar|o) (?:otro|un|unos|mas)\b|\b(?:vale|merece) la pena\b|\bh(?:ago|acer|acerle) caso\b|\b(?:imprescindible|necesario|obligatorio) (?:que me )?oper\w*|\bdeberia\b|\bconviene\b|vaut (?:la peine|le coup|il)|\bdois je\b|\bdevrais\b|\bje dois (?:me faire oper|accepter l.?oper)\w*|\bme fasse oper\w*|\blohnt\b|\bsoll(?:te)? ich\b|\bne vale\b|\bdovrei\b|vale a pena|\bdeveria\b|\bdevo (?:fazer|ser|operar)\w*|\bwarto\b|\bpowin\w*|\bmerita\b|\bar trebui\b|\bdeger mi\b|\bolmali\b|值得|[应應][该該]|(?:[该該]不[该該]|要不要|需不需要|需要|用不用|有必要|是不是[该該要]|一定要|必[须須]|非[要得])[做动動开開换換]|[做换換]不[做换換]|非[做换換]不可|(?:胖|超重|[岁歲][数數]大|年[纪紀]大).{0,6}(?:可以|能)[^ ]{0,2}[做动動换換开開]|[听聽](?:医生|醫生|大夫|他|她)的|岁.{0,6}(?:太早|太年[轻輕]|太晚|太老)|[现現]在[做换換].{0,8}(?:[还還]是|再[做换換])|[做换換][还還]是不|再等(?:[一几幾半些]|等)/);
// "Would a new hip let me tie my shoes again?" But not "How many years will a new knee do?"
export const WILL_A_NEW_ONE_HELP = /(?<!\b(?:how|what|when|where|why|which|who)\b.{0,20})\b(?:will|would|can|could) (?:an? |the |this |my |her |his |having )?(?:new (?:knee|hip|joint)|(?:(?:new )?(?:knee|hip) )?(?:operation|surgery|replacement)) (?:change|help|fix|make|give|let|do|stop|mean)\b/;
export const IS_PHYSIO = /\b(?:is|will|would|does) (?:the |more |any )?physio\b/; // "Is physio worth it?", but "The physio says I should"
export const NAMES_THE_OPERATION = /oper|surg|cirug|chirurg|replac|ameliyat|zabieg|\bop\b|\bnew (?:knee|hip|joint)|\b(?:have|get|do|having|getting|doing) it\b|\bgo (?:ahead|for it)\b|手[术術]|[换換]|[开開]刀/;

// The same question in other languages: "¿Le ayudará una cadera nueva?" But "What will help after
// the operation?" is one for the evidence desk.
const WHAT = "(?<!\\b(?:que|qui|quien|was|wer|cosa|che|chi|quem|co|kto|ce|cine|ne|kim) (?:\\w+ ){0,2})";
const HELPS = "(?:ayudar(?:a|ia)|servir(?:a|ia)|cambiar(?:a|ia)|mejorar(?:a|ia)|solucionara|arreglara|va a (?:\\w+ )?(?:ayudar|cambiar|mejorar|solucionar|arreglar)\\w*|va (?:t )?(?:il |elle )?(?:\\w+ )?(?:changer|aider|arranger|ameliorer)|\\w*aidera(?:it)?|changera(?:it)?|arrangera|hilft|helfen|\\w*aiuter(?:a|ebbe)|servirebbe|cambiera|risolvera|ajudar(?:a|ia)?|resolver(?:a|ia)?|mudara|pomoze|zmieni|ajuta|schimba|rezolva|yardim\\w*|yarar|degistirir|duzeltir)";
const NEW_JOINT = "(?:(?:l|un|dell|all)?(?:anca|operazione|operation)|cadera|rodilla|operacion|protesis|hanche|genou|prothese|hufte|knie|ginocchio|protesi|quadril|joelho|operacao|protese|biodro|kolano|operacja|endoproteza|sold\\w*|genunchi\\w*|operati\\w*|kalca\\w*|diz\\w*|ameliyat\\w*|protez\\w*)";
export const WILL_IT_HELP = long(new RegExp(`${WHAT}\\b${HELPS}\\b.{0,30}\\b${NEW_JOINT}\\b|\\b${NEW_JOINT}\\b.{0,30}${WHAT}\\b${HELPS}\\b|(?:[髋髖膝]|[关關][节節]|手[术術]).{0,10}(?:[帮幫]|改善|解[决決])`));

// "What if I don't have it?"
export const WHAT_IF = /^(?:and |but |so )?(?:what (?:if|happens)|y (?:que )?si|que (?:pasa|pasaria) si|et si|que se passe|e se|cosa succede|was (?:ist|passiert)|und wenn|a (?:co )?jesli|co (?:jesli|sie stanie)|si daca|ce se intampla|dar daca|ya)\b|[如]果|会怎|會怎/;

// --- Whom and what a sentence is about --------------------------------------------------------------

// "You say 37 of 100" is about our figures.
export const OF_OURS = /\b\d+ (?:of|in|out of|von|de|su|z|din) (?:every )?100\b|\b(?:you|it|this|page|site|website) (?:say|says|said|claim|claims)\b|你[们們]?[说說写寫]|[网網][站页頁]|\d+%/;
// The same in the other languages: "Ustedes dicen ocho. ¿Es verdad?"
export const OF_OURS_ELSEWHERE = /\b(?:sie (?:sagen|schreiben)|ustedes dicen|usted dice|vous (?:dites|ecrivez)|voi dite|dite voi|panstwo (?:mowia|pisza)|piszecie|mowicie|voces dizem|aqui diz|(?:dumneavoastra|voi) spuneti|siz\w* .{0,30}(?:diyorsunuz|yaziyorsunuz))\b/;
// What to eat only a doctor can tell, also with one of these on their mind: "Can I drink wine with my tablets?"
// Next to another topic food is not what they ask about: "How do I carry my breakfast with crutches?"
export const EATING_AND = new Set(["painkillers", "pain", "feeling sick", "clots", "stitches", "wound", "bleeding", "swelling", "bruising", "sleeping", "insomnia", "recovery", "strength", "physiotherapy", "exercise before the operation", "full knee", "partial knee"]);
// "I live alone" asks for nothing. "First days at home" does.
export const ABOUT_US = /\b(?:i|im|ive|id|me|my|we|our|us|he|she|his|her|hes|shes|mum|mom|dad|husband|wife)\b/;
// In the other languages a verb often says who it is about: "duermo mal". So there it is only a request when it is
// very short and has none of these, nor a goal or a wish: "pétanque avec une prothèse de genou".
export const ABOUT_US_ELSEWHERE = /\b(?:me|mis?|no|yo|nos|estoy|tengo|vivo|duermo|ando|sigo|je|j|m|mon|ma|mes|ne|n|pas|ich|mir|mich|mein\w*|nicht|kein\w*|mi[ao]|ho|non|sono|meu|minha|nao|estou|tenho|moj\w*|mnie|nie|mam|jestem|imi|mea|nu|am|sunt|benim|bana|degil|\w+(?:yorum|iyor))\b|[我他她没沒不了疼痛]/;

// Age, home, what the doctor found and the operation itself tell us about the person. They
// are not goals either.
export const ABOUT_THE_PERSON = long(/\bbone on bone\b|\barthritis\b|\bx ?rays?\b|\b(?:doctor|surgeon|consultant|specialist|gp|physio)s? (?:says?|said|thinks?|told|reckons?)\b|\b(?:im|i am|he is|she is|hes|shes) \d+\b|years old|\blives? alone\b|\bliving alone\b|\b(?:need|needs|having|have|has|get|getting|offered|told|waiting for|booked) (?:to have )?(?:a |an |my |his |her |the )?(?:\w+ )?(?:new |second |replacement )?(?:knee|hip|operation|surgery|replacement)\b|\b(?:operar|operan|operacion|operer|operation|operieren|operiert|operare|operar|operacao|operowa\w*|operacj\w*)\b|手术|手術/);
