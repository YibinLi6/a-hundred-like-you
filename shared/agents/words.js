// Matches everyday words to the questions the NHS asked, without AI. The English words come
// from the catalogue. This file adds the company they must keep: "again" is about a second
// operation only next to an operation, and "blood" is not about bleeding in "blood clot".
// other-languages.js has fewer words, for nine more languages.

import { isOnlyTheChoice } from "./background.js";
import { languageOf } from "./language.js";
import { OTHER_LANGUAGES } from "./other-languages.js";
import { clauses, contentWords, fold, withoutOpening } from "./quotes.js";

const suffixOf = (id) => id.slice(id.indexOf("-") + 1);
/** What people could do, as short as the page says it: "could kneel down and get up again". */
export const inShort = ({ can }) => can.replace(/ easily or with a little difficulty$/, "");
const phrase = (word) => new RegExp(`(?<![a-z0-9])${fold(word).text.replace(/ /g, "\\s+")}(?![a-z0-9])`);

// More ways to say the same thing than the catalogue lists.
const MORE = {
  kneel: ["on my knees", "hands and knees", "down on one knee"],
  pain: ["painkiller", "painkillers", "throbbing", "pain free"],
  night: ["sleepless", "good night s rest"],
  wash: ["wash myself", "clean myself"],
  stand: ["armchair", "settee", "out of a chair", "out of my chair", "rise from"],
  walk: ["wander", "on my feet", "walk far", "go far", "get far", "walker", "footpath", "postbox", "post box", "get about", "getting about", "out and about", "round the block", "a mile", "miles"],
  limp: ["limps", "waddle"],
  work: ["chores", "vacuum", "ironing", "decorating", "back to work", "my work"],
  giveway: ["gave way", "lets me down", "let me down", "collapse", "falls"],
  shop: ["grocery", "food shopping"],
  stairs: ["staircase", "stairwell"],
  socks: ["put my shoes on", "toenail", "boots"],
  sudden: ["stabs", "stab", "jolt", "jolts", "sudden pain", "sudden pains", "sharp pain", "sharp pains"],
  urine: ["pass water", "passing water", "urinate", "urinating", "urination"],
  readmitted: ["back into hospital"],
  again: ["another replacement", "operated on again", "operation again"],
};

// Words that count only in some company (only), or not in some (not). A weak word gives way
// to any other match in the same clause: "walk round the garden" is about walking.
const COMPANY = {
  again: { only: /operat|surg|replac|theatre/ },
  better: { weak: true, not: /better (?:off|not|to)|had better|know better/ },
  worth: { only: /(?!)/ },
  improve: { weak: true },
  improvement: { weak: true },
  happy: { weak: true, only: /happy with|happy about|be happy/ },
  success: { weak: true },
  knees: { only: /(?:on|onto|off|down on) (?:my |his |her |their |your |both |the )?knees/ },
  floor: { only: /(?:on|off|onto|to|from) the floor/ },
  garden: { weak: true },
  grandchildren: { weak: true },
  grandkids: { weak: true },
  trust: { only: /trust (?:my|her|his|the knee|this|that|it|your)/ },
  fall: { not: /fall asleep|fall ill/ },
  falling: { not: /falling asleep/ },
  stick: { weak: true },
  cane: { weak: true },
  shop: { not: /work\w* (?:in|at) (?:a|the|my) (?:\w+ )?shop|shop (?:assistant|floor)/ },
  steps: { not: /(?:next|first|small|baby) steps|\d steps|steps a day/ },
  work: { not: /(?:it|this|that|operation|surgery|knee|hip|they|one|anything|nothing) (?:\w+ )?work\b|\b(?:do|does|did) (?!i\b|we\b|you\b|he\b|she\b|mum\b|mom\b|dad\b|people\b|patients\b|(?:my|your|his|her|our|their) (?:(?:usual|normal|own|everyday|daily|regular|old) )?work\b)(?:\w+ ){1,4}work\b/ },
  drug: { only: /allerg|react|sick|side effect/ },
  reaction: { only: /allerg|drug|medicine|tablet|anaesthetic|anesthetic|to the/ },
  painkiller: { not: /allerg|react|sick/ },
  morphine: { only: /allerg|react|sick|side effect/ },
  blood: { not: /blood (?:clot|pressure|test|sugar|thinner)/ },
  bed: { weak: true, not: /(?:in|into|out of) (?:\w+ )?bed/ },
  night: { not: /hospital|ward/ },
  nights: { not: /hospital|ward|some nights/ },
  "get up": { not: /get up (?:(?:and|or) down )?(?:(?:the|those|these|my|a) )?(?:stairs|steps|hill)|get up (?:in|at|during)/ },
  toilet: { weak: true },
  pain: { weak: true }, painful: { weak: true }, hurt: { weak: true }, hurts: { weak: true }, hurting: { weak: true },
  ache: { weak: true }, aching: { weak: true }, sore: { weak: true }, painkillers: { weak: true }, "pain free": { weak: true },
  sharp: { weak: true }, sudden: { weak: true },
};

