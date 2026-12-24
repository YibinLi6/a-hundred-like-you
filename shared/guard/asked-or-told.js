// "Can I drive after 9 days?" asks about a time. "It's been 9 weeks, can I drive?" tells one: there the 9 weeks are how
// it is, and the guide may speak of them. About a time that somebody only asks for, it may state nothing.

import { fold } from "../agents/quotes.js";
import { A_TIME, CLAUSE } from "./advice.js";

// "can i swim after 8 days": many forget the question mark.
const ASK_FIRST = ["can", "could", "may", "might", "is", "are", "will", "would", "shall", "should", "when", "how", "what", "do", "does", "did", "am", "must", "why", "which", "puedo", "debo", "hay que", "seria", "cuant[oa]s?", "podre", "podria", "se puede", "es", "son", "esta", "cuando", "puis je", "je peux", "pourrai je", "je pourrai", "est ce", "cest", "quand", "dois je", "suis je", "serai je", "peut on", "faut il", "combien",
  "kann", "darf", "konnte", "ist", "sind", "geht", "wann", "ob", "(?:bin|werde|muss|soll|sollte) ich", "reich(?:t|en)", "genug(?:t|en)", "wie lange", "posso", "devo", "si puo", "bastan?o?", "quanto", "potro", "potrei", "quando", "poderei", "sao", "da para", "bastam", "sera que", "czy", "moge", "kiedy", "mozna", "wolno", "da sie", "ile", "pot", "se poate", "trebuie sa", "cat", "as putea", "este", "cand"];
// "I'd love to drive after 9 days"
const WISHES = ["i want", "i wanna", "id (?:like|love)", "i would (?:like|love)", "(?:i|im|was|am) (?:hope|hoping|plan|planning|thinking)", "hoping to", "i (?:wish|dream|long|intend)", "(?:im|i am) (?:dreaming|longing|looking forward)", "cant wait to", "my (?:dream|wish|goal|hope|plan|aim)",
  "me (?:encantaria|apetece|apeteceria|haria ilusion|hace ilusion)", "tengo (?:ganas|pensado)", "sueno con", "deseo", "desearia", "ojala", "mi (?:sueno|deseo|plan|idea|meta|ilusion)", "quiero", "quisiera", "querria", "me gustaria", "espero", "pienso", "je veux", "je (?:reve|souhaite|souhaiterais|prevois)", "j ?(?:ai (?:envie|hate|prevu)|adorerais)", "mon (?:reve|souhait|projet|but)", "je voudrais", "j ?aimerais", "j ?espere", "je pense", "je compte",
  "ich (?:will|mochte|wurde|hoffe|plane|wollte)", "mochte ich", "ich (?:traume|wunsche|freue|habe vor|hatte gern)", "wurde ich", "am liebsten", "mein (?:traum|wunsch|ziel|plan)",
  "mi auguro", "sogno", "magari", "desidero", "desidererei", "conto di", "ho (?:voglia|intenzione)", "non vedo l ora", "il mio (?:desiderio|obiettivo|piano)", "vorrei", "voglio", "spero", "penso", "mi piacerebbe", "quero", "queria", "gostaria", "gostava", "adoraria", "adorava", "sonho", "tomara", "oxala", "desejo", "pretendo", "tenho vontade", "quem me dera", "plane[ij]o", "o meu (?:plano|objetivo)",
  "marz[ey]\\w*", "licze", "zamierzam", "mam (?:zamiar|ochote)", "pragne", "chcemy", "moim marzeniem", "chce", "chcial\\w*", "mam nadzieje", "planuje", "vreau", "as (?:vrea|dori)", "sper", "mi ar placea", "(?:imi )?doresc", "visez", "mi as dori", "abia astept", "am de gand", "intentionez", "vrem",
  "keske", "umar[iı]m", "hayalim", "niyetim", "dusunuyorum", "istiyoruz", "isteriz", "isterdim", "\\w+[ae]bilsem", "istiyorum", "isterim", "umuyorum", "planliyorum",
  "\\w+(?:bilir miyim|bilir miyiz)", "m[iu]yim", "m[iu]", "想", "希望", "打算", "盼", "[梦夢]想", "但[愿願]", "要是能", "[计計][划劃]", "[吗嗎呢]", "能不能", "可不可以", "可以"];
