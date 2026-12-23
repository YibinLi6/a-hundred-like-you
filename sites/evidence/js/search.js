// What the evidence desk's search tells an agent. The page and the bridge both use it.

export const search = {
  agent: "evidence_desk",
  name: "find_evidence",
  description: "Finds the desk's research cards on one goal or worry after a new hip or knee.",
  about: "The goal in a word or two of English, such as kneeling, sleep, stairs, exercise before the operation.",
  facts: ({ appliesTo, limits, strength }) => ({ tested_on: appliesTo, limits, strength }),
};

// What the desk says about itself, and instead of advice.
export const about = {
  notOurs: "That is for you and your surgeon to decide. This desk only shows what research found.",
  page: "This desk has cards on what research says helps before and after a new hip or knee. Ask about one thing, such as kneeling or sleep.",
  source: "Each card names the study or the official advice it comes from, with a link to it.",
  owner: "This is an independent desk: the NHS does not run it, and no hospital has checked it.",
  guide: "I am an AI, not a person and not a doctor. I look for the cards that fit your question.",
};
