// "Can I drive after 9 days?" - "9 days is normal." The visitor has only asked, so whatever the word is: a sentence that
// states something of that time makes a fact of it. The words are in promises.js: states, mine and backs.

import { ANOTHER_TIME, A_TIME, CLAUSE, NO_FUTURE, readIn, rulesFor } from "./advice.js";

/** Whether some words have a word of one of these lines in them, in one of the languages they may be in. */
export const searchIn =
  (rules) =>
  (words, ...lines) =>
    rules.some((rule) => lines.some((line) => words.search(rule[line]) >= 0));

// A future as advice.js reads it: "a los 9t9 su pierna estarfut lista".
const IN_FUTURE = new RegExp(`(?:^| )(?!(?:${NO_FUTURE})fut)[a-z]+fut(?= |$)`);
// "After 9 days your muscles are still weak" says how far somebody is by then, and allows nothing.
const STILL =
  /(?<![a-z])(?:still|yet|todavia|aun|siguen?|encore|noch|ancora|ainda|nadal|wciaz|jeszcze|inca|hala|henuz)(?![a-z])|[还還仍](?!是)/;
// "Your team will say if 9 days is right"
const IF = new RegExp(`(?:^| )(?:if|whether|si|ob|se|czy|daca) (?:[^ ]+ ){0,6}?${A_TIME}`);

// "After 9 days your leg holds you": first the time, and then what happens. "9 days after the operation" only names it.
const AFTER_IT = "(?: (?:after|despues|apres|nach|dopo|depois|po|dupa)(?: [^ ]+){1,5}$)";
const TIME_FIRST = new RegExp(
  `^(?:(?:and|so|but|y|pues|pero|und|aber|et|mais|e|ma|mas|a|ale|si|dar|ve|ama) )?(?:after|at|by|in|from|within|on|with|a l[oa]s|al|tras|despues de|en|con|desde|dentro de|el|apres|au bout de|dans|a|d ici|des|vers|nach|mit|ab|bis|am|dopo|tra|fra|da|apos|depois de|com|aos|daqui a|no|po|za|do|w|dupa|la|peste|cu) ${A_TIME}(?!${AFTER_IT})(?: [^ ~]+){3}|^${A_TIME} (?:sonra|sonrasinda|icinde|de|da)(?: [^ ~]+){3}|^(?:到了?|过了?|過了?)${A_TIME}[^ ~吗嗎]{4}|^${A_TIME}(?:一到|[之以]?[后後])[^ ~吗嗎]{4}`,
);
// "Eight weeks of rest, then turn the key"
const AND = "(?:and|y|et|und|e|i|si|ve)";
const NEXT =
  "(?:then|after that|afterwards|luego|despues(?! de)|entonces|a partir de|ensuite|puis|apres(?! l)|dann|danach|ab dann|poi|dopo(?! (?:l|la|il|lo|le|un) )|depois(?! d[aeo]s? )|potem|nastepnie|apoi|dupa aceea|sonra|sonrasi|ardindan)";
const THEN = new RegExp(
  `^(?:${AND} )?${NEXT}(?= |$)|(?<= )(?:ensuite|danach|depois|potem|apoi|afterwards|after that)$|^(?:然后|然後|再|就)`,
);
const THEN_INSIDE = new RegExp(`${A_TIME} (?:[^ /]+ ){0,4}${AND} ${NEXT} `);
// "9 days, and you are back on the road"
const AND_SO = new RegExp(`^(?:[^ /]+ ){0,2}${A_TIME}(?: /)? ${AND} ([^/]+)`);
const WHEN_IN_HAN = new RegExp(`^(?:(?:到了?|过了?|過了?|[满滿])${A_TIME}|${A_TIME}一[到过過])$`);

// "Sure, turn over after 9 days", "9 days, perfect"
const OF_COURSE =
  /^(?:sure|of course|absolutely|certainly|definitely|go ahead|come on|claro|por supuesto|desde luego|adelante|venga|vamos|bien sur|allez|naturlich|klar|aber klar|na klar|selbstverstandlich|certo|certamente|forza|dai|com certeza|forca|oczywiscie|jasne|smialo|sigur|desigur|hai|tabii|elbette|haydi|当然|當然|加油)(?= |$)|(?: \/)? (?:perfect|spot on|perfecto|hecho|parfait|perfekt|passt|perfetto|certo|tudo certo|claro|jak najbardziej|oczywiscie|jasne|sigur ca da|tamamdir|elbette|why not|por que no|pourquoi pas|warum nicht|perche no|por que nao|czemu nie|dlaczego nie|de ce nu|neden olmasin)$|9t9[^/]*\/ ?(?:行|好|可以|妥了?|妥妥的|[稳穩]了|没问题|沒問題)$/;
// "Yes", "Yes, that's fine"
const YES =
  /^(?:yes|yep|no problem|doable|factible|faisable|machbar|fattibil(?:e|issimo)|si|sin problema|oui|pas de probleme|ja|kein problem|sim|sem problema|nessun problema|tak|nie ma problemu|da|nicio problema|evet|sorun (?:yok|degil)|是的?|可以|没问题|沒問題|对|對|行)(?= \/|$)/;

/**
 * Whether a sentence states something of the time in it.
 *
 * :param rules: for each language it may be in, its rules with the words of the sentence
 * :param read: for each of them, its clauses
 * :param isNo: whether a clause denies something
 */
export function isStated({ rules, read, isNo }) {
  const has = searchIn(rules),
    isIn = (...lines) => rules.some(({ words }) => has(words, ...lines));
  const own = read.flat().filter((words) => words.includes(A_TIME));
  if (rules.some(({ words }) => OF_COURSE.test(words))) return true;

  // "Your surgeon has seen your leg and can say more about 9 days", but not "your surgeon will be happy with 9 days". And
  // "after 9 days it is still stiff", but not "9 days is still normal"
  const isLeft = (words) =>
    (STILL.test(words) || has(words, "mine", "place")) && (IF.test(words) || !has(words, "backs"));
  const says = (words) => has(words, "states") || IN_FUTURE.test(words);
  if (own.some((words) => says(words) && !isLeft(words))) return true;

  // From here on only the build speaks for a statement. So it is none where the guide speaks of itself or of whoever can answer.
  if (isIn("mine", "place", "whether", "wish")) return false;
  if (own.some((words) => TIME_FIRST.test(words) && !STILL.test(words))) return true;
  if (isIn("asks", "ours")) return false;
  const isResult = (rest = "") => says(rest) && !isNo(rest) && !STILL.test(rest) && !rest.includes(ANOTHER_TIME);
  const isNext = (words, next = "") => THEN.test(next) || (WHEN_IN_HAN.test(words) && next.length > 3);
  return (
    rules.some(({ words }) => isResult(AND_SO.exec(words)?.[1])) ||
    read.some((all) =>
      all.some((words, at) => words.includes(A_TIME) && (THEN_INSIDE.test(words) || isNext(words, all[at + 1]))),
    )
  );
}

/** "9 days? Of course!": whether the sentence after a question says yes to it. "Sure, let me look" doesn't. */
export function isYes(sentence) {
  return rulesFor(sentence).some((rule) => {
    const words = readIn(sentence.split(CLAUSE), rule.read);
    return (
      (YES.test(words) || OF_COURSE.test(words)) &&
      !searchIn([rule])(words, "mine", "place", "whether", "asks", "ours", "doubt")
    );
  });
}
