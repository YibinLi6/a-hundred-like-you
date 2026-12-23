// The short form that docs/ASK-US.md asks other sites for:
//
//   New hip. Question: how many can climb the stairs? Now: can hardly climb them. Person: a man. Disability: yes.
//
// It keeps names, ages and illnesses out of a request, and fits on the card that a visitor sees
// before anything is sent. Here it becomes plain sentences, which the rest of this folder reads.

const LABELS = ["question", "now", "person", "disability"];
/** "Now:", also as "- **Now:**" in a list. */
const LABEL = new RegExp(`(?:^|[\\s/|])[-*•\\s]*(${LABELS.join("|")})\\s*:[*\\s]*`, "gi");
/** "Can climb the stairs" and "pain at night" ask nothing yet. */
const ASKS = /^(?:how|what|which|who|when|where|whether|if|will|would|does|do|did|is|are|was|were|has|have|(?:can|could) (?:i|he|she|they|we|you|it|people|men|women|others|my|his|her|the|a|an)\b)\b/i;

/**
 * :param request: what another site's agent asks
 * :return: the same in plain sentences, the question before how it is now. A request that is not in
 *   the form comes back as it is
 */
export function unfold(request) {
  const [before, ...rest] = String(request).split(LABEL);
  const said = new Map();
  for (let i = 0; i < rest.length; i += 2) said.set(rest[i].toLowerCase(), sentence(rest[i + 1]));
  if (!said.has("question")) return request;
  const question = said.get("question");
  return [
    sentence(before),
    question && (ASKS.test(question) ? question : `How many ${question}`).replace(/[.?!]*$/, "?"),
    // Not "Now can't climb them": that would read like somebody called Now.
    said.get("now")?.replace(/[.?!]*$/, " now."),
    said.get("person"),
    disability(said.get("disability")),
  ].filter(Boolean).join(" ");
}

/** "Disability: asthma" doesn't say that somebody has one. Only a yes, a no or the word itself does. */
function disability(said = "") {
  if (/\bdisab|\bhandicap/i.test(said)) return said;
  const [answer] = /^(?:yes|none|no)\b(?! (?:info|detail|mention|idea|data))/i.exec(said) ?? [];
  return answer && `Disability: ${answer.toLowerCase()}.`;
}

function sentence(text) {
  const words = text.replace(/[\s/|*•-]+$/, "").trim();
  return words && (/[.?!]$/.test(words) ? words : `${words}.`);
}
