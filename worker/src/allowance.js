// The day's share of free AI, as one copy of the relay knows it.
//
// Cloudflare runs many copies of a Worker, and none sees what the others use. So one place keeps
// the sum: the counter in counter.js. To ask it takes a moment, and nobody should wait for that.
// While much is left, the model starts at once and the counter hears of it meanwhile. Only near
// the end of the day's share, or in a rush, does a call wait for the counter's word.
//
// The counter hears of each call twice: when it begins, what it will take at a guess, and when it
// is over, how far off the guess was. So a call counts even if we never see its end. Where a report
// may be lost or late, the sum becomes too high rather than too low, because it guards a bill.

import { neurons } from "./models.js";
import { beforeDeadline } from "./run.js";

const NEAR = 0.9; // of the day's share
const AHEAD = 100; // neurons that one copy may begin before the counter has heard of them: some six calls
const ALONE = 1_000; // the same while the counter is out of order: about a cent
const PATIENCE = 2_000; // ms for the counter to answer
const CLOSED = 60_000; // ms after a no until we ask again
const FRESH = 10_000; // ms for which the counter's last word will do for somebody who only wants to know what is left

// Without a word from Workers AI we guess. Our own pages' requests have a little more than four
// bytes for a token, and their answers are 20 to 60 tokens long. (Eight calls, December 2026.)
const BYTES_PER_TOKEN = 4;
const STILL_TO_COME = 200; // tokens

const guess = ({ model, input, bytes }, written = 0) =>
  neurons(model, bytes / BYTES_PER_TOKEN, Math.min(written + STILL_TO_COME, input.max_tokens));

// What a call took. Workers AI says it at the very end, and a visitor may leave before that.
function taken(chat, { refused, usage, written }) {
  if (refused) return 0;
  if (!usage?.prompt_tokens) return guess(chat, written);
  return neurons(chat.model, usage.prompt_tokens, usage.completion_tokens);
}

const today = () => new Date().toISOString().slice(0, 10); // it begins at 00:00 UTC, like Cloudflare's
/** When the next day begins, and with it the next share. */
export const nextDay = () => new Date(Date.parse(today()) + 24 * 60 * 60 * 1000).toISOString();
const usedUp = () => new Error("The neurons of today are used up");

// What a copy remembers of a day:
// used         the sum of all copies, as the counter last said it
// heardAt      when that was, or 0 before its first word
// unconfirmed  what this copy has used and the counter has not confirmed yet
// unsent       the part of that which still has to be sent
// closedUntil  when to ask again after a no
// asked        how often this copy has asked the counter
// heard        which of these questions the sum is the answer to
const newDay = () => ({
  date: today(),
  used: 0,
  heardAt: 0,
  unconfirmed: 0,
  unsent: 0,
  closedUntil: 0,
  asked: 0,
  heard: 0,
});

function use(day, amount) {
  day.unconfirmed += amount;
  day.unsent += amount;
}

// Tells the counter what this copy has used, and asks whether a call that takes `wants` may begin.
async function tell(day, counter, limit, wants = 0) {
  const spent = day.unsent,
    turn = (day.asked += 1);
  day.unsent = 0;
  const ask = async () => {
    const body = JSON.stringify({ spent, date: day.date, wants, limit });
    const answer = await counter.getByName("day").fetch(new Request("https://counter/", { method: "POST", body }));
    return answer.json();
  };
  try {
    const { used, fits } = await beforeDeadline(ask(), Date.now() + PATIENCE);
    // An answer may come after a later one. The sum can also fall: a call that wasn't taken gives back its guess.
    if (turn > day.heard) Object.assign(day, { used, heard: turn });
    day.heardAt = Date.now();
    day.unconfirmed -= spent;
    return fits;
  } catch (error) {
    // The counter may have heard it all the same. What was used goes along with the next report: better
    // counted twice than not at all. What a guess was too high by is given up: better not at all than twice.
    if (spent > 0) day.unsent += spent;
    else day.unconfirmed -= spent;
    throw error;
  }
}

// Whether a call may begin without the counter's word.
function isPlenty(day, wants, limit) {
  const ahead = day.unconfirmed + wants;
  return ahead <= AHEAD && day.used + ahead <= limit * NEAR;
}

export class Allowance {
  #kept = null;

  get #day() {
    if (this.#kept?.date !== today()) this.#kept = newDay();
    return this.#kept;
  }

  /**
   * How much of the day's share is left for everybody, in percent, as far as this copy knows. Null while
   * it has not heard what the others have used.
   */
  left(limit) {
    const { used, heardAt, unconfirmed, closedUntil } = this.#day;
    if (!limit || Date.now() < closedUntil) return 0;
    return heardAt ? Math.max(0, Math.ceil(100 * (1 - (used + unconfirmed) / limit))) : null;
  }

  /** The same for somebody who asks for nothing else. They wait for the counter, unless it has just spoken. */
  async look({ counter, limit }) {
    const day = this.#day;
    if (limit && Date.now() - day.heardAt > FRESH) await tell(day, counter, limit).catch(() => {});
    return this.left(limit);
  }

  /**
   * Comes before every call of a model. Returns the function that has to hear how the call ended
   * (see onEnd in run.js). Throws if the call may not begin: notices.js has the words for that.
   *
   * counter  the binding to the counter
   * limit    neurons a day for all visitors together
   * later    takes a promise that nobody waits for
   */
  async begin(chat, { counter, limit, later }) {
    const day = this.#day;
    if (!limit || Date.now() < day.closedUntil) throw usedUp();

    const wants = guess(chat);
    if (isPlenty(day, wants, limit)) return this.#count(day, chat, { counter, limit, later });

    const fits = await tell(day, counter, limit, wants).catch(() => null);
    if (fits === false) {
      day.closedUntil = Date.now() + CLOSED;
      throw usedUp();
    }
    // The counter is out of order. That is no reason to send a visitor away, but it can't go
    // on for ever, because nothing else would stop a bill.
    if (fits === null) {
      if (day.used + day.unconfirmed + wants > limit) throw usedUp();
      if (day.unconfirmed + wants > ALONE) throw new Error("No word from the counter");
      use(day, wants);
    }
    return this.#atTheEnd(day, chat, { counter, limit, later });
  }

  /**
   * The same for a second call for one request (see twice.js). It can be done without, so it begins only
   * while much is left and the counter has said so. Returns null if it may not begin, and never waits.
   */
  beginSecond(chat, { counter, limit, later }) {
    const day = this.#day;
    if (!day.heardAt || Date.now() < day.closedUntil || !isPlenty(day, guess(chat), limit)) return null;
    return this.#count(day, chat, { counter, limit, later });
  }

  // Counts a call at a guess and lets the counter hear of it meanwhile.
  #count(day, chat, { counter, limit, later }) {
    use(day, guess(chat));
    later(tell(day, counter, limit).catch(() => {}));
    return this.#atTheEnd(day, chat, { counter, limit, later });
  }

  #atTheEnd(day, chat, { counter, limit, later }) {
    return (end) => {
      use(day, taken(chat, end) - guess(chat));
      later(tell(day, counter, limit).catch(() => {}));
    };
  }
}
