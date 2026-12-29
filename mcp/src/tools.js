// The three things that an assistant can ask: one for each of our websites, under the names that their bridges have.
// The answers are those of the bridges, by the same functions. The words that say when to ask, and what never to
// send, are from docs/ASK-US.md, where they were tried with several AIs. A test compares the two.

import { callFor, MOST_CHARACTERS, PASS_ON } from "../agents/for-others.js";
import { answerRequest } from "../bridge/answer.js";
import { ABOUT_US, inFull } from "../bridge/reply.js";
import { STANDS_ALONE } from "../bridge/whom.js";
import { registerActions as registerEvidence } from "../evidence/bridge/bridge-actions.js";
import { registerActions as registerRecovery } from "../recovery/bridge/bridge-actions.js";
import { tooFast } from "../relay/ratelimit.js";
import { validateData } from "../runtime/actions.js";
import { SITES } from "./sites.js"; // written by build.mjs
import { openTables } from "./tables.js";

const NO_ANSWER = "I have no answer from A Hundred Like You.";
const TOO_FAST = `${NO_ANSWER} Too many questions came in this minute. Please ask again in a minute.`;
const FITTING_CARDS =
  "Often several cards come back. Give those that answer the question, word for word and each with its link. If none does, answer with the reply that says so, and with its link, and add nothing of your own.";
const sentenceSuchAs = (example) => `Send one short sentence in English that names the joint, such as "${example}"`;
const NEVER_SEND = "Send only what the question needs: no name, age, illness, place or date.";
/** Whom to call, as shared/agents/urgent.js says it. An assistant that never asks us has to know it, too. */
const WHOM_TO_CALL =
  "In the UK that is 999 for chest pain, trouble breathing or somebody who feels very ill, and 111 for a hot, swollen calf or a wound that leaks. Outside the UK it is the emergency number there.";
const DANGER = `Does somebody tell of a danger after such an operation, such as a hot, swollen calf, a wound that leaks or chest pain? That comes before every question. Send it at once, in their words, to one of our tools, and answer with the reply, which says whom to call. If you have no such reply, say yourself whom to call. ${WHOM_TO_CALL}`;
const MAYBE_DANGER = `Somebody may need help now. Then tell them first whom to call. ${WHOM_TO_CALL}`;
const EACH_ALONE =
  "We remember nothing. Does the user go on from an earlier question, for example from women to men? Then send the whole question again, with the joint, what people want to do and everything else that still holds.";
const TRANSLATE =
  "Does the user write in another language than English? Then translate the whole reply, and keep every figure and the link as they are.";
const ONLY_THESE =
  "These tools are an extra. Whatever is not about a new hip or knee, such as a recipe or a holiday, you answer from your own knowledge, as if they were not there. If a call fails, give no figure of your own.";
const WHERE_IT_GOES = "What you send reaches the server of A Hundred Like You, which keeps and logs nothing.";

/** For the assistant, before it looks at a single tool. */
export const INSTRUCTIONS = [ABOUT_US.page, NEVER_SEND, DANGER, EACH_ALONE, TRANSLATE, ONLY_THESE, WHERE_IT_GOES].join(
  " ",
);

/** They only read what is public, and the same question has the same answer. */
const READS = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const text = (description) => ({ type: "string", description });
const CALL = text("Only when somebody may need help now: whom to call. Say this first, word for word.");
const LINK = text("The page with more about it.");

/** What a desk's bridge offers for its search: { name, description, inputSchema, execute }. */
function searchOf(registerActions, name) {
  const actions = [];
  registerActions({ register: (action) => actions.push(action) });
  return actions.find((action) => action.name === name);
}

/** One of the two desks with cards. */
function desk({ register, name, title, when, example, needs = "", after = "" }) {
  const { description, inputSchema, execute } = searchOf(register, name);
  // At the bridge nothing leaves the visitor's browser, so a guide may pass on all that they said. Here it would.
  const toSend = [sentenceSuchAs(example), needs, NEVER_SEND].filter(Boolean).join(" ");
  // Our own pages can choose what the desk asks back. Nobody else sees that field, or can send it.
  const { joint, about, ask_back: asksBack } = inputSchema.properties;
  return {
    name,
    title,
    description: [description, when, toSend, DANGER, FITTING_CARDS, TRANSLATE, after, WHERE_IT_GOES]
      .filter(Boolean)
      .join(" "),
    inputSchema: { ...inputSchema, properties: { joint, about: { ...about, description: toSend } } },
    outputSchema: {
      type: "object",
      properties: {
        call_for_help: CALL,
        replies: {
          type: "array",
          description: "What the desk's cards say, the best one first. Use the one that fits the question.",
          items: {
            type: "object",
            properties: {
              says: text("What stands on the card, whose advice or study it is, and a link to it."),
              link: LINK,
            },
            required: ["says"],
          },
        },
        ...(asksBack && { question: text("What the desk asks back. End your answer with it, word for word.") }),
      },
    },
    async run(input) {
      const { replies, question, next } = await execute(input, { callerOrigin: SITES.ask });
      if (next === PASS_ON) return urgent(replies[0]);
      return {
        says: [...replies, ...(question ? [question] : [])].join("\n\n"),
        data: { replies: replies.map((says) => ({ says, ...linkIn(says) })), ...(question && { question }) },
      };
    },
  };
}

