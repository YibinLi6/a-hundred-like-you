// A worry is no wish. "I'm scared I will never walk again" and "I lie awake thinking I won't wake up from the anaesthetic"
// name walking and the night, and nobody wants to read that on a list of goals. In ten languages, without the marks above
// their letters.

import { sentencesOf } from "./caption.js";
import { clauses, fold } from "./quotes.js";

const words = (...lines) => new RegExp(`\\b(?:${lines.join("|")})\\b`);
const signs = (pattern, more) => new RegExp(`${pattern.source}|${more}`);

const FEAR = signs(
  words(
    "scared|afraid|frightened|terrified|petrified|worr(?:y|ied|ying|ies)|dread\\w*|fear(?:s|ful|ing)?|anxious|nervous|panick?\\w*|cry|crying|cant stop thinking|nightmares?",
    "miedo|asust\\w+|temo|temor|preocup\\w+|angusti\\w+|aterr\\w+|llor(?:o|ar|ando)|pesadillas?",
    "peur|crains?|inquiet\\w*|angoiss\\w*|terrifi\\w*|redoute|effray\\w*|pleure\\w*|cauchemars?",
    "angst\\w*|(?:be)?furcht\\w*|sorgen?|graut|weine\\w*|albtraume?",
    "paura|preoccup\\w*|terrori\\w*|spavent\\w*|ansia|piang\\w*|incub[io]",
    "medo|receio|apavorad\\w*|assustad\\w*|aterroriz\\w*|chor(?:o|ar|ando)|pesadelos?",
    "boje|boimy|obawia\\w*|strach\\w*|lekam|martwi\\w*|przeraz\\w*|placz\\w*|koszmar\\w*",
    "frica|teama|ma tem|grij\\w*|ingrijor\\w*|speriat\\w*|ingrozit\\w*|plang\\w*|cosmar\\w*",
    "kork\\w*|endise\\w*|kaygi\\w*|urkuyor\\w*|agliyor\\w*|kabus\\w*",
  ),
  "[怕哭]|担心|擔心|担忧|恐惧|恐懼|焦虑|焦慮|噩梦",
);
const AWAKE = signs(
  words(
    "(?:lie|lying|lay|laying|keep|keeping|kept|m|am|stay|staying) (?:me |lying )?awake|(?:cant|cannot|dont|not|barely|hardly) (?:\\w+ )?sleep\\w*|sleepless|up all night",
    "no (?:puedo |consigo )?d(?:ue|o)rm\\w+|(?:en vela|despiert[oa]|desvel\\w+)",
    "(?:ne|n en) (?:\\w+ )?dors (?:\\w+ )?(?:pas|plus)|(?:pas|plus) dormir|insomni\\w*",
    "wach|(?:nicht|kaum|nicht mehr) (?:ein|durch)?schlafen|schlaf\\w* (?:\\w+ )?nicht",
    "non (?:riesco a )?dorm\\w+|svegli[oa]",
    "nao (?:consigo )?d[ou]rm\\w+|acordad[oa]",
    "nie (?:moge )?sp(?:ie|ac)|(?:spac|zasnac) nie",
    "nu (?:pot (?:sa )?)?dorm|treaz[a]?",
    "uyuyam\\w+|uyuyama\\w+|uyku\\w*",
  ),
  "睡不着|睡不著|失眠|睡不好",
);
const THINKING = signs(
  words(
    "think\\w*|wonder\\w*|pensando|pensar|pense|penser|pensant|denke\\w*|gedanken|grubl\\w*|penso|mysl\\w*|gand\\w*|dusun\\w*",
  ),
  "想着|一想到|老想|总想",
);
// What the worry is about: the operation, dying, or that it will never be good again.
const THE_WORST = signs(
  words(
    "op|operat\\w*|operac\\w*|operaz\\w*|surger\\w*|an(?:a?e)?sthe\\w*|going under|(?:die|dying|death)(?= |$)|(?:not|wont|never) wake|never",
    "quirofano|cirugia|anestesi\\w*|morir\\w*|muerte|nunca|jamas|no volver\\w*",
    "anesthesi\\w*|mourir|mort|jamais|plus jamais|me reveiller",
    "eingriff|narkose|sterb\\w*|tod|nie|niemals|aufwach\\w*|aufzuwachen",
    "interven\\w*|chirurg\\w*|morire|morte|mai piu|sveglier\\w*",
    "cirurgia|morrer|morte|nunca mais|acordar",
    "zabieg\\w*|narkoz\\w*|umr\\w*|smierc\\w*|nigdy|obudz\\w*",
    "anestezi\\w*|interventi\\w*|operati\\w*|mor|moartea?|niciodata|trezesc",
    "ameliyat\\w*|olmek\\w*|olum\\w*|bir daha|asla|uyanam\\w*",
  ),
  "手[术術]|麻醉|开刀|開刀|死|醒不|再也",
);
// Who says one of these in the same breath wants something all the same: "I want to walk again, but I'm scared."
const WISH = signs(
  words(
    "want\\w*|wanna|wish\\w*|hop(?:e|es|ing)|love|miss|dream|(?:would|d|id) like",
    "quiero|quisiera|gustaria|encantaria|espero|sueno con|extrano",
    "veux|voudrais|aimerais|espere|reve de|me manque",
    "ich will|will ich|will wieder|mochte|hoffe|wunsche|vermisse",
    "voglio|vorrei|piacerebbe|spero|sogno di|mi manca",
    "quero|queria|gosta(?:va|ria)|sonho em|saudades",
    "chce|chcia\\w+|marze|brakuje mi",
    "vreau|as vrea|doresc|sper|mi e dor",
    "isti?yor\\w*|isterim|ozled\\w*|ozluyor\\w*|umuyor\\w*",
  ),
  "想(?!到|着|起)|希望|盼",
);
const PAIN = signs(
  words(
    "pain\\w*|hurt\\w*|ach\\w*|dolor\\w*|duel\\w*|douleur\\w*|mal|schmerz\\w*|weh|male|dor|doi|bol\\w*|dure\\w*|doare|agri\\w*",
  ),
  "[疼痛]",
);
// "After the operation" only says when.
const WHEN =
  /\b(?:after|since|before|until|despues|tras|antes|apres|depuis|avant|nach|seit|vor|dopo|prima|depois|apos|po|przed|dupa|inainte) (?:\w+ ){0,2}(?:op|operat\w*|operac\w*|operaz\w*|surgery|cirugia|cirurgia|interven\w*|zabieg\w*|eingriff)\b|\bameliyat(?:tan|dan) (?:sonra|once)\b|(?:手[术術]|开刀)(?:以|之)?[后後前]/g;