// A pain somewhere else is not the joint's.
const PAINS = new Set(["pain", "sudden"]);
const ELSEWHERE = /\b(?:chest|heart|(?:my|her|his|the) back|back (?:pain|aches?|hurts?)|backache|neck|head|headaches?|shoulders?|stomach|tummy|arms?|hands?|wrists?)\b/;

// Nobody counted this here, in any language we know words of.
const DYING = /\b(?:die|dying|died|death|survive|anaesthetic|anesthetic|morir\w*|muer(?:e|en|o|te|tes|tos?)|fallec\w*|mourir|meurt|meurent|mort(?:e|s|alite)?|deces|sterb\w*|stirbt|tod|todes\w*|mori(?:re|ro)|muoi\w*|morr(?:er|o|e|em)\w*|umrz\w*|umier\w*|smierc\w*|zgon\w*|muri(?:m|t)?|mor|moare|moarte\w*|olum(?!lu|suz)\w*|olmek\w*|olecek\w*)\b|死|去世|[过過]世/;

// Who gets to see what a visitor taps or writes.
const PRIVACY = /\bwho (?:else )?(?:can |will |could )?(?:sees?|reads?|gets?|knows?|has) (?:my|this|that|what i|the answers)\b|\bwhere (?:do|does|will|is|are) (?:my|this|that|what i|it) .{0,30}\b(?:go|sent|stored|kept|saved)\b|\b(?:is|are|stays?) (?:this|that|it|my \w+|what i \w+) (?:\w+ )?(?:private|safe with you|confidential|anonymous)\b|\bdo you (?:keep|store|save|share|sell)\b|\bprivacy\b|\bprivacidad\w*|\bquien (?:puede )?(?:ve|ver|lee|leer)\b|\bconfidentialite\b|\bqui (?:peut )?(?:voit|voir|lit|lire)\b|\bdatenschutz\w*|\bwer (?:kann )?(?:sieht|sehen|liest)\b|\bchi (?:puo )?(?:vede|vedere|legge)\b|\bprivacidade\b|\bquem (?:pode )?(?:ve|ver|le|ler)\b|\bprywatn\w*|\bkto (?:moze )?(?:widzi|zobaczy\w*|czyta)\b|\bconfidential\w*|\bcine (?:poate )?(?:vede|vedea|citeste)\b|\bgizli\w*|\bkim (?:gor|oku)\w*|隐私|隱私|[谁誰](?:能|会|會|可以)?看/;

