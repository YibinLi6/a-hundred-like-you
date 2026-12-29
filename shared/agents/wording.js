// What the visitor gets to read of an AI's words: a caption of two sentences, checked by the guard, in their language.
// Where the words may not stand, the site says something else instead.

import { completeSentences, plainText } from "../guard/plain-text.js";
import { referencesIn } from "../guard/references.js";
import { isCall } from "./ai-requests.js";
import { captionOf, gapAfter, joined, sentencesOf } from "./caption.js";
import { areReady, fetchChecks, guard, leavesAlone, whenReady, why } from "./checks.js";
import { callsForHelp } from "./help.js";
import { isEnglish } from "./language.js";
import { notHarmless } from "./no-advice.js";
import { asParts } from "./transcript.js";
import { inLanguages, toTranslate, translate, withoutQuotes } from "./translation.js";
import { withLinks } from "./with-links.js";

const isForeign = (language) => language !== null && language.code !== "en";

export class Wording {
  #options;
  #page;

  /**
   * options            what the site brings: guardData and instead count here (see site-options.js)
   * page.turn()        the message under way, or null: see turn.js
   * page.language()    { code, name } of the visitor's language, or null
   * page.typedIn()     the same, but only what they have typed counts
   * page.finished(said)   the last look at the words before the guard has them
   * page.log           see log.js
   */
  constructor(options, page) {
    this.#options = options;
    this.#page = page;
  }

  /** A text as the guard lets it stand: the parts of a caption. It may say what the visitor has been told in this turn. */
  guarded(text, turn) {
    return this.#guard(this.#page.finished(text), text, turn);
  }

  #guard(said, text, { told, links }) {
    const data = this.#options.guardData();
    const ours = said === text ? [] : [said];
    return withLinks(
      guard(said, { ...data, told: [data.told, ...told.map((report) => report.text), ...ours].join("\n") }),
      links,
    );
  }

  /**
   * A sentence of the page's own as the parts of a caption. A figure in it stands there as a reference. What went `wrong`
   * is a sentence of its own in front, because the page can say it in the visitor's language (see parts.js).
   */
  async ofThePage(text, turn, wrong = "") {
    const hasFigures = referencesIn(text).length > 0;
    if (hasFigures) await whenReady();
    const parts = hasFigures ? this.guarded(text, { ...turn, told: [{ text }] }) : asParts(text);
    return wrong ? [...asParts(wrong), ...asParts(" "), ...parts] : parts;
  }

  /** Shows what the guide has written so far, whole sentences at a time. */
  goOn(text) {
    const turn = this.#page.turn();
    // What a guide says before its first tool call is a guess about the result.
    if (!turn || turn.abort.signal.aborted || (turn.steps < 2 && !turn.settled)) return;
    turn.written += text;
    if (isCall(turn.written)) return;
    if (!areReady()) {
      turn.isWaiting ??= whenReady().then(() => {
        turn.isWaiting = null;
        if (turn === this.#page.turn()) this.goOn("");
      });
      return;
    }
    const whole = captionOf(completeSentences(plainText(turn.written)), turn.words);
    if (!whole || whole === turn.shown || !this.#mayStand(whole, turn)) return;
    turn.shown = whole;
    turn.onCaption(this.guarded(whole, turn), { final: false });
  }

  /** The guide's own words when it is done, as a caption, or what the site says instead. */
  async lastWord(content, { ask, turn }) {
    const said = isCall(content) ? "" : captionOf(content, turn.words);
    await fetchChecks(said); // "Answer me in French, please."
    await whenReady();
    if (said && this.#mayStand(said, turn))
      return this.#leavesAlone(said, turn) ? joined([said, this.#notHarmless()]) : said;
    const instead = this.#instead(said, turn);
    const entry =
      instead &&
      this.#page.log.entries.findLast(({ kind, reply }) => kind === "model" && reply?.text && !reply.calls.length);
    if (entry) entry.isUnsaid = true; // the visitor never gets to read it
    return this.inTheirLanguage({ text: instead ?? said }, { ask, turn });
  }

  // Whether the guide's own words can be shown: nothing it may never say, and in the visitor's
  // language. That somebody should call for help is always shown: the guide may see a sign that
  // urgent.js has no phrase for.
  #mayStand(caption, turn) {
    if (this.#instead(caption, turn)) return false;
    return callsForHelp(caption) || !isForeign(this.#page.language()) || !isEnglish(withoutQuotes(caption));
  }

  // Whether somebody who told of a numb foot hears from nobody but an AI: see guard/alone.js. An answer with
  // goals, a desk or a figure in it stands, and so does one after the notice about urgent signs.
  #leavesAlone(said, turn) {
    return turn.isWarned || turn.told.length || referencesIn(said).length ? null : leavesAlone(said, turn.words);
  }

  // What the site says instead of these words, or null when they may stand. That somebody should call
  // for help is never lost with the rest. It stays in the history, which the AI reads. So it is about the words as the AI wrote
  // them: what finished() makes of them depends on the taps.
  #instead(said, turn) {
    const insteadOf = (text) => {
      const isStruck = (kind) =>
        this.#guard(text, text, turn).some((part) => part.type === "struck" && (!kind || part.why === why[kind]));
      return this.#options.instead[turn.agent]?.(text, { isStruck }) ?? null;
    };
    const [instead, calls] = [insteadOf(said), sentencesOf(said).filter(callsForHelp)];
    if (!instead && this.#leavesAlone(said, turn) === "judged") return this.#notHarmless();
    if (!instead || !calls.length || callsForHelp(instead)) return instead;
    const fine = calls.filter((sentence) => !insteadOf(sentence));
    return fine.length ? joined([instead, ...fine]) : this.#notHarmless();
  }

  #notHarmless() {
    return notHarmless(this.#page.typedIn()?.code);
  }

  /**
   * A text of our own in the visitor's language. What is English in it stands there until the translation has come. What
   * the page shows anyway (isSeen) is not worth the wait. `leads` is what is in their language already.
   */
  async inTheirLanguage({ text, isSeen = false, leads = [] }, { ask, turn }) {
    const language = this.#page.language(),
      open = !isSeen && isForeign(language) && toTranslate(text, leads);
    if (!open) return text;
    await whenReady();
    turn.abort.signal.throwIfAborted();
    turn.onCaption(this.guarded(text, turn), { final: false });
    const translated = await translate(open, language, ask);
    return translated ? joined([open.head, translated, open.tail]) : text;
  }

  /**
   * The same text when no AI puts it into their language: { text, parts, note }. What is English in it is marked, and
   * `note`, a sentence of the site, says why it is.
   */
  inEnglish({ text, isSeen, leads }, turn, note) {
    const whole = this.guarded(text, turn),
      pieces = isForeign(this.#page.language()) && !isSeen ? inLanguages(text, leads) : [];
    if (pieces.every(({ isReady }) => isReady)) return { text, parts: whole };
    if (whole.some(({ type }) => type === "struck"))
      return { text: joined([text, note]), parts: [...whole, ...asParts(` ${note}`)], note };
    // The guard found nothing wrong with the whole. A piece alone can lack the source that stands in the next one.
    const parts = pieces.flatMap(({ text: piece, isReady }) => [
      ...this.guarded(piece, turn).map((part) =>
        part.text && !part.url ? { type: "text", text: part.text, ...(!isReady && { lang: "en" }) } : part,
      ),
      ...asParts(gapAfter(piece)),
    ]);
    return { text: joined([text, note]), parts: [...parts, ...asParts(note)], note };
  }
}
