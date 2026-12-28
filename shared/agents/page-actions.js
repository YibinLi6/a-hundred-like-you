// What the page's own agents may do on the page.
//
// The official runtime loads the module that agent-manifest.json names and asks it to
// register the page's actions. This is that module, for every site of ours. The page says
// beforehand which actions those are.
//
// Whoever checks an agentic website from outside compares the names in its manifest with this file:
//   the main page          "look", "propose_goals", "show_answer", "compare", "write_sheet"
//   the evidence desk      "find_evidence"
//   the recovery desk      "first_weeks"
//   a hospital's desk      "how_did_it_go"
// For other sites, the main site also has "count_people_like". bridge/bridge-actions.js registers it.

let actions = [];

/** The page hands over its actions each time before its agents are loaded. */
export function offerActions(list) {
  actions = [...list];
}

export function registerActions({ register }) {
  for (const action of actions) register(action);
}
