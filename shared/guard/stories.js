// Finds what a model tells of a patient: "One patient said she could dance again." This page
// has counts and cards and no patients' stories, so every such sentence is made up. A
// question is none.

const WHO_SAID = [
  // English
  [String.raw`(?:one|another|an?|some|several|a few)\s+(?:(?:other|older|elderly|former|similar|recent|nhs|\d+[-\s]year[-\s]old)\s+)*(?:patients?|persons?|people|wom[ae]n|m[ae]n|lad(?:y|ies)|gentlem[ae]n)|another(?=\s+(?:said|says|told|reported|felt|found))`,
    "said|says|told|tells|reported|reports|described|recalled|mentioned|wrote|shared"],
  // Spanish
  [String.raw`(?:una?|otr[oa]|algun[oa]s?|vari[oa]s)\s+(?:pacientes?|personas?|mujer(?:es)?|hombres?|señor(?:a|as|es)?)`, String.raw`dijo|dijeron|dice|dicen|contó|contaron|cuenta|cuentan|explicó|explicaron|comentó|comentaron|relató|relataron`],
  // French
  [String.raw`(?:une?|une?\s+autre|certaine?s|plusieurs|quelques)\s+(?:patiente?s?|personnes?|femmes?|hommes?|dames?)`, String.raw`(?:a|ont)\s+(?:dit|raconté|expliqué|rapporté)|dit|disent|racontent?|expliquent?|rapportent?`],
  // German
  [String.raw`(?:eine?|ein\s+anderer|eine\s+andere|einige|manche|mehrere)\s+(?:patient(?:in|en|innen)?|personen?|frau(?:en)?|mann|männer)`, "sagten?|sagt|sagen|berichteten?|berichtet|berichten|erzählten?|erzählt|erzählen"],
  // Italian
  [String.raw`(?:una?|un['’]altra|un\s+altro|alcun[ei]|divers[ei])\s+(?:pazient[ei]|person[ae]|donn[ae]|uomo|uomini|signor[ae])`, String.raw`(?:ha|hanno)\s+(?:detto|raccontato|spiegato|riferito)|dice|dicono|raccontano?`],
  // Portuguese
  [String.raw`(?:uma?|outr[oa]|alguns|algumas|vári[oa]s)\s+(?:pacientes?|pessoas?|mulher(?:es)?|homem|homens|senhoras?)`, "disse|disseram|diz|dizem|contou|contaram|relatou|relataram|explicou"],
  // Polish
  [String.raw`(?:jeden|jedna|inny|inna|pewien|pewna|kilka|niektórzy|niektóre)\s+(?:pacjent\p{L}*|osob\p{L}*|osób|kobiet\p{L}*|mężczyzn\p{L}*|pan|pani)`, String.raw`powiedzia\p{L}*|opowiada\p{L}*|opowiedzia\p{L}*|mówi\p{L}*`],
].map(([who, said]) => new RegExp(String.raw`(?<![\p{L}\p{N}])(?<who>${who})(?![\p{L}\p{N}])[^.!?…\n]{0,80}?(?<![\p{L}\p{N}])(?:${said})(?![\p{L}\p{N}])[^.!?…\n]*(?:[.!…]|\n|$)`, "giu"));

/** Finds them whoever wrote them. Returns [{ start, end, kind: "story", key }]. */
export function findStories(text) {
  return WHO_SAID.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => ({
    start: match.index, end: match.index + match[0].length, kind: "story", key: `story:${match.groups.who.toLowerCase().replace(/\s+/g, " ")}`,
  })));
}
