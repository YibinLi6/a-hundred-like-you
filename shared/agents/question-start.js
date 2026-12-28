// Where a sentence begins to ask, in English: "My mum can't walk far, so I wonder how many can kneel."
// What stands before that is somebody's story, and what stands behind it is what they ask about.

/** Asks for a figure. */
export const HOW_MANY =
  /\bhow (?:many|often|likely)\b|\bwhat (?:share|percentage|proportion|number)\b|\bwhat(?: is| are|[’']?s) (?:the|her|his|my|their) (?:\w+ )?(?:chances?|odds|likelihood|probability)\b|(?:^|[:,]\s)\W*(?:the )?(?:percentage|proportion|fraction|share|chances?|odds|likelihood|probability) (?:of|with|who|that|for)\b/i;
/** Asks without a question mark, too: "I'd like to know if ...", but not "I don't know if he can walk far". */
export const WONDERS =
  /(?<!(?:n[’']?t|not|never) )\b(?:know|hear|wonder\w*|curious|ask\w*|tell (?:me|us)) (?:if|whether)\b/i;
const IN_OTHER_WAYS =
  /\bhow (?:much|far|well|did|do|does|was|were|is|are)\b|\bwhat (?:happens|happened)\b|\bwhether\b|\b(?:know|say|see|sure|heard|idea|out) if\b|\b(?:know|knows|have|has|is|are|did|does|do) (?:of )?any(?:one|body)\b|(?:^|[,;:] |\b(?:and|so|but|then|also) )(?:can|could|will|would|does|do|did|is|are|has|have|was|were) (?:i|you|we|he|she|they|it|people|others|patients|women|men|most|many|any\w*|the|a|my|your|our|her|his|their|this|that|these|those)\b/i;
export const START = new RegExp([HOW_MANY, WONDERS, IN_OTHER_WAYS].map(({ source }) => source).join("|"), "i");

const LITTLE = "(?:(?:only|just|very|a) )*(?:little|few|less|low|mild|slight|minimal|hardly any|barely any)";
const TROUBLE = "(pain|trouble|difficulty|problems?)";
const LITTLE_OR_NO = [
  `\\b${LITTLE} (?:or|to) no(?:ne)?\\b|\\bno or ${LITTLE}\\b`,
  `\\b(?:no ${TROUBLE} or ${LITTLE}(?: \\1)?|${LITTLE} ${TROUBLE} or (?:none|no \\2))\\b`,
].map((said) => new RegExp(said, "gi"));

/**
 * "Little or no pain" is one thing. Cut at the "or", its second half would say that somebody has no pain.
 *
 * :param plain: what to put there instead, without an "or"
 */
export function joinLittleOrNo(text, plain) {
  const [together, apart] = LITTLE_OR_NO; // "no or little pain", "no pain or little"
  return text.replace(together, plain).replace(apart, (_, one, other) => `${plain} ${one ?? other}`);
}
