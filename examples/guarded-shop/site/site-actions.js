// What is on the shelf, for the page and for its assistant. agent-manifest.json names this file and the
// action in it, which the assistant calls as website_list_pots.

export const SHELF = {
  pots: [
    { name: "Speckled mug", price: 14.5, left: 3, holds_ml: 350 },
    { name: "Tall vase", price: 32, left: 0, height_cm: 28 },
    { name: "Tea light bowl", price: 8.95, left: 12, width_cm: 7 },
  ],
  currency: "GBP",
  open: { tue: "10:00-17:00", sat: "10:00-13:00" },
};

export function registerActions(actions) {
  actions.register({
    name: "list_pots",
    description: "Lists the pots on the shelf with price, size and how many are left, and when the shop is open.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => SHELF,
  });
}
