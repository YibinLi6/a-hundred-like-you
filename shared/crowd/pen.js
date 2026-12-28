// A pen that understands the few canvas commands the figures use, and writes SVG instead.

const TAU = Math.PI * 2;
/** Painting with this instead of a colour cuts a hole, so that the page shows through. */
export const HOLE = "hole";
/** Painting with this fills the form with black slanting lines on white. They survive a poor copier, a grey does not. */
export const HATCH = "hatch";
let count = 0;

const NOWHERE = [Infinity, Infinity, -Infinity, -Infinity];
/** Makes a box [left, top, right, bottom] large enough for these points. */
const widen = (box, points) =>
  points.forEach((v, i) => {
    const side = i % 2;
    if (v < box[side]) box[side] = v;
    if (v > box[2 + side]) box[2 + side] = v;
  });

/** A pen that only finds out how far a picture reaches: its `box`. Curves may count for a little more than they are. */
export class Ruler {
  box = [...NOWHERE];
  setTransform(size, b, c, d, x, y) {
    this.size = size;
    this.x = x;
    this.y = y;
  }
  #widen(x, y, r = 0) {
    widen(this.box, [
      (x - r) * this.size + this.x,
      (y - r) * this.size + this.y,
      (x + r) * this.size + this.x,
      (y + r) * this.size + this.y,
    ]);
  }
  moveTo(x, y) {
    this.#widen(x, y);
  }
  lineTo(x, y) {
    this.#widen(x, y);
  }
  bezierCurveTo(a, b, c, d, x, y) {
    this.#widen(a, b);
    this.#widen(c, d);
    this.#widen(x, y);
  }
  arc(x, y, r) {
    this.#widen(x, y, r);
  }
  ellipse(x, y, rx, ry) {
    this.#widen(x, y, Math.max(rx, ry));
  }
  beginPath() {}
  fill() {}
  stroke() {}
}

const LINE = 0.95,
  EVERY = 2.6 * Math.SQRT2; // how thick the slanting lines are, and how far apart along an edge
/**
 * A form in slanting lines that run on from one form to the next. They fall to the right: most people
 * lean the other way, so the lines cross them. Real lines, because a browser prints an SVG pattern as
 * a coarse picture.
 */
function hatched(path, box) {
  const id = `crowd-hatch-${++count}`,
    at = (v) => Math.round(v * 10) / 10;
  const [left, top, right, bottom] = box.map((v, i) => (i < 2 ? Math.floor(v) - 1 : Math.ceil(v) + 1)); // a curve may reach a little beyond its ends
  let lines = "";
  for (let drop = Math.ceil((top - right) / EVERY) * EVERY; drop < bottom - left; drop += EVERY) {
    const from = Math.max(left, top - drop),
      to = Math.min(right, bottom - drop);
    lines += `M${at(from)} ${at(from + drop)}L${at(to)} ${at(to + drop)}`;
  }
  return `<clipPath id="${id}"><path d="${path}"/></clipPath><g clip-path="url(#${id})"><path fill="#FFFFFF" d="M${left} ${top}H${right}V${bottom}H${left}"/><path stroke="#000000" stroke-width="${LINE}" d="${lines}"/></g>`;
}

const written = new Map(); // for each precision the numbers that have been written so far
/** `n` tenths, or hundredths, as short as it gets: -5 tenths are "-.5". A hundred people are a hundred thousand numbers, mostly the same few hundred. So each is made once. */
function short(n, digits) {
  if (!written.has(digits)) written.set(digits, new Map());
  const known = written.get(digits),
    text = known.get(n);
  if (text !== undefined) return text;
  const made = String(n / digits).replace(/^(-?)0\./, "$1.");
  if (Math.abs(n) < 2000) known.set(n, made);
  return made;
}

export class SvgPen {
  fillStyle = "#000";
  strokeStyle = "#000";
  lineWidth = 1;
  /** How far the picture reaches: [left, top, right, bottom], holes and gaps left out. */
  bounds = [...NOWHERE];
  left = 0;
  top = 0; // where the picture begins
  #m = [1, 0, 0];
  #out = "";
  #digits;
  #path = "";
  #reach = [];
  #at = [0, 0]; // the present path, all its points, and where it ends
  #line = null; // a stroke that waits for the fill of the same path
  #fill = null;
  #run = "";
  #box; // paths of one colour that follow each other, and how far they reach

  /** `ground` paints the background, null leaves it open. `digits` is the precision of the outline. */
  constructor(width, height, { ground = null, digits = 1, label = "" } = {}) {
    this.width = width;
    this.height = height;
    this.ground = ground;
    this.label = label;
    this.#digits = 10 ** digits;
  }

  // Figures are only moved and scaled, never slanted, so scale, x and y are enough.
  setTransform(a, b, c, d, e, f) {
    this.#m = [a, e, f];
  }
  getTransform() {
    const [a, e, f] = this.#m;
    return { a, b: 0, c: 0, d: a, e, f };
  }