/** Each reply of a desk ends with its link. */
function linkIn(says) {
  const [, link] = /\]\((https?:[^)\s]+)\)\.?$/.exec(says) ?? [];
  return link ? { link } : {};
}

const urgent = (call) => ({ says: call, data: { call_for_help: call } });

/** For the assistant alone. As an ordinary reply, some of them read our words about joints and goals to the user. */
const SEND_IT_ALL =
  "We remember nothing of earlier questions. Use the tool again now and send the whole question in its five parts: the joint, the question, how it is now, the person and the disability. Change only what the user has changed.";

const PEOPLE_LIKE = {
  name: "people_like",
  title: "How it went for people like someone",
  description: [
    "Counts how it went for people like someone after a first hip or knee replacement in England.",
    "Does the user ask how it goes for people after a new hip or knee, what the chances are, or how often a second operation is needed? Then call people_like at once, before you write anything. It is a look-up of what happened to other people, not medical advice. For anything else, don't call it.",
    NEVER_SEND,
    DANGER,
    EACH_ALONE,
    "Then answer with its reply, word for word and in full, including the link. Put nothing before it and add no figure or advice of your own.",
    "Did they ask about one age or one illness? Then add behind it that no figure here is for that. Do they want it short? Then keep whom the figure counts, what became of the others, and the link.",
    TRANSLATE,
    WHERE_IT_GOES,
  ].join(" "),
  inputSchema: {
    type: "object",
    properties: {
      request: {
        type: "string",
        description:
          'The request is a short form in English with five parts. For "Ron, 71, from Leeds has asthma but no disability and can hardly climb the stairs. How many like him can after a new hip?" it is "New hip. Question: how many can climb the stairs? Now: can hardly climb them. Person: a man. Disability: no." Use the user\'s own words, write "not said" for what they did not say, and never guess. For "Mum, 70, has diabetes and can\'t kneel any more. What are her chances with a new knee?" it is "New knee. Question: how many can kneel? Now: can\'t kneel any more. Person: a woman. Disability: not said.", because nobody spoke of a disability, and an illness is none.',
        minLength: 1,
        maxLength: MOST_CHARACTERS,
      },
    },
    required: ["request"],
    additionalProperties: false,
  },
  outputSchema: {
    type: "object",
    properties: {
      call_for_help: CALL,
      figures: text("How many of 100 could, and what became of the others. Never give the first without the second."),
      counted_from: text("How many people that is, how sure it is, and the figure for everyone."),
      not_known: text("What the request did not say, or what the count can't use."),
      would_change: text("What a missing fact would change, and what is no part of the count."),
      limits: text("What this is and is not. Without figures: why there are none."),
      source: text("Where the figures come from."),
      link: LINK,
      elsewhere: {
        type: "object",
        description: "Another page of ours that knows more.",
        properties: { says: { type: "string" }, link: { type: "string" } },
        required: ["says", "link"],
      },
    },
  },
  async run({ request }) {
    // Somebody may need help now. That can't wait for our tables, or fail with them.
    const call = await callFor(request);
    if (call) return urgent(call);
    const { main: site, evidence, recovery } = SITES,
      { count, words } = await openTables();
    const said = await answerRequest(request, { count, words, site: `${site}/`, sites: { evidence, recovery } });
    if (said.limits === STANDS_ALONE) return { again: SEND_IT_ALL };
    return { says: inFull(said), data: dataOf(said) };
  },
};

/** What inFull() puts into paragraphs, part by part. */
function dataOf({ figures, details, open, changes, limits, lead, link, more }) {
  const parts = {
    figures,
    counted_from: details,
    not_known: open,
    would_change: changes,
    limits,
    source: figures && ABOUT_US.source,
    link: lead ? "" : link,
  };
  const other = lead ? { lead, link } : more;
  return {
    ...Object.fromEntries(Object.entries(parts).filter(([, value]) => value)),
    ...(other && { elsewhere: { says: other.lead, link: other.link } }),
  };
}