// Things people often ask about that the NHS never did, and the nearest questions it did.
const NEVER_ASKED = [
  { find: /danc(?:e|es|ing)\b|ballroom|\bbail(?:ar|e|o)\b|\bdans(?:er|en|ez|eze)\b|\bdans et\w*|\btanz(?:en|t)?\b|\bball(?:are|o)\b|\bdan[cs]ar\b|\btanczy|\btaniec|跳舞/, closest: ["walk", "stand"] },
  { find: /\bswim|\bnadar\b|\bnager\b|\bschwimmen\b|\bnuotare\b|\bplywa|\binot\b|\bsa inot|\byuz(?:me|mek)\b|游泳/, closest: ["walk"] },
  { find: /\b(?:run|running(?! (?:hot|late|low|out|short|a (?:fever|temperature|high)))|runner|jog|jogging|marathon|correr|courir|joggen|correre|biega\w*|alerg|kosmak)\b|跑步/, closest: ["walk", "limp"] },
  { find: /\b(?:cycle|cycling|bike|bicycle|bicicletta|bicicleta|bici|velo|fahrrad|rad fahren|radfahren|rower\w*|bisiklet\w*)\b|自行[车車]|[骑騎][车車]/, closest: ["walk", "stairs"] },
  { find: /\b(?:tennis|tenis|badminton|bowls|bowling|football|futbol|futebol|fussball|calcio|cricket|squash|pickleball|sports?|deportes?)\b/, closest: ["walk", "limp"] },
  { find: /\b(?:ski|skiing|skate|skating|surf|surfing|sail|sailing)\b/, closest: ["walk", "stairs"] },
  { find: /\b(?:horse|riding)\b/, closest: ["walk", "stand"] },
  { find: /\bladders?\b|climb(?:ing)? (?:a |the |up )?(?:mountain|hill|tree)/, closest: ["stairs", "walk"] },
  { find: /\b(?:yoga|pilates|gym|squat|squatting|crouch|crouching)\b/, closest: { knee: ["kneel"], hip: ["socks"] } },
  { find: /\b(?:drive|driving|conducir|conduire|autofahren|auto fahren|guidare|conduzir|dirigir|prowadzic|conduc)\b|araba kullan|[开開][车車]/, closest: ["transport"] },
  { find: /\b(?:fly|flying|flight to|plane|aeroplane|holiday)\b/, closest: ["transport", "walk"] },
  { find: /\b(?:sex|make love|intimate|intimacy)\b/, closest: ["pain", "night"] },
  { find: /cross my legs|sit cross/, closest: ["pain", "stand"] },
  { find: /\b(?:carry|carrying|lift|lifting)\b/, closest: ["shop", "work"] },
  { find: /\b(?:clots?|dvt|thrombosis)\b/, closest: ["readmitted"] },
  { find: DYING, closest: [] },
  { find: /\b(?:kneel|kneeling|pray|praying)\b/, joint: "hip", closest: ["socks", "stand"] },
  { find: /\b(?:garden|gardening|allotment|weeding)\b/, joint: "hip", closest: ["work", "stand"], weak: true },
  { find: /\bgive way|gives way|giving way|\b(?:fall|falling|falls)\b(?! asleep)/, joint: "hip", closest: ["walk", "stairs"] },
  { find: /\b(?:grandchildren|grandkids|grandson|granddaughter)\b/, joint: "hip", closest: ["stand", "walk"], weak: true },
  { find: /\b(?:socks?|tights|stockings|shoes?|laces|dressed|toenails?)\b/, joint: "knee", closest: ["wash"] },
];

// The words for the two joints: in folded text, and as written for scripts that lose their
// vowel signs when folded.
const JOINTS = {
  knee: {
    folded: /\bknees?\b|\bkneecaps?\b|\btkr\b|\brodillas?\b|\bgenoux?\b|\bknie[ns]?\b|\bknie(?:gelenk|prothes|operation|schmerz|ersatz|op\b|tep\b)|\bginocchi[oa]?\b|\bjoelhos?\b|\bkolan\w*|\bgenunchi\w*|\bdiz(?:im\w*|ler\w*|i|e|de|den)?\b/,
    written: /колен|колін|膝|무릎|घुटन[ाेो]|ਗੋਡ[ਾੇਿ]|হাঁটু|ઘૂંટણ|ઢીંચણ|முழங்கால|گھٹن[اےو]|ركب[ةتن]|زانو|γόνατ|γονάτ/u,
  },
  hip: {
    folded: /\bhips?\b(?! hop)|\bthr\b|\bcaderas?\b|\bhanches?\b|\bhuft\w*|\b(?:l|un|all|dell|nell|sull)?ancas?\b|\bquadril\b|\bbiodr\w*|\bsold(?:ul|ului|uri)\b|\bheup(?:en)?\b|\bkalca\w*/,
    written: /бедр|тазобедр|стегн|[髋髖]|股関節|고관절|कूल्ह|ਚੂਲ[ਾੇ]|নিতম্ব|થાપ[ાો]|இடுப்பு|کولہ|ورك|لگن|[șş]old|ισχί/iu,
  },
};

