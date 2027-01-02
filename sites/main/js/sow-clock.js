// What can be sown when, by the list of Sow Clock, a website of another team. Our code asks its bridge for the list
// (page/sow-clock.js), so it needs no AI. The list has 19 plants, each with the weeks from the last spring frost in
// which it is sown outdoors, and the days until the first harvest. It knows no months.
//
// A stranger wrote it. So we read three fields of the plants that we know, each has to be of its kind, and the names on
// our page are our own. No word of theirs is ever shown.

import { inEnglish, list, t } from "../ui/translate.js";
import { monthAfter } from "./months.js";

export const NAME = "Sow Clock";
/** What its bridge calls the list. It takes no words. */
export const ACTION = "get_crop_catalog";

/** The plants that it sows outdoors, by their ids there. Of what a gardener kneels for, the best known come first. */
export const PLANTS = {
  "bush-bean": t`beans`,
  sunflower: t`sunflowers`,
  basil: t`basil`,
  zucchini: t`courgettes`,
  cucumber: t`cucumbers`,
  pumpkin: t`pumpkins`,
  "sweet-corn": t`sweetcorn`,
  pea: t`peas`,
  carrot: t`carrots`,
  lettuce: t`lettuce`,
  radish: t`radishes`,
  spinach: t`spinach`,
  kale: t`kale`,
};

// The names by which somebody may ask about a plant of PLANTS, in the languages of errands.js, whose lists of words
// say which words these are. Here each is tied to its plant. Latin letters end with a word, a * stands for the rest of one,
// and Chinese has no spaces. "mais" is left out: in French and Portuguese it means "but" and "more".
const ASKED_AS = {
  "bush-bean": [
    "(?<!(?:runner|broad|climbing|pole|coffee) )beans?|judía\\p{L}*|alubias|frijoles|habichuelas|haricots?|bohne\\p{L}*|buschbohne\\p{L}*|fagiol\\p{L}*|feij(?:ão|ões|ao)|fasol\\p{L}*|fasole\\p{L}*|fasulye\\p{L}*",
    "菜豆|四季豆|豆角|扁豆|芸豆",
  ],
  sunflower: [
    "sunflowers?|girasol\\p{L}*|tournesols?|sonnenblume\\p{L}*|girass(?:ol|óis)|słonecznik\\p{L}*|floarea[ -]soarelui|ayçiçe\\p{L}*",
    "向日葵|葵花",
  ],
  basil: [
    "basil|albahaca|basilic|basilikum|basilico|manjericão|bazyli\\p{L}*|busuioc\\p{L}*|fesleğen\\p{L}*",
    "罗勒|羅勒",
  ],
  zucchini: [
    "zucchini|courgettes?|calabac[ií]n(?:es)?|zucchin\\p{L}*|abobrinha\\p{L}*|curgete\\p{L}*|cukini\\p{L}*|dovlece[il]\\p{L}*|kabak\\p{L}*",
    "西葫芦|西葫蘆",
  ],
  cucumber: [
    "cucumbers?|pepinos?|concombres?|gurke\\p{L}*|cetriol\\p{L}*|ogór(?:ek|k\\p{L}*)|castrave\\p{L}*|salatalık\\p{L}*|hıyar\\p{L}*",
    "黄瓜|黃瓜",
  ],
  pumpkin: [
    "pumpkins?|calabazas?|citrouilles?|potirons?|kürbis\\p{L}*|zucca|zucche|abóbora\\p{L}*|dyni\\p{L}*|dynia|dovleac\\p{L}*|balkabağ\\p{L}*",
    "南瓜",
  ],
  "sweet-corn": [
    "sweet ?corn|maíz|maïs|zuckermais|mais dolce|milho|kukurydz\\p{L}*|porumb\\p{L}*|mısır\\p{L}*",
    "玉米",
  ],
  pea: [
    "(?<!sweet )peas?|guisantes?|chícharos?|(?<!petits )pois(?! de senteur)|petits pois|erbse\\p{L}*|pisell\\p{L}*|ervilha\\p{L}*|groch\\p{L}*|groszek|mazăre\\p{L}*|bezelye\\p{L}*",
    "豌豆",
  ],
  carrot: [
    "carrots?|zanahorias?|carottes?|karotte\\p{L}*|möhre\\p{L}*|carot\\p{L}*|cenoura\\p{L}*|marchew\\p{L}*|marchwi|morcov\\p{L}*|havu[çc]\\p{L}*",
    "胡萝卜|胡蘿蔔|红萝卜|紅蘿蔔",
  ],
  lettuce: [
    "lettuces?|lechugas?|laitues?|salades?|salat|kopfsalat|lattug\\p{L}*|insalat\\p{L}*|alface\\p{L}*|sałat\\p{L}*|salat[ăe]\\p{L}*|marul\\p{L}*",
    "生菜|莴苣|萵苣",
  ],
  radish: [
    "radish(?:es)?|rábanos?|radis|radieschen|ravanell\\p{L}*|rabanete\\p{L}*|rzodkiew\\p{L}*|ridich\\p{L}*|turp\\p{L}*",
    "樱桃萝卜|櫻桃蘿蔔|水萝卜|水蘿蔔|小萝卜|小蘿蔔",
  ],
  spinach: [
    "spinach|espinacas?|épinards?|spinat|spinaci|espinafre\\p{L}*|szpinak\\p{L}*|spanac\\p{L}*|ıspanak\\p{L}*",
    "菠菜",
  ],
  kale: [
    "kale|col(?:es)? rizada\\p{L}*|chou(?:x)? (?:kale|frisés?)|grünkohl|cavol[oi] (?:riccio|ricci|nero)|couve[ -](?:kale|galega|frisada)|jarmuż\\p{L}*",
    "羽衣甘蓝|羽衣甘藍",
  ],
};
const NAMED = Object.entries(ASKED_AS).map(([id, [latin, chinese]]) => [
  id,
  new RegExp(`(?<![\\p{L}\\p{M}])(?:${latin})(?![\\p{L}\\p{M}])|${chinese}`, "iu"),
]);

