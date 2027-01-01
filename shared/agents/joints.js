// Which of the two joints a text is about. "It's my hip, not my knee" corrects the page, and "My sister had a
// new hip" is a story. phrases.js says how the phrases are written. joint-words.js has the words of more languages.

import { MORE_JOINTS } from "./joint-words.js";
import { HAN, patternOf, plain } from "./phrases.js";
import { fold } from "./quotes.js";

// The words for the two joints: in folded text, and as written for scripts that lose their
// vowel signs when folded. Many write what stands in their letter from the hospital: "my right TKR", "BTKR", "THA",
// "PTG" in French. But "tha" is also how some write "the".
const JOINTS = {
  knee: {
    folded:
      /\bknees?\b|\bkneecaps?\b|\b(?:[lrb]?tk[ra]s?|[lrb]?(?:pk|uk)rs?|[lrb]?ukas?|ptg|ptr|atj)\b|\brodillas?\b|\bgenoux?\b|\bknie[ns]?\b|\bknie(?:gelenk|prothes|operation|schmerz|ersatz|op\b|tep\b)|\bginocchi[oa]?\b|\bjoelhos?\b|\bkolan\w*|\bgenunchi\w*|\bdiz(?:im\w*|ler\w*|i|e|de|den)?\b/,
    written: /колен|колін|膝|무릎|घुटन[ाेो]|ਗੋਡ[ਾੇਿ]|হাঁটু|ઘૂંટણ|ઢીંચણ|முழங்கால|گھٹن[اےو]|ركب[ةتن]|زانو|γόνατ|γονάτ/u,
  },
  hip: {
    folded:
      /\bhips?\b(?! hop)|\b(?:[lrb]?thrs?|[lrb]thas?|pth|atq)\b|(?<=\b(?:an?|my|her|his|left|right|total|bilateral|post) )\btha\b|\btha(?= (?:surgery|recovery)\b)|\bcaderas?\b|\bhanches?\b|\bhuft\w*|\b(?:l|un|all|dell|nell|sull)?ancas?\b|\bquadril\b|\bbiodr\w*|\bsold(?:ul|ului|uri)\b|\bheup(?:en)?\b|\bkalca\w*/,
    written:
      /(?<!\p{Lu} )\bTHA\b(?! \p{Lu})|бедр|тазобедр|стегн|[髋髖胯]|股関節|고관절|कूल्ह|ਚੂਲ[ਾੇ]|নিতম্ব|થાપ[ાો]|இடுப்பு|کولہ|ورك|لگن|[șş]old|ισχί/iu,
  },
};
const NAME =
  "(?:knees?|hips?|rodilla|cadera|genou|hanche|knie|hufte|ginocchio|(?:l|all)?anca|joelho|quadril|kolan\\w*|biodr\\w*|genunchi\\w*|sold\\w*)";
const SIGN = "(?:[髋髖膝][关關][节節]|股関節|[髋髖膝胯][部盖蓋]?)";

/** "Not my knee" is not about the knee. */
const NOT = new RegExp(
  `\\b(?:not|pas|nicht)(?: (?:my|the|a|her|his|left|right|new|le|la|ma|mon|du|de|das|die|mein|meine|um|ums)){0,3} ${NAME}\\b|\\b(?:diz|kalca)\\w* degil\\b|不是[我他她的左右那边邊]*${SIGN}`,
  "g",
);
/** In other languages "no" is "not", too. So it counts only next to the other joint: "No es la rodilla, es la cadera." */
const NOR = new RegExp(
  `\\b(?:no|non|nao|nie|nu)(?: (?:es|e|este|la|mi|de|il|al|mia|mio|o|a|do|da|meu|minha)){0,3} ${NAME}\\b`,
  "g",
);
const JUST_NO = /^\s*(?:no|non|não|nao|nie|nu)\s*[,.;:!]/i;
/** The one that is still to come, where somebody tells of both: "She had a new hip in May and needs a new knee." */
const TO_COME =
  /(?<!\b(?:after|since|dont|doesnt|didnt|wont|not|never|longer) )\b(?:needs?|needing|wants?|gets?|getting|having|waiting for|down for|due for|considering|thinking (?:of|about)|offered) (?:(?:an?|the|my|her|his|their|left|right|other|second|total|full|partial|to have|to get) )*(?:new (?:left |right )?(knee|hip)\b|(knee|hip) (?:replac|operat|surg|done|doing|op\b))|\b(knee|hip) (?:is|comes) next\b/g;
/** The one to be operated on, where nothing says which is first. */
const OPERATED =
  /(?:new|replace\w*|replacement of the|operat\w* on (?:my|the|her|his)) (?:left |right )?(knee|hip)|(knee|hip) (?:replac|operat|surg)/;

