// The model calls of a desk's agent, ours or another site's. A small model answers without looking anything up, or looks
// for "knee" when it was asked about kneeling. Then its tool gets the request itself.

import { referencesIn } from "../guard/references.js";
import { newReport, toolsUsed } from "./steps.js";
import { callOf, calling, saying, toolNamed } from "./step-tools.js";

// Every request says which page it is for: our relay takes no other. Our own desks say so.
export const OUR_PAGE = "A Hundred Like You";
// In front of what somebody else's website tells its own agents. Many like lists and tables.
const FOR_WHOM = `The page "${OUR_PAGE}" asks this for one of its visitors. Answer in one or two short, plain sentences, without a list or a table.`;
// The runtime's tool for forms and charts. We take only words from another site.
const DRAWS = "render_cruse";
/** No report of our desks is half as long. A stranger could send one without an end. */
const MOST_OF_A_REPORT = 20_000;

/**
 * One step of a desk's agent. A field called "about", as our desks have it, always gets the request as well. And what its
 * site shares as a whole, such as a list, is read before any model has to ask for it.
 *
 * :param call: the messages and the tools, as the runtime sends them
 * :param ask(messages, tools): asks its model
 */
export async function askDesk(call, ask) {
  const messages = forOurPage(call.messages),
    tools = (call.tools ?? []).filter((tool) => tool.function.name !== DRAWS);
  const itself = withTheRequest(messages, tools),
    news = newReport(messages);
  if (news) {
    const text = news.text.slice(0, MOST_OF_A_REPORT);
    return itself && !referencesIn(text).length ? calling([itself]) : saying(text);
  }
  if (itself?.function.arguments === "{}") return calling([itself]);
  const reply = await ask(messages, tools);
  const isGuess = !reply.toolCalls.length && !toolsUsed(messages).used.size && !referencesIn(reply.content).length;
  return itself && isGuess
    ? { ...reply, content: "", toolCalls: [itself] }
    : { ...reply, toolCalls: reply.toolCalls.map((one) => withTheRequestAdded(one, messages, tools)) };
}

function forOurPage(messages) {
  const [first, ...others] = messages;
  return first?.role !== "system" || first.content.includes(OUR_PAGE)
    ? messages
    : [{ ...first, content: `${FOR_WHOM}\n\n${first.content}` }, ...others];
}

const requestIn = (messages) => messages.findLast(({ role }) => role === "user")?.content ?? "";

// The call that gives an agent's one tool the request itself, if the tool needs nothing but a
// text, or nothing at all, and has not had it yet. Null otherwise.
function withTheRequest(messages, tools) {
  const [tool, ...more] = tools;
  const { properties = {}, required = [] } = tool?.function.parameters ?? {};
  const [field, ...others] = required;
  if (tool && !more.length && !Object.keys(properties).length)
    return toolsUsed(messages).used.size ? null : callOf(tool, {});
  if (!field || more.length || others.length || properties[field].type !== "string") return null;
  const call = callOf(tool, { [field]: requestIn(messages) });
  const had = messages.some(({ tool_calls: calls = [] }) =>
    calls?.some(({ function: { arguments: input } }) => input.includes(JSON.parse(call.function.arguments)[field])),
  );
  return had ? null : call;
}

// A search by code finds more with the whole request than with the two words a model made of it.
function withTheRequestAdded(call, messages, tools) {
  const { about: field } = toolNamed(call.function.name, tools)?.function.parameters?.properties ?? {};
  if (!field?.maxLength) return call;
  const input = JSON.parse(call.function.arguments);
  const [request, words] = [requestIn(messages), String(input.about ?? "")];
  const both = words.includes(request) ? words : request.includes(words) ? request : `${request} ${words}`;
  return {
    ...call,
    function: { ...call.function, arguments: JSON.stringify({ ...input, about: both.slice(0, field.maxLength) }) },
  };
}
