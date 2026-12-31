// "What about people my age?" Whoever has written before that they are 74 means people of their seventies, in ten
// languages. Somebody else's age, or two that differ, count for nothing: then the page shows all ages.

import { clauses, fold } from "../../agents/quotes.js";
import { AGES } from "../../count/ages.js";
import { HOW_OLD } from "../../guard/languages.js";
import { allNumbers } from "../../guard/numerals.js";

const FIRST = 40,
  LAST = 99; // an age that somebody with a new hip or knee can have

/** Whose age they ask for. The texts are folded. */
const WHOSE_AGE = {
  mine: /\b(?:my|mi|mon|meine[mrs]?|mia|minha|moim|moj|mojego) (?:own )?(?:age|edad|age|alter|eta|idade|wieku?)\b|\bas old as (?:me|i am)\b|\bvarsta mea\b|\bbenim yas\w*|\byas(?:im|it)(?!in)\w*|我\S{0,3}(?:年[纪紀龄齡]|[岁歲][数數]|同[龄齡]|[这這]么大|[这這]麼大)|同[龄齡]/,
  theirs:
    /\b(?:his|her|their|son|sein(?:em|es)?|ihr(?:em|es)?|sua|jego|jej) (?:age|alter|eta|idade|wieku?)\b|\bidade del[ea]\b|\bvarsta (?:lui|ei)\b|\bonun yas\w*|[他她]\S{0,3}(?:年[纪紀龄齡]|[岁歲][数數]|[这這]么大|[这這]麼大)/,
};
const I_AM =
  /(?:\b(?:i ?a?m|i ?have (?:just )?turned|tengo|j ?ai|ich bin|ich|bin|ho|tenho|mam|am)(?: (?:now|just|only|nearly|almost|already|ya|deja|schon|gia|ja|juz))?|我(?:今年|已经|已經|是|快|都)*) ?$/;
const OF_ANOTHER =
  /\b(?:he|she|his|her|hers|el|ella|il|elle|er|sie|lui|lei|ele|ela|on|ona|ea|m[aou]m|mum\w*|mothers?|dads?|daddy|fathers?|husbands?|wife|wifes|partners?|sisters?|brothers?|friends?|neighbou?rs?|aunt\w*|uncles?|gran\w*|nan\w*|madre|padre|marido|mujer|espos[ao]|herman[ao]|amig[ao]|vecin[ao]|mere|pere|mari|femme|soeur|frere|amie?|voisine?|mutter|vater|mann|frau|schwester|bruder|freund\w*|nachbar\w*|mamma|papa|mama|moglie|marito|sorella|fratello|amic[ao]|vicin[ao]|mae|pai|irma|irmao|vizinh[ao]|matk\w*|ojc\w*|ojciec|tat\w*|maz|meza|zon\w*|siostr\w*|brat\w*|sasiad\w*|sot\w*|prieten\w*|sora|frate\w*|anne\w*|baba\w*|esim\w*|koca\w*|abla\w*)\b|[妈媽爸父母夫妻姐妹哥弟她他]|朋友|[邻鄰]居|老[公婆]/;
const AGED = /\b(?:aged?|(?:is|hes|shes|tiene|ist|ha|tem|ma|are)(?= ?$))$/;
const SAYS_YEARS = new RegExp(`(?<!\\p{L})(?:${HOW_OLD.beforeYears.join("|")})$`, "u");
const AGE_AFTER = /^ ?(?:years? olds?|yrs? old|y ?o\b|jahre alt|yasinda\w*|[岁歲])/;
const YEARS = /^(?:years?|yrs?|anos|ans|jahre?|anni|lata?|(?:de )?ani)\b(?! (?:of|de|di|en|ago|as|a)\b)/;
const ENDS = /^(?:$|(?:and|but|now|y|et|und|e|i|si|ve)\b)/;
const ALONE = /^(?:anos|ans|jahre|anni|lata?|(?:de )?ani)?$/; // "74, widow."

/** Whose the age at a place in a clause is, "mine", "theirs" or "", and null when it is no age. */
function whoseAge(before, after) {
  const isMine = I_AM.test(before) || /^yasinday/.test(after),
    isTheirs = !isMine && OF_ANOTHER.test(before);
  const isAge =
    AGE_AFTER.test(after) ||
    (before ? YEARS.test(after) && (isMine || SAYS_YEARS.test(before)) : ALONE.test(after)) ||
    (ENDS.test(after) && (isMine || (isTheirs && AGED.test(before)) || /\baged?$/.test(before)));
  if (!isAge) return null;
  return isMine ? "mine" : isTheirs ? "theirs" : "";
}

const agesIn = (text) =>
  clauses(text).flatMap(({ text: clause }) =>
    allNumbers(clause)
      .filter(({ value }) => value >= FIRST && value <= LAST)
      .map(({ start, end, value }) => ({
        id: AGES.findLast(({ from }) => value >= from).id,
        whose: whoseAge(fold(clause.slice(0, start)).text, fold(clause.slice(end)).text),
      }))
      .filter(({ whose }) => whose !== null),
  );

/** The group of the age that a question means and an earlier message told, such as "70 to 79", or null. */
export function toldAge(question, messages) {
  const { text } = fold(question),
    whose = Object.keys(WHOSE_AGE).find((one) => WHOSE_AGE[one].test(text));
  if (!whose) return null;
  const told = messages.flatMap(agesIn),
    sure = told.filter((one) => one.whose === whose);
  const ids = new Set((sure.length ? sure : told.filter((one) => !one.whose)).map(({ id }) => id));
  return ids.size === 1 ? [...ids][0] : null;
}