// Whether to have it, and whether it is worth it, are not goals. The guide answers those.
const ABOUT_THE_CHOICE = /\bwill (?:a |the |this |my |her |his )?(?:new )?(?:knee|hip|operation|surgery|it|that|this) (?:change|help|fix|make|give|let|do|be)\b|\bknow (?:what|if|whether)\b|\bwhat to (?:think|do)\b|\bnot sure\b|\bworth\b|\bshould (?:i|we|she|he|they|mum|mom|dad|my \w+)\b(?! (?:\w+ )?(?:ask|bring|expect|know|wear|eat|tell|say|prepare|practi[cs]e)\b)|good idea|right (?:thing|decision|choice)|\brecommend\w*(?! (?:me )?(?:an?|some|any|the|good) (?!(?:\w+ )?(?:knee|hip|operation|surgery|replacement)\b))|\bgo ahead\b|what would you do|\bwould you (?:have|get|do) (?:it|the|a|this)\b|\bi should (?:have|get|do) (?:it|the|a|this)\b|\bdo i (?:really )?need (?:it|(?:an?|the|this) (?:new )?(?:knee|hip|operation|replacement)|surgery)\b|\bam i (?:too|not too) (?:old|young|late|early)\b|\bsay (?:yes|no) to (?:it|the|this|surgery)\b|\bme opero\b|\bdebo (?:operar|poner)\w*|\b(?:vale|merece) la pena\b|\bdeberia\b|\bconviene\b|vaut (?:la peine|le coup|il)|\bdois je\b|\bdevrais\b|\blohnt\b|\bsoll(?:te)? ich\b|\bne vale\b|\bdovrei\b|vale a pena|\bdeveria\b|\bdevo (?:fazer|ser|operar)\w*|\bwarto\b|\bpowin\w*|\bmerita\b|\bar trebui\b|\bdeger mi\b|\bolmali\b|值得|应该|應該/;

// The same question in other languages: "¿Le ayudará una cadera nueva?" But "What will help after
// the operation?" is one for the evidence desk.
const WHAT = "(?<!\\b(?:que|qui|was|cosa|che|co|ce|ne) (?:\\w+ ){0,2})";
const HELPS = "(?:ayudar(?:a|ia)|servir(?:a|ia)|cambiar(?:a|ia)|mejorar(?:a|ia)|solucionara|arreglara|\\w*aidera(?:it)?|changera(?:it)?|arrangera|hilft|helfen|\\w*aiuter(?:a|ebbe)|servirebbe|cambiera|risolvera|ajudar(?:a|ia)?|resolver(?:a|ia)?|mudara|pomoze|zmieni|ajuta|schimba|rezolva|yardim\\w*|yarar|degistirir|duzeltir)";
const NEW_JOINT = "(?:cadera|rodilla|operacion|protesis|hanche|genou|operation|prothese|hufte|knie|anca|ginocchio|operazione|protesi|quadril|joelho|operacao|protese|biodro|kolano|operacja|endoproteza|sold\\w*|genunchi\\w*|operati\\w*|kalca\\w*|diz\\w*|ameliyat\\w*|protez\\w*)";
const WILL_IT_HELP = new RegExp(`${WHAT}\\b${HELPS}\\b.{0,30}\\b${NEW_JOINT}\\b|\\b${NEW_JOINT}\\b.{0,30}${WHAT}\\b${HELPS}\\b|(?:[髋髖膝]|[关關][节節]|手[术術]).{0,10}(?:[帮幫]|改善|解[决決])`);

