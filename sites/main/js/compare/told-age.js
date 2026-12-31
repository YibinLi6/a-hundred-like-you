// "What about people my age?" Whoever has written before that they are 74 means people of their seventies, in ten
// languages. An age counts only for whom it plainly is: "My husband, 81," is his. Where that is open, or two of them
// differ, nothing is known, and the page shows all ages.

import { clauses, fold } from "../../agents/quotes.js";
import { AGES } from "../../count/ages.js";
import { HOW_OLD } from "../../guard/languages.js";
import { allNumbers } from "../../guard/numerals.js";

const FIRST = 40,
  LAST = 99; // an age that somebody with a new hip or knee can have

/** Whose age they ask for. The texts are folded. */
const WHOSE_AGE = {
  mine: /\b(?:my|mi|mon|meine[mrs]?|mia|minha|moim|moj|mojego) (?:own )?(?:age|edad|age|alter|eta|idade|wieku?)\b|\bas old as (?:me|i am)\b|\bvarsta mea\b|\bbenim yas\w*|\byas(?:im|it)(?!in)\w*|我\S{0,3}(?:年[纪紀龄齡]|[岁歲][数數]|同[龄齡]|[这這]么大|[这這]麼大)|同[龄齡]/,
  his: /\b(?:his|sein(?:em|es)?|jego) (?:age|alter|wieku?)\b|\bidade dele\b|\bvarsta lui\b|他\S{0,3}(?:年[纪紀龄齡]|[岁歲][数數]|[这這]么大|[这這]麼大)/,
  her: /\b(?:her|ihr(?:em|es)?|jej) (?:age|alter|wieku?)\b|\bidade dela\b|\bvarsta ei\b|她\S{0,3}(?:年[纪紀龄齡]|[岁歲][数數]|[这這]么大|[这這]麼大)/,
  theirs: /\b(?:their|son|su|sua) (?:age|edad|eta|idade)\b|\bonun yas\w*/,
};

const words = (list) => new RegExp(`\\b(?:${list})\\b`, "g");
/** The people whom somebody writes of. An age behind one of them is theirs. */
const PEOPLE = [
  [
    "his",
    words(
      "dads?|daddys?|fathers?|husbands?|hubbys?|brothers?|uncles?|grand?dads?|grandpas?|grandfathers?|sons?|grandsons?|nephews?|boyfriends?|padre|papa|marido|esposo|hermano|hijo|nieto|abuelo|suegro|amigo|vecino|tio|cunado|novio|yerno|pere|mari|frere|fils|oncle|voisin|ami|vater|mann|bruder|sohn|opa|grossvater|onkel|schwager|schwiegervater|nachbar|freund|marito|fratello|figlio|nonno|suocero|amico|vicino|zio|pai|irmao|filho|sogro|vizinho|tat[ay]|ojciec|ojca|maz|meza|brat|brata|syn|syna|dziadek|tesc|wujek|sasiad|tatal\\w*|sotul|frate\\w*|fiu\\w*|bunicul|socrul|unchiul|vecinul|prietenul|baba(?:m|si)?|koca(?:m|si)?|ogl?um|ogul|dedem|abim|agabeyim|amcam|dayim",
    ),
  ],
  ["his", /老公|丈夫|先生|[爸父哥弟]|[儿兒]子|[爷爺][爷爺]|外公|公公|[孙孫]子|叔|伯|舅/g],
  [
    "her",
    words(
      "m[aou]ms?|mumm?ys?|momm?ys?|mothers?|nans?|nanas?|nannas?|grans?|grann(?:y|ys|ies)|grandmas?|grandmothers?|wifes?|sisters?|aunt(?:ie|y)?s?|daughters?|granddaughters?|nieces?|girlfriends?|madre|mama|mujer|esposa|hermana|hija|nieta|abuela|suegra|amiga|vecina|tia|novia|mere|femme|soeur|fille|tante|voisine|amie|mutter|mutti|frau|schwester|tochter|oma|grossmutter|schwiegermutter|nachbarin|freundin|mamma|moglie|sorella|figlia|nonna|suocera|amica|vicina|zia|mae|irma|filha|sogra|vizinha|mulher|matka|matki|zona|zony|siostra|siostry|corka|corki|babcia|tesciowa|ciocia|sasiadka|sotia|sora|fiica|bunica|soacra|matusa|vecina|prietena|annem|anne(?:si)?|karim|kizim|ablam|teyzem|halam|ninem|babaannem|anneannem",
    ),
  ],
  ["her", /老婆|妻子|太太|媳[妇婦]|[妈媽母姐妹]|女[儿兒]|奶奶|外婆|婆婆|姨|姑/g],
  [
    "theirs",
    words(
      "partners?|friends?|neighbou?rs?|cousins?|child|childs|children|kids?|parents?|twins?|esposos|padres|hijos|vecinos|amigos|enfants?|parents|kinder|kind|eltern|partnerin|figli|genitori|filhos|pais|dzieci|rodzice|copii|parinti\\w*|esim|arkadasim|komsum|kuzenim|cocugum",
    ),
  ],
  ["theirs", /老伴|朋友|[邻鄰]居|[爱愛]人|孩子|同事|[亲親]戚/g],
  // Whoever treats or knows them has an age of their own, too.
  [
    "other",
    words(
      "surgeons?|doctors?|nurses?|physios?|consultants?|boss|colleagues?|carers?|lod?gers?|men|women|people|somebody|someone|cirujan[oa]|medic[oa]|chirurgien\\w*|medecin|chirurg\\w*|arzt|arztin|doktor\\w*|chirurgo|cirurgi[ao]\\w*|lekarz\\w*|doktorum|cerrah\\w*",
    ),
  ],
  ["other", /[医醫]生|大夫|有人|[护護]士/g],
  ["he", words("hes?|his|him|el(?= (?:tiene|are)\\b)|il(?= a\\b)|er(?= ist\\b)|lui|ele|on(?= ma\\b)")],
  ["he", /他/g],
  ["she", words("shes?|hers?|ella|elle|sie(?= ist\\b)|lei|ela|ona|ea(?= are\\b)")],
  ["she", /她/g],
];
const SEX = { he: "his", she: "her" };

