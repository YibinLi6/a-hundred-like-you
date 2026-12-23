// The sixteen scenes: their colours, and what people do in them.
//
// `ink` on `ground` has a contrast of 7:1 or more; tests/crowd checks it. `quiet` is the tone of the
// people who are not counted, or not known yet. `can` and `cannot` name poses; "about" is however
// that person stands about. Only the counted ones are ever shown doing something difficult: the
// others stand upright and look like themselves. `room` is the width of the pose in body units,
// `reach` how far people and things go to the left and right of their place, `above` how many rows
// higher than the last one somebody may stand. `icon` names the two poses of the single picture,
// doing it and not, where they differ from the crowd's. In a line of small figures close together
// `row` names the poses, where they differ from `can`, and `beds` is how many beds stand one above
// the other. `own` holds what single questions show instead, by id.
const INK = "#1D1B2E", BLACK = "#14121F", CREAM = "#FFF6E0", WHITE = "#FFFFFF";
const RED = "#D7301F", ORANGE = "#F0703A", YELLOW = "#F9C22E", BLUE = "#1F5FA8", SKY = "#6FB1E8", WINE = "#8F1D22", GREEN = "#125E39", PINK = "#F4A9BC";

const tell = (does, doThis, stays, stay) => (n) => `A hundred people. ${n} ${n === 1 ? does : doThis}. ${100 - n} ${100 - n === 1 ? stays : stay}.`;
const standing = ["stays standing", "stay standing"];

/** The scene `name` as one question shows it. Most questions take the scene as it is. */
export const sceneOf = (name, question) => SCENES[name].own?.[question] ?? SCENES[name];