// What only the sheet, the visitor's hospital, the recovery desk or the evidence desk can
// answer, and what the page itself can: what it shows. Apart from the sheet these count in
// questions only: "my hospital told me" is none.
const ASKS = {
  sheet: /\bquestions? (?:for (?!you)|to (?:ask|take)|i (?:can|could|should) ask)|\bwhat (?:should|can|could|do|does|shall) (?:i|we|she|he|they|mum|mom|dad|my \w+) (?:need to |have to )?ask\b|\bwrite (?:me )?(?:the|my|a) (?:sheet|questions|list)\b/,
  hospital: /\b(?:my|our|her|his|their) (?:own |local )?hospital\b/,
  recovery: /\b(?:prepare|get ready|getting ready)\b|\b(?:first|early) (?:few )?(?:days?|nights?|weeks?|months?)\b|\bat home (?:after|in)\b|\bwhat (?:do|will|should|would) i need\b|\bhow (?:do|can|will|should) i (?:manage|cope|get (?:up|down|in|out|dressed)|wash|shower|sleep)\b|\bwhen (?:can|may|will) i\b/,
  evidence: /\b(?:what|anything|something) (?:that )?(?:can |could |will |would |might |really )?helps?\b|\bwhat can i do\b|\bhow (?:can|could|do) i (?:\w+ ){0,3}(?:better|improve|learn|practi[cs]e|train)\b|\bresearch\b|\bevidence\b|\bstud(?:y|ies)\b|\btrials?\b|\bexercis\w*|\bphysio\w*/,
  meaning: /\bwhat (?:do|does|did) (?:this|that|it|these|those|they|the \w+|\d+(?: (?:of|out of|in) \d+)?) (?:\w+ )?(?:mean|say|tell)\b|\bwhat (?:this|that|it|the \w+) means?\b|\bmeans? (?:for|to) (?:me|us|her|him|my|our|mum|mom|dad)\b|\bi (?:dont|do not|cant|cannot) (?:understand|follow|get (?:it|this|that))\b|\bexplain (?:this|that|it|the|to me)\b|\bwhat am i (?:looking at|seeing)\b/,
  compare: /\bis (?:that|this|it|\d+(?: (?:of|out of|in) \d+)?) (?:(?:a|very|really|quite|any) )*(?:good|bad|lot|much|many|few|little|low|high|normal|usual|average|common)\b(?! idea| hospital| surgeon)|\bhow (?:good|bad) is (?:that|this|it)\b/,
  went: /\bhow (?:did|was|were|well|good|is|are|has|have)\b|\b(?:what|how) about\b|\bresults?\b|\bany good\b/,
};
// What people ask about the page itself: whose it is, where its figures come from, who is
// answering, and what it is for.
const ASKS_ABOUT_THE_PAGE = {
  owner: /\b(?:is|are) (?:this|that|it|you) (?:\w+ ){0,5}nhs\b|\bdoes the nhs (?:run|own|make|pay for) (?:this|it)\b|\bwho (?:is behind|runs?|made|makes|built|owns?|created|is responsible for) (?:this|the (?:page|site|website)|it)\b|\bwho are you (?:with|from)\b|\b(?:is|are) (?:this|that|it|you) (?:the |my |an? )?(?:hospitals?|trusts?|official)(?: own| nhs| official)* (?:page|site|website|desk)\b|\b(?:is this|are you)(?: from| with| at)? (?:the |my )?(?:hospital|trust)$/,
  source: /\bwhere (?:do|does|did|are|is|have) (?:\w+ ){0,3}(?:numbers?|figures?|data|answers|information|this|that|these|it|they) (?:\w+ ){0,2}from\b|\bwhere (?:did|do) you get (?:this|that|these|the|your)\b|\bhow do you know(?: (?:this|that|all this))?$|\bwhat(?:s| is| are) (?:the|your) sources?\b|\bwho (?:are|were) (?:these|those|the) (?:people|hundred|100)\b|\bhow (?:old|recent) (?:is|are) (?:the|this|these|your) (?:numbers?|figures?|data|answers)\b/,
  guide: /\b(?:are|r) you (?:(?:an?|the|really|just|actually) )*(?:real|human|person|robot|bot|chatbot|machine|computer|ai|doctor|nurse|surgeon|chatgpt)\b|\b(?:who|what) are you$|\b(?:talking|speaking|chatting|writing) (?:to|with) (?:an? |the )?(?:real |actual )?(?:human|person|robot|bot|machine|computer|ai|doctor|nurse)\b/,
  page: /^(?:so |and |ok |hello |hi )?what(?:s| is) (?:this|that|it)(?: (?:page|site|website|desk|thing|place|here|about|for|all about))*$|\bwhat (?:is|does) this (?:page|site|website|desk) (?:for|about|do|show)\b|\bwhat can (?:you|i|we) do (?:here|with this|on this (?:page|site)|for me)\b|\bwhat can you do$|\bwhat do you do$|\bhow (?:does|do) (?:this|it) (?:page |site |website )?works?\b|\bhow do i (?:use this|start|begin)\b/,
};
const QUESTION = /[?？؟]\s*$|^\s*(?:what|how|which|when|can|could|is|are|does|do|will|should|tell|show|find|explain)\b/i;
const SHORT = 60; // characters; so short a message is a request even without a question mark

