// Names of hospitals as people say them, and finding one in what they wrote.

import { fold } from "../agents/quotes.js";

const TRUST = / NHS (?:Foundation )?Trust$/;
// What is left has to be a name of its own. "Hull" could be any hospital there.
const KIND = /^(.+ .*(?<! University| Teaching| Acute| Integrated))(?: (?:University|Teaching|Acute|Integrated))+(?: Hospitals| Healthcare| Care)?$/;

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
const COMMON = new Set(`hospital hospitals nhs trust foundation health healthcare university teaching general county district acute
  integrated care group clinic centre private independent specialist orthopaedic orthopaedics spine practice plus circle college alliance
  north south east west northern western mid midlands united royal great new little three st saint of and the on in under upon park hill hall
  sea bay road bank coast green heath mount manor oak oaks wood woodland woodlands valley forest harbour rivers isle spa lea`.split(/\s+/));
// Names that are also words, so they count only with a capital.
const WORDS_TOO = new Set("bath reading bury barking wells hunt queen princess countess kings duchy priory regency phoenix imperial slough".split(" "));
// What stands before a place, in the languages other-languages.js knows.
const BEFORE = new Set("at in near from to of about en a de au an bei di da presso em no na w we z la din".split(" "));
const ARTICLE = new Set(["the", "el", "le", "das", "il", "o"]);
const AFTER = new Set(["hospital", "hospitals", "clinic", "trust", "da", "de", "ta", "te", "dan", "den"]); // the last ones are Turkish endings
const IN_CHINESE = /\p{Script=Han}/u;
const LONGEST = 5;

const plain = (word) => fold(word).text.replace(/ /g, "");
const wordsOf = (text) => [...String(text).matchAll(/[\p{Script=Latin}\p{N}]+(?:[.’'](?=\p{L})\p{L}+)?/gu)]
  .flatMap(({ 0: word, index }) => {
    // "King's Lynn" is a name, "Epsom'da" is a name with an ending.
    const ending = /^(.+)[’'](?=(?:da|de|ta|te|dan|den)$)/.exec(word);
    return ending ? [{ word: ending[1], index }, { word: word.slice(ending[1].length + 1), index: index + ending[1].length + 1 }] : [{ word, index }];
  })
  .map(({ word, index }) => ({ start: index, end: index + word.length, capital: /^\p{Lu}/u.test(word), plain: plain(word) }));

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
  const words = wordsOf(text);
  const telling = ({ plain: word, capital }) => !COMMON.has(word) && (capital || !WORDS_TOO.has(word)) && names.some((name) => name.has(word));
  // "Manor Hospital" has no word of its own, but as a whole it is a name.
  const isWhole = (run) => run.length > 1 && run[0].capital && run.at(-1).capital && names.some((name) => name.has(together(run)));
  let best = null;
  for (let from = 0; from < words.length; from++) {
    const before = ARTICLE.has(words[from - 1]?.plain) ? words[from - 2] : words[from - 1];
    for (let to = Math.min(words.length, from + LONGEST); to > from; to--) {
      const run = words.slice(from, to);
      if (!isWhole(run) && !(telling(run.at(-1)) && (telling(run[0]) || run[0].capital))) continue;
      if (!names.some((name) => run.every(({ plain: word }) => name.has(word)))) continue;
      const isPlace = BEFORE.has(before?.plain) || AFTER.has(words[to]?.plain) || run.length === words.length;
      if (!isPlace && !(IN_CHINESE.test(text) && run[0].capital)) continue;
      if (run.length >= (best?.length ?? 1)) best = { length: run.length, text: text.slice(run[0].start, run.at(-1).end) };
      break;
    }
  }
  return best?.text ?? null;
}
