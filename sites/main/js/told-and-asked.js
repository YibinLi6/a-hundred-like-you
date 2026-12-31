// What somebody asks in a longer message, and what they only tell. "What do you want to do again?", asks the page, and
// many tell a story: what they miss, that a scar took long to heal, that they live alone. A letter to one of our desks
// goes out only for what they ask. And whoever has a trouble now, and gets no letter, hears whom to call.

import { sentencesOf } from "../agents/caption.js";
import { asksOpenly } from "../agents/questions.js";
import { clauses, contentWords, fold } from "../agents/quotes.js";
import { isPersonal } from "../agents/personal.js";
import { SETTINGS, topicsIn, TROUBLES } from "../agents/topics.js";
import { pointsBack } from "./besides.js";
import { hasBeenDone } from "./life.js";

// "I'd like to know whether I may drive" asks as well.
const WANTS_TO_KNOW =
  /\b(?:(?:like|love|want|need|good|nice|helpful|useful|interested|hoping|keen) to (?:know|hear|find out|learn|understand)|curious|any idea)\b (?:\w+ ){0,3}?(?:when|how|who|which|where|why|what|if|whether)\b/;
/** Whether some words ask something, by the way they begin or by what they want to know. */
export function asksIt(words) {
  const text = withoutHeading(words);
  return asksOpenly(text) || WANTS_TO_KNOW.test(fold(text).text) || DO_I.test(fold(text).text.replace(REPORTED, ""));
}
// "What matters most: my garden, the stairs" is a list. "What can I do about: swelling" asks.
const HEADING = /^[^:：?？]{1,40}[:：]\s*/;
const withoutHeading = (words) =>
  words
    .trim()
    .replace(HEADING, (heading) =>
      /\b(?:can|could|should|do|does|will|would|is|are|may|must) (?:i|we|you|it|they|people|the|my)\b|\bhelps\b/i.test(
        heading,
      )
        ? heading
        : "",
    );
// "My operation is in May do I have to bring slippers": nobody turns the words round to tell something, but for "so do I".
const DO_I =
    /(?<!\b(?:so|nor|neither|never|only|then|than|as|not|again|now) )\b(?:do|does|did|can|could|should|shall|will|would|may|must|am) (?:i|we)\b(?= \w)/,
  REPORTED = /\b(?:say|says|said|ask|asks|asked|told)\b.*/;

/** A sentence in two: what it tells first, and what it asks. */
export function inHalves(sentence) {
  // "Sitting is ok but I can't ride" asks for no verdict: that comes last.
  const isHeading = ({ text, end }) =>
    /^\s*[:：]\s*\S/.test(sentence.slice(end)) && !withoutHeading(`${text}: `).trim();
  const asking = clauses(sentence).find(
      (clause, i, all) => !isHeading(clause) && asksIt(i < all.length - 1 ? `${clause.text} -` : clause.text),
    ),
    start = asking?.start ?? (asksIt(sentence) ? 0 : sentence.length);
  return [sentence.slice(0, start), sentence.slice(start)];
}

/** With one of these alone nobody could answer: "What should somebody know about expectations?" */
export const NO_SUBJECT = ["expectations", "recovery", "goals", ...SETTINGS];

// "Could it happen for me?" "Is it realistic?" "How likely is it?" Next to a wish that asks how many can, and the page tells.
const ASKS_HOW_LIKELY = new RegExp(
  [
    "^(?:(?:and|but|so|then) )?(?:will|would|can|could|might|may|is|are|do|does) (?:that|this|it|those|they|i|we|he|she|you)\\b(?! (?:normal|usual|ok|okay|bad|serious)).*\\b(?:come|comes|coming|get|gets|getting|have|be|do|doing|go|going|happen|manage) ?(?:\\w+ ){0,3}(?:back|again|that|it)\\b",
    "^(?:(?:and|but|so|then) )?(?:will|would|could|can|might) (?:that|this|it|the same) (?:\\w+ )?happen\\b",
    "\\b(?:realistic|realistically|possible|likely|unrealistic|feasible|achievable|doable|too much to ask|asking too much|a pipe dream|any hope|chances?|odds|(?:reasonably )?expect to)\\b",
    "\\b(?:realista|realistas|volvera|volvere|recuperare|realiste|reviendra|retrouverai|realistisch|realistico|realistica|tornera|voltara|realne|realistyczne|wroci|realist|reveni|gercekci|mumkun)\\b",
    "[现現][实實]|[还還]能.*[吗嗎]|回[来來][吗嗎]",
  ].join("|"),
);
const isOnHowLikely = (words) => ASKS_HOW_LIKELY.test(fold(words).text);