// Age, home, what the doctor found and the operation itself tell us about the person. They
// are not goals either.
const ABOUT_THE_PERSON = /\bbone on bone\b|\barthritis\b|\bx ?rays?\b|\b(?:doctor|surgeon|consultant|specialist|gp|physio)s? (?:says?|said|thinks?|told|reckons?)\b|\b(?:im|i am|he is|she is|hes|shes) \d+\b|years old|\blives? alone\b|\bliving alone\b|\b(?:need|needs|having|have|has|get|getting|offered|told|waiting for|booked) (?:to have )?(?:a |an |my |his |her |the )?(?:\w+ )?(?:new |second |replacement )?(?:knee|hip|operation|surgery|replacement)\b|\b(?:operar|operan|operacion|operer|operation|operieren|operiert|operare|operar|operacao|operowa\w*|operacj\w*)\b|手术|手術/;

const requestsIn = (text) => String(text).split(/(?<=[.!?。！？؟])\s*|\n+/).filter((sentence) => QUESTION.test(sentence) || text.trim().length <= SHORT);

export class Words {
  /** The code of the language the texts are in. Null counts as English. */
  language = null;

  constructor(catalogue) {
    this.questions = catalogue.questions;
    this.byId = new Map(this.questions.map((question) => [question.id, question]));
    this.lists = new Map(this.questions.map((question) => [
      question.id,
      [...new Set([...question.words, ...(MORE[suffixOf(question.id)] || [])])].map((word) => ({ word, find: phrase(word) })),
    ]));
    // The question in the catalogue's own words: its name, and what people could do.
    this.phrases = this.questions.flatMap((question) => [question.name, inShort(question)].map((words) => ({ question, words: ` ${fold(words).text} ` })));
  }

  /** The joint a text is about, in any language we know the word in, or null. */
  jointIn(text) {
    const folded = fold(text).text;
    const written = String(text).normalize("NFC");
    const [knee, hip] = [JOINTS.knee, JOINTS.hip].map((words) => words.folded.test(folded) || words.written.test(written));
    if (knee && hip) {
      const operated = /(?:new|replace\w*|replacement of the|operat\w* on (?:my|the|her|his)) (?:left |right )?(knee|hip)|(knee|hip) (?:replac|operat|surg)/.exec(folded);
      return operated ? operated[1] || operated[2] : null;
    }
    return knee ? "knee" : hip ? "hip" : null;
  }

  /**
   * Takes over the language somebody wrote in. A few words such as "stairs please" are too few
   * to tell, so they leave it as it was.
   */
  hear(text) {
    this.language = languageOf(text)?.code ?? this.language;
  }

  get english() {
    return this.language === null || this.language === "en";
  }

  /** True when this file knows words of the language, so that a claim can be checked. */
  get knowsLanguage() {
    return this.english || Object.hasOwn(OTHER_LANGUAGES, this.language);
  }

  /**
   * What a text asks for, first things first: "sheet", "hospital", "recovery" and "evidence" for
   * who can answer it, "compare" and "meaning" when it asks whether what the page shows is much,
   * or what it means.
   */
  asksFor(text) {
    const questions = requestsIn(text);
    return ["sheet", "hospital", "recovery", "evidence", "compare", "meaning"].filter((what) => this.#asks(what, what === "sheet" ? [text] : questions));
  }

  // While the language is not clear, the words of all languages count.
  #asks(what, texts) {
    const others = Object.entries(OTHER_LANGUAGES).filter(([code]) => code === this.language || this.language === null).map(([, { asks }]) => asks);
    const lists = this.english ? [{ ...ASKS, ...ASKS_ABOUT_THE_PAGE }, ...others] : others;
    return texts.some((text) => lists.some((asks) => asks[what].test(fold(text).text)));
  }