// What stands around a joint when somebody only says which one it is, a line for every language. The words come
// after all the phrases, so that "i" doesn't break up "i need".
const PHRASES = `
  i need | she/he needs | im/hes/shes getting/having | that needs doing/replacing
  lo siento | por favor | me refiero/refería a | en realidad | quise/quería decir
  je voulais/veux dire | je parle de/du | en fait
  ich meine/meinte | es geht um/ums
  volevo dire | per favore | mi dispiace
  queria/quero dizer
  chodzi o | miałam/miałem na myśli
  voiam/vreau să spun | vorba de/despre | mă scuzați | vă rog
  demek istedim/istemiştim | özür dilerim | kusura bakmayın`;
const WORDS = `
  it/its/is/this/my/the/a/an/our/mum/mums/mom/moms/dad/dads/her/his/left/right/both/other/one/old/bad/new/total/please/thanks/no/not/but/wait/oh/sorry/actually/i/mean/meant/about/for/wrong/joint/replacement/operation/op/surgery
  es/son/mi/su/el/la/las/una/de/no/sino/pero/perdón/perdone/digo/izquierda/derecha/nueva/prótesis/operación/gracias
  c'est/est/ma/mon/sa/son/le/la/l/autre/du/au/non/pas/mais/pardon/désolé/désolée/gauche/droite/droit/nouvelle/nouveau/prothèse/opération/merci
  es/ist/sind/mein/meine/meiner/meinem/ihr/ihre/die/das/der/dem/den/um/eine/ein/neue/neues/linke/linkes/rechte/rechtes/nein/nicht/sondern/doch/entschuldigung/bitte/danke
  è/il/la/l/al/alla/mia/mio/sua/suo/del/della/no/non/ma/scusi/scusa/intendevo/sinistra/sinistro/destra/destro/nuova/nuovo/protesi/operazione/grazie
  é/o/a/os/as/ao/do/da/um/uma/minha/meu/não/mas/afinal/desculpe/esquerda/esquerdo/direita/direito/nova/novo/prótese/operação/obrigada/obrigado
  to/jest/moje/mój/jej/jego/nie/tylko/ale/przepraszam/lewe/prawe/nowe/proszę/dziękuję
  e/este/meu/mea/un/o/nu/ci/dar/scuze/stâng/stânga/drept/dreapta/nou/noua/proteză/operația/mulțumesc
  benim/onun/hayır/değil/yani/ama/sol/sağ/yeni/protezi/ameliyatı/pardon/lütfen`;
const AROUND = new RegExp(`(?<= |^)(?:${patternOf(PHRASES)}|${patternOf(WORDS)})(?= |$)`, "gu");
const AROUND_IN_SIGNS = new RegExp(
  `${SIGN}|${patternOf("对不起/對不起/不好意思/抱歉/说错/說錯/搞错/搞錯/弄错/弄錯/写错/寫錯/应该/應該/其实/其實/而是/不是/妈妈/媽媽/爸爸/手术/手術/人工/置换/置換/换/換/做/术/術/左/右/边/邊/全/双/雙/我/他/她/的/是/要/那/了/不/私")}|\\p{Script=Hiragana}|[\\p{P}\\s]`,
  "gu",
);

const names = (joint, folded, written) =>
  [JOINTS[joint], MORE_JOINTS[joint]].some((words) => words.folded.test(folded) || words.written.test(written));
/** The joints in a text: its words, folded and as written, without what one of the patterns finds. */
function jointsIn(text, ...patterns) {
  const [folded, written] = [fold(text).text, text].map((said) =>
    patterns.reduce((left, pattern) => left.replace(pattern, " "), said),
  );
  return { folded, joints: Object.keys(JOINTS).filter((joint) => names(joint, folded, written)) };
}

/** The joint a text is about, in any language we know the word in, or null. */
export function jointIn(text) {
  const written = String(text).normalize("NFC"),
    { folded, joints } = jointsIn(written, NOT);
  if (joints.length < 2) return joints[0] ?? null;
  const { joints: left } = jointsIn(written.replace(JUST_NO, " "), NOT, NOR);
  if (left.length === 1) return left[0];
  const toCome = new Set(Array.from(folded.matchAll(TO_COME), ([, ...joints]) => joints.find(Boolean)));
  if (toCome.size === 1) return [...toCome][0];
  const [, one, other] = OPERATED.exec(folded) ?? [];
  return one ?? other ?? null;
}

/** Whether a text with a joint in it says nothing else: "Sorry, I meant my left hip." */
export function namesOnlyAJoint(text) {
  if (HAN.test(text)) return !text.replace(AROUND_IN_SIGNS, "");
  const words = plain(text),
    left = words.replace(AROUND, " ").split(" ").filter(Boolean);
  // In a language without a line up there three words have to do: "Nee, mijn heup."
  return (
    left.every((word) => names("knee", word, word) || names("hip", word, word) || word === "tha") ||
    (left.length <= 3 && left.length === words.split(" ").length)
  );
}