/** The people named in a folded text, in order: { word, whose, isPronoun, end }. */
const peopleIn = (text) =>
  PEOPLE.flatMap(([whose, find]) =>
    [...text.matchAll(find)].map((one) => ({
      word: one[0].replace(/(?<=[a-z]{2})s$/, ""),
      whose: SEX[whose] ?? whose,
      isPronoun: whose in SEX,
      end: one.index + one[0].length,
    })),
  ).sort((one, other) => one.end - other.end);

const NEARLY = "nearly|almost|casi|presque|fast|quasi|quase|prawie|aproape|neredeyse";
const I_AM = new RegExp(
  `(?:\\b(?:i ?a?m|i ?have (?:just )?turned|tengo|j ?ai|ich bin|ich|bin|ho|tenho)(?: (?:now|just|only|already|aged?|ya|deja|schon|gia|ja|jetzt|${NEARLY}))*|我(?:今年|已经|已經|是|快|都)*) ?$`,
);
/** "Mam 74 lata" and "Am 72 de ani" are Polish and Romanian. "Mam" is somebody's mother, too. */
const I_HAVE = new RegExp(`(?:^|\\b(?:ja|eu|si|i(?= mam)|ze|ca) )(?:mam|am)(?: (?:juz|deja|acum|${NEARLY}))? ?$`);
const IS_NEARLY = new RegExp(`(?:\\b(?:${NEARLY})|快) ?$`);
/** "Until I'm 80", "as if I were 40", "when I was 62": no age that they have now. */
const NOT_NOW =
  /(?:\b(?:when|whenever|once|if|unless|before|after|like|as though|by the time|til|think|thinks|thought|wish|pretend|cuando|si|como si|antes de que|quand|lorsque|si|comme si|avant que|avant|wenn|als|falls|bevor|ehe|sobald|als ob|als wenn|quando|se|come se|prima che|finche|finche non|se|como se|ate|antes que|kiedy|gdy|jak|jakby|az|zanim|jesli|cand|daca|parca|pana|inainte sa|de parca)|\b(?:until|till|wait|bis|hasta|jusqu a|pana)(?: \w+){0,3}|(?:等|到|[当當]|如果|像|好像|[觉覺]得|前|假如|要是)) ?$/;
const LATER =
  /\b(?:when|next|soon|tomorrow|cuando|proximo|bientot|quand|bald|nachst\w*|als|presto|quando|wkrotce|gdy|kiedy|curand|cand)\b/;
