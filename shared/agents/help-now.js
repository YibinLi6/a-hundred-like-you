// Whether somebody needs help now, and what the page has told them about it.
//
// Two look for that. Code knows the signs in ten languages (urgent.js), and Agents asks it before anything goes out.
// The listener is an agent with that one job, and reads the same words while the guide thinks (listener.js).

import { listenTo } from "./listener.js";
import { patienceWith } from "./patience.js";

export class HelpNow {
  #page;
  #waiting = null; // what the last notice was about, as { words, alone }, until they write something else
  #listening = null; // what the listener makes of the last message

  /**
   * page.turn()       the message under way, or null: see turn.js
   * page.language()   { code, name } of the visitor's language, or null
   * page.aside(question)      one call to the AI beside the conversation: see aside.js
   * page.emit(name, detail)
   * page.keys, page.network, page.said   see setup.js, network.js and transcript.js
   */
  constructor(page) {
    this.#page = page;
  }

  /** They have written something else, or the same words again after the notice: then isWarned is true. */
  nextMessage({ isWarned }) {
    if (!isWarned) this.#waiting = null;
    this.stop(); // it was about the message before
    this.#listening = null;
  }

  /** The notice about these words is on the page. `alone` is true when they are about wanting to die. */
  noticed(words, alone) {
    this.#waiting = { words, alone };
  }

  /** The words that the last notice was about, for whoever has read it and wants to go on. */
  get words() {
    return this.#waiting?.words;
  }

  /**
   * Whether these are the very words that the notice about wanting to die was about. Nothing sends them once more but the
   * visitor. Whoever does has read it, meant something else, and gets an answer.
   */
  isAskedAgain(text) {
    return Boolean(this.#waiting?.alone) && this.#waiting.words === String(text ?? "").trim();
  }

  /** What the listener has heard: "TALK", "NOW", "TODAY" or "NO". null while it has not answered, and when nobody asked it. */
  get heard() {
    return this.#listening?.word ?? null;
  }

  /** Gives the words of a turn to the listener. */
  listen(turn) {
    const { keys, network, language, aside, said } = this.#page;
    this.#listening = listenTo(turn, {
      code: language()?.code,
      patience: patienceWith(keys.current).silence,
      network,
      aside,
      // With whomToCall the guide's answer may have said the same before.
      hears: (notice) => !said.has(notice.lines[0].text) && this.#tell(notice, turn),
    });
  }

  // What the page says comes at once, however long the guide still needs, and also when its answer was there first. When
  // somebody writes that they want to die, the guide's answer does not come any more, and one that was there first goes.
  // Nor does any other that is on its way by then, such as that of a desk.
  #tell(notice, turn) {
    const { said, emit, network } = this.#page,
      { word, lines } = notice;
    emit("heard", notice);
    for (const { lang, text } of lines) said.said("page", [{ type: "text", text, lang }], { heard: word });
    if (word !== "TALK") return;
    this.noticed(turn.words, true);
    this.#page.turn()?.stop();
    network.forget(turn.words);
  }

  /** Gives the listener its moment to answer. */
  async wait() {
    await this.#listening?.wait();
  }

  /** Nobody waits for the listener any more. */
  stop() {
    this.#listening?.end();
  }
}
