// What the recovery desk's search tells an agent. The page and the bridge both use it.

export const search = {
  agent: "recovery_desk",
  name: "first_weeks",
  topicsOnly: true,
  description: "Finds the desk's cards with official advice on getting ready and on the weeks after a new hip or knee.",
  about: "The whole question, with all they told about themselves, in English if you can.",
  facts: ({ when, topics, limits }) => ({ when, topics: (topics ?? []).join(", "), limits }),
};

// What the desk says about itself, and instead of advice.
export const about = {
  notOurs: "That is for you and your surgeon to decide. This desk only has advice on getting ready and on the first weeks.",
  page: "This desk has cards on getting ready for a new hip or knee, and on the first weeks at home. Ask about one thing, such as stairs or living alone.",
  source: "Each card names the study or the official advice it comes from, with a link to it.",
  owner: "This is an independent desk: the NHS does not run it, and no hospital has checked it. It sells nothing.",
  guide: "I am an AI, not a person and not a doctor. I look for the cards that fit your question.",
};
