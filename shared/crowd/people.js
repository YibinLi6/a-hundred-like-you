// The hundred: who they are and what they wear. The same seed always gives the same people.

/** Repeatable random numbers from 0 to 1. */
export function random(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(list, rnd) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Rungs of the body: [height, front, back, side]. Height 0 is the hip, 1 the neck.
const MAN = [
  [-0.12, 9, 9.4, 11.4],
  [0.12, 9.6, 9, 11.2],
  [0.35, 10.2, 7.8, 11],
  [0.6, 9.4, 7.8, 11.4],
  [0.8, 7.4, 7.8, 11.4],
  [0.92, 4.8, 6.4, 8],
  [1.02, 2.8, 3.8, 4],
];
const WOMAN = [
  [-0.12, 9.6, 11, 12.6],
  [0.1, 9.4, 10.6, 12.4],
  [0.36, 9, 7.8, 10.4],
  [0.62, 10.2, 7.2, 10.8],
  [0.8, 7.8, 7.2, 10],
  [0.92, 4.6, 5.8, 6.8],
  [1.02, 2.6, 3.4, 3.6],
];

/** The body made wider by `g` (0 slim, 1 average, 2 broad), most of it at the front. */
const shaped = (base, g) =>
  base.map(([t, f, b, l]) => {
    const belly = Math.max(0, 1 - Math.abs(t - 0.28) * 1.5),
      all = Math.max(0, 1 - Math.max(0, t - 0.6) * 2.4);
    return [t, f + (g - 0.7) * 3.6 * belly, b + (g - 0.7) * 1.2 * all, l + (g - 0.7) * 2.4 * all];
  });

export const SKIN = ["#F7D9C6", "#F2C7A8", "#E6B08A", "#C98F63", "#9C623C", "#6B4028"];
export const HAIR = { white: "#FFFFFF", silver: "#CDD1D6", grey: "#8F949B", dark: "#2B2932", sand: "#C9A26B" };

// How many of each out of a hundred. Women and men are listed apart: [count, what].
const HEADS = {
  woman: [
    [9, { hair: "bun" }],
    [12, { hair: "waves" }],
    [11, { hair: "curls" }],
    [11, { hair: "bob" }],
    [4, { hair: "crop" }],
    [3, { hat: "hijab" }],
    [3, { hat: "kerchief" }],
    [2, { hair: "bob", hat: "beanie" }],
    [1, { hair: "curls", hat: "trilby" }],
  ],
  man: [
    [8, { hair: "short" }],
    [8, { hair: "side" }],
    [6, { hair: "thin" }],
    [8, { hair: "ring" }],
    [4, { hair: "bald" }],
    [5, { hair: "short", hat: "cap" }],
    [2, { hat: "turban" }],
    [1, { hair: "short", hat: "kufi" }],
    [1, { hair: "short", hat: "beanie" }],
    [1, { hair: "short", hat: "trilby" }],
  ],
};
const CLOTHES = {
  woman: [
    [9, ["cardigan", "skirt"]],
    [5, ["cardigan", "trousers"]],
    [6, ["jumper", "trousers"]],
    [4, ["jumper", "skirt"]],
    [7, ["coat", "skirt"]],
    [5, ["dress", "dress"]],
    [5, ["dots", "skirt"]],
    [5, ["stripes", "trousers"]],
    [4, ["gilet", "trousers"]],
    [3, ["sari", "sari"]],
    [3, ["tunic", "loose"]],
  ],
  man: [
    [8, ["jumper", "trousers"]],
    [7, ["cardigan", "trousers"]],
    [6, ["shirt", "trousers"]],
    [4, ["braces", "trousers"]],
    [7, ["jacket", "trousers"]],
    [4, ["gilet", "trousers"]],
    [3, ["coat", "trousers"]],
    [3, ["stripes", "trousers"]],
    [2, ["dungarees", "trousers"]],
  ],
};
const spread = (list, n, rnd) => {
  const all = list.flatMap(([count, what]) => Array(count).fill(what)),
    out = [];
  while (out.length < n) out.push(...shuffle(all, rnd));
  return out.slice(0, n);
};

function dress([kind, below], woman, g, rnd) {
  const shape = shaped(woman ? WOMAN : MAN, g),
    sleeve = (woman ? 4 : 4.4) + (g - 0.7) * 0.5;
  const top = { kind, shape, sleeve },
    bottom = { shape: shape.map(([t, f, b, l]) => [t, f - 0.5, b - 0.5, l - 0.7]).slice(0, 4) };
  if (kind === "gilet" || kind === "dungarees") top.arms = "inner";
  if (kind === "coat") Object.assign(top, { long: woman ? 0.3 : 0.05, flare: 7 + g });
  if (kind === "tunic") Object.assign(top, { long: 0.12, flare: 7.4 + g });
  if (kind === "dress" || kind === "sari" || (kind === "dots" && rnd() < 0.6))
    top.short = kind === "sari" || rnd() < 0.5;
  if (below === "skirt")
    Object.assign(bottom, {
      skirt: true,
      hem: kind === "coat" ? 0.58 : 0.25 + rnd() * 0.45,
      flare: 6.6 + g + rnd() * 1.6,
    });
  if (below === "dress") Object.assign(bottom, { skirt: true, hem: 0.3 + rnd() * 0.3, flare: 8.4 + g });
  if (below === "sari") Object.assign(bottom, { skirt: true, hem: 0.94, flare: 7.4 + g, border: 0.08 });
  if (below === "loose") bottom.wide = 1.4;
  return { top, bottom };
}

function person(sex, look, clothes, rnd) {
  const woman = sex === "woman",
    kind = clothes[0],
    pick = (list) => list[Math.floor(rnd() * list.length)];
  const g = [0.1, 0.4, 0.7, 0.7, 1, 1.3, 1.8][Math.floor(rnd() * 7)],
    tall = (woman ? 0.93 : 1) * (0.94 + rnd() * 0.12),
    legs = 0.97 + rnd() * 0.06;
  // Dress and headwear go with a heritage; everyone else is drawn from the whole of England.
  const brown = kind === "sari" || kind === "tunic" || look.hat === "turban" || look.hat === "kufi";
  const shade = brown
    ? 3 + Math.floor(rnd() * 2)
    : look.hat === "kerchief"
      ? 1
      : look.hat === "hijab"
        ? pick([1, 2, 3, 4, 5])
        : pick([0, 0, 0, 1, 1, 1, 1, 0, 1, 2, 2, 2, 3, 4, 5, 5]);
  const hair =
    shade > 2
      ? pick(["dark", "dark", "grey", "white", "silver"])
      : pick(["white", "white", "silver", "silver", "grey", "grey", "dark", "sand"]);
  const { top, bottom } = dress(clothes, woman, g, rnd);
  return {
    sex,
    tall,
    skin: SKIN[shade],
    hairColour: HAIR[hair],
    body: {
      thigh: 23 * legs,
      shin: 22 * legs,
      low: 13,
      up: 18,
      neck: 10.6,
      upper: 15.6,
      fore: 13.8,
      shoulder: (woman ? 8.7 : 10) + (g - 0.7) * 0.9,
      hip: 5 + g * 0.5,
      stoop: 2 + rnd() * 9,
    },
    hair: { style: look.hair ?? "none" },
    hat: look.hat ?? null,
    top,
    bottom,
    face: {
      glasses: rnd() < 0.36,
      moustache: !woman && look.hat !== "turban" && rnd() < 0.2,
      beard: look.hat === "turban" ? 3.4 : !woman && rnd() < 0.2 ? 1 + rnd() * 1.6 : 0,
    },
    // Which of the scene's clothes colours goes where. The colours change with the scene, the cut does not.
    dye: shuffle([0, 1, 2, 3], rnd),
    bare: rnd() < 0.35,
    temper: rnd(),
    wrap: pick(["plain", "plain", "plain", "stripes", "stripes", "checks"]),
  };
}

// What people do while they stand about, counted out of a hundred.
const HABITS = [
  [17, "stand"],
  [7, "look"],
  [22, "three"],
  [11, "profile"],
  [12, "clasped"],
  [7, "behind"],
  [7, "akimbo"],
  [5, "folded"],
  [7, "bag"],
  [4, "stick"],
  [1, "paper"],
];

/** Gives everyone a way of standing. */
function habits(line, rnd) {
  const all = spread(HABITS, line.length, rnd);
  line.forEach((who, i) => {
    let j = i;
    while (j < all.length - 1 && all[j] === "bag" && who.sex === "man") j++; // the next habit that fits
    [all[i], all[j]] = [all[j], all[i]];
    who.habit = all[i] === "bag" && who.sex === "man" ? "three" : all[i];
    who.left = rnd() < 0.42;
  });
  return line;
}

/** The same person dressed for the night, or for a bath. Hats and glasses come off, a headscarf stays. */
export function dressed(who, outfit) {
  if (!outfit) return who;
  return (who[outfit] ??= changed(who, outfit));
}
function changed(who, outfit) {
  const woman = who.sex === "woman",
    [a, , c, d] = who.dye,
    g = who.top.flare ? who.top.flare - 7 : 1,
    hat = HATLESS.includes(who.hat) ? null : who.hat;
  const top = { shape: who.top.shape, sleeve: who.top.sleeve },
    bottom = { shape: who.bottom.shape };
  if (outfit === "robe") {
    Object.assign(top, { kind: "robe", long: 0.3, flare: 7.6 + g });
    Object.assign(bottom, { skirt: true, hem: 0.2, flare: 6 });
  } else if (woman && who.temper < 0.55) {
    Object.assign(top, { kind: "pyjamas" });
    Object.assign(bottom, { skirt: true, hem: 0.55, flare: 9 + g });
  } else {
    Object.assign(top, { kind: who.temper < 0.3 ? "stripes" : "pyjamas" });
    bottom.wide = 0.8;
  }
  return { ...who, hat, top, bottom, bare: true, dye: [a, a, c, d] };
}
const HATLESS = ["cap", "beanie", "trilby", "kerchief"];

const likeness = (a, b) =>
  (a.dye[0] === b.dye[0] ? 3 : 0) +
  (a.hair.style === b.hair.style ? 2 : 0) +
  (a.hat && a.hat === b.hat ? 6 : 0) +
  (a.top.kind === b.top.kind ? 2 : 0) +
  (a.skin === b.skin ? 0.6 : 0) +
  (a.hairColour === b.hairColour ? 0.6 : 0) +
  (a.sex === b.sex ? 0.4 : 0);

/** A hundred people. With `sex` all of them are women, or men. */
export function hundred(seed, sex) {
  const rnd = random(seed),
    women = sex ? (sex === "woman" ? 100 : 0) : 56,
    pool = [];
  for (const [kind, n] of [
    ["woman", women],
    ["man", 100 - women],
  ]) {
    const heads = spread(HEADS[kind], n, rnd),
      clothes = spread(CLOTHES[kind], n, rnd);
    for (let i = 0; i < n; i++) pool.push(person(kind, heads[i], clothes[i], rnd));
  }
  // Line them up so that nobody stands next to, or in front of, somebody who looks alike.
  const line = [],
    left = shuffle(pool, rnd);
  while (left.length) {
    const near = [1, 2, 10, 20, 25].map((d) => line[line.length - d]).filter(Boolean);
    let best = 0,
      least = Infinity;
    left.forEach((p, i) => {
      const score = near.reduce((sum, q, k) => sum + likeness(p, q) * (k ? 0.6 : 1), 0) + i * 0.02;
      if (score < least) {
        least = score;
        best = i;
      }
    });
    line.push(...left.splice(best, 1));
  }
  return habits(line, rnd);
}

/** How light a colour is, as a grey. White hair and pale skin stay visible on white paper. */
const grey = (colour) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)),
    v = Math.min(222, Math.round(0.3 * r + 0.59 * g + 0.11 * b));
  return `#${v.toString(16).padStart(2, "0").repeat(3)}`;
};

