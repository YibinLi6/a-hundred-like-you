// A typed yes to what the guide has just offered: to have studies looked up, or to ask Sow Clock for its list.

import { fold } from "../agents/quotes.js";

// The words for it, in the languages of the guide, as fold() writes them. It has to be the whole message: "Yes, but what
// is that?" is none, and a thank you alone is none either.
const YES = `yes yeah yep ok okay sure please do_it go_ahead look_it_up ask_it ask_them ask_citeguard ask_sow_clock
  si claro vale adelante por_favor hazlo hagalo preguntale preguntele oui daccord bien_sur volontiers sil_vous_plait allez_y vas_y
  ja gerne gern klar bitte in_ordnung mach_das machen_sie_das certo va_bene volentieri per_favore prego fallo sim pode_ser esta_bem
  pode_perguntar tak dobrze prosze jasne da bine sigur va_rog evet olur tamam lutfen sor sorun`;
const THANKS =
  "thanks thank_you gracias merci danke vielen_dank grazie obrigado obrigada dziekuje multumesc tesekkurler tesekkur_ederim";
const anyOf = (words) => words.trim().split(/\s+/).join("|").replaceAll("_", " ");
const IS_YES = new RegExp(`^(?=.*\\b(?:${anyOf(YES)})\\b)(?:(?:${anyOf(YES)}|${anyOf(THANKS)})(?: |$))+$`);
const IS_CHINESE_YES = /^(?:好|好的|是|是的|可以|行|要|对|当然|麻烦您?了?|请?您?去?(?:问|查)(?:一下)?|吧|谢谢您?)+$/;
export const saysYes = (words) => {
  const { text } = fold(words);
  return IS_YES.test(text) || (IS_CHINESE_YES.test(text.replaceAll(" ", "")) && !/^(?:谢谢您?)+$/.test(text));
};
