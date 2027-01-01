// The club's beds, for the page and for its assistant. agent-manifest.json names this file and the
// action in it, which the assistant calls as website_list_beds.

export const BEDS = [
  { bed: 1, work: "On the ground. You kneel or bend down.", highInCm: 0, yearly: "£20", free: true },
  { bed: 2, work: "On the ground. You kneel or bend down.", highInCm: 0, yearly: "£20", free: false },
  { bed: 3, work: "As high as a bench. You sit on the edge.", highInCm: 45, yearly: "£24", free: false },
  { bed: 4, work: "As high as a table. You stand, or sit in a wheelchair.", highInCm: 75, yearly: "£28", free: true },
];

export function registerActions(actions) {
  actions.register({
    name: "list_beds",
    description: "Lists the club's beds: how you work at each, what it costs for a year, and whether it is free.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({
      beds: BEDS,
      // Picked here and not by the AI: a small model took a bed on the ground for one that needs no kneeling.
      freeAndWithoutKneeling: BEDS.filter(({ free, highInCm }) => free && highInCm > 0).map(({ bed }) => `Bed ${bed}`),
      howToTakeOne: "Tell Pat in the shed, on a Tuesday or Saturday morning.",
    }),
  });
}
