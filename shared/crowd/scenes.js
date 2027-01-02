// The sixteen scenes: their colours, and what people do in them.
//
// `ink` on `ground` has a contrast of 7:1 or more; tests/crowd checks it. `quiet` is the tone of the
// people who are not counted, or not known yet. It is darker than the ground. They are people all the
// same: `shade` has the colours of their faces, of light, brown and dark skin, and after each face two
// tones for the clothes next to it, from which it stands out by 3:1. The last five are for white,
// silver, grey, dark and sandy hair. `pale` is the tone of those who do it too, only with more
// trouble. It is lighter than the ground, so that all three can be told apart by lightness alone.
// In the garden most stay standing, and nobody saw them, dark green on dark green, and nobody saw those who are up at
// night. So in these two `quiet` and the clothes are lighter than the ground, too, and `pale` is far lighter still.
//
// `can`, `partly` and `cannot` name the poses of the three groups; "about" is however that person
// stands about. The middle ones do the same thing with an effort one can see: a hand on the knee, a
// grip on the rail. They have none of the things that make the counted ones a picture, no flowers, no
// foam, no dog. The others are never shown doing something difficult: they stand upright and look like
// themselves. `room` is the width of the pose in body units, `reach` how far people and things go to
// the left and right of their place, `above` how many rows higher than the last one somebody may
// stand, `depth` the way from row to row where they need more of it than others. `paper` is what a page cuts its second buttons from, always paler than the ground, and `pen` is the colour of
// the words on it. `icon` names the two poses of the single picture, doing it and not, where they differ from
// the crowd's. In a line of small figures close together `row` names the poses, where they differ from
// `can`, and `beds` is how many beds stand one above the other. Where `turns` is set, some of them
// face the other way. `own` holds what single questions show instead, by id.
const INK = "#1D1B2E", BLACK = "#14121F", CREAM = "#FFF6E0", WHITE = "#FFFFFF";
const RED = "#D7301F", ORANGE = "#F0703A", YELLOW = "#F9C22E", BLUE = "#1F5FA8", SKY = "#6FB1E8", WINE = "#8F1D22", GREEN = "#125E39", PINK = "#F4A9BC";

/** What people do who stand about in the first scene and hear of the wish that a scene is about. */
export const PLAYS = {
  kneel: ["kneelOne", "kneel"], windows: ["dream"], ease: ["up", "firm"], wash: ["towel"], bus: ["atStop"], walk: ["walkDog", "walk", "walkScarf"], chair: ["up", "rise"], stride: ["walk", "walkOther"],
  work: ["sweep", "cook"], steady: ["firm"], shop: ["carry", "carryOther"], stairs: ["tread"], socks: ["pullSock"], cheer: ["danceAlone"], hands: ["handUp"],
};

/** The words of a scene for one and for more people: the counted ones, those in the middle, the others. */
const tell = ([does, doThis], [half, halves], [stays, stay]) => (n, middle = 0) => {
  const more = Math.min(middle, 100 - n), rest = 100 - n - more;
  return `A hundred people. ${n} ${n === 1 ? does : doThis}. ${more > 0 ? `${more} more ${more === 1 ? half : halves}. ` : ""}${rest} ${rest === 1 ? stays : stay}.`;
};
const standing = ["stays standing", "stay standing"];

/** The scene `name` as one question shows it. Most questions take the scene as it is. */
export const sceneOf = (name, question) => SCENES[name].own?.[question] ?? SCENES[name];

