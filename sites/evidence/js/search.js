// What the evidence desk's search tells an agent. The page and the bridge both use it.

export const search = {
  name: "find_evidence",
  description: "Finds the desk's research cards on one goal or worry after a new hip or knee.",
  about: "The goal in a word or two of English, such as kneeling, sleep, stairs, exercise before the operation.",
  facts: ({ appliesTo, limits, strength }) => ({ tested_on: appliesTo, limits, strength }),
};
