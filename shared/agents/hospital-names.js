// Names of hospitals as people say them, and finding one in what they wrote.

import { fold } from "./quotes.js";

const TRUST = / NHS (?:Foundation )?Trust$/;
// What is left has to be a name of its own. "Hull" could be any hospital there.
const KIND =
  /^(.+ .*(?<! University| Teaching| Acute| Integrated))(?: (?:University|Teaching|Acute|Integrated))+(?: Hospitals| Healthcare| Care)?$/;

/**
 * "Epsom and St Helier University Hospitals NHS Trust" is "Epsom and St Helier" to most people.
 * It stands in the middle of a sentence: "people operated on at the Royal Wolverhampton".
 */
export function shortName(name) {
  const bare = name.replace(TRUST, "").replace(/^The /, "");
  const short = KIND.exec(bare)?.[1] ?? bare;
  return name.startsWith("The ") && short.includes(" ") ? `the ${short}` : short;
}

// Words that name no place alone.
const COMMON = new Set(
  `hospital hospitals infirmary nhs trust foundation health healthcare university teaching general county district acute
  integrated care group clinic centre private independent specialist orthopaedic orthopaedics spine practice plus circle college alliance
  north south east west northern western mid midlands united royal great new little three st saint of and the on in under upon park hill hall
  sea bay road bank coast green heath mount manor oak oaks wood woodland woodlands valley forest harbour rivers isle spa lea`.split(
    /\s+/,
  ),
);
// Names that are also words, so they count only with a capital.
const WORDS_TOO = new Set(
  "bath reading bury barking wells hunt queen princess countess kings duchy priory regency phoenix imperial slough".split(
    " ",
  ),
);
// What stands before a place, in the languages other-languages.js knows. "My hospital is Epsom."
const BEFORE = new Set(
  "at in near from to of about is was called or than en a de au an bei di da presso em no na w we z la din es est ist jest este ou oder als que niz czy sau decat".split(
    " ",
  ),
);
const ARTICLE = new Set(["the", "el", "le", "das", "il", "o"]);
const AFTER = new Set(["hospital", "hospitals", "clinic", "trust", "hastanesi"]);
// Turkish hangs endings on a name with an apostrophe: "Exeter'de", "Leeds'teki", "York'a". Not "Queen's".
const TURKISH = /^(.+)[’'](?=(?:[dt][ae](?:n|ki(?:ler)?)?|nd[ae](?:n|ki)?|n?[iıuü]n|y?[aeiıuü]|y?l[aeiıuü])$)/u;
const ELIDED = /^d[’'](?=\p{Lu})/iu; // "l'hôpital d'Exeter"
// Many hospitals are named after the same people.
const SHARED = new Set(
  "st queen king elizabeth mary marys george georges james victoria alexandra charles edward edwards thomas john johns luke lukes peter peters richard margaret anne lister".split(
    " ",
  ),
);
// Of these somebody may have a new knee, too: "Robert's knee is fine."
const PEOPLE = new Set([...SHARED, ..."agnes chelsea clare clementine jones robert shirley spencer stuart".split(" ")]);
// What a hospital has. "Bath's patients" are a hospital's, and "Bath's too deep" is about a bath.
const OWNED = new Set(
  "patients people women men results result figures figure numbers number answers website surgeons doctors nurses".split(
    " ",
  ),
);
// Only hospitals of the NHS are called that: "Leeds General Infirmary".
const PUBLIC = new Set(["general", "royal", "infirmary", "university", "teaching", "district", "county", "nhs"]);
const IN_CHINESE = /\p{Script=Han}/u;
const LONGEST = 5;

const plain = (word) =>
  fold(word)
    .text.replace(/ /g, "")
    .replace(/^saint$/, "st");
const wordsOf = (text) =>
  [...String(text).matchAll(/[\p{Script=Latin}\p{N}]+(?:[.’'](?=\p{L})\p{L}+)?/gu)]
    .flatMap(({ 0: word, index }) => {
      // "King's Lynn" is a name, "Epsom'da" is a name with an ending.
      const name = TURKISH.exec(word)?.[1];
      if (name) {
        const at = name.length + 1;
        return [
          { word: name, index },
          { word: word.slice(at), index: index + at, isEnding: true },
        ];
      }
      return ELIDED.test(word)
        ? [
            { word: "de", index },
            { word: word.slice(2), index: index + 2 },
          ]
        : [{ word, index }];
    })
    .map(({ word, index, isEnding }) => ({
      start: index,
      end: index + word.length,
      capital: /^\p{Lu}/u.test(word),
      plain: plain(word),
      isEnding,
    }));

/** Whether a word tells that a name stands before it. */
const follows = (word) => word !== undefined && (word.isEnding || AFTER.has(word.plain));

const together = (run) => run.map((word) => word.plain).join(" ");

/** All words of a desk's name and town, and the name as a whole. */
export function nameWords({ name, town }) {
  const bare = name.replace(TRUST, "").replace(/^The /, "");
  return new Set([...wordsOf(`${name} ${town}`).map((word) => word.plain), together(wordsOf(bare))]);
}

/**
 * The place or hospital a text names, as the visitor wrote it, or null: "Epsom" in "She would have
 * it done at Epsom." A name needs something that shows it is one, because Bath is a town and a bath.
 *
 * :param names: the nameWords() of every desk
 */
export function placeIn(text, names) {
  const rank = ({ run }) => (run.every(({ plain: word }) => SHARED.has(word)) ? 0 : run.length);
  return (
    placesIn(text, names).reduce((best, place) => (best && rank(best) > rank(place) ? best : place), null)?.text ?? null
  );
}

/** Whether a text has a name of a hospital in it that they have picked: "How does Wigan compare?" needs no more to show it. */
export const mentions = (text, names) =>
  wordsOf(text)
    .map((word) => withoutOwning(word, text, [names]))
    .some(
      ({ plain: word, capital }) =>
        capital && names.has(word) && ![COMMON, WORDS_TOO, PEOPLE].some((others) => others.has(word)),
    );

/** How many places or hospitals a text names: two in "Is Epsom better than Leeds?" */
export const countPlaces = (text, names) => new Set(placesIn(text, names).map(({ run }) => together(run))).size;

/**
 * The codes of the hospitals that a text can mean. One of them alone is the one they named.
 *
 * :param byCode: a Map of codes to nameWords()
 */
export function hospitalsIn(text, byCode) {
  const codes = (fits) => [...byCode].filter(([, words]) => fits(words)).map(([code]) => code);
  const meant = placesIn(text, [...byCode.values()]).map(({ run, next }) => {
    // A whole name says more than its words: "Manor Hospital" is one, and "Manor" is in several.
    const exact = codes(
      (words) => (run.length > 1 && words.has(together(run))) || (next && words.has(together([...run, next]))),
    );
    if (exact.length) return exact;
    const fitting = codes((words) => run.every(({ plain: word }) => words.has(word)));
    // There is more than one Queen Elizabeth Hospital, and not each of them gave its name to a desk.
    if (run.every(({ plain: word }) => SHARED.has(word))) return [...fitting, ...codes(() => true)];
    const ofTheNhs = fitting.filter((code) => byCode.get(code).has("nhs"));
    return ofTheNhs.length === 1 && [...run, next].some((word) => PUBLIC.has(word?.plain)) ? ofTheNhs : fitting;
  });
  const inAll = (meant[0] ?? []).filter((code) => meant.every((some) => some.includes(code)));
  return [...new Set(inAll.length ? inAll : meant.flat())];
}

const OWNS = /[’']s$/;

// "Wigan's hospital" names Wigan. "King's Lynn" is a name as it stands.
function withoutOwning(word, text, names) {
  const { start, end, plain: whole } = word,
    bare = text.slice(start, end).replace(OWNS, "");
  if (start + bare.length === end || names.some((name) => name.has(whole))) return word;
  return names.some((name) => name.has(plain(bare)))
    ? { ...word, end: start + bare.length, plain: plain(bare), owns: true }
    : word;
}

// Whether the 's behind a name tells that it is a place, by the word after it.
function isOwner(run, next) {
  const [{ plain: word }] = run;
  if (!run.at(-1).owns) return false;
  return run.length > 1 || !(PEOPLE.has(word) || (WORDS_TOO.has(word) && next && !OWNED.has(next.plain)));
}

// "What about Shirley's knee?" is about somebody, and "How did it go at Queen's?" about a hospital.
const AT = ["at", "in", "near"];
const isSomebody = (run, next, before) =>
  run.length === 1 &&
  run[0].owns &&
  PEOPLE.has(run[0].plain) &&
  next &&
  !follows(next) &&
  !OWNED.has(next.plain) &&
  !AT.includes(before?.plain);

// Every place in a text: { run, next, text }, where run are its words and next is the word after them.
function placesIn(text, names) {
  const words = wordsOf(text).map((word) => withoutOwning(word, text, names));
  const telling = ({ plain: word, capital }) =>
    !COMMON.has(word) && (capital || !WORDS_TOO.has(word)) && names.some((name) => name.has(word));
  // "Manor Hospital" has no word of its own, but as a whole it is a name.
  const isWhole = (run) =>
    run.length > 1 && run[0].capital && run.at(-1).capital && names.some((name) => name.has(together(run)));
  const isName = (run) =>
    (isWhole(run) || (telling(run.at(-1)) && (telling(run[0]) || run[0].capital))) &&
    names.some((name) => run.every(({ plain: word }) => name.has(word)));
  const places = [];
  for (let from = 0; from < words.length; from++) {
    const before = ARTICLE.has(words[from - 1]?.plain) ? words[from - 2] : words[from - 1];
    const to = Array.from({ length: LONGEST }, (_, i) => from + LONGEST - i).find(
      (end) => end <= words.length && isName(words.slice(from, end)),
    );
    if (!to) continue;
    const [run, next] = [words.slice(from, to), words[to]];
    // "Manchester Royal" and "Hospital Birmingham" are names, and so is a place that is all they wrote.
    const isPart =
      run[0].capital &&
      ((next?.capital && COMMON.has(next.plain)) ||
        isOwner(run, next) ||
        AFTER.has(before?.plain) ||
        IN_CHINESE.test(text));
    if (isSomebody(run, next, before)) continue;
    if (!BEFORE.has(before?.plain) && !follows(next) && !isPart && run.length < words.length) continue;
    places.push({ run, next, text: text.slice(run[0].start, run.at(-1).end) });
    from = to - 1;
  }
  return places;
}
