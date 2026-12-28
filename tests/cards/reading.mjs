// Measures how hard a text is to read, as a Flesch-Kincaid grade: the school year in which most
// children can follow it. Numbers count the way they are read out. Where English is unsure how
// many syllables a word has, this takes the higher number, so the measure errs on the strict side.

const ONES =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " ",
  );
const TENS = "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

function inWords(value) {
  if (value < 20) return ONES[value];
  if (value < 100) return [TENS[Math.floor(value / 10)], value % 10 ? ONES[value % 10] : ""].join(" ").trim();
  for (const [size, name] of [
    [1_000_000, "million"],
    [1000, "thousand"],
    [100, "hundred"],
  ]) {
    if (value < size) continue;
    const rest = value % size;
    return [inWords(Math.floor(value / size)), name, rest && rest < 100 ? "and" : "", rest ? inWords(rest) : ""]
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

const digitByDigit = (digits) => [...digits].map((digit) => ONES[digit]).join(" ");

// "3.1" is read "three point one", and the numbers for help are read digit by digit.
function numberInWords(text) {
  if (text === "999" || text === "111") return digitByDigit(text);
  const [whole, part] = text.replace(/,/g, "").split(".");
  return inWords(Number(whole)) + (part ? ` point ${digitByDigit(part)}` : "");
}

/** The sentences of a text. */
export const sentencesOf = (text) =>
  text
    .split(/(?<=[.?!])["”]?\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

/** The words of a text as they are read out. */
export function wordsOf(text) {
  return text
    .replace(/\d[\d,]*(?:\.\d+)?/g, (number) => ` ${numberInWords(number.replace(/,$/, ""))} `)
    .replace(/[’‘]/g, "'")
    .split(/[^\p{L}'&]+/u)
    .filter((word) => /\p{L}/u.test(word));
}

// Words the rules below get wrong.
const EXCEPTIONS = new Map(
  Object.entries({
    "a&e": 3,
    ache: 1,
    aches: 1,
    anybody: 4,
    anyone: 3,
    area: 3,
    argue: 2,
    being: 2,
    beyond: 2,
    create: 2,
    diet: 2,
    every: 3,
    everyday: 4,
    everyone: 4,
    everything: 4,
    centre: 2,
    centres: 2,
    evening: 3,
    fluid: 2,
    general: 3,
    giant: 2,
    headache: 2,
    headaches: 2,
    idea: 3,
    ideas: 3,
    medicine: 3,
    medicines: 3,
    metre: 2,
    metres: 2,
    millimetre: 4,
    millimetres: 4,
    people: 2,
    poem: 2,
    quiet: 2,
    react: 2,
    reaction: 3,
    reactions: 3,
    realistic: 4,
    recipe: 3,
    rhythm: 2,
    ruin: 2,
    science: 2,
    several: 3,
    somebody: 3,
    trial: 2,
    trials: 2,
    truer: 2,
    usual: 3,
    usually: 4,
  }),
);

/** How many syllables a word has. */
export function syllablesIn(written) {
  // Capitals are read letter by letter, except NICE, which is read as the word.
  if (/^[A-Z]{2,}s?$/.test(written) && written !== "NICE")
    return written.replace(/s$/, "").length + (written.includes("W") ? 2 : 0);
  const word = written.toLowerCase().replace(/^'+|'+$/g, "");
  if (EXCEPTIONS.has(word)) return EXCEPTIONS.get(word);
  const owner = /^(.+)'s$/.exec(word);
  if (owner) return syllablesIn(owner[1]) + (/(?:s|x|z|ch|sh|ce|ge|se)$/.test(owner[1]) ? 1 : 0);
  const denied = /^(.+)n't$/.exec(word);
  if (denied) return ["do", "ca", "wo"].includes(denied[1]) ? 1 : syllablesIn(denied[1]) + 1;

  const plain = word.replace(/'(?:ll|ve|re|d|m)$/, "");
  // Without the letters "e" and "ue" that nobody says: "made", "homeless", "asked", "stairs", "league".
  const said = plain
    .replace(/(?<=[aeiouy].*[^aeiouy])e(?=(?:ly|ment|ments|ful|less|ness|where|thing|body|one)$)/, "")
    .replace(/(?<=g)ue(?=s?$)/, "")
    .replace(/(?<=[^aeiouy])es$/, (_, at) => (/(?:s|x|z|c|g|ch|sh|[^aeiouy]l)$/.test(plain.slice(0, at)) ? "is" : "s"))
    .replace(/(?<=[^aeiouytd])ed$/, "d")
    .replace(/(?<=[aeiouy].*[^aeiouyl])e$/, "")
    .replace(/(?<=[aeiouy]l)e$/, "");
  const groups = said.match(/[aeiouy]+/g)?.length ?? 0;
  // Vowels side by side that are said one after the other: "trying", "easier", "radio", "serious".
  const apart =
    said.match(
      /[aeiou]ying$|[aeiouy]ing$|[aeou]yers?$|i(?:er|est)$|(?<![ct])ia|i(?:o(?![nu]))|(?<![ctx])iou|(?<!t)ienc|(?<![qg])u(?:al|at|ou)|eo(?!p)|iet|sm$/g,
    )?.length ?? 0;
  return Math.max(1, groups + apart);
}

/** The Flesch-Kincaid grade of a text. */
export function gradeOf(text) {
  const words = wordsOf(text);
  const syllables = words.reduce((sum, word) => sum + syllablesIn(word), 0);
  return 0.39 * (words.length / sentencesOf(text).length) + 11.8 * (syllables / words.length) - 15.59;
}