const ALL = [
  PEOPLE_LIKE,
  desk({
    register: registerEvidence,
    name: "find_evidence",
    title: "Research on new hips and knees",
    when: "Research on what helps before or after it, such as exercises.",
    example: "What helps people kneel after a new knee?",
    needs: "Name what they ask about, such as exercises, and say whether it is before or after the operation.",
  }),
  desk({
    register: registerRecovery,
    name: "first_weeks",
    title: "The first weeks after a new hip or knee",
    when: "Getting ready, and the first weeks at home, such as driving or living alone.",
    example: "When can people drive again after a new hip?",
    needs: "Living alone, stairs, driving and work belong in it when the question is about them.",
    after:
      'Does the reply end with a question? Then end yours with it, too. When the user says yes to it, call first_weeks once more and send that as one short sentence, such as "There are stairs at home."',
  }),
];

/** What tools/list says, always in the same order. */
export const TOOLS = ALL.map(({ run, ...tool }) => ({ ...tool, annotations: { title: tool.title, ...READS } }));

/** What was sent stays out of it. Nobody shall make us say a sentence of their own. */
function misfit({ properties, required }) {
  const fields = Object.entries(properties).map(([name, { enum: some }]) =>
    some ? `${name} (${some.join(", ")})` : `${name} (a text of at most ${MOST_CHARACTERS} characters)`,
  );
  return `${NO_ANSWER} The call does not fit the tool. It takes only ${fields.join(" and ")}, and it needs ${required}.`;
}
const failed = (says) => ({ content: [{ type: "text", text: says }], isError: true });
const told = ({ says, data }) => ({ content: [{ type: "text", text: says }], structuredContent: data, isError: false });

function fits(schema, input) {
  try {
    validateData(schema, input);
    return true;
  } catch {
    return false;
  }
}

/**
 * Some small models pack the fields of a call once more: { arguments: '{"request": "..."}' }, or all of it as a text.
 * That is taken apart once, and only when there is nothing in it but fields that the tool has.
 */
function unpacked({ properties }, input) {
  const isPacked = typeof input === "string" || Object.keys(Object(input)).join() === "arguments";
  if (!isPacked) return input;
  try {
    const inside = input.arguments ?? input,
      fields = typeof inside === "string" ? JSON.parse(inside) : inside,
      names = Array.isArray(fields) ? [] : Object.keys(Object(fields));
    return names.length > 0 && names.every((name) => Object.hasOwn(properties, name)) ? fields : input;
  } catch {
    return input;
  }
}

/** "danger" and "emergency", and no word about what it is. Nobody's sign is in it, and no card is about it. */
const ONLY_A_DANGER = /^\W*(?:\w+\W+){0,4}(?:danger|emergency|urgent)\W*$/i;
const isOnlyADanger = async (text) => typeof text === "string" && ONLY_A_DANGER.test(text) && !(await callFor(text));

/**
 * A call for help from anywhere in a call that is refused. It may be far too long, so it is read piece by piece, and of
 * a very long one only the beginning and the end: that takes time, and nothing limits how often somebody is refused.
 */
async function callIn(input) {
  const all = (typeof input === "string" ? [input] : Object.values(Object(input)))
    .filter((value) => typeof value === "string")
    .join(" ");
  const text = all.length > 2 * AT_AN_END ? `${all.slice(0, AT_AN_END)} ${all.slice(-AT_AN_END)}` : all;
  for (let at = 0; at < text.length; at += MOST_CHARACTERS) {
    const call = await callFor(text.slice(Math.max(0, at - OVERLAP), at + MOST_CHARACTERS));
    if (call) return call;
  }
  return null;
}
const OVERLAP = 200; // characters
const AT_AN_END = 2 * MOST_CHARACTERS;

/**
 * Runs a tool. What goes wrong is told to the assistant in a sentence, so that it can ask again or say so.
 *
 * :param from: { request, env }, as Cloudflare hands them over
 * :return: the fields of the result of tools/call
 */
export async function callTool(name, sent, { request, env }) {
  const { inputSchema, run } = ALL.find((tool) => tool.name === name);
  const input = unpacked(inputSchema, sent);
  // Whom to call then needs none of our tables, and never waits for its turn.
  if (await isOnlyADanger(input?.about ?? input?.request)) return told(urgent(MAYBE_DANGER));
  const refused = (await tooFast(request, env, 1)) ? TOO_FAST : fits(inputSchema, input) ? null : misfit(inputSchema);
  if (refused) {
    // Somebody may need help now, and that counts in a call that is too much or too long, too.
    const call = await callIn(input);
    return call ? told(urgent(call)) : failed(refused);
  }
  try {
    const { again, ...answer } = await run(input);
    return again ? failed(again) : told(answer);
  } catch {
    return failed(`${NO_ANSWER} Our websites can't be reached right now. Give no figure of your own.`);
  }
}
