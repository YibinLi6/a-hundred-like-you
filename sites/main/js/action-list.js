// What the agents' actions do and take, as the AI reads it. What happens then is in actions.js.
//
// The build writes the same into hundred.network.json, for everybody who reads that file without the
// page, such as other teams' checkers. So this file imports nothing.

const text = (description, more = {}) => ({ type: "string", description, ...more });
const object = (properties, required = Object.keys(properties)) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});
const list = (items, description, maxItems) => ({ type: "array", items, description, maxItems });

export const LOOK = {
  name: "look",
  description:
    "Reads one card on the page. Without a card it tells you what this page is and where its figures come from.",
  effect: "read",
  inputSchema: object(
    { card: text("The card's reference, such as E07. Leave it out for the page itself.", { maxLength: 200 }) },
    [],
  ),
};

/**
 * What people tell about their life that one of the desks knows something about, as the goal finder calls
 * it, and as js/life.js does.
 */
export const ABOUT_THEIR_LIFE = {
  "lives alone": "alone",
  "looks after somebody": "caring",
  "somebody will help them": "helped",
  "stairs at home": "upstairs",
  "has to drive": "drives",
  "has a job": "works",
  "long wait for the operation": "waits",
  "date of the operation": "planned",
  "bad reaction to a medicine": "tablets",
};
const NONE_OF_THESE = "something else";

export const PROPOSE_GOALS = {
  name: "propose_goals",
  description: "Puts the goals you found on the page as cards. The visitor keeps or drops each one.",
  effect: "write",
  inputSchema: object(
    {
      joint: text("knee, hip, or not said.", { enum: ["knee", "hip", "not said"] }),
      goals: list(
        object({
          quote: text("The visitor's own words, copied exactly.", { maxLength: 300 }),
          question: text("One id from the list, such as knee-kneel.", { maxLength: 300 }),
        }),
        "What they want or worry about that is on the list. One entry each.",
        8,
      ),
      unasked: list(
        object({
          quote: text("The visitor's own words, copied exactly.", { maxLength: 300 }),
          closest: list(text("An id from the list.", { maxLength: 200 }), "The one or two ids that come nearest.", 3),
        }),
        "What they want that is not on the list.",
        4,
      ),
      also: list(
        object({
          quote: text("The visitor's own words, copied exactly.", { maxLength: 300 }),
          about: text("What they told.", {
            enum: [...Object.keys(ABOUT_THEIR_LIFE), NONE_OF_THESE],
            default: NONE_OF_THESE,
          }),
        }),
        "What else they told about their life at home or at work, and about the operation. Not their goals. Often nothing.",
        3,
      ),
    },
    ["goals", "unasked", "also"],
  ), // small models leave out whatever they may
};

export const SHOW_ANSWER = {
  name: "show_answer",
  description: "Shows on the page how it went for others with one question. Gives you the references to use.",
  effect: "write",
  inputSchema: object(
    {
      question: text("The id, such as knee-kneel, or the goal, such as g1.", { maxLength: 200 }),
      group: text("like_me for people like the visitor, everyone for all people.", { enum: ["like_me", "everyone"] }),
    },
    ["question"],
  ),
};

/** Whom a figure can be counted again for, as the guide calls it, and as js/compare/ does. */
export const OTHER_PEOPLE = {
  "why theirs is different": "why",
  "how it was before": "now",
  "women and men": "sex",
  disability: "disability",
  "other illnesses": "conditions",
  "feeling anxious or low": "anxious",
  "how long they had it": "long",
  age: "age",
};

export const COMPARE = {
  name: "compare",
  description: "Counts the figure on the screen again for other people and shows them side by side.",
  effect: "write",
  inputSchema: object(
    {
      by: text(
        'What the visitor wants to compare. "why theirs is different" is for a figure that seems low or high to them.',
        { enum: Object.keys(OTHER_PEOPLE) },
      ),
      question: text("The id, such as knee-kneel. Leave it out for the figure on the screen.", { maxLength: 200 }),
    },
    ["by"],
  ),
};

export const WRITE_SHEET = {
  name: "write_sheet",
  description: "Puts the questions for the appointment on the sheet.",
  effect: "write",
  inputSchema: object({
    language: text("Code of the visitor's language, such as en or es.", { maxLength: 20 }),
    questions: list(
      object(
        {
          ask: text("The question in the visitor's language.", { maxLength: 400 }),
          ask_en: text("The same question in English. Leave it out if the visitor writes in English.", {
            maxLength: 400,
          }),
          source: text("The start of the line it comes from, such as g1 or E07.", { maxLength: 60 }),
        },
        ["ask", "source"],
      ),
      "One for each line of the list.",
      12,
    ),
  }),
};

/** The one for other sites. bridge/bridge-actions.js registers it with the same words. */
const COUNT_PEOPLE_LIKE = {
  name: "count_people_like",
  description: "Counts how it went for people like someone after a first hip or knee replacement in England.",
  inputSchema: object({
    request: text("The whole request, word for word, every sentence.", { minLength: 1, maxLength: 4000 }),
  }),
};

/** { action: { description, parameters } }, the way a network file says it. */
export const IN_THE_NETWORK = Object.fromEntries(
  [LOOK, PROPOSE_GOALS, SHOW_ANSWER, COMPARE, WRITE_SHEET, COUNT_PEOPLE_LIKE].map(
    ({ name, description, inputSchema }) => [name, { description, parameters: inputSchema }],
  ),
);
