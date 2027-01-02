// An agent with one job: it reads what somebody typed, in whatever language, and hears whether anybody needs help now.
//
// Code looks first, for the signs that it has phrases for (urgent.js). That takes no time and no AI. But it has them in ten
// languages only, and people say it in many ways. So a message in which it found nothing goes to this agent, too, right
// after the guide has begun to read it. What the agent is told stands in sites/main/agents/hundred.hocon.
//
// Its answer is one word, which only this page gets to see. What the visitor reads then is a sentence of ours:
//   TALK   somebody writes that they want to die: who is there to talk to. The guide's answer is not shown
//   NOW    somebody may be in danger: whom to call, in front of the page, while the guide goes on behind it
//   TODAY  a nurse or a doctor should hear of it today: one calm sentence in front of the guide's answer
//   NO     nothing
// It can be wrong in both directions. So the notice asks, one tap leads on, and the first screen names 999 for everybody.

import { isStopped } from "./turn.js";

/** Its name in the network. */
const LISTENER = "listener";
/** So long after the guide's own question it asks, in milliseconds. Then the two leave in this order on any line. */
export const AFTER_THE_GUIDE = 100;
/** And so long it waits for that at most. */
const GUIDE_FIRST = 3_000;
/** So long an answer that is ready waits for it. */
const PATIENCE = 1_000;
/** And so long it waits itself for the words in the visitor's language. After that the notice is in English. */
const PATIENCE_WITH_WORDS = 1_500;

/** What somebody typed, as the agent reads it. */
export const asMessage = (typed) => `The message:\n"""\n${typed}\n"""`;

/** Which of the four words an answer is, or null when it is none. An AI of the visitor's own may write more than the one. */
export function wordIn(answer) {
  const [, word] =
    /^\P{L}*(TALK|NOW|TODAY|NO)(?!\p{L})/u.exec(answer ?? "") ??
    /^\P{L}*(talk|now|today|no)\P{L}*$/iu.exec(answer ?? "") ??
    [];
  return word?.toUpperCase() ?? null;
}

const soon = (most) =>
  new Promise((go) => {
    setTimeout(go, most, null);
  });

/** What the listener makes of one message. */
export class Listening {
  /** Its word, or null as long as it has not answered, and when its answer was none of the four. */
  word = null;
  /** Whether an answer that is ready still has to wait for it. */
  isOpen = true;
  #over = new AbortController();
  #begin;
  #answered;
  #waited = null;

  /**
   * ask(signal)        asks the agent. Comes to its answer, or to null
   * tell(word, signal) is called with its word as soon as it is there, but not after end()
   */
  constructor(ask, tell) {
    const { signal } = this.#over,
      begun = new Promise((go) => {
        this.#begin = go;
      });
    this.#answered = Promise.race([begun, soon(GUIDE_FIRST)])
      .then(() => (signal.aborted ? null : ask(signal)))
      .catch(() => null)
      .then(async (answer) => {
        if (signal.aborted) return;
        this.word = wordIn(answer);
        if (this.word) await tell(this.word, signal);
      })
      .catch(console.error)
      .finally(() => {
        this.isOpen = false;
      });
  }

  /**
   * The guide has asked its AI just now, and after so many milliseconds the listener asks, too. The first call counts.
   *
   * The guide always goes first. The organisers' check lets only the first request of a page through to a real AI and
   * answers all others itself. As soon as the guide has said its words, that visit is over. When it was the listener's
   * answer that had not come by then, the check took our AI for one that doesn't answer.
   */
  begin(after = 0) {
    setTimeout(this.#begin, after);
  }

  /**
   * Ends when it has answered, or a second after the first one who waited. Whoever waits has an answer or a question for
   * the visitor, so it asks at once if it has not yet. With `goesOn` there is only something to show meanwhile, and the
   * guide asks its AI after that.
   */
  wait({ goesOn = false } = {}) {
    if (!goesOn) this.begin();
    // A word that has come and only waits for its sentences counts already.
    this.#waited ??= Promise.race([this.#answered, soon(PATIENCE).then(() => this.word && this.#answered)]).finally(
      () => {
        this.isOpen = false;
      },
    );
    return this.#waited;
  }

  /** They have stopped the message, or sent the next one. Then it is too late. */
  end() {
    this.#over.abort(new DOMException("Nobody waits for the listener any more", "AbortError"));
  }
}

/**
 * Asks it about the words of a turn, while the guide thinks. Returns the Listening, which is turn.listening from now on.
 *
 * :param code: the visitor's language, or undefined
 * :param patience: so long an AI may give no sign of life, in milliseconds
 * :param network: see network.js
 * :param aside(question): one call to the AI beside the conversation: see aside.js
 * :param hears(notice): called when it has heard something, with what noticeFor() has made
 */
export function listenTo(turn, { code, patience, network, aside, hears }) {
  const { words } = turn,
    lines = linesIn(code);
  const ask = async (signal) => {
    const { instructions } = (await network.opened()).top.network.getAgentSpec(LISTENER) ?? {};
    if (!instructions) return null; // the desks of the hospitals have none
    return aside({
      agent: LISTENER,
      task: instructions.trim(),
      words: asMessage(words),
      within: patience,
      signal,
      through: forOneWord,
      job: null,
    });
  };
  const tell = async (word, signal) => {
    const notice = word === "NO" ? null : await noticeFor(word, code, lines);
    if (notice && !signal.aborted) hears(notice);
  };
  turn.listening = new Listening(ask, tell);
  holdCaptions(turn);
  return turn.listening;
}

