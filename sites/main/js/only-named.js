// "Nobody was asked about riding horses, only about walking [hip-walk]." Such a reference is no figure: it names what people
// were asked. Nobody has to count for it, and nobody reads "only about walking 64".

import { joined, sentencesOf } from "../agents/caption.js";
import { fold } from "../agents/quotes.js";
import { referencesIn } from "../guard/references.js";

/** Brackets right behind a word, at the end of a clause or before an "and". */
const BEHIND_A_WORD =
  /(?<=\p{L}["”»']?) ?\[[^[\]]+\](?=\s*(?:[.,;!?。，；！？]|$|(?:and|or|y|o|et|ou|und|oder|e|i|lub|și|sau|ve|veya|和|或)(?!\p{L})))/gu;
// A reply that names one so says that nobody was asked about their own wish, or that this question is the closest. In ten languages.
const CLOSEST = "closest|nearest|cercan\\w*|proche|nachste\\w*|vicin\\w*|proxim\\w*|najbliz\\w*|apropiat\\w*|yakin",
  ASKING = `\\b(?:ask(?:ed|s)?|question\\w*|pregunt\\w*|demand\\w*|interrog\\w*|frag\\w*|[bg]efragt|chiest\\w*|domand\\w*|pergunt\\w*|\\w*pyta\\w*|intreb\\w*|sor[ud]\\w*|${CLOSEST})\\b|[问問]`,
  ON_ASKING = new RegExp(ASKING),
  NOBODY = new RegExp(
    `\\b(?:nobody|no one|not|never|\\w+nt|none|nadie|no|personne|jamais|pas|niemand\\w*|nicht|kein\\w*|nie|nessuno|non|ninguem|nao|nunca|nikt|nikogo|nikomu|nimeni|nimanui|nu|kimse\\w*|sorulma\\w*|${CLOSEST})\\b|[没沒无無]|最接近`,
  );
/**
 * What stands right before them, behind the last comma, is what people were asked: "only about walking", "the closest
 * question is about walking". And nothing about those people: "Those asked walk for miles [hip-walk]." "People were asked
 * about walking, and they walk for miles [hip-walk]."
 */
const NAMED_AS_ASKED = new RegExp(
  `\\b(?:only|just|solo|solamente|unicamente|seulement|uniquement|nur|lediglich|soltanto|apenas|somente|so (?:sobre|por|de|a|se|como)|tylko|jedynie|doar|numai|sadece|yalnizca)\\b|[只僅仅]|最接近的?(?:问题|問題)?是[^人们們]{1,14}$|(?:${ASKING})(?: [\\p{L}\\p{N}]+){0,4} (?:about|on|how|if|whether|what|it|sobre|por|si|como|cuant\\w+|sur|comment|combien|nach|uber|ob|wie|zum|zur|su\\w*|riguard\\w+|se|come|quant\\w+|o|czy|jak|dotycz\\w+|despre|daca|cum|cat|ilgili|hakkinda)\\b`,
  "u",
);
const OF_THOSE = /\b(?:who|whom|those)\b|(?<!\b(?:was|were|been|also|is|are|not|then|only) )\basked\b/;
const HOW_IT_WENT =
  /\b(?:can|could|able|most|pued\w*|pud\w*|pod\w*|peu(?:t|vent)|pouv\w*|konn(?:en|t|te|ten)|kann|poss\w*|riusc\w*|consegu\w*|mog\w*|pot|put\w*)\b|\w[ae]bil|[能会會]|\d|\b(?:is|was|es|fue|est|etait|ist|war|e|era|foi|jest|bylo|este|fost)$/;
/**
 * The same without "can" or a number: "Walking gets much better [hip-walk]." "Nearly everyone asked about walking says yes
 * [hip-walk]." But "about walking as well" only names it.
 */
const JUDGED = new RegExp(
  `\\b(?:${[
    "better|worse|(?<!\\bas )well|smooth\\w*|positive\\w*|good|great|excellent|happy|happier|pleased|satisfied|fine|bad|badly|poorly|easily|results?|mostly|usually|often|generally|typically|improv\\w*|recover\\w*|success\\w*",
    "everyone|everybody|all|none|hardly|nearly|almost|few|fewer|many|half|third|quarter|says?|yes|trouble|problems?|safe\\w*|returns?|returned|(?:comes?|came) back",
    "mejor\\w*|peor\\w*|bien|buen\\w*|excelent\\w*|content\\w*|satisf\\w*|resultad\\w*|mayoria|normalmente|exito\\w*|recuper\\w*|casi|todos|todas|pocos|pocas|muchos|muchas|mitad", // Spanish, Portuguese and more
    "mieux|pires?|bonne?s?|resultats?|plupart|souvent|reuss\\w*|amelior\\w*|presque|tous|toutes|beaucoup|moitie",
    "besser\\w*|schlecht\\w*|gut\\w*|ausgezeichnet\\w*|zufrieden\\w*|glucklich\\w*|ergebnis\\w*|meist\\w*|oft|gewohnlich|erfolg\\w*|erhol\\w*|fast|alle[nr]?|wenige|viele|halfte",
    "meglio|peggio\\w*|miglior\\w*|bene|buon\\w*|ottim\\w*|eccellent\\w*|soddisf\\w*|risultat\\w*|maggior\\w*|spesso|success[oi]|quasi|tutt[ie]|poch[ie]|molt[ie]|meta",
    "melhor\\w*|pior\\w*|bem|bom|boa|bons|boas|maioria|geralmente|sucesso|quase|poucos|poucas|muitos|muitas|metade",
    "lepie\\w*|lepsz\\w*|gorz\\w*|gorsz\\w*|dobr\\w*|swietn\\w*|zadowol\\w*|wynik\\w*|wiekszosc\\w*|zwykle|czesto|sukces\\w*|prawie|wszysc\\w*|nielicz\\w*|wiel[ue]|polow\\w*",
    "bine|bun[aei]?|multumit\\w*|rezultat\\w*|majoritate\\w*|adesea|obicei|succes\\w*|aproape|toti|toate|putini|multi|jumatate",
    "iyi\\w*|kotu\\w*|mukemmel\\w*|mutlu\\w*|memnun\\w*|sonuc\\w*|cogu\\w*|genellikle|basari\\w*|neredeyse|herkes\\w*|hepsi|yarisi",
  ].join(
    "|",
  )})\\b|[好差]|[满滿]意|[结結]果|大?多[数數]|通常|往往|改善|恢[复復]|[顺順]利|成功|几乎|幾乎|全都|全部|一半|少[数數]|不少|很多|[没沒][问問][题題]`,
);

const QUOTED = /["“„«][^"“”„«»]*["”“»]/gu; // the name of the question

const read = (text) => fold(text.replace(QUOTED, " it ").replace(/\[[^[\]]*\]/g, "")).text;
/** What stands behind the last comma, unless a list goes on there: "about walking [hip-walk], standing [hip-stand]". */
const lastPart = (text) =>
  text
    .replace(/ ?\[[^[\]]*\],(?![^[\]]*\b(?:they|you|we|people|patients)\b)/gu, "")
    .split(/[,;:，；：、]/u)
    .at(-1);

/** A reply without the references that only name a question. Those that somebody has counted can be a figure, and stay unless `alsoCounted`. */
export function withoutNames(visit, said, { alsoCounted = false } = {}) {
  if (said.search(BEHIND_A_WORD) < 0) return said;
  const isOnlyAName = ({ question }) => visit.questions.has(question) && (alsoCounted || !visit.shown(question));
  const sentences = sentencesOf(said);
  if (!sentences.map(read).some((words) => ON_ASKING.test(words) && NOBODY.test(words))) return said;
  // How it went for them can also come after it: "only about walking [hip-walk]. That went very well."
  const goesOn = (i) =>
    read(
      sentences
        .slice(i + 1)
        .filter((sentence) => !/[?？]["”»]?\s*$/u.test(sentence))
        .join(" "),
    );
  const isAName = (sentence, i, one, at) => {
    const before = read(sentence.slice(0, at)),
      part = read(lastPart(sentence.slice(0, at).replace(QUOTED, " it ")));
    return (
      referencesIn(one).every(isOnlyAName) &&
      ON_ASKING.test(before) &&
      NAMED_AS_ASKED.test(part) &&
      ![HOW_IT_WENT, JUDGED, OF_THOSE].some((says) => says.test(before)) &&
      ![read(sentence.slice(at + one.length)), goesOn(i)].some((words) => JUDGED.test(words))
    );
  };
  const without = sentences.map((sentence, i) =>
    sentence.replace(BEHIND_A_WORD, (one, at) => (isAName(sentence, i, one, at) ? "" : one)),
  );
  return without.some((sentence, i) => sentence !== sentences[i]) ? joined(without) : said;
}
