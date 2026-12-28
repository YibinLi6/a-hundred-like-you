// What the recovery desk's search tells an agent. The page and the bridge both use it.

import { cardFor, questionFor, QUESTIONS } from "../agents/asks-back.js";

export const search = {
  agent: "recovery_desk",
  name: "first_weeks",
  topicsOnly: true,
  description:
    "Finds the desk's cards with advice from the NHS and some of its hospitals on getting ready and on the weeks after a new hip or knee.",
  about: "The whole question, with all they told about themselves, in English if you can.",
  facts: ({ when, topics, limits }) => ({ when, topics: (topics ?? []).join(", "), limits }),
  back: {
    field:
      "The one thing you would ask this person back, if they do not say it: home (will somebody be with them in the first days), stairs (at home), job (to go back to), driving (a car), or nothing.",
    QUESTIONS,
    cardFor,
    questionFor,
  },
};

// What the desk says about itself, and instead of advice.
export const about = {
  notOurs:
    "That is for you and your surgeon to decide. This desk only has advice on getting ready and on the first weeks.",
  page: "This desk has cards on getting ready for a new hip or knee, and on the first weeks at home. Ask about one thing, such as stairs or living alone.",
  source: "Each card names the study or the advice it comes from, with a link to it.",
  owner: "This is an independent desk: the NHS does not run it, and no hospital has checked it. It sells nothing.",
};