export const SCENES = {
  arrive: {
    ground: YELLOW, ink: INK, accent: RED, quiet: "#E3A81C", pale: "#FCE29B", paper: "#FCE29B", pen: INK, wear: [WHITE, RED, BLUE, INK], seat: "#C4821A", petal: "#E8641E", /* sunflowers would be lost on yellow */ can: ["about"], partly: ["about"], cannot: ["about"],
    shade: ["#FFF2E5", "#B08600", "#A98100", "#FFE0BE", "#A47C00", "#9D7700", "#623905", "#BA8D00", "#B28800",
      "#E3A81C", "#DEB24B", "#CEA33C", "#B58822", "#DDA730"],
    icon: ["wave", "stand"],
    describe: () => "A hundred older people have come in and are standing about, talking and waiting.",
  },
  kneel: {
    ground: GREEN, ink: CREAM, accent: YELLOW, quiet: "#317D57", pale: "#93BE9F", paper: "#A6CDA9", pen: "#0B301C", wear: [CREAM, YELLOW, ORANGE, INK], leaf: "#4FB06A",
    shade: ["#F1EDD2", "#418E68", "#38845E", "#E0D1A6", "#358059", "#2F7A54", "#452B17", "#4B916D", "#448A66",
      "#A9C9B6", "#8FB5A0", "#6F9A85", "#12382A", "#A9A878"],
    can: ["kneelOne", "kneelReach", "kneelRest", "kneel", "kneelBrow"], partly: ["kneelPush", "kneelLow", "kneelTurned", "kneelRise"], cannot: ["about"], turns: true, room: 66, reach: [42, 49], above: 0.17,
    icon: ["kneelOne", "ground"],
    describe: tell(["is kneeling and gardening", "are kneeling and gardening"], ["kneels with both hands on one knee", "kneel with both hands on one knee"], standing),
  },
  windows: {
    ground: "#1C2A5E", ink: "#FFE9B0", accent: YELLOW, quiet: "#394987", pale: "#949BB8", paper: "#AEB6DA", pen: "#101A3E", wear: ["#FFF1CC", YELLOW, "#F0826A", SKY], outfit: "night", seat: "#4C66BE",
    shade: ["#D9CDD1", "#475899", "#3F5092", "#C6AAA2", "#475899", "#3F5092", "#2C1810", "#5568A4", "#596BA8",
      "#A9B0C8", "#8E96B2", "#6F789B", "#0B1230", "#9A948E"],
    can: ["sleep"], partly: ["awake"], cannot: ["about"], beds: 3, room: 112, reach: [59, 59],
    icon: ["sleep", "awake"],
    describe: tell(["is asleep under a blanket", "are asleep under blankets"], ["sits up in bed", "sit up in bed"], ["is up and awake", "are up and awake"]),
  },
  ease: {
    ground: "#F68A5A", ink: BLACK, accent: BLUE, quiet: "#DE7040", pale: "#FBC7B0", paper: "#FBC7B0", pen: BLACK, wear: [WHITE, BLUE, WINE, INK], seat: "#FFD456",
    shade: ["#FFF2E8", "#D86F3E", "#D16938", "#FFDFCB", "#CC6534", "#C65F2D", "#6E3105", "#E07746", "#DA7140",
      "#EFB8A0", "#DE7040", "#CA7957", "#B15E3D", "#D97D4B"],
    can: ["deckChair"], partly: { knee: ["deckKnee"], hip: ["deckHip"] }, cannot: { knee: ["about"], hip: ["holdHip"] }, room: 74, reach: [36, 51], above: 0.12,
    icon: ["deckChair", { knee: "holdKnee", hip: "holdHip" }],
    describe: tell(["rests at ease in a deck chair", "rest at ease in deck chairs"], ["sits there with a hand on the sore place", "sit there with a hand on the sore place"], standing),
    own: {
      "hip-sudden": {
        can: ["read", "readOnly", "read"], partly: ["armchairHip"], row: ["readOnly"], room: 80, reach: [39, 38], above: 0.2,
        icon: ["read", "holdHip"],
        describe: tell(["sits at ease in an armchair with the newspaper", "sit at ease in armchairs with the newspaper"], ["sits there with a hand on the hip", "sit there with a hand on the hip"], ["stands and holds the sore hip", "stand and hold the sore hip"]),
      },
    },
  },
  wash: {
    ground: PINK, ink: INK, accent: RED, quiet: "#E08CA2", pale: "#FAD6DF", paper: "#FAD6DF", pen: INK, wear: [WHITE, RED, BLUE, "#7A1F3D"], outfit: "robe",
    shade: ["#FFF9F4", "#C37C8E", "#BD7689", "#FFE9DE", "#BA7486", "#B36E80", "#70382C", "#CE8799", "#C88093",
      "#F0C6D1", "#DB9DAF", "#CC8EA0", "#B37386", "#DA9294"],
    turns: true, can: ["bath"], partly: ["bathHold"], cannot: ["towel"], room: 78, reach: [40, 47],
    describe: tell(["is washing in the bath", "are washing in the bath"], ["sits in the bath and holds on to the rim", "sit in the bath and hold on to the rim"], ["stands and waits in a bathrobe", "stand and wait in their bathrobes"]),
  },
  bus: {
    ground: "#8FC6E8", ink: INK, accent: RED, quiet: "#6FACD3", pale: "#C9E4F4", paper: "#C9E4F4", pen: INK, wear: [WHITE, YELLOW, BLUE, INK],
    shade: ["#FFF2E8", "#5D93B3", "#578DAD", "#F6E1D2", "#5389A8", "#4D83A2", "#4F4037", "#659BBB", "#5F94B5",
      "#B7D6E9", "#87B5D4", "#77A6C5", "#5E8BAB", "#86AAB9"],
    can: ["ride"], partly: ["rideHold"], cannot: ["about"], joined: true, reach: [40, 34],
    icon: ["ride", "atStop"],
    describe: tell(["is on the bus", "are on the bus"], ["is on a bus too, holding on with both hands", "are on a bus too, holding on with both hands"], ["still stands at the stop", "still stand at the stop"]),
  },
  walk: {
    ground: "#F59A23", ink: INK, accent: WHITE, quiet: "#DB800D", pale: "#FACF95", paper: "#FACF95", pen: INK, wear: [WHITE, WINE, GREEN, INK], seat: "#9A4A12",
    shade: ["#FFF2E7", "#C97A00", "#C17500", "#FFDFC6", "#BB7100", "#B36C00", "#673605", "#D38100", "#CC7B00",
      "#EDC086", "#D8943F", "#C88531", "#AF6A16", "#D78925"],
    turns: true, can: ["walkDog", "walk", "walkScarf", "walkOther", "walkDog", "walkScarf", "walk"], partly: ["stroll", "stroll", "walkStick", "stroll", "stroll", "stroll"], cannot: ["bench"], room: 58, reach: [39, 43], above: 0.5,
    icon: ["walkDog", "bench"],
    describe: tell(["strides out for a walk", "stride out for a walk"], ["walks with short steps", "walk with short steps"], ["sits on a bench", "sit on benches"]),
  },
  chair: {
    ground: WINE, ink: CREAM, accent: YELLOW, quiet: "#701318", pale: "#B56763", paper: "#E8B0A6", pen: "#4A0B0E", wear: [CREAM, YELLOW, PINK, INK], seat: "#E8604C",
    shade: ["#D8907A", "#7D0313", "#70000E", "#C87A61", "#75000F", "#66000B", "#B6644B", "#67000C", "#580008",
      "#944E52", "#874348", "#80545A", "#5F191F", "#9D5B42"],
    turns: true, can: ["rise", "up", "upAside"], partly: ["pushUp"], cannot: ["sit"], room: 58, reach: [41, 41], above: 0.5,
    icon: ["rise", "sit"],
    describe: tell(["has stood up from the chair", "have stood up from their chairs"], ["pushes up from the seat with both hands", "push up from the seat with both hands"], ["stays seated", "stay seated"]),
  },
  stride: {
    ground: "#C3A8EA", ink: INK, accent: RED, quiet: "#A98BD6", pale: "#E2D5F5", paper: "#E2D5F5", pen: INK, wear: [WHITE, RED, "#4B2E83", INK],
    shade: ["#FFF9F5", "#9F85C4", "#997FBE", "#FFE9E0", "#967CBA", "#9176B5", "#653D42", "#AA8FCF", "#A389C8",
      "#D4C5EB", "#B29DD6", "#A38DC7", "#8A73AD", "#B191BB"],
    turns: true, can: ["walk", "walkOther"], partly: ["shortStep"], cannot: ["limpHip", "limpLeg", "limpHip"], room: 58, above: 0.5,
    icon: ["walk", "limp"],
    describe: tell(["walks with an even step", "walk with an even step"], ["takes short steps, with a hand on the leg", "take short steps, with a hand on the leg"], ["walks with a limp", "walk with a limp"]),
  },
  work: {
    ground: "#1A5595", ink: CREAM, accent: YELLOW, quiet: "#123F72", pale: "#688CAE", paper: "#A9C5E2", pen: "#0B2C52", wear: [CREAM, YELLOW, "#F0563A", INK], tool: YELLOW,
    shade: ["#B1AEBA", "#064685", "#003F7B", "#A2999F", "#00417E", "#003A72", "#928288", "#003A73", "#003366",
      "#4D6F95", "#41648B", "#516A87", "#183A62", "#6E716F"],
    turns: true, can: ["sweep", "barrow", "cook"], partly: ["sweepOne"], cannot: ["about"], room: 58, reach: [31, 54], above: 0.5,
    icon: ["sweep", "restBroom"],
    describe: tell(["is at work with a broom, a barrow or a pan", "are at work with brooms, barrows and pans"], ["sweeps with one hand on the back", "sweep with one hand on the back"], ["stands by", "stand by"]),
  },
  steady: {
    ground: "#5A1F45", ink: CREAM, accent: YELLOW, quiet: "#431432", pale: "#92687A", paper: "#D6B0C7", pen: "#380F29", wear: [CREAM, PINK, YELLOW, ORANGE],
    shade: ["#AB7A79", "#470D34", "#3C012A", "#9E6863", "#40052D", "#2E001F", "#8F5550", "#300020", "#0F0007",
      "#724F65", "#66435B", "#56344C", "#3D1932", "#653840"],
    can: ["firm"], partly: ["holdOn"], cannot: ["balance"], room: 58, reach: [31, 34], above: 0.5,
    icon: ["firm", "buckle"],
    describe: tell(["stands firm on both feet", "stand firm on both feet"], ["holds on to a chair", "hold on to a chair"], ["feels a knee give way", "feel a knee give way"]),
  },
  shop: {
    ground: "#F58FB0", ink: INK, accent: YELLOW, quiet: "#DE7097", pale: "#FAC9D9", paper: "#FAC9D9", pen: INK, wear: [WHITE, YELLOW, GREEN, INK], leaf: "#2E8B57",
    shade: ["#FFF7F2", "#D37192", "#CC6B8C", "#FFE7DB", "#C96889", "#C26283", "#75332C", "#DF7B9C", "#D77596",
      "#EFB8CB", "#DA88A7", "#CA7998", "#B15E7E", "#D97D8C"],
    turns: true, can: ["carry", "carryOther"], partly: ["pullTrolley"], cannot: ["emptyBag"], room: 58, reach: [40, 40], above: 0.5,
    describe: tell(["carries the shopping home", "carry their shopping home"], ["pulls it home in a trolley", "pull it home in a trolley"], ["stands with an empty bag", "stand with empty bags"]),
  },
  stairs: {
    ground: "#2B3A9F", ink: CREAM, accent: YELLOW, quiet: "#202C80", pale: "#737AB5", paper: "#B8BFE9", pen: "#16206A", wear: [CREAM, YELLOW, ORANGE, INK], seat: "#5E74E0",
    shade: ["#A197AF", "#20298E", "#1A1F85", "#948499", "#1C2387", "#17187E", "#846F83", "#17197E", "#120974",
      "#5861A0", "#4B5596", "#58608E", "#232B6D", "#4A4A7B"],
    can: { knee: ["down"], hip: ["climb"] }, partly: { knee: ["downHold"], hip: ["climbHold"] }, cannot: ["about"], reach: [44, 44], above: 0.8, depth: 0.55,
    icon: [{ knee: "down", hip: "climb" }, "atSteps"],
    describe: tell(["is on the stairs", "are on the stairs"], ["is there too, with both hands on the rail", "are there too, with both hands on the rail"], ["stands and waits by the stairs", "stand and wait by the stairs"]),
  },
  socks: {
    ground: "#9CCB4B", ink: INK, accent: RED, quiet: "#82B032", pale: "#CFE6A9", paper: "#CFE6A9", pen: INK, wear: [WHITE, "#F26B3A", BLUE, INK], seat: "#5B7F22",
    shade: ["#FFF4C9", "#6E9A00", "#6A9400", "#F5E69C", "#668F00", "#618900", "#573F05", "#75A212", "#709C00",
      "#C1D899", "#95B85B", "#85A94C", "#6C8E32", "#94AD40"],
    turns: true, can: ["pullSock"], partly: ["sockReach"], cannot: ["bareFoot"], room: 66, reach: [38, 48],
    describe: tell(["is pulling on a sock", "are pulling on their socks"], ["just reaches the foot", "just reach the foot"], ["sits with one foot bare", "sit with one foot bare"]),
  },
  cheer: {
    ground: "#FF9E80", ink: INK, accent: WHITE, quiet: "#F09173", pale: "#FFD0C2", paper: "#FFD0C2", pen: INK, wear: [WHITE, WINE, BLUE, INK],
    shade: ["#FFFAF6", "#D5785B", "#CE7255", "#FFEBDF", "#CC7053", "#C56A4E", "#783611", "#E18365", "#DA7D60",
      "#F8C8B9", "#F09173", "#D8927D", "#BF7763", "#E69571"],
    can: ["dance"], partly: ["clap"], cannot: ["about"], room: 58, reach: [38, 38], above: 0.5, pairs: true,
    icon: ["dance", "stand"],
    describe: tell(["is dancing", "are dancing"], ["claps along", "clap along"], ["stands and looks on", "stand and look on"]),
  },
  hands: {
    ground: "#4A4266", ink: CREAM, accent: YELLOW, quiet: "#383150", pale: "#887F8F", paper: "#C2BBD8", pen: "#2C2643", wear: ["#E4DEF0", "#F2C879", "#9C8FC4", INK],
    shade: ["#B29796", "#3C3456", "#342C4E", "#A4837F", "#372F51", "#2F2748", "#946E69", "#302749", "#271F3F",
      "#6A657C", "#5D5972", "#646376", "#352F49", "#5C4D57"],
    can: ["handUp"], partly: ["handHalf"], cannot: ["about"], above: 0.08,
    icon: ["handUp", "stand"],
    describe: tell(["has a hand raised", "have a hand raised"], ["has a hand half raised", "have a hand half raised"], ["does not", "do not"]),
  },
};
for (const scene of Object.values(SCENES)) for (const question in scene.own) scene.own[question] = { ...scene, own: null, ...scene.own[question] };