const has = (pattern, text) => pattern.test(text);
// "Dell'operazione" is two words here, and "won't" one.
const read = (text) => fold(text.replace(/(?<=\p{L})['’](?!t\b)/gu, " ")).text.replace(WHEN, " ");

/** Which clauses of a sentence are only a worry, each with its folded text. */
function worriesIn(all) {
  const whole = all.map((one) => one.said).join(" ");
  const isOnIt = (has(FEAR, whole) || (has(AWAKE, whole) && has(THINKING, whole))) && has(THE_WORST, whole);
  if (!isOnIt) return [];
  return all.filter(({ said }, i) => {
    if (has(WISH, said)) return false;
    const near = all.slice(Math.max(0, i - 1), i + 2).filter((one) => !has(WISH, one.said));
    const isFeared = near.some((one) => has(FEAR, one.said)) || (has(AWAKE, whole) && has(THINKING, whole));
    return isFeared && (has(THE_WORST, said) || has(FEAR, said) || (has(AWAKE, said) && !has(PAIN, whole)));
  });
}

/** A text without its worries: "I'm scared I will never walk again, I just want to get to the shop" keeps the shop. */
export function withoutWorries(text) {
  if (![FEAR, AWAKE].some((one) => has(one, read(text)))) return text;
  return sentencesOf(text)
    .map((sentence) => {
      const whole = sentence.replace(/\b(nunca|jamais|n[aã]o) (?=mais\b)/giu, "$1_"), // "mais" alone is a French "but"
        worries = worriesIn(clauses(whole).map((one) => ({ ...one, said: read(one.text) })));
      return worries.reduceRight(
        (rest, { start, end }) => rest.slice(0, start) + " ".repeat(end - start) + rest.slice(end),
        sentence,
      );
    })
    .join(" ");
}

/** Whether some words of a text stand in a worry, and in nothing else. */
export function isInAWorry(quote, text) {
  const rest = withoutWorries(text);
  if (!quote || rest === text || rest.includes(quote)) return false;
  return !clauses(quote).some((one) => rest.includes(one.text));
}

/** Whether a text tells a worry about the operation, or about what comes of it. */
export const tellsAWorry = (text) => withoutWorries(text) !== text;