/** The colours of one person in a scene. `wear` holds four clothes colours, `mono` is for black and white print. */
export function tints(
  who,
  {
    wear,
    ground,
    quiet,
    accent,
    ink = "#1D1B2E",
    dark = "#1D1B2E",
    tool = ink,
    seat = quiet,
    leaf = "#58B368",
    petal = "#F9C22E",
    heart = "#43260F",
    mono = false,
  },
) {
  const [a, b, c, d] = who.dye.map((i) => wear[i]),
    light = "#FFFFFF",
    own = mono ? grey : (colour) => colour;
  // Cloth around the head must not look like hair, so it takes the brightest colour left. A blanket or
  // a bath in the colour of the night, or of the shoes, would get lost.
  const cloth = [b, c, d].find((colour) => colour !== wear[3]),
    wrapped = ["turban", "hijab", "kerchief"].includes(who.hat),
    bright = [a, b, c].find((colour) => colour !== wear[3]) ?? wear[1];
  return {
    ground,
    skin: own(who.skin),
    hair: own(who.hairColour),
    top: a,
    bottom: b,
    inner: c,
    trim: d,
    hat: wrapped ? cloth : d,
    shoe: dark,
    stocking: who.bare ? own(who.skin) : dark,
    line: dark,
    lens: light,
    // Print in a newspaper and the like has the tone of the others too. On paper they are empty, so it takes a grey.
    quiet: mono ? "#CDCDCD" : quiet,
    accent,
    seat,
    leaf,
    petal,
    heart,
    tool,
    white: light,
    steel: own("#DDE3E8"),
    crust: own("#C98544"),
    glass: own("#DCEBF5"),
    pole: own("#F9C22E"),
    sponge: own("#F9C22E"),
    blanket: bright,
    tub: bright,
    pattern: d,
  };
}
