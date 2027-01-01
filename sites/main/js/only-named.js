// "Nobody was asked about riding horses, only about walking [hip-walk]." Such a reference is no figure: it names what people
// were asked. Nobody has to count for it, and nobody reads "only about walking 64".

import { joined, sentencesOf } from "../agents/caption.js";
import { fold } from "../agents/quotes.js";
import { referencesIn } from "../guard/references.js";

/** Brackets right behind a word, at the end of a clause or before an "and". */
const BEHIND_A_WORD =
  /(?<=\p{L}["”»']?) ?\[[^[\]]+\](?=\s*(?:[.,;!?。，；！？]|$|(?:and|or|y|o|et|ou|und|oder|e|i|lub|și|sau|ve|veya|和|或)(?!\p{L})))/gu;
// A reply that names one so says that nobody was asked about their own wish, or that this question is the closest. In ten languages.
const CLOSEST = "closest|nearest|cercan\\w*|proche|nachste\\w*|vicin\\w*|proxim\\w*|najbliz\\w*|apropiat\\w*|yakin",
  ASKING = `\\b(?:ask(?:ed|s)?|question\\w*|pregunt\\w*|demand\\w*|interrog\\w*|frag\\w*|[bg]efragt|chiest\\w*|domand\\w*|pergunt\\w*|\\w*pyta\\w*|intreb\\w*|sor[ud]\\w*|${CLOSEST})\\b|[问問]`,
  ON_ASKING = new RegExp(ASKING),
  NOBODY = new RegExp(
    `\\b(?:nobody|no one|not|never|\\w+nt|none|nadie|no|personne|jamais|pas|niemand\\w*|nicht|kein\\w*|nie|nessuno|non|ninguem|nao|nunca|nikt|nikogo|nikomu|nimeni|nimanui|nu|kimse\\w*|sorulma\\w*|${CLOSEST})\\b|[没沒无無]|最接近`,
  );
/**
 * What stands right before them, behind the last comma, is what people were asked: "only about walking", "the closest
 * question is about walking". And nothing about those people: "Those asked walk for miles [hip-walk]." "People were asked
 * about walking, and they walk for miles [hip-walk]."
 */
const NAMED_AS_ASKED = new RegExp(
  `\\b(?:only|just|solo|solamente|unicamente|seulement|uniquement|nur|lediglich|soltanto|apenas|somente|so (?:sobre|por|de|a|se|como)|tylko|jedynie|doar|numai|sadece|yalnizca)\\b|[只僅仅]|最接近的?(?:问题|問題)?是[^人们們]{1,14}$|(?:${ASKING})(?: [\\p{L}\\p{N}]+){0,4} (?:about|on|how|if|whether|what|it|sobre|por|si|como|cuant\\w+|sur|comment|combien|nach|uber|ob|wie|zum|zur|su\\w*|riguard\\w+|se|come|quant\\w+|o|czy|jak|dotycz\\w+|despre|daca|cum|cat|ilgili|hakkinda)\\b`,
  "u",
);
const OF_THOSE = /\b(?:who|whom|those)\b|(?<!\b(?:was|were|been|also|is|are|not|then|only) )\basked\b/;
const HOW_IT_WENT =
  /\b(?:can|could|able|most|pued\w*|pud\w*|pod\w*|peu(?:t|vent)|pouv\w*|konn(?:en|t|te|ten)|kann|poss\w*|riusc\w*|consegu\w*|mog\w*|pot|put\w*)\b|\w[ae]bil|[能会會]|\d|\b(?:is|was|es|fue|est|etait|ist|war|e|era|foi|jest|bylo|este|fost)$/;
/**
 * The same without "can" or a number: "Walking gets much better [hip-walk]." "Nearly everyone asked about walking says yes
 * [hip-walk]." But "about walking as well" only names it.
 */
const JUDGED = new RegExp(
  `\\b(?:${[
    "better|worse|high|low|likely|(?<!\\bas )well|smooth\\w*|positive\\w*|good|great|excellent|happy|happier|pleased|satisfied|fine|bad|badly|poorly|easily|results?|mostly|usually|often|generally|typically|improv\\w*|recover\\w*|success\\w*",
    "everyone|everybody|all|none|hardly|nearly|almost|few|fewer|many|half|third|quarter|says?|yes|trouble|problems?|safe\\w*|returns?|returned|(?:comes?|came) back",
    "mejor\\w*|peor\\w*|bien|buen\\w*|excelent\\w*|content\\w*|satisf\\w*|resultad\\w*|mayoria|normalmente|exito\\w*|recuper\\w*|casi|todos|todas|pocos|pocas|muchos|muchas|mitad", // Spanish, Portuguese and more
    "mieux|pires?|bonne?s?|resultats?|plupart|souvent|reuss\\w*|amelior\\w*|presque|tous|toutes|beaucoup|moitie",
    "besser\\w*|schlecht\\w*|gut\\w*|ausgezeichnet\\w*|zufrieden\\w*|glucklich\\w*|ergebnis\\w*|meist\\w*|oft|gewohnlich|erfolg\\w*|erhol\\w*|fast|alle[nr]?|wenige|viele|halfte",
    "meglio|peggio\\w*|miglior\\w*|bene|buon\\w*|ottim\\w*|eccellent\\w*|soddisf\\w*|risultat\\w*|maggior\\w*|spesso|success[oi]|quasi|tutt[ie]|poch[ie]|molt[ie]|meta",
    "melhor\\w*|pior\\w*|bem|bom|boa|bons|boas|maioria|geralmente|sucesso|quase|poucos|poucas|muitos|muitas|metade",
    "lepie\\w*|lepsz\\w*|gorz\\w*|gorsz\\w*|dobr\\w*|swietn\\w*|zadowol\\w*|wynik\\w*|wiekszosc\\w*|zwykle|czesto|sukces\\w*|prawie|wszysc\\w*|nielicz\\w*|wiel[ue]|polow\\w*",
    "bine|bun[aei]?|multumit\\w*|rezultat\\w*|majoritate\\w*|adesea|obicei|succes\\w*|aproape|toti|toate|putini|multi|jumatate",
    "iyi\\w*|kotu\\w*|mukemmel\\w*|mutlu\\w*|memnun\\w*|sonuc\\w*|cogu\\w*|genellikle|basari\\w*|neredeyse|herkes\\w*|hepsi|yarisi",
  ].join(
    "|",
  )})\\b|[好差]|[满滿]意|[结結]果|大?多[数數]|通常|往往|改善|恢[复復]|[顺順]利|成功|几乎|幾乎|全都|全部|一半|少[数數]|不少|很多|[没沒][问問][题題]`,
);

/**
 * And how it went for them, which mostly comes behind: "They could do that again", "and it worked for them". But "Your
 * surgeon can tell you more" and "so I can't say" don't. In each language what somebody can, the verbs of telling that
 * may follow, and what they did.
 */
const WENT = new RegExp(
  [
    [
      "can|could|able to|will|ll",
      "tell|say|ask|see|show|find|help|answer|explain|compare|look|read|choose|tap|talk|speak|advise|judge|know|check|decide|give|need|want|have to|discuss|only",
      "manag\\w+|succeed\\w*|(?:they|people|patients|those|who|three|four|five) (?:all |also |still )?(?:do|did)|(?:it|that|this|which) (?:\\w+ )?(?:works?|worked|came|comes|went|goes)|no (?:bother|issue)",
    ],
    [
      "pued\\w+|podr\\w+|podian?|pudier\\w+|pudo",
      "dec\\w+|dig\\w+|pregunt\\w+|ver\\w*|mostr\\w+|cont\\w+|compar\\w+|ayud\\w+|explic\\w+|respond\\w+|sab\\w+|consult\\w+|habl\\w+|toc\\w+|eleg\\w+|le\\w+",
      "logr\\w+|consigui\\w+|consiguen|volvier\\w+|hicieron|funcion\\w+|salio",
    ],
    [
      "peu(?:t|x|vent)|pouv\\w+|pourr\\w+|(?:a|ont) pu",
      "dir\\w*|repond\\w+|demand\\w+|voir|montr\\w+|sav\\w+|aid\\w+|expliqu\\w+|compar\\w+|parl\\w+|lire|choisi\\w*",
      "reussi\\w*|reussissent|arriv\\w+|(?:ca|cela) (?:a )?(?:bien )?march\\w+|fonctionn\\w+|l ?ont (?:tous )?(?:re)?fait",
    ],
    [
      "konn\\w+|kann",
      "sag\\w*|frag\\w*|seh\\w*|zeig\\w*|antwort\\w*|helf\\w*|erklar\\w*|vergleich\\w*|beantwort\\w*|wiss\\w*|les\\w*|besprech\\w*|red\\w*|wahl\\w*",
      "schaff\\w+|geschafft|gel[ai]ng\\w*|gelungen|klappt\\w*|geklappt|ging(?:en)?|funktionier\\w+",
    ],
    [
      "poss\\w+|puo|pot(?:ra\\w*|ev\\w+|ut\\w+)|potrebb\\w+",
      "dir\\w*|chied\\w+|ved\\w+|mostr\\w+|sap\\w+|aiut\\w+|spieg\\w+|confront\\w+|rispond\\w+|parl\\w+|legg\\w+|scegli\\w+",
      "riusc\\w+|riesc\\w+|funzion\\w+|tornat\\w+|l ?hanno (?:ri)?fatt\\w+",
    ],
    [
      "pod\\w+|pud\\w+",
      "diz\\w+|pergunt\\w+|ver\\w*|mostr\\w+|sab\\w+|ajud\\w+|explic\\w+|compar\\w+|respond\\w+|fal\\w+|ler|escolh\\w+",
      "consegu\\w+|voltaram|fizeram|resultou|correu",
    ],
    [
      "mog\\w*|moz\\w+",
      "powiedz\\w+|pyta\\w+|zapyta\\w+|spyta\\w+|zobacz\\w+|pokaz\\w+|wiedz\\w+|pomoc|wyjasni\\w+|porown\\w+|odpowiedz\\w+|porozma\\w+|przeczyta\\w+|wybra\\w+",
      "uda\\w+|potrafi\\w*|dali rade|daja rade|zrobili|wrocili",
    ],
    [
      "pot|poti|poate|pute\\w+|putut|putea\\w*",
      "spun\\w*|intreb\\w+|ved\\w+|arat\\w*|sti\\w*|ajut\\w*|explic\\w*|compar\\w*|raspund\\w*|vorb\\w+|citi\\w*|aleg\\w*",
      "reusi\\w*|reusesc|a mers|au facut|izbut\\w+|functione\\w+",
    ],
    [
      "(?!(?:soyle|sor|gor|anlat|goster|karsilastir|bil|yardim|acikla|oku|sec|konus|danis|cevapla|yanitla)\\w*)\\w+[ae]bil\\w*",
      "soyle\\w+",
      "basar\\w+|yapt\\w+|ise yara\\w*",
    ],
  ]
    .map(([can, tell, did]) => `\\b(?:${can})\\b(?!(?: \\w+){0,6} (?:${tell})\\b)|\\b(?:${did})\\b`)
    .join("|") + "|做到|做得到|[办辦]到|能做|可以做|能走|走得|能再|管用|有效|不成[问問][题題]",
);

const QUOTED = /["“„«][^"“”„«»]*["”“»]/gu; // the name of the question

const read = (text) => fold(text.replace(QUOTED, " it ").replace(/\[[^[\]]*\]/g, "")).text;
/** What stands behind the last comma, unless a list goes on there: "about walking [hip-walk], standing [hip-stand]". */
const lastPart = (text) =>
  text
    .replace(/ ?\[[^[\]]*\],(?![^[\]]*\b(?:they|you|we|people|patients)\b)/gu, "")
    .split(/[,;:，；：、]/u)
    .at(-1);

// "You have said that you want to kneel in your garden again [count:knee-kneel]." In ten languages. A card has no colon.
const WISHING =
    /\b(?:want\w*|wish\w*|goals?|hope to|(?:would|d) like to|you said|quier\w*|objetiv\w*|metas?|voul\w*|veu[tx]|objectifs?|mocht\w*|woll\w*|ziele?|vuol\w*|vorrebbe|obiettiv\w*|quer\w*|objectiv\w*|chc\w*|cel(?:e|em)?|vre\w*|dori\w*|obiectiv\w*|isti?yor\w*|hedef\w*)\b|[想希]|目[标標]/,
  A_SHARE =
    /\d|%|\b(?:hundred|percent|cien|ciento|cent|hundert|prozent|cento|cem|sto|stu|suta|yuz|yuzde)\b|百|(?:\b(?:is|was|are|were|es|son|fue|est|sont|ist|sind|war|e|sono|era|sao|foi|jest|este|sunt)|[是为為])$/;
/** A reply without the figures right behind what somebody wants. There it is no share of anything: "kneel again 12". */
export function withoutWishes(said) {
  if (said.search(BEHIND_A_WORD) < 0) return said;
  const sentences = sentencesOf(said);
  const isAWish = (sentence, at) => {
    const before = read(sentence.slice(0, at))
      .replace(/\b(?:be able to|pouvoir|konnen|poder|putea)\b/g, "") // "want to be able to kneel"
      .trim();
    return WISHING.test(before) && ![A_SHARE, WENT].some((says) => says.test(before)) && !A_SHARE.test(read(sentence));
  };
  const without = sentences.map((sentence) =>
    sentence.replace(BEHIND_A_WORD, (one, at) => (one.includes(":") && isAWish(sentence, at) ? "" : one)),
  );
  return without.some((sentence, i) => sentence !== sentences[i]) ? joined(without) : said;
}

/** A reply without the references that only name a question. Those that somebody has counted can be a figure, and stay unless `alsoCounted`. */
export function withoutNames(visit, said, { alsoCounted = false } = {}) {
  if (said.search(BEHIND_A_WORD) < 0) return said;
  const isOnlyAName = ({ question }) => visit.questions.has(question) && (alsoCounted || !visit.shown(question));
  const sentences = sentencesOf(said);
  if (!sentences.map(read).some((words) => ON_ASKING.test(words) && NOBODY.test(words))) return said;
  // How it went for them can also come after it: "only about walking [hip-walk]. That went very well."
  const goesOn = (i) =>
    read(
      sentences
        .slice(i + 1)
        .filter((sentence) => !/[?？]["”»]?\s*$/u.test(sentence))
        .join(" "),
    );
  const isAName = (sentence, i, one, at) => {
    const before = read(sentence.slice(0, at)),
      part = read(lastPart(sentence.slice(0, at).replace(QUOTED, " it ")));
    return (
      referencesIn(one).every(isOnlyAName) &&
      ON_ASKING.test(before) &&
      NAMED_AS_ASKED.test(part) &&
      ![HOW_IT_WENT, JUDGED, OF_THOSE].some((says) => says.test(before)) &&
      ![read(sentence.slice(at + one.length)), goesOn(i)].some((words) => JUDGED.test(words) || WENT.test(words))
    );
  };
  const without = sentences.map((sentence, i) =>
    sentence.replace(BEHIND_A_WORD, (one, at) => (isAName(sentence, i, one, at) ? "" : one)),
  );
  return without.some((sentence, i) => sentence !== sentences[i]) ? joined(without) : said;
}
