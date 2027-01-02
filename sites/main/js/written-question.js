// Looks through what our go-between has written (go-between.js), before anybody sees it. It has read what strangers wrote
// on their website, so nothing of it is trusted. "For this you'd have to …" is a sentence of ours, and so is the question
// on the slip below it. Both can only be about something that a body does, and both about the same.
//
// So every word has to be one of these. With a free one among them, a stranger could make us say "step in front of a
// train". None of them is a number, a name, an address, an order or a "not".

/** What a body does, in everyday words. Which of these something asks of it is not in our code: the go-between finds that out. */
const MOVES =
  "balance|bend|bowl|carry|climb|crawl|crouch|cycle|dance|dig|drive|fly|get (?:down|in|into|off|on|onto|out|over|up)|go (?:down|up)|hike|hold|jog|kneel|lean|lie (?:down|flat|on)|lift|move|paddle|pedal|pick up|press|pull|push|put on|reach|ride|row|run|sail|sit|skate|ski|sleep|squat|stand|stay on|step|stoop|stretch|swim|swing|throw|turn|twist|wade|walk";
/** What may stand beside it: how, where, how far and how long, */
const BESIDE =
  "a|again|all|an|and|around|back|backwards|carefully|cold|comfortably|day|deep|down|downhill|every|far|fast|feet|for|forwards|from|gently|hard|heavy|help|high|in|into|light|long|low|many|moving|narrow|of|on|onto|or|out|over|overhead|quickly|rough|safely|short|sideways|slippery|slowly|soft|steep|still|straight|the|to|uneven|up|uphill|upright|weights|wet|without";
/** and with what, one or many. */
const THINGS =
  "arm|bag|ball|bank|bench|bicycle|bike|boat|boot|box|bus|car|carpet|chair|cushion|distance|floor|foot|grass|ground|hand|hill|horse|hour|ice|knee|ladder|leg|load|mat|mile|mountain|mud|path|pedal|period|pew|plane|pool|queue|rock|sand|seat|shoe|side|slope|snow|sock|stair|step|stile|stone|stool|thing|time|tool|train|water";
const WORD = `(?:${MOVES}|${BESIDE}|(?:${THINGS})(?:e?s)?)`,
  NEEDS = new RegExp(`^(?:${MOVES})(?: ${WORD})*$`),
  ASKS = new RegExp(`^(?:When|How|How soon|How long) can people(?:,? ${WORD})+$`);
/** So many characters have room in one line each, and so many it takes at most for its three lines. */
const MOST = { needs: 30, question: 90, all: 300 };

/**
 * What it has written, as { needs, desk, question }. Null when it has found nothing to ask, and when anything is wrong.
 *
 * :param said: its words: see ../agents/hundred.hocon
 * :param joint: the visitor's own, "knee" or "hip"
 * :param name: the name of the website whose answer it has read
 */
export function questionIn(said, { joint, name }) {
  if (said.length > MOST.all) return null;
  const after = (title) => new RegExp(`^${title}: *(.*?)[.?]*$`, "m").exec(said)?.[1] ?? "";
  const needs = after("NEEDS").replace(/^[A-Z]/, (letter) => letter.toLowerCase()),
    desk = after("ASK").toLowerCase(),
    asks = after("QUESTION").replace(/ after (?!.* after ).*$/, "");
  const isAbout = (move) => new RegExp(`\\b${move}\\b`).test(asks);
  // Our code knows best whose joint it is, so the end of the question is always ours.
  const question = `${asks} after a new ${joint}?`;
  // Their length comes first: with "step step step …" the patterns would keep the page busy for hours.
  return needs.length <= MOST.needs &&
    question.length <= MOST.question &&
    NEEDS.test(needs) &&
    ASKS.test(asks) &&
    ["recovery", "evidence"].includes(desk) &&
    needs.match(new RegExp(`\\b(?:${MOVES})\\b`, "g")).some(isAbout) &&
    !`${needs} ${question}`.toLowerCase().includes(name.toLowerCase())
    ? { needs, desk, question }
    : null;
}
