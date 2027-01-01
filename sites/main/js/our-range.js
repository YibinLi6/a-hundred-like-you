// "What is the confidence interval, and how was it calculated?" With a figure on the page that is about ours, and "How sure
// is this?" has it. "What does confidence interval mean?" is a word to look up, and another team's website does that.
// How a waiting time is worked out, or how far a knee should bend, is neither.

// "What does 9 to 16 mean?" Two numbers that are just those of the range on the page are that range, unless they are
// plainly an age or a time: "9 to 16 weeks".
const JOINS = "(?:to|and|or|bis|und|a|y|à|et|e|do|la|ile|-|–|—|~|～|到|至)";
const MEASURE =
  "(?:weeks?|wks?|months?|days?|hours?|minutes?|mins?|years?|yrs?|year olds?|degrees?|steps?|miles?|met(?:re|er)s?|pounds?|am|pm|o'?clock|wochen|monate|tage|jahren?|uhr|grad|semanas|meses|d[ií]as|horas|años|grados)(?![\\p{L}])|[周週天月岁歲年度步点點号號日]|个|個|分钟|分鐘|小时|小時|星期|礼拜";
const AN_AGE = /(?<!\p{L})(?:age|aged|ages|years old|jahre alt|años|edad|alter)(?!\p{L})|[岁歲]|年[龄齡纪紀]/u;

function namesOurRange(visit, words) {
  const { answer, step, group } = visit.shown(visit.question),
    { low, high } = (group === "everyone" ? answer.everyone : answer.steps[step]) ?? {};
  const text = words.toLowerCase();
  if (low === undefined || AN_AGE.test(text)) return false;
  const [least, most] = [Math.floor(low * 100), Math.ceil(high * 100)];
  const pair = `(?<![\\d.,:/£$€])${least}\\s*%?\\s*(?:(?:out )?(?:of|in) 100\\s*)?${JOINS}\\s*${most}(?![\\d:/]|[.,]\\d)(?!\\s*%?\\s*(?:${MEASURE}))`;
  // "So it could be 16?" One number, and only at the end of what they say.
  const one = `(?<!\\p{L})(?:could|might) (?:it |that )?(?:really |actually |also |even )?be (?:as (?:high|low) as )?(?:${least}|${most})(?:\\s+(?:then|too))?\\s*(?:[?.!]|$)`;
  return new RegExp(`${pair}|${one}`, "u").test(text);
}

/** Whether somebody asks for the range around the figure in front of them, or how that was worked out. */
export const asksOfOurRange = (visit, words) =>
  visit.scene === "answer" &&
  Boolean(visit.shown(visit.question)) &&
  (namesOurRange(visit, words) || (visit.finder.asks("itsRange", words) && !visit.finder.asks("otherRange", words)));