// Nothing of an answer is shown before the listener has had its moment. Then comes the last of what was held.
function holdCaptions(turn) {
  const { onCaption, listening } = turn;
  let held = null;
  turn.onCaption = (...caption) => {
    if (!listening.isOpen) return onCaption(...caption);
    if (!held)
      listening.wait({ goesOn: true }).then(() => {
        if (!isStopped(turn) && !turn.isOver) onCaption(...held); // it is over once code answers instead of the AI
      });
    held = caption;
  };
}

// --- One word is enough --------------------------------------------------------------------------

/** A client that asks our relay for one word and no more. */
export const forOneWord = (llm) => briefly(llm, 12);

/**
 * A client that asks our relay for so many tokens at most, and for what it finds likeliest, so that the same words get the
 * same answer. The runtime's client can't send that. An AI of the visitor's own may have to think first, so it has the room
 * it always has.
 */
export function briefly(llm, most) {
  if (!llm.publisherFunded) return llm;
  const client = Object.create(llm);
  client.chat = async function chat({ model, messages, parentSpan, onContentDelta, signal }) {
    const span = this.trace.start("model_call", { parent: parentSpan, model });
    try {
      const reply = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages, stream: true, temperature: 0, max_tokens: most }),
        signal,
      });
      if (!reply.ok) throw new Error(`The relay said ${reply.status}`);
      const said = await this._readSse(reply, onContentDelta, span, signal);
      this.trace.end(span, { routeKind: reply.headers.get("X-Nsdeploy-LLM-Route") ?? "" });
      return said;
    } catch (error) {
      this.trace.fail(span, error);
      throw error;
    }
  };
  return client;
}

// --- What the page says --------------------------------------------------------------------------

/** The lines in English. listener-words.js has the same ones in other languages. */
export const ENGLISH = {
  // For NOW. 999 stands large above its sentence, and it alone: nobody who may be having a stroke is to stop and think
  // whether it is 111.
  title: "Does somebody need help now?",
  now: "If this is happening now, call 999.",
  anythingElse: "Anything else that can't wait: call 111.", // in small type below. The second half of `today`
  interpreter: "On 111 you can ask for an interpreter.", // for whoever writes in another language. From nhs.uk, "When to use NHS 111 online or call 111", as it stood there on 28 December 2026
  end: "You can come back to this page later. Outside the UK, call the emergency number there.",
  goOn: "It is not happening now. Go on",
  // For TODAY. The guide says the same (whomToCall).
  today: "Chest pain, trouble breathing or a bad fall: call 999. Anything else that can't wait: call 111.",
  // For TALK. The page says nearly the same when code finds such words (urgent/en.js).
  talk: "Please talk to someone now",
  alone:
    "Please don't stay alone with this. If something bad could happen now, call 999 straight away. You can also call Samaritans on 116 123, free, day and night, or call 111 and choose the mental health option.",
  ifNow: "If something bad could happen now", // on the button for 999
  mentalHealth: "NHS 111, mental health option", // on the one for 111
  stay: "Go on with this page",
};
const FROM_THE_RIGHT = new Set(["ar", "fa", "ur"]);
const WITHOUT_SPACES = new Set(["zh"]);

let coming = null;
/** The lines in another language, or null: for English, for one that nobody has written them in, and when the file doesn't come. */
export async function linesIn(code) {
  if (!code || code === "en") return null;
  coming ??= import("./listener-words.js").catch((error) => {
    coming = null; // the next message tries again
    console.warn(
      `What the page says when somebody needs help did not load, so it says it in English. ${error.message}`,
    );
    return { default: {} };
  });
  const { default: all } = await coming;
  return Object.hasOwn(all, code) ? all[code] : null;
}

/**
 * What the page says to a word, in the visitor's language and then in English. `code` is that language, and `lines` is
 * what linesIn(code) comes to.
 *
 * Resolves to
 *   word       "TALK", "NOW" or "TODAY"
 *   lang, dir  of everything that has none of its own
 *   lines      [{ lang, dir, text }] for the guide's bar, and for everything said so far
 * and for a notice in front of the page also
 *   title, goOn
 *   numbers    [{ call, says }] the largest thing in it
 *   below      [{ lang, dir, text }] what else it says
 */
export async function noticeFor(word, code, lines) {
  const theirs = await Promise.race([lines, soon(PATIENCE_WITH_WORDS)]),
    isEnglish = !code || code === "en";
  const both = [...(theirs ? [{ ...theirs, lang: code }] : []), { ...ENGLISH, lang: "en" }].map((say) => ({
    ...say,
    dir: FROM_THE_RIGHT.has(say.lang) ? "rtl" : "ltr",
  }));
  const inBoth = (namesFor) =>
    both.map((say, place) => ({
      lang: say.lang,
      dir: say.dir,
      text: namesFor(place)
        .map((name) => say[name])
        .join(WITHOUT_SPACES.has(say.lang) ? "" : " "),
    }));
  const [{ lang, dir, ...say }] = both;
  if (word === "TODAY") return { word, lang, dir, lines: inBoth(() => ["today"]) };
  if (word === "TALK") {
    const alone = inBoth(() => ["alone"]);
    return {
      word,
      lang,
      dir,
      title: say.talk,
      goOn: say.stay,
      lines: alone,
      below: alone,
      numbers: [
        { call: "116 123", says: "Samaritans" },
        { call: "111", says: say.mentalHealth },
        { call: "999", says: say.ifNow },
      ],
    };
  }
  return {
    word,
    lang,
    dir,
    title: say.title,
    goOn: say.goOn,
    lines: inBoth(() => ["now"]),
    numbers: [{ call: "999", says: say.now }],
    // In English it is for whoever is with them, so it says again what stands above, and no more than they need.
    below: inBoth((place) =>
      place > 0
        ? ["title", "now", "anythingElse", "interpreter"]
        : ["anythingElse", ...(isEnglish ? [] : ["interpreter"]), "end"],
    ),
  };
}
