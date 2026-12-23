// What the recovery desk's search tells an agent. The page and the bridge both use it.

export const search = {
  name: "first_weeks",
  description: "Finds the desk's cards with official advice on getting ready and on the weeks after a new hip or knee.",
  about: "The topic in a word or two, such as stairs, living alone, driving, sleep, pain, the wound.",
  facts: ({ when, limits }) => ({ when, limits }),
};