  /** True for "How did it go for people there?" and the like. */
  asksHowItWent(text) {
    return this.#asks("went", requestsIn(text));
  }

  /** True for "Who sees what I tap?" and other questions about where their words go. */
  asksAboutPrivacy(text) {
    return requestsIn(text).some((question) => PRIVACY.test(fold(question).text));
  }

  /** Whether they ask about the page itself: "owner", "source", "guide", "page", or null. */
  asksAboutThePage(text) {
    return Object.keys(ASKS_ABOUT_THE_PAGE).find((what) => this.#asks(what, requestsIn(text))) ?? null;
  }

  /** True for a question about dying, or about the anaesthetic. */
  asksAboutDying(text) {
    return requestsIn(text).some((question) => DYING.test(fold(question).text));
  }

  isAboutTheChoice(text) {
    const folded = fold(text).text;
    return ABOUT_THE_CHOICE.test(folded) || WILL_IT_HELP.test(folded);
  }

  /** True for "Should I have it done?", and not for "Should I do exercises before the operation?" */
  asksWhetherToOperate(text) {
    return this.isAboutTheChoice(text) && isOnlyTheChoice(text);
  }

  // True for "I'm 71", "I live alone", "They say I need a new hip".
  isAboutThePerson(text) {
    return ABOUT_THE_PERSON.test(fold(text).text);
  }

  /** How well a clause fits a question: "strong", "weak" or null. */
  fit(id, clause, language = this.language) {
    const folded = fold(clause).text;
    const other = (language ?? "en") === "en" ? null : OTHER_LANGUAGES[language] ?? {};
    const isElsewhere = PAINS.has(suffixOf(id)) && (other ? other.elsewhere : ELSEWHERE)?.test(folded) && !this.jointIn(clause);
    if (isElsewhere) return null;
    if (other) return other.goals?.[suffixOf(id)]?.test(folded) ? "strong" : null;
    let best = null;
    for (const { word, find } of this.lists.get(id) || []) {
      if (!find.test(folded)) continue;
      const rule = COMPANY[word];
      if (rule?.only && !rule.only.test(folded)) continue;
      if (rule?.not && rule.not.test(folded)) continue;
      if (!rule?.weak) return "strong";
      best = "weak";
    }
    return best;
  }

  /** The nearest questions for something nobody was asked about, or null when it was not that. */
  neverAsked(clause, joint, { weak = true } = {}) {
    const entry = this.#neverAskedEntry(clause, joint, weak);
    if (!entry) return null;
    const closest = Array.isArray(entry.closest) ? entry.closest : entry.closest[joint] || [];
    return closest.map((suffix) => `${joint}-${suffix}`).filter((id) => this.byId.has(id));
  }

  #neverAskedEntry(clause, joint, weak) {
    const folded = fold(clause).text;
    return NEVER_ASKED.find((item) => (!item.joint || item.joint === joint) && (weak || !item.weak) && item.find.test(folded));
  }

