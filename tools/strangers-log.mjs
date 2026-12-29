// How often other teams' websites answer our visitors, and how fast:
//
//   node tools/strangers-log.mjs
//
// Twice a day GitHub's computers ask them on our page (tests/live/strangers.mjs, started by .github/workflows/live.yml).
// GitHub keeps a line about each try beside the run, where anybody can read it. This fetches these lines and adds them up.
// It needs no key. Without one GitHub answers 60 requests an hour for each internet connection, and this takes one for the
// list, one for each version of our code that was online, and one for each run.

import { isStarted } from "./files.mjs";
import { originsOf } from "./origins.mjs";

/** What the job in live.yml is called, and each of its notes. */
export const JOB = "other teams' websites",
  TITLE = "Other teams' websites";
const PATIENCE = 20_000; // ms, for one request
const MOST_WORDS = 80;

// --- A line about a try ------------------------------------------------------------------------------------

/**
 * Somebody else's words on one line of plain text. Letters, numbers and the signs of a sentence stay, and nothing that a
 * terminal, a page or GitHub could take for more than that: no "::", no brackets, no address to tap on.
 */
export function plain(text, most = MOST_WORDS) {
  const said = String(text)
    .replace(/[^\p{L}\p{M}\p{N}.,;:'"’‘“”()%+=?!–-]+/gu, " ")
    .replace(/:[\s:]*:/g, ":")
    .trim();
  const letters = [...said];
  return letters.length > most
    ? `${letters
        .slice(0, most - 1)
        .join("")
        .trimEnd()}…`
    : said;
}

/**
 * :param name: the website
 * :param seconds: how long it took from the tap until the page had its answer, or said that there is none
 * :param words: the first words of the answer, or null when none came
 * :param why: what else went wrong, such as our AI, or why our page could not even ask
 */
export function sayTry({ name, seconds = null, words = null, why = null }) {
  const more = why ? `: ${plain(why, 200)}` : ".";
  if (seconds === null) return `${name} was not asked${more}`;
  const time = `${seconds.toFixed(1)} s`;
  return words === null
    ? `${name} gave no answer in ${time}${more}`
    : `${name} answered after ${time}: ${plain(words)}`;
}

/** The other way round: { name, seconds, isAnswered, says }, or null when the line is about something else. `seconds` is null when our page could not ask. */
export function readTry(line) {
  const [, name, how, seconds = null, says = ""] =
    /^(\w[\w ]*?) (answered after|gave no answer in|was not asked)(?: (\d+\.\d) s)?(?:\.|: (.*))$/.exec(line) ?? [];
  if (!name || (seconds === null) !== (how === "was not asked")) return null;
  return { name, seconds: seconds && Number(seconds), isAnswered: how === "answered after", says };
}

// --- All of them together ----------------------------------------------------------------------------------

function middleOf(numbers) {
  const sorted = numbers.toSorted((one, other) => one - other),
    half = sorted.length / 2;
  return (sorted[Math.ceil(half) - 1] + sorted[Math.floor(half)]) / 2;
}

/**
 * :param tries: what readTry() has read, each with `at`, when it was
 * :return: for each website { name, tries, answers, middle, longest, silent, notAsked }. The times are those of the answers,
 *   in seconds, or null without one. `silent` are the tries without an answer. `notAsked` are those that never got to them,
 *   which was our fault, so they count as no try
 */
export function addUp(tries) {
  const inOrder = tries.toSorted((one, other) => new Date(one.at) - new Date(other.at));
  return [...Map.groupBy(inOrder, ({ name }) => name)]
    .map(([name, all]) => {
      const asked = all.filter(({ seconds }) => seconds !== null),
        times = asked.filter(({ isAnswered }) => isAnswered).map(({ seconds }) => seconds);
      return {
        name,
        tries: asked.length,
        answers: times.length,
        middle: times.length > 0 ? middleOf(times) : null,
        longest: times.length > 0 ? Math.max(...times) : null,
        silent: asked.filter(({ isAnswered }) => !isAnswered),
        notAsked: all.filter(({ seconds }) => seconds === null),
      };
    })
    .sort((one, other) => one.name.localeCompare(other.name, "en"));
}

const DAY = { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" };
const sayWhen = (at) => `${new Date(at).toLocaleString("en-GB", DAY)} UTC`;

/** What addUp() has found, in lines to read. */
export const report = (sums) =>
  sums.flatMap(({ name, tries, answers, middle, longest, silent, notAsked }) => [
    `${name}: ${tries} ${tries === 1 ? "try" : "tries"}, ${answers} ${answers === 1 ? "answer" : "answers"}.` +
      (answers > 0 ? ` Middle time ${middle.toFixed(1)} s, longest ${longest.toFixed(1)} s.` : ""),
    ...silent.map(
      ({ at, seconds, says }) => `  No answer on ${sayWhen(at)}, in ${seconds.toFixed(1)} s${says && `: ${says}`}`,
    ),
    ...notAsked.map(({ at, says }) => `  Our own page could not ask on ${sayWhen(at)}${says && `: ${says}`}`),
  ]);

// --- From GitHub -------------------------------------------------------------------------------------------

/**
 * Fetches the lines of all runs, the newest first.
 *
 * :param repository: "owner/name"
 * :return: { tries, problem }, where `problem` says in a sentence why some are missing, or is null
 */
export async function fetchTries(repository, { fetch = globalThis.fetch } = {}) {
  const tries = [];
  try {
    const ask = asking(repository, fetch);
    const { workflow_runs: runs } = await ask("actions/workflows/live.yml/runs?per_page=100");
    const query = `check_name=${encodeURIComponent(JOB)}&filter=all&per_page=100`;
    for (const version of new Set(runs.map(({ head_sha }) => head_sha))) {
      const { check_runs: jobs } = await ask(`commits/${version}/check-runs?${query}`);
      for (const { id, started_at: at, output } of jobs) {
        if (output.annotations_count === 0) continue; // it is still at work, or came to nothing
        const notes = await ask(`check-runs/${id}/annotations?per_page=100`);
        const lines = notes.filter(({ title }) => title === TITLE).map(({ message }) => readTry(plain(message, 400)));
        tries.push(...lines.filter(Boolean).map((one) => ({ ...one, at })));
      }
    }
    return { tries, problem: null };
  } catch (error) {
    return { tries, problem: error.message };
  }
}

const asking = (repository, fetch) => async (what) => {
  const response = await fetch(`https://api.github.com/repos/${repository}/${what}`, {
    headers: { Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(PATIENCE),
  });
  if (response.ok) return response.json();
  if (response.headers.get("x-ratelimit-remaining") === "0") {
    const again = new Date(Number(response.headers.get("x-ratelimit-reset")) * 1000);
    throw new Error(`GitHub answers no more requests from here before ${sayWhen(again)}.`);
  }
  throw new Error(`GitHub answered ${response.status} when asked for ${what}.`);
};

if (isStarted(import.meta)) {
  const { tries, problem } = await fetchTries(new URL(originsOf("prod").source).pathname.slice(1));
  for (const line of report(addUp(tries))) console.log(line);
  if (tries.length === 0 && !problem) console.log("Nobody has asked them yet.");
  if (problem) {
    console.log(`${problem}${tries.length > 0 ? " So older tries are missing above." : ""}`);
    process.exitCode = 1;
  }
}
