// One request to an AI. Every one goes through here, the visitor's AI or our free one, for our agents or another site's.
// It stands in the log before it goes out, it is given up when nothing comes back, and it is cut off when
// nobody would read more of it. A reply is repaired before anybody uses it: see repair.js.

import { anySignal } from "./any-signal.js";
import { isFull } from "./caption.js";
import { PlainFailure } from "./errors.js";
import { patienceWith } from "./patience.js";
import { repairReply } from "./repair.js";
import { hostOf } from "./site-options.js";
import { isStopped } from "./turn.js";
import { plainText } from "../guard/plain-text.js";

// The agents of somebody else's website think with the visitor's AI. The website alone decides how many there are and
// how much each of them reads, and somebody may pay for it. So much may all of them take for one question: calls, and
// characters there and back. A reply is cut off after so many: the page shows only the start of it.
const WORTH = { calls: 8, size: 100_000, reply: 4_000 };

/** Why such a website has got no answer from the AI any more. */
export const TOO_MUCH = "The site wanted more of the AI than a question is worth.";

/** Some models write their tool calls as text, or copy a result as it came. That is not for the visitor. */
export const isCall = (written) => /^\s*(?:[{<]|\[\s*[{[]|\[TOOL|```)/i.test(written);

export class AiRequests {
  #log;
  #keys;
  #share;
  #isPartner;
  #failureOf;
  #tell;
  #routes = new Map(); // a call of the runtime > how our relay has answered it

  /**
   * log                 see log.js
   * keys                the AI settings: see setup.js
   * share               the day's share of our free AI: see free-share.js
   * isPartner(host)     whether somebody else's website is there
   * failureOf(error)    what went wrong, for the visitor
   * tell.answered()     an AI has answered
   * tell.hasAnswered(isIt)   the same for what the visitor waits for, also when it has failed. That the listener is there
   *                     helps nobody who gets no answer
   * tell.relay(state, message)   our relay has said why its AI doesn't answer
   */
  constructor({ log, keys, share, isPartner, failureOf, tell }) {
    this.#log = log;
    this.#keys = keys;
    this.#share = share;
    this.#isPartner = isPartner;
    this.#failureOf = failureOf;
    this.#tell = tell;
  }

  /**
   * Sends one request. Returns the repaired reply, or null when `within` came first.
   *
   * :param llm: the runtime's client
   * :param call: the call as the runtime made it. Its model and its signal count
   * :param turn: the message it is a part of, or null
   * :param agent: who asks, and in which `network` of which `origin`
   * :param job: what it is for when the visitor doesn't get to read the reply as an answer: "aside" or "translation"
   * :param stopped: a signal that ends it with an error: nobody waits any more for the site whose agent asks
   * :param within: a signal, too. When that comes first there is no reply, and no error
   * :param byWords: whether the page goes by key words then, for the log
   * :param brief: cut it off as soon as it has a caption of so many sentences. The runtime can't send max_tokens, and
   *     a limit on tokens would leave nothing over from a model that thinks first
   * :param quiet: nobody gets to see it while it is written
   */
  async send(
    llm,
    call,
    {
      messages,
      tools,
      turn,
      agent,
      network,
      origin,
      job = null,
      stopped = null,
      within = null,
      byWords = false,
      brief = 0,
      quiet = false,
    },
  ) {
    const size = JSON.stringify({ model: call.model, messages, tools }).length,
      own = this.#keys.current;
    const spent = stopped && this.#isPartner(origin) ? spend(turn, origin, size) : null;
    const entry = this.#log.write({
      kind: "model",
      to: hostOf(llm.baseUrl),
      by: own && { name: own.name, local: own.local },
      agent,
      ...(job && { job }),
      network,
      site: origin,
      model: call.model,
      what: [...messages], // a copy: the runtime adds what its tools bring to its own list, and that didn't go out
      tools: tools.map((tool) => tool.function.name),
      size,
    });
    const started = performance.now(),
      timed = () => Math.round(performance.now() - started);
    const isWaitedFor = !job && !call.aside,
      stops = [call.signal, turn?.abort.signal, stopped, within];
    const isEnough = (written, text) => {
      if (!quiet) call.onContentDelta?.(text);
      if (brief && !isCall(written) && isFull(plainText(written), turn?.words, brief)) return "The caption is whole";
      if (spent) spent.size += text.length;
      return spent && written.length > WORTH.reply ? "Nobody would read more of it" : null;
    };
    try {
      const reply = await readUntil(llm, { ...call, messages, tools }, isEnough, {
        stops,
        silence: patienceWith(own).silence,
      });
      entry.ms = timed();
      this.#checkRoute(call.parentSpan, reply, turn);
      if (isWaitedFor) this.#tell.hasAnswered(true);
      const repaired = repairReply(reply, tools);
      entry.reply = {
        text: reply.content,
        calls: repaired.toolCalls.map((one) => ({ name: one.function.name, arguments: one.function.arguments })),
      };
      entry.usage = reply.usage;
      this.#tell.answered();
      return repaired;
    } catch (error) {
      entry.ms ??= timed();
      // Whoever ends a request says nothing about the AI. A notice of our relay does, and it ends the turn itself.
      const isEnded = stops.some((signal) => signal?.aborted);
      if (isWaitedFor && (error instanceof PlainFailure || !isEnded)) this.#tell.hasAnswered(false);
      return this.#giveUp(error, { entry, turn, stopped, within, byWords });
    }
  }

  // What the log says of a request without a reply. Comes to null, or throws the error on.
  #giveUp(error, { entry, turn, stopped, within, byWords }) {
    const isTooSlow = within?.aborted && !turn?.abort.signal.aborted;
    if (isTooSlow || stopped?.aborted)
      entry.failed =
        isTooSlow && byWords
          ? "It was slow this time, so the page went by key words."
          : "It took too long, so nobody waited for it.";
    if (isTooSlow) return null;
    if (stopped?.aborted) throw error;
    const failure = this.#failureOf(error);
    entry.failed = isStopped(turn) ? "It was stopped before it had answered." : failure.message;
    if (turn) turn.broken = failure;
    throw error;
  }

  /** The runtime has seen how our relay answered the call with this span. */
  noteRoute(span, route) {
    this.#routes.set(span, route);
  }

  forgetRoutes() {
    this.#routes.clear();
  }

  // Our relay answers with a notice instead of a refusal when it can't use a model.
  #checkRoute(span, reply, turn) {
    const route = this.#routes.get(span) || "";
    if (!route.startsWith("relay-")) return;
    const state = route.slice("relay-".length);
    if (state === "used-up") this.#share.useUp();
    const failure = new PlainFailure(route, plainText(reply.content));
    this.#tell.relay(state, failure.message);
    if (turn && !turn.isOver) {
      turn.failure = failure;
      turn.abort.abort(new DOMException("The free allowance did not answer", "AbortError"));
    }
    throw failure;
  }
}

// Counts what the agents of somebody else's website take in this turn, and says no when it is more than a question
// is worth. Then that website has had its chance, and the visitor hears why there is no answer.
function spend(turn, host, size) {
  const spent = turn.spent.get(host) ?? { calls: 0, size: 0, isTooMuch: false };
  turn.spent.set(host, spent);
  spent.calls += 1;
  spent.size += size;
  spent.isTooMuch ||= spent.calls > WORTH.calls || spent.size > WORTH.size;
  if (spent.isTooMuch) throw new Error(TOO_MUCH);
  return spent;
}

// Asks, and reads until the reply is whole, or until isEnough(written, text) has a reason to cut it off: then what is
// there counts as the reply. It throws when one of `stops` comes first, or after so much `silence`.
async function readUntil(llm, call, isEnough, { stops, silence }) {
  const enough = new AbortController(),
    silent = new AbortController();
  const timer = setTimeout(() => silent.abort(new DOMException("Nothing came from the AI", "TimeoutError")), silence);
  const ends = [...stops, silent.signal].filter(Boolean);
  let written = "";
  const onContentDelta = (text) => {
    written += text;
    const why = isEnough(written, text);
    if (why) enough.abort(new DOMException(why, "AbortError"));
  };
  try {
    return await withSignOfLife(llm, () => clearTimeout(timer)).chat({
      ...call,
      onContentDelta,
      signal: anySignal([...ends, enough.signal]),
    });
  } catch (error) {
    if (!enough.signal.aborted || ends.some((signal) => signal.aborted)) throw error;
    return { content: written, toolCalls: [], finishReason: "length", usage: null, model: call.model };
  } finally {
    clearTimeout(timer);
  }
}

// The runtime's client tells only of words. An AI that thinks aloud or begins to call a tool has begun, too. A line that
// starts with a colon, as some routers send while they wait, is no word of an AI.
function withSignOfLife(llm, hasBegun) {
  const client = Object.create(llm),
    reads = new TextDecoder();
  client._readSse = ({ body }, ...more) => {
    const reader = body.getReader();
    const read = async () => {
      const part = await reader.read();
      if (part.value && /^data:/m.test(reads.decode(part.value, { stream: true }))) hasBegun();
      return part;
    };
    return llm._readSse.call(
      client,
      { body: { getReader: () => ({ read, cancel: (why) => reader.cancel(why) }) } },
      ...more,
    );
  };
  return client;
}