export const SCENES = {
  arrive: {
    ground: YELLOW, ink: INK, accent: RED, quiet: "#E3A81C", wear: [WHITE, RED, BLUE, INK], can: ["about"], cannot: ["about"],
    icon: ["wave", "stand"],
    describe: () => "A hundred older people have come in and are standing about, talking and waiting.",
  },
  kneel: {
    ground: GREEN, ink: CREAM, accent: YELLOW, quiet: "#0C4629", wear: [CREAM, YELLOW, ORANGE, INK], bloom: [YELLOW, ORANGE, CREAM], leaf: "#4FB06A",
    can: ["kneel", "kneelOne", "kneelReach"], cannot: ["about"], room: 66, reach: [42, 49], above: 0.17,
    icon: ["kneelOne", "ground"],
    describe: tell("is kneeling and gardening", "are kneeling and gardening", ...standing),
  },
  windows: {
    ground: "#1C2A5E", ink: "#FFE9B0", accent: YELLOW, quiet: "#14204A", wear: ["#FFF1CC", YELLOW, "#F0826A", SKY], outfit: "night", seat: "#4C66BE",
    can: ["sleep"], cannot: ["about"], beds: 3, room: 112, reach: [59, 59],
    icon: ["sleep", "awake"],
    describe: tell("is asleep under a blanket", "are asleep under blankets", "is up and awake", "are up and awake"),
  },
  ease: {
    ground: "#F68A5A", ink: BLACK, accent: BLUE, quiet: "#DE7040", wear: [WHITE, BLUE, WINE, INK], seat: "#FFD456",
    can: ["deckChair"], cannot: { knee: ["about"], hip: ["holdHip"] }, room: 74, reach: [36, 51], above: 0.12,
    icon: ["deckChair", { knee: "holdKnee", hip: "holdHip" }],
    describe: tell("rests at ease in a deck chair", "rest at ease in deck chairs", ...standing),
    own: {
      "hip-sudden": {
        can: ["read", "readOnly", "read"], row: ["readOnly"], room: 80, reach: [39, 38], above: 0.2,
        icon: ["read", "holdHip"],
        describe: tell("sits at ease in an armchair with the newspaper", "sit at ease in armchairs with the newspaper", "stands and holds the sore hip", "stand and hold the sore hip"),
      },
    },
  },
  wash: {
    ground: PINK, ink: INK, accent: RED, quiet: "#E08CA2", wear: [WHITE, RED, BLUE, "#7A1F3D"], outfit: "robe",
    can: ["bath"], cannot: ["towel"], room: 78, reach: [40, 47],
    describe: tell("is washing in the bath", "are washing in the bath", "stands and waits in a bathrobe", "stand and wait in their bathrobes"),
  },
  bus: {
    ground: "#8FC6E8", ink: INK, accent: RED, quiet: "#6FACD3", wear: [WHITE, YELLOW, BLUE, INK],
    can: ["ride"], cannot: ["about"], joined: true, reach: [34, 34],
    icon: ["ride", "atStop"],
    describe: tell("is on the bus", "are on the bus", "still stands at the stop", "still stand at the stop"),
  },
  walk: {
    ground: "#F59A23", ink: INK, accent: WHITE, quiet: "#DB800D", wear: [WHITE, WINE, GREEN, INK], seat: "#9A4A12",
    can: ["walkDog", "walk", "walkScarf", "walk", "walkDog", "walkScarf", "walk"], cannot: ["bench"], room: 58, reach: [39, 39], above: 0.5,
    icon: ["walkDog", "bench"],
    describe: tell("strides out for a walk", "stride out for a walk", "sits on a bench", "sit on benches"),
  },
  chair: {
    ground: WINE, ink: CREAM, accent: YELLOW, quiet: "#701318", wear: [CREAM, YELLOW, PINK, INK], seat: "#E8604C",
    can: ["rise", "up", "upAside"], cannot: ["sit"], room: 58, reach: [41, 41], above: 0.5,
    icon: ["rise", "sit"],
    describe: tell("has stood up from the chair", "have stood up from their chairs", "stays seated", "stay seated"),
  },
  stride: {
    ground: "#C3A8EA", ink: INK, accent: RED, quiet: "#A98BD6", wear: [WHITE, RED, "#4B2E83", INK],
    can: ["walk"], cannot: ["limpHip", "limpLeg", "limpHip"], room: 58, above: 0.5,
    icon: ["walk", "limp"],
    describe: tell("walks with an even step", "walk with an even step", "walks with a limp", "walk with a limp"),
  },
  work: {
    ground: "#1A5595", ink: CREAM, accent: YELLOW, quiet: "#123F72", wear: [CREAM, YELLOW, "#F0563A", INK], tool: YELLOW,
    can: ["sweep", "barrow", "cook"], cannot: ["about"], room: 58, reach: [31, 54], above: 0.5,
    icon: ["sweep", "restBroom"],
    describe: tell("is at work with a broom, a barrow or a pan", "are at work with brooms, barrows and pans", "stands by", "stand by"),
  },
  steady: {
    ground: "#5A1F45", ink: CREAM, accent: YELLOW, quiet: "#431432", wear: [CREAM, PINK, YELLOW, ORANGE],
    can: ["firm"], cannot: ["balance"], room: 58, reach: [31, 31], above: 0.5,
    icon: ["firm", "buckle"],
    describe: tell("stands firm on both feet", "stand firm on both feet", "feels a knee give way", "feel a knee give way"),
  },
  shop: {
    ground: "#F58FB0", ink: INK, accent: YELLOW, quiet: "#DE7097", wear: [WHITE, YELLOW, GREEN, INK], leaf: "#2E8B57",
    can: ["carry"], cannot: ["emptyBag"], room: 58, above: 0.5,
    describe: tell("carries the shopping home", "carry their shopping home", "stands with an empty bag", "stand with empty bags"),
  },
  stairs: {
    ground: "#2B3A9F", ink: CREAM, accent: YELLOW, quiet: "#202C80", wear: [CREAM, YELLOW, ORANGE, INK], seat: "#5E74E0",
    can: { knee: ["down"], hip: ["climb"] }, cannot: ["about"], reach: [44, 44], above: 0.8,
    icon: [{ knee: "down", hip: "climb" }, "atSteps"],
    describe: tell("is on the stairs", "are on the stairs", "stands and waits by the stairs", "stand and wait by the stairs"),
  },
  socks: {
    ground: "#9CCB4B", ink: INK, accent: RED, quiet: "#82B032", wear: [WHITE, "#F26B3A", BLUE, INK], seat: "#5B7F22",
    can: ["pullSock"], cannot: ["bareFoot"], room: 66, reach: [38, 48],
    describe: tell("is pulling on a sock", "are pulling on their socks", "sits with one foot bare", "sit with one foot bare"),
  },
  cheer: {
    ground: "#FF9E80", ink: INK, accent: WHITE, quiet: "#E8805F", wear: [WHITE, WINE, BLUE, INK],
    can: ["dance"], cannot: ["about"], room: 58, above: 0.5, pairs: true,
    icon: ["dance", "stand"],
    describe: tell("is dancing", "are dancing", "stands and looks on", "stand and look on"),
  },
  hands: {
    ground: "#4A4266", ink: CREAM, accent: YELLOW, quiet: "#383150", wear: ["#E4DEF0", "#F2C879", "#9C8FC4", INK],
    can: ["handUp"], cannot: ["about"], above: 0.08,
    icon: ["handUp", "stand"],
    describe: tell("has a hand raised", "have a hand raised", "does not", "do not"),
  },
};
for (const scene of Object.values(SCENES)) for (const question in scene.own) scene.own[question] = { ...scene, own: null, ...scene.own[question] };