// "Is that normal?" "What helps?" "Is it the tablets?" Such a question is about what stands before it.
const A_FEW = { en: 3, others: 5 }; // words of its own, at most, for what only points back. Elsewhere small words count, too
export const IS_NORMAL = /\bnormal\w*|\busual(?:ly)?\b|正常/;

// "What do you say to somebody like that?" wants to hear what we think.
const TO_US = /\b(?:do|would|can|could) you\b(?! (?:think|know|reckon)\b)/;

/**
 * What a message asks that one of our desks may know: [{ question, about }]. `about` is the question with what it is
 * about: the sentence before it, when it names nothing by itself.
 *
 * :param finder: the Words of the visit
 */
export function questionsIn(finder, message) {
  const sentences = sentencesOf(message),
    halves = sentences.map(inHalves);
  const subjectsOf = (words) => topicsIn(words).filter((topic) => !NO_SUBJECT.includes(topic));
  const isForADesk = (words) => finder.asksFor(words).some((what) => what === "evidence" || what === "recovery");
  const isASubject = (words) =>
    !finder.wordsFor("wish", words) && subjectsOf(words).some((topic) => topic !== "living alone");
  // "My physio shows me how to kneel. Is that any good?"
  const tellsOfAGoal = (words) =>
    !finder.wordsFor("wish", words) &&
    ["knee", "hip"].some((joint) => finder.match(words, joint).goals.some(({ strong }) => strong));
  return halves.flatMap(([told, question], i) => {
    if (!/\p{L}/u.test(question) || finder.asksWhetherToOperate(question) || finder.asksAboutThePage(question))
      return [];
    const isOnIt = pointsBack(finder, question) || IS_NORMAL.test(fold(question).text);
    if (isOnHowLikely(question) && ["knee", "hip"].some((joint) => finder.match(question, joint).goals.length))
      return [];
    if (subjectsOf(question).length)
      return [{ question, about: told && (isOnIt || isASubject(told)) ? sentences[i] : question }];
    if (isOnHowLikely(question)) return [];
    const own = contentWords(question).length,
      isOnThat = finder.onlyAsks(question) || (own <= A_FEW[finder.english ? "en" : "others"] && isOnIt);
    const all = [
        told,
        ...halves
          .slice(Math.max(0, i - 2), i)
          .map((one) => one.join(""))
          .reverse(),
      ],
      near = all.filter(isASubject);
    const namesAPlace = !IS_NORMAL.test(fold(question).text) && isPersonal(question, finder.language); // "Do they do them in Leeds?"
    const before =
      isOnThat &&
      !namesAPlace &&
      !TO_US.test(fold(question).text) &&
      (near.find(isATrouble) ?? near[0] ?? all.find(tellsOfAGoal));
    if (before) return [{ question, about: before === told ? sentences[i] : `${before} ${question}` }];
    return own > 1 && !finder.asksForAFigure(question) && isForADesk(question) && !isPersonal(question, finder.language)
      ? [{ question, about: question }]
      : [];
  });
}

// --- A trouble that somebody has now ----------------------------------------------------------------