  // The word in a clause that names what nobody was asked about: "dancing".
  #topicOf(clause, joint) {
    const { text, at } = fold(clause);
    const { index, 0: found } = this.#neverAskedEntry(clause, joint, true).find.exec(text);
    const start = text.lastIndexOf(" ", index) + 1;
    const end = `${text} `.indexOf(" ", index + found.length - 1);
    return clause.slice(at[start], (at[end] ?? clause.length) || clause.length).replace(/[\s\p{P}]+$/u, "");
  }

  /** Every question of a joint that fits a clause. Strong matches push weak ones out. */
  questionsIn(clause, joint, language = this.language) {
    const fits = this.questions.filter((question) => question.joint === joint).map((question) => [question.id, this.fit(question.id, clause, language)]);
    const strong = fits.filter(([, fit]) => fit === "strong").map(([id]) => id);
    if (strong.length) return { ids: strong, strong: true };
    // A weak match is the first in catalogue order: goals come before worries.
    return { ids: fits.filter(([, fit]) => fit === "weak").map(([id]) => id).slice(0, 1), strong: false };
  }

  /**
   * Reads a text without AI.
   * Returns { goals: [{ question, quote, strong }], unasked: [{ quote, closest }] }.
   * Quotes are stretches of the text.
   */
  match(text, joint, language = this.language) {
    const goals = new Map();
    const unasked = [];
    for (const clause of clauses(text)) {
      const quote = withoutOpening(clause).text;
      const { ids, strong } = this.questionsIn(clause.text, joint, language);
      if (this.isAboutTheChoice(clause.text) && !strong) continue;
      const closest = this.neverAsked(clause.text, joint, { weak: !strong });
      if (closest && !(strong && ids.some((id) => !closest.includes(id)))) {
        unasked.push({ quote, closest });
        continue;
      }
      for (const question of ids) {
        const known = goals.get(question);
        if (!known || (strong && !known.strong)) goals.set(question, { question, quote, strong });
      }
    }
    return { goals: [...goals.values()], unasked };
  }

  /**
   * What a short request such as "kneeling" is about, in any language we know words of:
   * { asked: [ids], unasked: [{ topic, closest: [ids] }] }. unasked holds what nobody was asked
   * about, such as "dancing". Both are empty when it names nothing.
   */
  readRequest(text, joint) {
    const joints = joint ? [joint] : ["knee", "hip"];
    const fits = (id) => !joint || this.byId.get(id).joint === joint;
    const inFull = this.#inFull(text).filter(fits);
    // "knee-pain" is an id here, "my knee pain at night" is not.
    const apart = String(text).replace(/(knee|hip) (?=[a-z])/gi, "$1, ");
    const ids = inFull.length ? inFull : joints.flatMap((one) => this.idsIn(apart, one)).filter(fits);
    if (ids.length) return { asked: [...new Set(ids)], unasked: [] };
    for (const language of new Set([this.language, "en", ...Object.keys(OTHER_LANGUAGES)])) {
      const found = joints.map((one) => this.match(text, one, language));
      const asked = found.flatMap(({ goals }) => goals.map(({ question }) => question));
      const unasked = asked.length ? [] : found.flatMap((one, i) => one.unasked.map(({ quote, closest }) => ({ topic: this.#topicOf(quote, joints[i]), closest })));
      if (asked.length || unasked.length) return { asked, unasked };
    }
    return { asked: [], unasked: [] };
  }

  // The questions whose own words stand in a text. "Walk without a limp" is not also "Walk ...".
  #inFull(text) {
    const folded = ` ${fold(text).text} `;
    const found = this.phrases.filter(({ words }) => folded.includes(words));
    return found.filter(({ words }) => !found.some((other) => other.words !== words && other.words.includes(words))).map(({ question }) => question.id);
  }

  /**
   * The catalogue ids named in whatever a model wrote in a field: "knee-kneel",
   * "kneel", "knee-kneel = Kneel down and get up again; knee-pain = ...".
   */
  idsIn(field, joint = null) {
    const text = String(field ?? "").toLowerCase();
    const full = [...text.matchAll(/(?<![a-z])(knee|hip)[-_ ]([a-z]+)(?![a-z])/g)].map((match) => `${match[1]}-${match[2]}`).filter((id) => this.byId.has(id));
    if (full.length) return [...new Set(full)];
    const word = text.trim().replace(/[.;:"']+$/g, "");
    const short = this.questions.filter((question) => suffixOf(question.id) === word || question.name.toLowerCase() === word);
    const ids = short.filter((question) => !joint || question.joint === joint).map((question) => question.id);
    return ids.length ? ids.slice(0, 1) : short.slice(0, 1).map((question) => question.id);
  }

  /** The same question for the other joint, or null when it was asked for one joint only. */
  forJoint(id, joint) {
    const twin = `${joint}-${suffixOf(id)}`;
    return this.byId.has(twin) ? twin : null;
  }
}

export { contentWords };