  // Everything is written relative to the last point, which makes for short numbers.
  #px(x) {
    return Math.round((x * this.#m[0] + this.#m[1]) * this.#digits);
  }
  #py(y) {
    return Math.round((y * this.#m[0] + this.#m[2]) * this.#digits);
  }
  #add(command, ...points) {
    const [x0, y0] = this.#at,
      d = this.#digits;
    for (let i = 0; i < points.length; i++) {
      const n = short(points[i] - (i % 2 ? y0 : x0), d);
      command += i && n[0] !== "-" ? ` ${n}` : n;
    }
    this.#path += command;
    this.#at = points.slice(-2);
    this.#reach.push(this.#at[0] / d, this.#at[1] / d);
  }

  beginPath() {
    this.#path = "";
    this.#reach = [];
    this.#at = [0, 0];
  }
  moveTo(x, y) {
    this.#add(this.#path ? "m" : "M", this.#px(x), this.#py(y));
  }
  lineTo(x, y) {
    const a = this.#px(x),
      b = this.#py(y);
    if (a !== this.#at[0] || b !== this.#at[1]) this.#add("l", a, b);
  }
  bezierCurveTo(a, b, c, d, x, y) {
    this.#add("c", this.#px(a), this.#py(b), this.#px(c), this.#py(d), this.#px(x), this.#py(y));
  }
  arc(x, y, r, from, to) {
    this.ellipse(x, y, r, r, 0, from, to);
  }
  /** Clockwise only, which is all the figures need. */
  ellipse(x, y, rx, ry, tilt, from, to) {
    if (rx <= 0 || ry <= 0) return;
    const c = Math.cos(tilt),
      s = Math.sin(tilt),
      at = (a) => [x + rx * Math.cos(a) * c - ry * Math.sin(a) * s, y + rx * Math.cos(a) * s + ry * Math.sin(a) * c];
    const turn = Math.min(TAU, to - from),
      steps = Math.max(1, Math.ceil(turn / (TAU / 4) - 1e-6)),
      k = this.#m[0] * this.#digits,
      size = (r) => Math.round(r * k) / this.#digits;
    this.lineTo(...at(from));
    // Whole rounds go in two halves; the quarter points tell how far it reaches.
    for (let i = 1; i <= steps; i++) {
      const [ex, ey] = at(from + (turn * i) / steps);
      if (steps > 2 && i % 2 && i < steps) this.#reach.push(this.#px(ex) / this.#digits, this.#py(ey) / this.#digits);
      else this.#add(`a${size(rx)} ${size(ry)} ${Math.round((tilt * 360) / TAU)} 0 1 `, this.#px(ex), this.#py(ey));
    }
  }

  /** For what others put into the picture, such as a desk. */
  fillRect(x, y, w, h) {
    this.beginPath();
    this.moveTo(x, y);
    for (const [a, b] of [
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
      [x, y],
    ])
      this.lineTo(a, b);
    this.fill();
  }

  stroke() {
    if (this.strokeStyle === HOLE) return this.#cut();
    this.#flush();
    const width = Math.round(this.lineWidth * this.#m[0] * this.#digits * 2) / this.#digits / 2;
    this.#line = {
      path: this.#path,
      look: `stroke="${this.strokeStyle}" stroke-width="${width}" stroke-linejoin="round"`,
    };
  }
  fill() {
    if (this.fillStyle === HOLE) return;
    widen(this.bounds, this.#reach);
    if (this.#line?.path === this.#path && this.fillStyle !== HATCH) {
      // the same form with a line around it is one element
      this.#out += `<path paint-order="stroke" fill="${this.fillStyle}" ${this.#line.look} d="${this.#path}"/>`;
      this.#line = null;
      return;
    }
    // Forms of one colour that follow each other are one element: smaller, and without hairlines.
    if (this.fillStyle !== this.#fill || this.#line) {
      this.#flush();
      this.#fill = this.fillStyle;
      this.#box = [...NOWHERE];
    }
    this.#run += this.#path;
    widen(this.#box, this.#reach);
  }

  /** Everything painted so far loses a line along the present path. */
  #cut() {
    this.#flush();
    if (!this.#out) return;
    const id = `crowd-cut-${++count}`,
      area = `x="0" y="0" width="${this.width}" height="${this.height}"`,
      width = Math.round(this.lineWidth * this.#m[0] * 100) / 100;
    this.#out = `<mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="#fff"/><path fill="none" stroke="#000" stroke-width="${width}" stroke-linejoin="round" d="${this.#path}"/></mask><g mask="url(#${id})">${this.#out}</g>`;
  }
  #flush() {
    if (this.#run)
      this.#out +=
        this.#fill === HATCH ? hatched(this.#run, this.#box) : `<path fill="${this.#fill}" d="${this.#run}"/>`;
    if (this.#line) this.#out += `<path fill="none" ${this.#line.look} d="${this.#line.path}"/>`;
    this.#run = "";
    this.#fill = this.#line = null;
  }

  /** Makes the picture just as large as what is painted on it. Not for one with holes. */
  crop() {
    const [l, t, r, b] = this.bounds;
    this.left = Math.floor(l) - 1;
    this.top = Math.floor(t) - 1;
    this.width = Math.ceil(r) + 1 - this.left;
    this.height = Math.ceil(b) + 1 - this.top;
  }

  toString() {
    this.#flush();
    const { left, top, width, height, ground, label } = this,
      text = label.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    const role = text ? `role="img" aria-label="${text}"` : `aria-hidden="true"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${width} ${height}" width="${width}" height="${height}" ${role}>${ground ? `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${ground}"/>` : ""}${this.#out}</svg>`;
  }
}