const ASKS = new RegExp(`^(?:(?:so|and|but|hi|hello|ok|y|et|und|e|i|si|hola|bonjour|hallo|ciao|ola) )?(?:${ASK_FIRST.join("|")})(?!\\p{Script=Latin})|(?<!\\p{Script=Latin})(?:${WISHES.join("|")})(?!\\p{Script=Latin})`, "u");

// "Is it normal that it still hurts after 9 weeks?"
const STILL = /(?<![a-z])(?:still|todavia|aun|sig(?:o|a|an|ue|uen)|encore|toujours|noch|immer|ancora|ainda|continu[ao]|nadal|wciaz|jeszcze|inca|tot|hala)(?![a-z])|[还還仍]/;
// "I'm 9 weeks in", "my knee is stiff after 9 weeks"
const NOW = ["(?:im|i am|we are|shes|hes|she is|he is)(?: [a-z]+){0,2} 9t9", "been(?! told)(?: [a-z]+){0,3} 9t9", "waited", "9t9 (?:in|out|post ?op|now|already|on)$", "9t9 (?:have|has) (?:passed|gone)", "since", "i (?:had|got|was)", "my [a-z]+ (?:is|are|has|hurts|feels|looks)",
  "llev[oa]\\w*", "estoy", "voy por", "hacen?", "pasa(?:do|dos|das|ron)", "ya (?:son|van)", "me oper\\w+", "me duele", "mi [a-z]+ (?:esta|tiene|duele)",
  "je suis", "(?:cela|ca) fait", "voila", "depuis", "j ?ai (?:ete|eu|attendu|mal)", "passees?", "m(?:on|a) [a-z]+ (?:est|me fait)",
  "ich bin", "bin ich(?: jetzt| nun| schon| erst| in| bei)? 9t9", "seit", "wurde ich operiert", "vergangen", "9t9 her", "habe ich gewartet", "ist mein[a-z]*", "mein[a-z]* [a-z]+ (?:ist|tut|hat)",
  "sono (?:a|al|alla|gia|ormai|passat[ei]|trascors[ei])", "passat[ei]", "da 9t9", "ho (?:aspettato|avuto|fatto|male)", "mi (?:hanno operat[oa]|fa male)", "(?:il mio|la mia) [a-z]+ (?:e|fa|ha)",
  "estou", "passa(?:ram|ram se|ou)", "faz(?:em)?", "ha 9t9", "fui operad[oa]", "ja la vao", "(?:o meu|a minha) [a-z]+ (?:esta|doi|tem)",
  "jestem", "mi(?:nel|nal)[a-z]+", "od 9t9", "(?:moj|moja|moje) [a-z]+ (?:jest|boli)", "(?:kolano|biodro) (?:jest|boli)",
  "sunt", "tre(?:cut|c)", "am (?:facut|fost|avut|implinit)", "(?:doare|umflat|operata?|stau|port|astept) de 9t9", "(?:genunchiul|soldul) (?:meu )?(?:este|e|ma doare)",
  "gecti", "gecmis", "oldum?", "ameliyat oldum"];
const TELLS = new RegExp(`(?<![a-z])(?:${NOW.join("|").replaceAll("9t9", A_TIME)})(?![a-z])|[已]经|已經|[过過]去了|${A_TIME} ?了|我手[术術][后後]|[现現]在`);
const FOR_SO_LONG = /d[iıuü]r$/; // Turkish "9 haftadır", for 9 weeks now

/**
 * Whether a visitor only asks about a time, or wishes it.
 *
 * :param place: { sentence, start, end } the sentence without its last mark, and where in it the time stands
 * :param isQuestion: whether a question mark follows
 */
export function isAskedFor({ sentence, start, end }, isQuestion) {
  const left = sentence.slice(0, start).split(CLAUSE).at(-1), [right] = sentence.slice(end).split(CLAUSE);
  const clause = fold(`${left} ${A_TIME} ${right}`).text.replace(/\s+/g, " ").trim();
  if (STILL.test(clause) || FOR_SO_LONG.test(sentence.slice(start, end)) || (TELLS.test(clause) && !ASKS.test(clause))) return false;
  return isQuestion || ASKS.test(fold(sentence).text);
}