/** The ids of the plants of PLANTS that one of these texts names. */
export const plantsIn = (texts) =>
  new Set(NAMED.filter(([, name]) => texts.some((text) => name.test(text))).map(([id]) => id));

// The words for sowing, planting and growing, as somebody says that they want to. With the name of a plant in the same
// sentence that is a wish for it. A noun such as "plants" is not: "my plants need watering". In Chinese 种 is "a kind
// of", too, and then stands behind words such as 这 and 一.
const SOWN = new RegExp(
  "(?<![\\p{L}\\p{M}])(?:sow|sows|sowing|plant|planting|grow|growing|" +
    "sembr\\p{L}*|siembr[oae]|plantar(?:l[oa]s?|me)?|planto|plantando|cultiv(?:ar|o|ando)|" +
    "semer|sème|sèmes|planter|plante|cultiver|repiquer|" +
    "säen|säe|sät|aussäen|pflanzen|pflanze|einpflanzen|anbauen|anpflanzen|" +
    "seminare|semino|piantare|pianto|coltivare|coltivo|" +
    "semear|semeio|cultivar|" +
    "siać|sieję|posiać|zasiać|wysiać|sadzić|sadzę|posadzić|zasadzić|uprawiać|" +
    "semăn\\p{L}*|plantez|răsădi|planta|cultiva|" +
    "ek(?:mek|iyorum|eyim|erim|ebil\\p{L}*)|dik(?:mek|iyorum|eyim|erim|ebil\\p{L}*)|yetiştir\\p{L}*" +
    ")(?![\\p{L}\\p{M}])|播种|播種|(?<![这這那一哪各品两兩几幾])[种種栽](?![类類子])",
  "iu",
);

/** The ids of the plants of PLANTS that a sentence of these names as one to sow, plant or grow. */
export const plantsWanted = (sentences) => plantsIn(sentences.filter((sentence) => SOWN.test(sentence)));

// How far from the last frost anything is sown, in weeks, and how long anything takes, in days.
const NEAR = [-12, 12],
  TAKES = [10, 200];
