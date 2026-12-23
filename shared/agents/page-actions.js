// What the page's own agents may do on the page.
//
// The official runtime loads the module that agent-manifest.json names and asks it to
// register the page's actions. This is that module, for every site of ours. The page says
// beforehand which actions those are.

let actions = [];

/** The page hands over its actions each time before its agents are loaded. */
export function offerActions(list) {
  actions = [...list];
}

export function registerActions({ register }) {
  for (const action of actions) register(action);
}
