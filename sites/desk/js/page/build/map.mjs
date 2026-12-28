// Where the desks of a region stand on its map. They lie where their hospitals are, moved apart just
// so far that none covers another. Names of towns show which part of England it is, and the desks
// around the region show that it goes on.

/** The map, in units that are pixels at its full size. A desk of the region takes this much room. */
export const MAP = { width: 700, height: 600 };
const ROOM = { width: 48, height: 41 };
/** How much of the map the region may fill, so that its surroundings show. */
const FILL = { x: 0.8, y: 0.8 };
const TRIES = 2000;

/** The name of a town: how tall its line is and how wide a letter, about. On a phone the map has half the size, so a name needs twice the room. */
const LETTER = { width: 9.6, height: 20 };
const SIDES = ["right", "left", "below", "above"];
/** Names keep this far from the edge of the map. */
const EDGE = 10;
/** The mark of a desk in another region. */
const MARK = 15;

/**
 * :param desks: the desks of the region, each with lat, lon and town
 * :param all: all desks of England
 * :return: { places, around, names }. `places` has { x, y } for each of `desks`, `around` for the
 *     desks nearby, and `names` has { desk, town, side, small }: at which desk a town's name stands,
 *     on which side, and whether there is room for it on a phone
 */
export function mapOf(desks, all) {
  const middle = (values) => (Math.min(...values) + Math.max(...values)) / 2;
  const lat = middle(desks.map((desk) => desk.lat)),
    lon = middle(desks.map((desk) => desk.lon));
  // Near England a degree of longitude is shorter than one of latitude. Over one region that is all it takes.
  const flat = (desk) => ({ x: (desk.lon - lon) * Math.cos((lat * Math.PI) / 180), y: lat - desk.lat });
  const spread = (axis) => Math.max(...desks.map((desk) => Math.abs(flat(desk)[axis]))) * 2;
  const scale = Math.min((FILL.x * MAP.width) / spread("x"), (FILL.y * MAP.height) / spread("y"));
  const place = (desk) => ({ x: MAP.width / 2 + flat(desk).x * scale, y: MAP.height / 2 + flat(desk).y * scale });
  const places = moveApart(desks.map(place));
  const { names, taken } = namesOn(desks, places);
  const free = ({ x, y }) =>
    x > 0 && x < MAP.width && y > 0 && y < MAP.height && !taken.some((room) => overlap(room, box(x, y, MARK, MARK)));
  const others = all.filter((desk) => !desks.some(({ code }) => code === desk.code));
  return { places, around: others.map(place).filter(free), names };
}

/** Pushes places that overlap away from each other, along the shorter way, until none do. */
function moveApart(places) {
  const moved = places.map((place) => ({ ...place }));
  for (let i = 0; i < TRIES; i += 1) {
    let crowded = false;
    for (let a = 0; a < moved.length; a += 1) {
      for (let b = a + 1; b < moved.length; b += 1) {
        const one = moved[a],
          other = moved[b];
        const over = { x: ROOM.width - Math.abs(one.x - other.x), y: ROOM.height - Math.abs(one.y - other.y) };
        if (over.x <= 0.5 || over.y <= 0.5) continue;
        crowded = true;
        const axis = over.x < over.y ? "x" : "y",
          push = (over[axis] / 2) * (one[axis] < other[axis] || (one[axis] === other[axis] && a < b) ? -1 : 1);
        one[axis] += push;
        other[axis] -= push;
      }
    }
    for (const place of moved) {
      place.x = Math.min(MAP.width - ROOM.width / 2, Math.max(ROOM.width / 2, place.x));
      place.y = Math.min(MAP.height - ROOM.height / 2, Math.max(ROOM.height / 2, place.y));
    }
    if (!crowded) break;
  }
  return moved;
}

/** Writes the name of each town once where there is room, first the towns with the most desks. `taken` is all the room in use. */
function namesOn(desks, places) {
  const towns = Map.groupBy(desks.keys(), (i) => desks[i].town);
  const order = [...towns].sort(([a, those], [b, others]) => others.length - those.length || a.localeCompare(b));
  const taken = places.map(({ x, y }) => box(x, y, ROOM.width, ROOM.height));
  const names = [];
  for (const small of [true, false]) {
    for (const [town, those] of order) {
      if (names.some((name) => name.town === town)) continue;
      const free = those
        .flatMap((desk) => SIDES.map((side) => ({ desk, side, room: beside(places[desk], town, side, small ? 2 : 1) })))
        .find(
          ({ room }) =>
            room.left >= EDGE &&
            room.right <= MAP.width - EDGE &&
            room.top >= 0 &&
            room.bottom <= MAP.height &&
            !taken.some((other) => overlap(room, other)),
        );
      if (!free) continue;
      taken.push(free.room);
      names.push({ desk: free.desk, town, side: free.side, small });
    }
  }
  return { names, taken };
}

const box = (x, y, width, height) => ({
  left: x - width / 2,
  right: x + width / 2,
  top: y - height / 2,
  bottom: y + height / 2,
});
const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function beside({ x, y }, town, side, size) {
  const width = town.length * LETTER.width * size,
    height = LETTER.height * size;
  const out = { x: (ROOM.width + width) / 2 + 2, y: (ROOM.height + height) / 2 };
  const move = { right: [out.x, 0], left: [-out.x, 0], below: [0, out.y], above: [0, -out.y] }[side];
  return box(x + move[0], y + move[1], width, height);
}
