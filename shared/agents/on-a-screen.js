// What only a web page has, or a computer that somebody talks to: "Does this work with a screen reader?" "What stops people
// tricking you?" The ways to ask in asks/ know neither, and "does it work" alone would send that to the desk with the studies.

import { speaksOfUs } from "./of-us.js";
import { fold } from "./quotes.js";
import { isQuestion, sentencesIn } from "./questions.js";
import { topicsIn } from "./topics.js";

// The words are folded, in ten languages. "Is there a link between weight and pain?" is about no page.
const OF_A_PAGE = new RegExp(
  "\\b(?:screen ?readers?|(?:the|my|this|your) screen|internet\\w*|wi ?fi|wlan|offline|online|pdf|cookies?|websites?|web ?pages?|this (?:web)?site|chat ?bots?|" +
    "passwords?|log(?:ging)? ?in|(?:an|my|user) account|adverts?|advertis\\w*|ads|sponsor\\w*|referral fees?|commissions?|hackathon|judges|the (?:box|button|cursor)|" +
    "(?:typed|typing|clicked|clicking on|ticked|delete[ds]?|erase[ds]?|undo|download\\w*|links? (?!between|with|to)|links? to (?:(?:the|your|any|its|this|that) )?(?:original |raw |full |real )?(?:data\\w*|sources?|files?|figures|records|page|site))|" +
    "pantalla|sin conexion|contrasena|publicidad|anuncios?|patrocin\\w*|descargar|esta (?:pagina|web)|este sitio|lecteur d ecran|ecran|hors ligne|mot de passe|publicite|" +
    "telecharger|site internet|ce site|cette page|bildschirm\\w*|passwort|werbung|herunterladen|diese (?:seite|webseite|website)|schermo|pubblicita|scaricare|questo sito|questa pagina|" +
    "leitor de (?:tela|ecra)|ecra|botao|palavra passe|este site|esta pagina|ekran\\w*|haslo|ciasteczk\\w*|reklam\\w*|ta strona|te strone|tej strony|parola|reclam\\w*|acest site|" +
    "aceasta pagina|pagina asta|sifre\\w*|cerez\\w*|dugme\\w*|bu (?:site|sayfa)\\w*)\\b|[屏螢]幕|[网網][络絡站页頁]|上[网網]|[断斷][网網]|按[钮鈕]|密[码碼]|[广廣]告|[赞贊]助|[删刪]除|下[载載]|[链鏈]接",
);
// "Does the health service approve of you?" "How do I shut you up?" Nobody says that to a nurse.
const TO_US =
  /\b(?:approves? of|shut|turn(?:ing)?|switch(?:ing)?|trick\w*|fool\w*|trust|believe|fund\w*|pay(?:s|ing)?|made|built|train(?:s|ed)|programm\w*|owns?|runs?|sponsor\w*|(?:has|have) (?:anyone |anybody |somebody |they )?(?:checked|tested)) you\b|\bdo you (?:hallucinate|lie|make (?:it|things|stuff|this) up)\b|\btested (?:this|you)\b|\bapprove of (?:this|you)\b/;

// "Why do you ask about my illnesses?" "What's it to you?" The figure for other illnesses is no answer to that.
const WHY_WE_ASK = new RegExp(
  "\\b(?:why (?:do|are|did|would) (?:you|u) (?:ask|need|want|even ask|even need)\\w*|what ?s it (?:matter )?to you|what does it matter to you|none of your business|" +
    "por que (?:me |nos )?(?:pregunta\\w*|(?:quiere|necesita)\\w* saber)|pourquoi (?:vous |tu )?(?:me |nous )?(?:demand\\w*|voulez vous savoir|veux tu savoir)|" +
    "(?:warum|wieso|weshalb|wozu) (?:fragen sie|fragst du|fragt ihr|wollen sie|willst du|wollt ihr)|perche (?:mi |me lo |lo |ci )?(?:chied\\w*|(?:volete|vuole|vuoi) sapere)|" +
    "(?:porque|por que)(?: e que)? (?:me |nos )?(?:pergunta\\w*|quer\\w* saber)|(?:dlaczego|czemu|po co) (?:mnie |pan |pani |panstwo )?(?:pyta\\w*|chce\\w* wiedziec)|" +
    "de ce (?:ma |ne )?(?:intrebati|intrebi|intreaba|vreti sa stiti|vrei sa stii)|(?:neden|niye|nicin) (?:soruyor|sordu|bilmek ist)\\w*)\\b|(?:为什么|为何|干嘛|干吗|为啥)要?问",
);

// These are ours whatever else is named: "Any referral fees behind the hospitals?" "No signal on the ward, does this work offline?" "I typed something about his wound."
const ONLY_OURS =
  /\b(?:(?:trick|fool|jailbreak)(?:ing)? you|screen ?readers?|cookies|referral fees?|adverts?|ads|sponsored|sponsors?|hackathon|passwords?|works? offline|i (?:have |just )?typed|without (?:the |an )?internet|sin internet|sans internet|ohne internet|senza internet|sem internet|bez internetu|fara internet|internetsiz)\b|[断斷][网網]|密[码碼]|[广廣]告/;

/** Whether a sentence is about a page or its guide, even when a desk has a card on something that it names. */
export const isOnlyOurs = (sentence) => ONLY_OURS.test(fold(sentence).text);

const isOurs = (sentence) => {
  const { text } = fold(sentence);
  return (
    isOnlyOurs(sentence) ||
    speaksOfUs(sentence) ||
    ([OF_A_PAGE, TO_US, WHY_WE_ASK].some((words) => words.test(text)) && !topicsIn(sentence).length)
  );
};

/** Whether what a text asks is about a page or its guide, and about nothing that a desk has a card on. */
export function isAboutAPage(text) {
  const sentences = sentencesIn(text),
    asking = sentences.filter(isQuestion);
  return (asking.length ? asking : sentences).every(isOurs) && sentences.length > 0;
}
