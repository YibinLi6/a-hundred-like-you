// Slips of the keyboard in the words that the finder looks for: "wlak", "slep", "teh car". Many who write here
// type with one finger, and some with stiff ones. English only.

const OURS = new Set(`kneel kneeling knee knees garden gardening allotment praying floor ground carpet grandchildren painful hurts hurting aching sleep sleeping asleep
  night nights awake washing shower transport travel travelling walk walking walks hiking stand standing chair toilet sofa limp limping hobble stick housework cleaning
  cooking shopping supermarket groceries stairs steps upstairs downstairs socks tights shoes laces dressed trousers toenails dance dancing swimming running cycling
  bowling football cricket driving drive holiday climbing climb carry carrying lift without again able cannot the get and can want weed weeding nails trousers
  cant dont doesnt didnt wont couldnt wouldnt isnt wasnt`.split(/\s+/));
// Words that are one slip away from ours and are meant: nobody who writes "wall" wants to walk.
const MEANT = new Set(`shes stars stirs star stair step sand sanding stands strand stranded stock stuck stick sick seep sleek slip steep sheep wall walls waking want wants wand wane
  dive diving derive driver drivers drove dancer dancers dane dresser lace shoe sock tight hurt huts hurst lit list limo lump lumps lie flood floors grounds caret care cart
  char chars chai chain cooling cooing coking paying playing staying shipping sopping stopping bale ale abe wat wan tie tea toe tee ten thee them then they that than he hen her
  gate gets got gut gem gel bet an ad any ant cab cat cap car con caning came cane men knew knows keel kneed toenail toiled fight fights flights flight nigh sights light lights lifts left
  shows showed drives deriving soda lip lips loft arent hasnt hadnt werent stan font wed wedding weddings wedded weeds wheel seed won cent canny bowing prying keeling lumping sower laced dace
  life gift clim climbs limps tights stand walked walker talks wee dot`.split(/\s+/));
// Spelled as it sounds, or a word of three letters with a key beside the right one.
const BY_EAR = { mi: "my", cyaan: "cant", caan: "cant", cyah: "cant", waan: "want", haffi: "have to", neel: "kneel", neeling: "kneeling", nealing: "kneeling", kneal: "kneel", nee: "knee", nees: "knees", hio: "hip", hpi: "hip", hisp: "hips", stiars: "stairs", stares: "stairs", weding: "wedding", wedings: "weddings", nite: "night", nites: "nights", picleball: "pickleball", pickelball: "pickleball", excersise: "exercise" };

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const placeOf = (key) => ROWS.map((row, y) => [row.indexOf(key), y]).find(([x]) => x >= 0);
// Each row of the keyboard stands half a key to the right of the one above it.
function areBeside(one, other) {
  const [a, b] = [placeOf(one), placeOf(other)];
  return Boolean(a && b) && Math.abs(a[1] - b[1]) <= 1 && Math.abs(a[0] + a[1] / 2 - b[0] - b[1] / 2) <= 1;
}

// Two letters in the wrong order, one left out, one too many, or the key beside the right one. The first letter is
// nearly always right.
function isOneSlip(typed, word) {
  let i = 0;
  while (i < word.length && typed[i] === word[i]) i += 1;
  if (typed.length === word.length) {
    if (typed[i] === word[i + 1] && typed[i + 1] === word[i]) return typed.slice(i + 2) === word.slice(i + 2);
    return i > 0 && word.length > 3 && typed.slice(i + 1) === word.slice(i + 1) && areBeside(typed[i], word[i]);
  }
  if (i === 0 || word.length < 4) return false;
  if (typed.length < word.length) return typed.slice(i) === word.slice(i + 1);
  return typed.slice(i + 1) === word.slice(i) && [word[i - 1], word[i]].some((key) => key && (key === typed[i] || areBeside(typed[i], key)));
}

const known = new Map();
function mend(word) {
  if (Object.hasOwn(BY_EAR, word)) return BY_EAR[word];
  if (word.length < 3 || OURS.has(word) || MEANT.has(word)) return word;
  if (!known.has(word)) {
    if (known.size > 2000) known.clear();
    known.set(word, [...OURS].find((ours) => Math.abs(ours.length - word.length) <= 1 && isOneSlip(word, ours)) ?? word);
  }
  return known.get(word);
}

// The i is next to the o: "I can't stand with my hop".
const HOP = /\b(my|this|his|her|left|right|bad|new|both) hop\b(?! (?:on|off|in|over|to|onto|into|and|skip)\b)/g;

/** A folded text with the slips in our words mended: "wlak teh dog" is "walk the dog". */
export const withoutSlips = (folded) => folded.replace(/[a-z]+/g, mend).replace(HOP, "$1 hip");