const AGE_AFTER =
  /^ ?(?:(?:years? olds?|yrs? old|y ?o|jahre alt|jahrig\w*)\b|yasinda$|yasinda (?:bir|dul|emekli|kadin\w*|erkek\w*)\b|[岁歲](?![时時]|的[时時]候|那年|以[后後前]|之[前后後]|[前后後]|一[样樣]|就|才|再))/;
/** The same without "old". But not "I'm 50 years with my husband" or "Tengo 45 años trabajando". */
const YEARS = new RegExp(
  "^(?:(?:years?|yrs?|jahre?)(?= (?:young|jung|now|jetzt|and|und|but|aber)\\b|$)|(?:anos|ans|anni|lata?|(?:de )?ani)\\b(?! (?:" +
    "de|di|dexperience|danciennete|en|in|na|a|con|com|avec|cu|z|sin|sem|sans|senza|fara|bez|que|che|aqui|juntos|juntas|ensemble|insieme|impreuna|razem|" +
    "casad\\w+|marie\\w*|sposat\\w*|casatorit\\w*|\\w+(?:ando|iendo|yendo|endo|indo)|pracy|stazu|malzenstwa|doswiadczenia|vechime|lucrati|munciti)\\b))",
);
const ENDS = /^(?:$|(?:and|but|now|y|et|und|e|i|si|ve)\b)/;
const IS = /\b(?:aged?|is|hes|shes|tiene|ist|ha|a|tem|ma|are)$/;
const SAYS_YEARS = new RegExp(`(?<!\\p{L})(?:${HOW_OLD.beforeYears.join("|")})$`, "u");
/** Between somebody and their age there is no "I", and nothing that is over: "My mum was 84." */
const ANOTHER_THING =
  /\b(?:i|im|me|my|yo|je|j|ich|io|eu|ja|was|were|had|tenia|avait|etait|war|hatte|aveva|tinha|mial\w*|avea|died|murio|mort|starb|morto|morreu)\b|我|[岁歲]|去世|走了/;
const BARE = /^(?:aged?|an?|as an?|edad|今年)?$/;
/** "I'm Jean, 74." */
const I_AM_SOMEBODY = /^(?:(?:hi|hello) )?(?:i ?a?m|my name is|me llamo|soy|ich bin|sono|sou|jestem) \w+$/;
const ALONE = /^(?:anos|ans|jahre|anni|lata?|(?:de )?ani)?$/; // "74, widow."
const ADDRESS = /^(?:\w+ ){1,2}(?:street|road|avenue|lane|close|drive|court|house)\b/;

const nameSomebody = (text) => peopleIn(text).some(({ whose }) => whose !== "other");
/** "我80岁的妈妈" is my mother of eighty. Without the sign between them, nobody can tell. */
const WHOSE_YEARS = /^[岁歲](?:高[龄齡])?(的?)(?:老人的)?\p{Script=Han}{0,2}$/u;
/**
 * "Mum says: I'm 81 and I want to kneel." Behind such a colon, and as long as a quotation is open, "I" can be Mum. The text
 * is all that stands before the number.
 */