const MOST = 500; // plants of a list that are looked at

/** Two whole numbers in this order, neither of them outside of these. */
const isSpan = (span, [least, most]) =>
  Array.isArray(span) &&
  span.length === 2 &&
  span.every(Number.isInteger) &&
  least <= span[0] &&
  span[0] <= span[1] &&
  span[1] <= most;

/**
 * What its bridge gave back as [{ id, weeks: [from, to], days: [from, to] }], with those of PLANTS that are sown outdoors.
 * It is somebody else's website, so it can be anything, and then the list is empty.
 */
export function readList(reply) {
  const all = Array.isArray(reply?.catalog) ? reply.catalog.slice(0, MOST) : [];
  return Object.keys(PLANTS).flatMap((id) => {
    const { directWeeksAfter: weeks, daysToHarvest: days } = all.find((plant) => plant?.id === id) ?? {};
    return isSpan(weeks, NEAR) && isSpan(days, TAKES) ? [{ id, weeks: [...weeks], days: [...days] }] : [];
  });
}

// In the south of England the last air frost is on average before the end of April, and further north well into May:
// https://www.metoffice.gov.uk/blog/2026/why-frost-can-still-occur-in-late-spring. So what goes in some weeks before it
// goes in in April, and what has to wait for it in May: the list has nothing for later than two weeks after it.
const BEFORE = [4],
  AFTER = [5];
/** The months for which the list has something, 1 to 12. */
export const MONTHS = [...BEFORE, ...AFTER];
export const isBeforeFrost = (month) => BEFORE.includes(month);

/** Of PLANTS, those that its list sows some weeks before the last frost, and not after it. */
const EARLY = new Set(["pea", "carrot", "lettuce", "radish", "spinach", "kale"]);
/** The months in which the plants with these ids go into the ground here: [4], [5], [4, 5], or none for none. */
export const monthsFor = (ids) =>
  [BEFORE[0], AFTER[0]].filter((month) => [...ids].some((id) => EARLY.has(id) === isBeforeFrost(month)));

/** How many months later it is one of MONTHS, 0 when it is one. */
export function untilSowing(month) {
  let count = 0;
  while (!MONTHS.includes(monthAfter(month, count))) count += 1;
  return count;
}

/** The month in which something is ready that goes in in the middle of this one. */
const readyAfter = (days, month) => new Date(Date.UTC(2026, month - 1, 15 + days)).getUTCMonth() + 1;

/**
 * What can be sown in a month, the quickest first: [{ id, weeks, days, ready: [from, to] }]. `ready` are the months of the
 * first harvest, which is our own sum.
 *
 * :param plants: what readList() has read
 */
export function sownIn(plants, month) {
  const fits = isBeforeFrost(month)
    ? ({ weeks }) => weeks[1] < 0
    : AFTER.includes(month)
      ? ({ weeks }) => weeks[0] >= 0
      : () => false;
  return plants
    .filter(fits)
    .sort((one, other) => one.days[0] - other.days[0] || one.days[1] - other.days[1])
    .map((plant) => ({ ...plant, ready: plant.days.map((days) => readyAfter(days, month)) }));
}

/** The list as the log of a visit keeps it, over a reload, too. Null as long as nobody has asked for it. */
export const listIn = (log) => log.findLast(({ reply }) => reply?.plants)?.reply.plants ?? null;

/** "courgettes, beans and basil" */
export const namesOf = (plants) => list(plants.map(({ id }) => PLANTS[id]));

/** What came back, for the list of who was asked: one line of our own for each plant, in English like all of them. The dots stand for what we didn't read. */
export const linesOf = (plants) =>
  [
    ...plants.map(({ id, weeks, days }) => {
      const [first, last] = weeks.map(Math.abs).sort((one, other) => one - other);
      return `${inEnglish(PLANTS[id])}: sow ${first} to ${last} weeks ${weeks[1] < 0 ? "before" : "after"} the last frost, ${days[0]} to ${days[1]} days until the first harvest.`;
    }),
    "[…]",
  ].join(" ");
