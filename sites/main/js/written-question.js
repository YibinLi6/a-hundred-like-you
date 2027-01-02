// Looks through what our go-between has written (go-between.js), before anybody sees it. It has read what strangers wrote
// on their website, so nothing of it is trusted. "For this you'd have to …" is a sentence of ours, and so is the question
// on the slip below it. Both can only be about something that a body does, and both about the same.
//
// So both have to be phrases that our code knows: what a body does, with what, where and how. A list of single words would
// not be enough. From harmless ones a stranger can put together "stand in the path of a train". Nothing here is a number, a
// name, an address, an order or a "not".

/** What a body does, in everyday words. Which of these something asks of it is not in our code: the go-between finds that out. */
const MOVES =
    "balance|bend|bowl|crawl|crouch|cycle|dance|dig|drive|fly|get (?:down|up)|go (?:down|up)|hike|jog|kneel|lean|lie (?:down|flat)|lie(?= on )|paddle|pedal|reach|ride|row|run|sail|sit|skate|ski|sleep|squat|stand|step|stoop|stretch|swim|swing|turn|twist|wade",
  WITH_THINGS = "carry|climb|hold|lift|move|press|pull|push|throw|walk";
/** How, how far and how long, */
const HOW =
  "(?:all day|backwards|carefully|comfortably|down|downhill|every day|far|fast|flat|for long|forwards|gently|high|in the cold|low|on hands and knees|overhead|quickly|safely|sideways|slowly|still|straight|up|uphill|upright|without help|(?:for )?(?:a )?long (?:distances?|periods?(?: of time)?|time|way|while)|(?:for )?(?:many )?(?:hours|miles))";
/** with what, one or many, and where. */
const THING =
    "(?:a |the )?(?:(?:cold|hard|heavy|high|long|low|many|narrow|rough|slippery|soft|steep|uneven|wet)(?:,| and| or)? )*(?:bag|bank|bench|boot|box|carpet|chair|cushion|floor|grass|ground|hill|ice|ladder|load|mat|mountain|mud|pew|pool|queue|rock|sand|seat|shoe|slope|snow|sock|stair|step|stile|stone|stool|thing|tool|water|weight)(?:e?s)?",
  WHERE = `(?:down|from|in|on|over|up|up and down) ${THING}`;
/** What can run somebody over stands only where they get in or out, or drive it. */
const RIDE = "(?:a |the )?(?:bicycle|bike|boat|bus|car|horse|plane|train)(?:e?s)?",
  ABOARD = `(?:climb|get|step) (?:in|in and out of|into|off|on|on and off|onto|out of) (?:${RIDE}|${THING})|(?:fly|sit) (?:in|on) ${RIDE}|(?:drive|paddle|pedal|ride|row|sail) ${RIDE}`;
const ONE = `(?:${ABOARD}|(?:pick up|put on|${WITH_THINGS}) ${THING}|${WITH_THINGS}|${MOVES})(?: ${HOW})?(?: ${WHERE})?(?: (?:and )?${HOW})?(?: again)?`,
  ALL = `${ONE}(?:(?:,|,? and|,? or) ${ONE})*`;
const NEEDS = new RegExp(`^${ALL}$`),
  ASKS = new RegExp(`^(?:When|How|How soon|How long) can people ${ALL}$`);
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
  // Their length comes first: with "walk up, walk up, …" the patterns would keep the page busy for minutes.
  return needs.length <= MOST.needs &&
    question.length <= MOST.question &&
    NEEDS.test(needs) &&
    ASKS.test(asks) &&
    ["recovery", "evidence"].includes(desk) &&
    needs.match(new RegExp(`\\b(?:${MOVES}|${WITH_THINGS}|get|pick|put)\\b`, "g")).some(isAbout) &&
    !`${needs} ${question}`.toLowerCase().includes(name.toLowerCase())
    ? { needs, desk, question }
    : null;
}
