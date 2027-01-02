// Looks through what our go-between has written (go-between.js), before anybody sees it. It has read what strangers wrote
// on their website, so nothing of it is trusted. Only two things of it come any further: which desk to ask, and the question.
// "For this you'd have to kneel." our code makes from the question, so both are always about the same.
//
// The question can only be about something that a body does, in phrases that our code knows. A list of single words would not
// be enough. From harmless ones a stranger can put together "stand in the path of a train". And each kind of movement goes on
// in its own way, because somebody can step off a bus, and off a mountain nobody should. Nothing here is a person, not even a
// child to carry, because of "lift a baby and throw". Nothing is a number, a name, an address, an order or a "not" either.
// Which of these phrases something asks of a body is not in our code: the go-between finds that out.

/** What a body does in one place, how it gets along, what it does with things, and with what carries it. */
const STAY =
    "balance|bend|bowl|crouch|dance|dig|duck|get(?= (?:down|up)\\b)|kneel|lean|lie(?= (?:down|flat|on)\\b)|lunge|reach|sit|sleep|squat|stand|stoop|stretch|swing|turn|twist",
  GO = "climb|crawl|cycle|go(?= (?:down|up)\\b)|hike|jog|march|run|skate|ski|step|walk",
  LIFT = "carry|hold|lift|move|pull|push",
  RIDE = "drive|fly|mount|paddle|pedal|ride|row|sail|steer";
/** How, how far and how long. */
const HOW =
  "(?:all (?:day|evening|night)|backwards?|carefully|comfortably|cross-legged|downhill|every day|far|fast|for a while|(?:for )?long|forwards?|gently|high|in the cold|low|on (?:hands and knees|tiptoe)|overhead|quickly|safely|sideways|slowly|still|straight|uphill|upright|without help|(?:for )?(?:a )?long (?:distances?|periods?(?: of time)?|time|way|while)|(?:for )?(?:many |several )?(?:hours|miles))";
/** What somebody does it on, what they go along, the things, and what carries them: one or many. */
const LIKE =
    "(?:a |the )?(?:(?:cold|hard|high|long|low|many|narrow|rough|slippery|soft|steep|uneven|wet)(?:,| and| or)? )*",
  PLACE = `${LIKE}(?:bench|board|carpet|chair|cushion|floor|grass|ground|ladder|mat|pew|queue|rock|sand|seat|step|stone|stool)(?:e?s)?`,
  WAY = `${LIKE}(?:bank|beach|chair|fence|field|gate|grass|ground|hill|ice|ladder|mountain|mud|path|rock|sand|slope|snow|stair|step|stile|stone|stool)(?:e?s)?`,
  THING =
    "(?:an? |the )?(?:(?:big|heavy|large|many|small) )*(?:bag|basket|boot|box|bucket|chair|item|ladder|load|parcel|shoe|sock|stone|suitcase|thing|trolley|weight)(?:e?s)?",
  VEHICLE =
    "(?:a |the )?(?:low |small )?(?:bicycle|bike|boat|bus|canoe|car|horse|kayak|plane|tandem|train|van)(?:e?s)?",
  INTO = "(?:in|in and out of|into|off|on|on and off|onto|out of)";
const ONE = `(?:${[
    `(?:${STAY})(?: (?:down|flat|over|up|up and down))?(?: ${HOW})?(?: (?:in|on) ${PLACE})?`,
    `(?:get (?:down|up|up and down)|stand up) (?:from|off) ${PLACE}`,
    `(?:${GO})(?: (?:around|down|up|up and down))?(?: ${HOW})?(?:(?: (?:across|along|down|in|on|onto|over|up|up and down))? ${WAY})?`,
    `swim|wade|walk (?:a|the) dog|play (?:badminton|bowls|cricket|football|golf|tennis)|(?:stand|swim|wade|walk) in (?:a |the )?(?:cold |open )?(?:lake|pool|river|sea|water)`,
    `(?:${LIFT})(?: ${THING})?|carry ${THING} (?:down|up|up and down) ${WAY}|(?:pick up|put on) ${THING}`,
    `throw|(?:hit|kick|throw) a ball|press (?:a |the )?pedals?`,
    `(?:climb|get|step) ${INTO} (?:${VEHICLE}|(?:a |the )?(?:bath|pool))|get ${INTO} ${PLACE}|board ${VEHICLE}`,
    `(?:${RIDE})(?: (?:in |on )?${VEHICLE})?|(?:sit|stand) (?:in|on) ${VEHICLE}`,
  ].join("|")})(?: ${HOW})?(?: (?:and )?${HOW})?(?: again)?`,
  ALL = `${ONE}(?:(?:,|,? and|,? or) ${ONE})*`;
const ASKS = new RegExp(`^(?:When|How|How soon|How long) can people (${ALL})$`);
/** So many characters have room on the slip, and so many it takes at most for its three lines. */
const MOST = { question: 90, all: 300 };

/**
 * What it has written, as { needs, desk, question }, where needs is what the body has to do: "kneel". Null when it has found
 * nothing to ask, and when anything is wrong.
 *
 * :param said: its words: see ../agents/hundred.hocon
 * :param joint: the visitor's own, "knee" or "hip"
 * :param name: the name of the website whose answer it has read
 */
export function questionIn(said, { joint, name }) {
  if (said.length > MOST.all) return null;
  const after = (title) => new RegExp(`^${title}: *(.*?)[.?]*$`, "m").exec(said)?.[1] ?? "";
  const desk = after("ASK").toLowerCase(),
    asks = after("QUESTION").replace(/ after (?!.* after ).*$/, "");
  // Our code knows best whose joint it is, so the end of the question is always ours.
  const question = `${asks} after a new ${joint}?`;
  // Its length comes first: with "walk up, walk up, …" the pattern would keep the page busy for minutes.
  if (question.length > MOST.question || !["recovery", "evidence"].includes(desk)) return null;
  const needs = ASKS.exec(asks)?.[1].replaceAll(" again", "");
  return needs && !question.toLowerCase().includes(name.toLowerCase()) ? { needs, desk, question } : null;
}