// What no card is on as a trouble, and still nobody should wait with. An allergy is one that they know.
const SIGNS = [
  ...TROUBLES.filter((topic) => topic !== "allergy"),
  "warning signs",
  "a fall",
  "weight on the leg",
  "clots",
];
const YEARS_AGO =
  /\b(?:\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|(?:a )?few|several|many|some|couple of|\w+) (?:years?|decades?) (?:ago|back|later|on)\b|\b(?:years|ages) ago\b|\b(?:last year|years before|back then|at the time)\b|\b(?:in|since|from|of) (?:19|20)\d\d\b|\bhace (?:\w+ )?anos?\b|\bil y a (?:\w+ )?ans?\b|\bvor (?:\w+ )?jahren?\b|\banni fa\b|\banos atras\b|\blat temu\b|\bacum (?:\w+ )?ani\b|\byil once\b|年前/;
const ALL_OVER =
  /\b(?:healed|healing|heals|heal) (?:\w+ )?(?:up|well|nicely|beautifully|fine|lovely|completely|perfectly|great)\b|\b(?:has|have|had|is|are|it|all|fully|finally|now) healed\b|\b(?:took|taken) (?:\w+ ){1,6}to (?:heal|settle|go|clear|calm)\b|\b(?:went|gone|go|goes|cleared|settled|calmed|died|eased) (?:right |all |completely |now )?(?:away|down|up|off)\b|\b(?:gone|sorted|disappeared|vanished|stopped) (?:now|completely|by|after)\b|\b(?:used to|no longer|not any more)\b|\b(?:curad[ao]|cicatrizado|gueri[es]?|cicatrise\w*|verheilt|abgeheilt|guarit[ao]|sarad[ao]|zagoil\w*|vindecat\w*|iyilesti)\b|好了|愈合了|癒合了/;
const NOT_YET =
  /\b(?:still|not|never|hasnt|havent|isnt|wont|doesnt|didnt|dont|cant|nor|now|today|tonight|yesterday|again|since|this (?:morning|afternoon|evening|week)|last night|at the moment|started|suddenly|todavia|aun|no|hoy|ahora|encore|toujours|pas|aujourdhui|maintenant|noch|nicht|heute|jetzt|ancora|non|oggi|adesso|ainda|nao|hoje|agora|nadal|wciaz|nie|dzis|dzisiaj|teraz|inca|nu|azi|acum|hala|bugun|simdi)\b|[还還没沒今现現]/;
/** "In 2026" was not long ago while it is 2026 or 2027. */
const isLately = (words) => Number(/\b\d{4}$/.exec(words)?.[0]) > new Date().getFullYear() - 2;
/** Whether a sentence speaks of something that is over, as far as its words tell. "It healed, but now it weeps" does not. */
const isOver = (sentence) => {
  const { text } = fold(sentence),
    left = text.replace(YEARS_AGO, (words) => (isLately(words) ? words : " "));
  return (
    (left !== text || ALL_OVER.test(text)) &&
    !NOT_YET.test(
      left.replace(
        /\b(?:now|all) (?:healed|gone|settled|sorted|fine)\b|\b(?:healed|gone|settled|sorted|fine) now\b|\bno longer\b|\bnot any ?more\b/g,
        " ",
      ),
    )
  );
};
// "No swelling, no infection." But no feeling is a trouble.
const HAS_NONE =
  /\b(?:no|without|never had|zero|nor|sin|sans|ohne|kein\w*|senza|sem|bez|fara)(?: (?:any|a|more|real|sign of|signs of))?\s+(?!(?:any |more |real )?(?:feeling|sensation|sign|signs)\b)[\p{L}-]+(?:(?:,| or| nor| and)\s+(?:no |any )?(?!(?:i|my|the|it|he|she|we)\b)[\p{L}-]+)?/giu;

// The topic of clots has the tablets, jabs and stockings against them as well: "I take warfarin" tells of no trouble.
const A_CLOT =
  /\b(?:clots?|dvt|thrombos\w*|embol\w*|coagulos?|coaguli?|tromb(?:os?|i|us|os\w*|oz\w*)|caillots?|phlebites?|flebit\w*|(?:blut)?gerinnsel|zakrzep\w*|skrzep\w*|zator\w*|cheag\w*|pihti\w*)\b|血栓|血[块塊]|栓塞/;
