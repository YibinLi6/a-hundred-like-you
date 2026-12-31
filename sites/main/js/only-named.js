// "Nobody was asked about riding horses, only about walking [hip-walk]." While nobody has counted that question, such a
// reference is no figure: it names what people were asked, and the guard leaves it out.

import { sentencesOf } from "../agents/caption.js";
import { fold } from "../agents/quotes.js";
import { referencesIn } from "../guard/references.js";

/** Brackets right behind a word, at the end of a clause or before an "and". */
const BEHIND_A_WORD =
  /(?<=\p{L}["”»']?) ?\[[^[\]]+\](?=\s*(?:[.,;!?。，；！？]|$|(?:and|or|y|o|et|ou|und|oder|e|i|lub|și|sau|ve|veya|和|或)(?!\p{L})))/gu;
// What stands before them tells what was asked, in ten languages, and not how it went: "Of those asked, most could walk
// [hip-walk]." "It was [hip-walk]."
const ON_ASKING =
  /\b(?:ask(?:ed|s)?|question\w*|pregunt\w*|demand\w*|interrog\w*|frag\w*|[bg]efragt|chiest\w*|domand\w*|pergunt\w*|\w*pyta\w*|intreb\w*|sor[ud]\w*)\b|[问問]/;
const HOW_IT_WENT =
  /\b(?:can|could|able|most|pued\w*|pud\w*|pod\w*|peu(?:t|vent)|pouv\w*|konn(?:en|t|te|ten)|kann|poss\w*|riusc\w*|consegu\w*|mog\w*|pot|put\w*)\b|\w[ae]bil|[能会會]|\d|\b(?:is|was|es|fue|est|etait|ist|war|e|era|foi|jest|bylo|este|fost)$/;
/**
 * The same without "can" or a number: "Walking gets much better [hip-walk]." "Nearly everyone asked about walking says yes
 * [hip-walk]." But "about walking as well" only names it.
 */
const JUDGED = new RegExp(
  `\\b(?:${[
    "better|worse|(?<!\\bas )well|good|great|excellent|happy|happier|pleased|satisfied|fine|bad|badly|poorly|easily|results?|mostly|usually|often|generally|typically|improv\\w*|recover\\w*|success\\w*",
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

/** A reply without the references that only name a question which nobody has counted yet. */
export function withoutNames(visit, said) {
  const isUncounted = ({ question }) => visit.questions.has(question) && !visit.shown(question);
  return sentencesOf(said)
    .map((sentence) =>
      sentence.replace(BEHIND_A_WORD, (one, at) => {
        const { text: before } = fold(sentence.slice(0, at).replace(QUOTED, " it "));
        return referencesIn(one).every(isUncounted) &&
          ON_ASKING.test(before) &&
          ![HOW_IT_WENT, JUDGED].some((says) => says.test(before))
          ? ""
          : one;
      }),
    )
    .join(" ");
}
