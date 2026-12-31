// Every model call that the runtime makes for our agents, and what becomes of it. Often no model is needed: the page
// knows the answer, only one tool makes sense, or a report is there that goes to the visitor as it is. Else the model
// gets what it needs to see, and its reply is made fit to run.
//
//   take()             where every call comes in
//   #withoutAModel()   what the guide does before any tool is on offer
//   #answered()        its last words, when a report is there already
//   #written()         the model's reply

import { startOf, joined } from "./caption.js";
import { whenReady } from "./checks.js";
import { askDesk } from "./desk-calls.js";
import { shortOf } from "./other-sites.js";
import { inPlainText, newReport, tidy, toolsUsed } from "./steps.js";
import {
  calling,
  callOf,
  described,
  offeredFor,
  oncePerStep,
  onlyOffered,
  prepared,
  saying,
  toolNamed,
  withoutMissing,
} from "./step-tools.js";
import { alreadyTold } from "./told.js";
import { inBrief, inTheirOrder, isStopped, whyDown } from "./turn.js";

const CAPTION = 2; // sentences

export class ModelCalls {
  #options;
  #requests;
  #wording;
  #turn;

  /**
   * options   what the site brings: see site-options.js
   * requests  sends them: see ai-requests.js
   * wording   what the visitor gets to read of a reply: see wording.js
   * turn()    the message under way, or null: see turn.js
   */
  constructor({ options, requests, wording, turn }) {
    this.#options = options;
    this.#requests = requests;
    this.#wording = wording;
    this.#turn = turn;
  }