/** Whether some words name a trouble, over or not. */
export const isATrouble = (words) =>
  topicsIn(words).some((topic) => SIGNS.includes(topic) && (topic !== "clots" || A_CLOT.test(fold(words).text)));
/** The sentences of a message, and of those with a wish only the clauses without it. */
function toldWithoutWishes(finder, text) {
  const wishes = (words) => finder.wordsFor("wish", words.replace(/\bagain\b/gi, "")) !== ""; // "it weeps again" is none
  return sentencesOf(text).flatMap((one) =>
    wishes(one)
      ? clauses(one)
          .map((clause) => clause.text)
          .filter((clause) => !wishes(clause))
      : [one],
  );
}

// "It wept for weeks but now I'm back at my pottery." What they tell of today names no trouble, so the one before it is over.
const BY_NOW =
  /^(.*?)\b(?:(?:but|and|so|until|pero|y|mais|et|aber|und|ma|e|mas|ale|i|dar|si|ama) )?(?:(?:now|today|these days|finally|at last|ahora|hoy|maintenant|aujourdhui|jetzt|heute|ora|adesso|oggi|agora|hoje|teraz|dzis|acum|azi|simdi|bugun)\b|(?=(?:im|i am|we are|hes|shes) back\b)|[现現]在)(.*)$/;
const IS_BAD =
  /\b(?:it|its|it is|not|no|never|cant|cannot|dont|wont|worse|worst|still|again|hot|red|sore|hurts?|painful|awful|terrible|bed|hospital|ward|doctors?|gp|antibiotics?|theatre|square|stuck|worried|scared|shiver\w*|fever|ill|poorly|unwell|todavia|peor|encore|pire|nicht|noch|schlimmer|ancora|non|peggio|nao|ainda|pior|nie|gorzej|nu|mai rau|hala|daha kotu)\b|[不没沒疼痛肿腫]/;
function isOverByNow(sentence) {
  const [, before, today] = BY_NOW.exec(fold(sentence).text) ?? [];
  return (
    Boolean(before?.trim() && today?.trim()) &&
    isATrouble(before) &&
    !isATrouble(today) &&
    !IS_BAD.test(today) &&
    !/\b(?:still|is|are|keeps|has been|since)\b/.test(before)
  );
}
/** Whether a trouble that they tell is one for a letter: isInTrouble(), without what has gone since. */
export const isInTroubleToday = (finder, text) =>
  isInTrouble(
    finder,
    sentencesOf(text)
      .filter((one) => !isOverByNow(one))
      .join(" "),
  );

/** What somebody tells of troubles that they have now: [{ topics, quote }], where the quote is the clause that says it. */
export function troublesIn(finder, text) {
  const isNow = (words) => isATrouble(words.replace(HAS_NONE, " "));
  return toldWithoutWishes(finder, text)
    .filter((one) => !/[?？]\s*$/.test(one) && isNow(one) && !isOver(one))
    .map((one) => {
      const quote =
        clauses(one)
          .map((clause) => clause.text)
          .find(isNow) ?? one.trim().replace(/[.!。！]+$/u, "");
      return { topics: topicsIn(one.replace(HAS_NONE, " ")), quote };
    });
}

/**
 * Whether somebody tells of a trouble that they have now: "My scar weeps." When it isn't clear whether it is over, it
 * counts. So does "Is that normal?" after the operation, whatever it is about.
 */
export function isInTrouble(finder, text) {
  if (toldWithoutWishes(finder, text).some((one) => isATrouble(one.replace(HAS_NONE, " ")) && !isOver(one)))
    return true;
  return (
    hasBeenDone(finder, text) &&
    sentencesOf(text).some((one) => {
      const question = fold(inHalves(one)[1]).text;
      return /\b(?:is|are|could|can) (?:this|that|it|these|those)\b/.test(question) && !isOnHowLikely(question);
    })
  );
}
