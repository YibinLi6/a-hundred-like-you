// Finds a quote in what someone really typed. Models drop an accent, add a full stop or
// reword a little. Whatever they send, the result is always a stretch of the original text.

const QUOTE_MARKS = /^['’‘‛′´`"“”„‟«»‹›″「」『』]$/u;
const WORD_CHAR = /[\p{L}\p{N}]/u;
// Letters that Unicode does not take apart. Many people type them without their mark.
export const PLAIN = { ß: "ss", ł: "l", ı: "i", ø: "o", đ: "d", æ: "ae", œ: "oe" };
const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;

/**
 * Folds a text for comparing: no case, accents, quote marks or punctuation, single spaces.
 * at[i] is the place in the original of the folded text's character i.
 */
export function fold(text) {
  let folded = "";
  const at = [];
  let gap = false;
  let place = 0;
  for (const char of text) {
    const bare = char.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const flat = PLAIN[bare] ?? bare;
    if (WORD_CHAR.test(flat)) {
      if (gap && folded) {
        folded += " ";
        at.push(place);
      }
      gap = false;
      for (const unit of flat) {
        folded += unit;
        for (let i = 0; i < unit.length; i += 1) at.push(place);
      }
    } else if (flat && !QUOTE_MARKS.test(char)) {
      gap = true;
    }
    place += char.length;
  }
  return { text: folded, at };
}

const wordsOf = (text) =>
  fold(text)
    .text.split(" ")
    .flatMap((word) => (NO_SPACES.test(word) ? [...word] : word ? [word] : []));

// Words that say nothing about what somebody wants to do.
const EMPTY = new Set(
  wordsOf(`
  i me my mine we our us you your he him his she her hers they them their it its this that these those there here
  a an the and or but so if as at by for from in into of on onto off out over to up down with without than then
  am is are was were be been being do does did done have has had having can can't cannot could couldn't will won't would
  should shall may might must want wants wanted like likes love need needs get gets getting got go goes going able
  again any more own really just very much also still ever never not no yes please
  mum mom mother dad father husband wife partner son daughter gran grandad nan say says said told new
  mums moms mothers dads fathers husbands wifes partners myself yourself himself herself themselves
  yo me mi mis tu su sus él ella lo la los las el un una y o a de del en por para con sin que quiero volver puedo
  voy va van vamos tengo tiene hay necesito nuevo nueva ser al devono ao être
  je me mon ma mes le la les un une et ou à de du des en au aux pour avec sans que veux pouvoir vais va dois doit ai besoin nouveau nouvelle
  ich mich mir mein meine der die das ein eine und oder zu zum zur im in am auf mit ohne für will möchte wieder kann werde wird muss soll brauche bekomme neue neues
  io mi il lo gli i di che voglio devo deve ho ha bisogno nuovo nuova vou vai preciso tenho tem novo nova mam ma mam miec potrzebuje nowe nowy
`),
);

/** The words of a text that carry meaning, folded. */
export const contentWords = (text) => wordsOf(text).filter((word) => !EMPTY.has(word));

// "kneeling" and "kneel" are the same word here, so are "arrodillarme" and "arrodillarse".
// "car" and "care" are not, and neither are "knee" and "kneel".
function sameWord(one, other) {
  if (one === other) return true;
  const [short, long] = one.length <= other.length ? [one, other] : [other, one];
  if (short.length < 4 || (short === "knee" && long.startsWith("kneel"))) return false;
  if (long.startsWith(short)) return long.length - short.length <= 3;
  let alike = 0;
  while (short[alike] === long[alike]) alike += 1;
  return alike >= 6 && alike >= long.length * 0.75;
}

/** Whether one of these words is this one, in another form: "kneeling" for "kneel". */
export const hasWord = (words, word) => words.some((other) => sameWord(word, other));

// "Up and down the stairs" is one thought, and so are "to the shop and back", "subir y bajar" and "no subo ni un escalón".
// So are "four or five" and "2 or 3": two numbers around an "or" are one.
const NUMBER =
  "(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|une|deux|trois|quatre|cinq|sept|huit|neuf|dix|eine?[mnr]?|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|uma?|dois|duas|três|quatro|sete|oito|dez|jed(?:en|ną|na)|dwa|dwie|trzy|cztery|pięć|sześć|două|doi|trei|patru|cinci|șase|bir|iki|üç|dört|beş|altı)";
const OR_NUMBERS = `(?<=(?<![\\p{L}\\p{N}])${NUMBER})\\s(?:or|OR|ou|oder|o|lub|albo|czy|sau|veya|ya da)\\s(?=${NUMBER}(?![\\p{L}\\p{N}]))`;
const PAIR =
  `${OR_NUMBERS}|` +
  "(?<=\\b(?:[Uu]p|UP|[Ii]n|IN|[Oo]n|ON|[Oo]ut|OUT|now|back|hands|HANDS|more|again|[Ss]ubir|[Bb]ajar))\\s(?:and|AND|y)\\s(?:down|DOWN|out|OUT|off|OFF|about|again|then|forth|knees|KNEES|more|bajar|subir)\\b|\\s(?:and|AND)\\s(?:back|BACK)\\b(?!\\s(?:pain|ache|hurts?|is|are))|\\sni\\s(?:una?|al?|en|cien|dos|tres|\\d+)\\b";
// 蹲不下去也跪不下去 is two of them. But in 楼也上不了 the first sign belongs to the rest.
const ALSO_NOT = "(?<=不\\p{Script=Han}{1,3})[也又](?=不|\\p{Script=Han}不)";
// "Mr. Alvarez" is one clause.
const TITLE = "(?<!\\b(?:[Mm]rs?|MRS?|[Mm]s|[Dd]r|DR|[Ss]t|[Pp]rof))";
const breaksAt = (joining) =>
  new RegExp(
    `(?:${TITLE}\\.|[!?;:…。！？；：，、\\n])+|,\\s(?:(?:${joining})\\s)?|\\s+[-–—]\\s+|(?!${PAIR})\\s(?:${joining})\\s|${ALSO_NOT}`,
    "gu",
  );
const JOINING =
  "and|AND|or|OR|nor|but|BUT|because|so that|y|ni|pero|et|ou|mais|und|oder|aber|ed|e|oraz|ale|și|şi|ve|ama";
const BREAK = breaksAt(JOINING);
// "i" is Polish for "and", and how many people write "I" in English.
const POLISH_BREAK = breaksAt(`${JOINING}|i`);
const POLISH = /[ąćęłńśźż]/iu;

/** Cuts a text into clauses: [{ text, start, end }]. */
export function clauses(text) {
  const out = [];
  const add = (start, end) => {
    const piece = text.slice(start, end);
    const lead = piece.length - piece.trimStart().length;
    const trimmed = piece.trim();
    if (WORD_CHAR.test(trimmed)) out.push({ text: trimmed, start: start + lead, end: start + lead + trimmed.length });
  };
  let from = 0;
  for (const match of text.matchAll(POLISH.test(text) ? POLISH_BREAK : BREAK)) {
    add(from, match.index);
    from = match.index + match[0].length;
  }
  add(from, text.length);
  return out;
}

const PERSON =
  "(?:i|we|he|she|they|you|(?:my\\s+)?(?:mum|mom|mother|dad|father|husband|wife|partner|gran|nan|grandad))";
const WANTS =
  `(?:(?:and|or|but|so|then|also|well|please|that|now|just)\\s+)*(?:${PERSON}(?:['’]d)?\\s+)?(?:(?:would|really|just|only|still|also|do|does|mainly|mostly)\\s+)*` +
  "(?:want|wants|like|love|loves|hope|hopes|wish|need|needs|long|hoping|wanting)\\s+to\\s+(?:be\\s+able\\s+to\\s+|get\\s+back\\s+to\\s+(?=\\w+ing))?";
const HOW_MANY =
  "(?:what\\s+(?:percentage|proportion|share|number)\\s+of|how\\s+many)\\s+(?:other\\s+)?(?:people|patients)\\s+(?:(?:can|could|will)\\s+(?:be\\s+able\\s+to\\s+)?|are\\s+able\\s+to\\s+)";
const OPENING = new RegExp(`^(?:${WANTS}|${HOW_MANY})`, "iu");

/** Leaves out "I want to", "How many people can" and the like, so that a card starts with the thing itself. */
export function withoutOpening(clause) {
  const opening = OPENING.exec(clause.text)?.[0] || "";
  if (!opening || !WORD_CHAR.test(clause.text.slice(opening.length))) return clause;
  return { text: clause.text.slice(opening.length), start: clause.start + opening.length, end: clause.end };
}

// The end of the character that starts at `place`, with the marks that belong to it.
function endOfCharacter(text, place) {
  let end = place + String.fromCodePoint(text.codePointAt(place)).length;
  while (end < text.length && /\p{M}/u.test(text[end])) end += 1;
  return end;
}

/** Finds the quote as typed, whole words only: { text, start, end }, or null. */
export function findExact(quote, text) {
  const wanted = fold(quote).text;
  if (!wanted) return null;
  const folded = fold(text);
  const spaced = !NO_SPACES.test(wanted);
  for (let from = folded.text.indexOf(wanted); from >= 0; from = folded.text.indexOf(wanted, from + 1)) {
    const to = from + wanted.length;
    const whole =
      !spaced ||
      ((from === 0 || folded.text[from - 1] === " ") && (to === folded.text.length || folded.text[to] === " "));
    if (!whole) continue;
    const start = folded.at[from];
    const end = endOfCharacter(text, folded.at[to - 1]);
    return { text: text.slice(start, end), start, end };
  }
  return null;
}

/**
 * Finds the clause that shares most of a reworded quote's content words, if it shares at
 * least half of them. `prefers` breaks a tie, for example towards a question's own words.
 */
export function findNearest(quote, text, prefers = () => false) {
  const wanted = contentWords(quote);
  if (!wanted.length) return null;
  let best = null;
  for (const clause of clauses(text)) {
    const there = wordsOf(clause.text);
    const share = wanted.filter((word) => there.some((other) => sameWord(word, other))).length / wanted.length;
    if (share < 0.5) continue;
    const score = share + (prefers(clause.text) ? 0.5 : 0);
    if (!best || score > best.score || (score === best.score && clause.text.length < best.clause.text.length))
      best = { clause, score };
  }
  return best && withoutOpening(best.clause);
}

// The words of a text with their places, folded. Without spaces, each character is a word.
function wordsWithPlaces(text) {
  const out = [];
  for (const { 0: found, index } of text.matchAll(/[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*/gu)) {
    const pieces = NO_SPACES.test(found) ? [...found] : [found];
    let start = index;
    for (const piece of pieces) {
      const word = fold(piece).text;
      if (word) out.push({ word, small: EMPTY.has(word), start, end: start + piece.length });
      start += piece.length;
    }
  }
  return out;
}

// How many words two lists share in the same order.
function sharedInOrder(some, others) {
  let row = new Array(others.length + 1).fill(0);
  for (const { word } of some) {
    const next = [0];
    others.forEach((other, i) => next.push(sameWord(word, other.word) ? row[i] + 1 : Math.max(row[i + 1], next[i])));
    row = next;
  }
  return row.at(-1);
}

const SLACK = 3; // so many words more or fewer may stand in the original
const ALIKE = 0.66; // of the words with a meaning
const ALIKE_IN_ALL = 0.5; // of all words

/**
 * Finds the stretch that says the same as a quote apart from small words, such as "my" for
 * "your": { text, start, end }, or null. The latest one wins.
 */
export function findClose(quote, text) {
  const wanted = wordsWithPlaces(quote);
  const core = wanted.filter(({ small }) => !small);
  if (!core.length) return null;
  let best = null;
  let from = 0;
  for (const line of text.split("\n")) {
    const there = wordsWithPlaces(line);
    for (let i = 0; i < there.length; i += 1) {
      for (
        let j = i + Math.max(1, wanted.length - SLACK);
        j <= Math.min(there.length, i + wanted.length + SLACK);
        j += 1
      ) {
        const stretch = there.slice(i, j);
        const itsCore = stretch.filter(({ small }) => !small);
        const most = Math.max(itsCore.length, core.length);
        if (itsCore.length < most * ALIKE || sharedInOrder(core, itsCore) < most * ALIKE) continue;
        const score = sharedInOrder(wanted, stretch) / Math.max(stretch.length, wanted.length);
        const [start, end] = [stretch[0].start, stretch.at(-1).end];
        const better =
          !best ||
          score > best.score ||
          (score === best.score && (best.line !== line || end - start < best.text.length));
        if (score >= ALIKE_IN_ALL && better)
          best = { score, line, text: line.slice(start, end), start: from + start, end: from + end };
      }
    }
    from += line.length + 1;
  }
  return best && { text: best.text, start: best.start, end: best.end };
}

/** The clause around a place in the text. */
export const clauseAt = (text, place) =>
  clauses(text).find((clause) => clause.start <= place && place < clause.end) || null;