  /**
   * One call of the runtime. Returns the reply it goes on with.
   *
   * :param place: { isTop, stopped }. isTop is true for our own agents, and stopped is a signal: nobody waits any more
   *     for the site whose agent asks
   */
  async take(llm, call, { isTop, stopped }) {
    if (call.aside)
      return this.#requests.send(call.through?.(llm) ?? llm, call, {
        messages: call.messages,
        tools: [],
        quiet: true,
        turn: null,
        ...call.aside,
      });
    stopped?.throwIfAborted(); // the agents of that site may still be at the message before this one
    const turn = this.#turn();
    if (!turn || isStopped(turn)) throw new DOMException("This message is over", "AbortError");
    const {
      agent = "",
      network = "",
      origin = "",
      isTopFrontMan = false,
    } = llm.trace?.spans.get(call.parentSpan) || {};
    const ask = (messages, tools, more) =>
      this.#requests.send(llm, call, { messages, tools, turn, agent, network, origin, stopped, ...more });
    if (isTop) return this.#ourAgent({ call, agent, ask, turn, isGuide: isTopFrontMan });
    if (turn.isDown) throw whyDown(turn); // it has just failed another desk
    return askDesk(call, ask);
  }

  // One step of an agent of ours: the guide, which answers the visitor, or a specialist that it has sent.
  async #ourAgent(step) {
    const { call, agent, turn, isGuide } = step;
    const news = newReport(call.messages);
    if (news) {
      turn.told.push({ text: news.text, minor: news.more, isSeen: news.isSeen });
      turn.settled ||= !news.more;
    }
    // A specialist with a report is done. Another model call would only repeat it.
    if (news && !isGuide) return saying(news.text);
    const { again } = turn;
    turn.again = null;
    const ready = isGuide && this.#withoutAModel(step, toolNamed(again, call.tools));
    if (ready) return ready;

    const settled = isGuide && turn.settled;
    const { offered, last } = offeredFor(call, { offer: this.#options.offer[agent], settled });
    const tools = this.#described(offered);
    const insists = (said) => (last ? null : this.#insistsOn(agent, call, tools, said));
    const only = tools.length === 1 && insists();
    if (only) return this.#prepared(calling([only]), tools, turn);
    if (isGuide && turn.isDown) throw whyDown(turn); // what code has brought is there, and nobody waits for more
    // What an action, a desk or the page itself has for the visitor is the answer, word for word.
    // A model would only repeat it, and nobody should wait for that.
    const report = inBrief(turn);
    if (isGuide && last && report.text) return this.#answered(report, step);

    const reply = await this.#written(step, { tools, last });
    const missing = !reply.toolCalls.length && insists(reply.content);
    if (missing) return this.#prepared({ ...reply, content: "", toolCalls: [missing] }, tools, turn);
    if (!isGuide) return this.#prepared(reply, tools, turn);
    // One that would rather talk than go on to another desk says nothing new.
    if (!reply.toolCalls.length && report.text) return saying(await this.#wording.inTheirLanguage(report, step));
    if (last || !reply.toolCalls.length)
      return { ...reply, content: await this.#wording.lastWord(reply.content, step), toolCalls: [] };
    return this.#prepared({ ...reply, toolCalls: oncePerStep(reply.toolCalls) }, tools, turn);
  }

  // What the guide does before any tool is on offer: a reply without a model, or null.
  #withoutAModel({ call, agent, turn }, again) {
    // The desks could not even try. That is no fault of theirs, and the visitor should know whose it is.
    if (turn.broken && !turn.answered.size) throw turn.broken;
    this.#nextStep(turn, agent, call.messages);
    // The visitor has said yes to these words, so they go out as they are, and as long as they are.
    if (turn.agreed && turn.steps === 1)
      return calling(turn.agreed.map(({ tool, request }) => callOf(toolNamed(tool, call.tools), { request })));
    // They meant another site for a link slot. The same call goes out again, and asks which one.
    return again
      ? this.#prepared(calling([callOf(again, { request: turn.words })]), this.#described([again]), turn)
      : null;
  }

  // The guide goes on. At its first step the page may know the answer, and at the second one what to say to another
  // question that came with the first.
  #nextStep(turn, agent, messages) {
    Object.assign(turn, { agent, steps: turn.steps + 1, written: "" });
    if (turn.agreed) {
      inTheirOrder(turn);
      turn.settled = true; // after the replies there is nothing left to do
      return;
    }
    const { known, besides } = this.#options,
      isFirst = turn.steps === 1;
    const own = isFirst ? known[agent]?.() : turn.steps === 2 && besides[agent]?.(toolsUsed(messages).used);
    if (own?.ask) turn.besides = own;
    if (!own || own.ask) return;
    const { text, site } = own.text ? own : { text: own };
    turn.told.push({ text, ...(!isFirst && { brief: startOf(text) }) });
    if (site?.url) turn.links.set(shortOf(site), site.url);
    turn.settled = true;
  }

  // The report, in the visitor's language, and the AI's answer to the question that came with it, if one did.
  async #answered(report, step) {
    const said = await this.#wording.inTheirLanguage(report, step);
    const { besides } = step.turn;
    return saying(besides ? await this.#withAnswer(said, besides, step) : said);
  }

  async #withAnswer(said, { ask: question, orElse }, { call, agent, ask, turn }) {
    const start = startOf(said, 1);
    await whenReady();
    turn.abort.signal.throwIfAborted();
    turn.onCaption(this.#wording.guarded(start, turn), { final: false });
    const messages = this.#withContext([call.messages[0], { role: "user", content: question }], agent);
    const reply = await ask(messages, [], { brief: CAPTION, quiet: true }).catch((error) => {
      if (turn.abort.signal.aborted) throw error; // they stopped it, or our free AI gave out: see ai-requests.js
      return null;
    });
    // It is checked like any answer. That the visitor has been told of their goals makes no word of it right.
    const alone = { ...turn, words: question, told: [], onCaption: () => {} };
    return joined([start, (reply && (await this.#wording.lastWord(reply.content, { ask, turn: alone }))) || orElse]);
  }

  // Asks the model. A specialist's may be too slow for something that the site can do as well.
  async #written({ call, agent, ask, turn, isGuide }, { tools, last }) {
    const [orders, ...talk] = tidy(this.#withContext(call.messages, agent), alreadyTold),
      messages = [{ ...orders, content: withoutMissing(orders.content, call.tools) }, ...talk],
      sooner = this.#options.whenSlow[agent]?.();
    const once = async () => {
      const said = await ask(messages, tools, {
        brief: isGuide ? CAPTION : 0,
        within: sooner ? AbortSignal.timeout(sooner.after) : null,
        byWords: Boolean(sooner),
      });
      return said && !last ? onlyOffered(said, tools) : said;
    };
    const reply = await once();
    if (!reply) {
      turn.told.push({ text: sooner.say, isLast: true });
      return calling([callOf(toolNamed(sooner.tool, tools), sooner.input)]);
    }
    // Small ones now and then say nothing, call a tool that isn't there, or want the same one again although they have its
    // result. Without tools the guide answers. A specialist is there for its tool.
    if (reply.content.trim() || (reply.toolCalls.length && !(isGuide && last))) return reply;
    return isGuide ? ask(inPlainText(messages), [], { brief: CAPTION }) : ((await once()) ?? reply);
  }

  // The tool call the site insists on when an agent skipped it, or null.
  #insistsOn(agent, { messages }, tools, said = "") {
    const wanted = this.#options.insist[agent]?.(toolsUsed(messages).used, said);
    const tool = wanted && toolNamed(wanted.tool, tools);
    return tool ? callOf(tool, wanted.input) : null;
  }

  #described(tools) {
    return described(tools, this.#options.toolNotes);
  }

  #prepared(reply, tools, { ours }) {
    return prepared(reply, tools, { requests: this.#options.requests, ours });
  }

  // Adds what the agent should know about the page as it is now.
  #withContext(messages, agent) {
    const at = messages.findLastIndex((message) => message.role === "user");
    const context = at < 0 ? null : this.#options.context[agent]?.(messages[at].content);
    if (!context) return messages;
    const { state = "", message } = typeof context === "string" ? { message: context } : context;
    const told = [...messages];
    told[at] = { ...told[at], content: message };
    if (state) told[0] = { ...told[0], content: `${told[0].content}\n\n${state}` };
    return told;
  }
}