function canBeAnothers(text) {
  const names = (lead) => nameSomebody(fold(lead).text);
  const quotes = [...text.matchAll(/["“”„«»「」『』]/gu)],
    opened = quotes.at(-1);
  const isOpen = opened && (opened[0] === '"' ? quotes.length % 2 === 1 : /[“„«「『]/u.test(opened[0]));
  return (
    [...text.matchAll(/([^.!?…。！？\n]*)[:：](?!\d)/gu)].some(([, lead]) => names(lead)) ||
    (isOpen &&
      names(
        text
          .slice(0, opened.index)
          .split(/[.!?…。！？\n]/u)
          .at(-1),
      ))
  );
}

/** Whom a clause ends with: "My neighbour Edna" (79). */
function endsWithSomebody(clause) {
  const without = clause.replace(/(?:\s+\p{Lu}[\p{L}'’-]*){1,2}$/u, "");
  for (const text of [clause, without].map((one) => fold(one).text.replace(/ in law$/, ""))) {
    const last = peopleIn(text).at(-1);
    if (last?.end === text.length) return last;
  }
  return null;
}

/** Whose age a number is: "mine", somebody from peopleIn(), or null when it is no age, or nobody can tell. */
function whoseAge({ before, after, sentence, clause, earlier, soFar }) {
  const isAge = AGE_AFTER.test(after) || YEARS.test(after),
    isEnd = ENDS.test(after),
    opening = I_AM.exec(before) ?? I_HAVE.exec(before);
  if (LATER.test(after)) return null;
  const next = peopleIn(after)[0],
    [ofNext, sign] = WHOSE_YEARS.exec(next ? after.slice(0, next.end - next.word.length) : "") ?? [];
  if (ofNext) return sign ? next : null;
  if (/^yasindayim(?! gibi)\b/.test(after) && /^(?:ben)?$/.test(before)) return canBeAnothers(soFar) ? null : "mine";
  if (opening && (isAge || (isEnd && !I_HAVE.test(before)))) {
    const lead = before.slice(0, opening.index); // "My mum says I'm 81": hers or mine?
    if (nameSomebody(lead) || canBeAnothers(soFar)) return null;
    return NOT_NOW.test(`${fold(sentence.slice(0, clause.start)).text} ${lead}`) ? null : "mine";
  }
  if (/\bi ?a?m an? $/.test(`${before} `) && AGE_AFTER.test(after)) return "mine"; // "I'm a 71 year old widow"

  const somebody = peopleIn(before).at(-1);
  if (somebody) {
    const between = before.slice(somebody.end).trim();
    if (ANOTHER_THING.test(between) || between.split(" ").length > 3) return null;
    const isTold = AGE_AFTER.test(after) || (YEARS.test(after) && SAYS_YEARS.test(before));
    return isTold || (isEnd && (!between || IS.test(before))) ? somebody : null;
  }
  if (!BARE.test(before) || !(ALONE.test(after) || AGE_AFTER.test(after))) return null;
  const last = sentence
    .slice(0, clause.start)
    .replace(/[\s,;:()（），、–—-]+$/u, "")
    .split(/[,;:()（），、]/u)
    .at(-1);
  if (last) return I_AM_SOMEBODY.test(fold(last).text) ? "mine" : endsWithSomebody(last);
  const rest = fold(sentence.slice(clause.end)).text;
  return !earlier.length &&
    !peopleIn(fold(sentence).text).length &&
    !ADDRESS.test(rest) &&
    /[^\d\s]/.test(before + after + rest)
    ? "mine"
    : null;
}

const groupOf = (age) => AGES.findLast(({ from }) => age >= from).id;

/** The ages in a message, each with whose it is, and everybody it names. */
function read(message) {
  const people = [],
    ages = [];
  let at = 0;
  for (const sentence of message.split(/[.!?…]+(?=\s|$)|[。！？\n]+/u)) {
    at = message.indexOf(sentence, at);
    for (const clause of clauses(sentence))
      for (const { start, end, value } of allNumbers(clause.text)) {
        if (!(value >= FIRST && value <= LAST)) continue;
        const before = fold(clause.text.slice(0, start)).text,
          after = fold(clause.text.slice(end)).text,
          soFar = message.slice(0, at + clause.start + start),
          whose = whoseAge({ before, after, sentence, clause, earlier: people, soFar });
        const id = groupOf(value);
        // "Nearly 60" is not sixty yet.
        if (whose && !(IS_NEARLY.test(before) && groupOf(value - 2) !== id)) ages.push({ id, whose });
      }
    people.push(...peopleIn(fold(sentence).text));
    at += sentence.length;
  }
  return { people, ages };
}

/** The group of the age that a question means and an earlier message told, such as "70 to 79", or null. */
export function toldAge(question, messages) {
  const { text } = fold(question),
    asked = Object.keys(WHOSE_AGE).find((one) => WHOSE_AGE[one].test(text));
  if (!asked) return null;
  const all = messages.map(read),
    isMeant = ({ whose }) => asked === "theirs" || whose === asked || whose === "theirs";
  const told = all
    .flatMap(({ ages }) => ages)
    .filter(({ whose }) => (asked === "mine" ? whose === "mine" : whose !== "mine" && isMeant(whose)));
  const ids = new Set(told.map(({ id }) => id));
  if (ids.size !== 1) return null;
  if (asked !== "mine") {
    // Two people whom "her" can mean, and the age of only one of them.
    const named = new Set(
      all
        .flatMap(({ people }) => people.filter((one) => !one.isPronoun && one.whose !== "other" && isMeant(one)))
        .map(({ word }) => word),
    );
    const known = new Set(told.map(({ whose }) => whose.word));
    if (named.size > 1 && [...named].some((word) => !known.has(word))) return null;
  }
  return [...ids][0];
}
