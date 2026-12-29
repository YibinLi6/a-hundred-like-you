// Draws how far off answers are, from the two tests in research/ai-alone.md and research/ai-asks-us.md:
// a strip of dots for each way of asking. The line in the middle is the truth, and every dot is one answer.

const INK = "#1D1B2E",
  WHITE = "#FFFFFF",
  LINE = "#D3C8B0";
const OURS = "#D7301F"; // what we counted, and what an AI says after it has asked us
const NEAR = 10; // points out of 100. The white field in the middle ends there
const TIMES = 5; // most AIs were asked each question so often, so a figure of ours gets as many dots

/** Between 0 and 1, always the same, and never two neighbours at the same height. */
const spread = (i) => (i * 0.6180339887 + 0.5) % 1;

/**
 * What the two tests found, as strips: { label, off, far, gaps, ours, partly }. `gaps` says for each answer
 * how many points it was too high or too low. If an AI got only some of the questions, `partly` says how many,
 * and so does the label. Only a round with thinking is then left out.
 *
 * :return: { ours, everyone, ais: [{ name, maker, alone, thinking, asking }] }, the closest AI first. An AI
 *   has no `thinking` or no `asking` if it wasn't tried
 */
export async function readStrips() {
  const [alone, asking] = await Promise.all(
    ["ai_alone", "ai_asks_us"].map(async (name) => (await fetch(`/results/${name}.json`)).json()),
  );
  const strip = (counted, numbersFor, more) => ({
    off: counted.off_by,
    far: counted.more_than_10_off,
    ...more,
    gaps: alone.questions.flatMap((question, i) =>
      numbersFor(question, i)
        .filter((number) => number !== null)
        .map((number) => number - question.truth),
    ),
  });
  const all = alone.questions.length,
    isWhole = (counted) => counted?.questions === all;
  const named = (label, counted) => {
    const partly = isWhole(counted) ? 0 : counted.questions;
    return { label: `${label}${partly ? ` (${partly})` : ""}`, partly };
  };
  const always = (key, more) => strip(alone.compared_with[key], (question) => Array(TIMES).fill(question[key]), more);
  const ais = Object.entries(alone.ais).map(([ai, { name, made_by: maker, first, thinking }]) => {
    const us = asking.ais[ai]?.asks_us;
    return {
      name,
      maker,
      alone: strip(first, (question) => question[ai] ?? [], named("on its own", first)),
      thinking: isWhole(thinking)
        ? strip(thinking, (question) => [question.with_thinking[ai]], { label: "thinking first" })
        : null,
      asking: us
        ? strip(us, (question, i) => asking.questions[i][ai], { ...named("asking us", us), ours: true })
        : null,
    };
  });
  return {
    ours: always("like_them", { ours: true }),
    everyone: always("everyone"),
    ais: ais.sort((a, b) => a.alone.off - b.alone.off),
  };
}

/** The strips of several AIs as one. Each AI counts the same, however often it was asked. */
export function together(strips) {
  const average = (numbers) => numbers.reduce((sum, number) => sum + number, 0) / numbers.length;
  return {
    gaps: strips.flatMap(({ gaps }) => gaps),
    off: average(strips.map(({ gaps }) => average(gaps.map(Math.abs)))),
    ours: strips[0].ours,
  };
}

/** Writes in the fonts of our pages. `name` is for the names and the large numbers. */
export function writer(pen) {
  return (text, x, y, { size, name = false, align = "left" }) => {
    pen.font = name ? `660 ${size}px Jost` : `400 ${size}px Atkinson`;
    pen.fillStyle = INK;
    pen.textAlign = align;
    pen.fillText(text, x, y);
  };
}

/**
 * Draws bands one below the other. A band has a name on the left and one strip or several.
 *
 * :param bands: [{ name, about, strips }]
 * :param left, right: where the lines begin and end
 * :param from, to: where the dots may stand
 * :param top, bottom: where the first band begins and the last one ends. The words above need five lines
 * :param text, names, numbers: how large the letters are
 * :param dot: how large a dot is, from its middle
 * :param off: where the number of points ends. `far` is the same for how many of 100 are more than 10 off
 */
export function drawBands(pen, bands, { left, right, from, to, top, bottom, text, names, numbers, dot, off, far }) {
  const furthest = Math.max(...bands.flatMap(({ strips }) => strips).flatMap(({ gaps }) => gaps.map(Math.abs))) + 3;
  const say = writer(pen),
    middle = (from + to) / 2,
    point = (to - from) / 2 / furthest,
    line = text * 1.24;
  const heights = bands.map(({ about, strips }) => Math.max(strips.length, about ? 1.45 : 1)),
    all = heights.reduce((sum, height) => sum + height, 0);
  const strip = (bottom - top) / all,
    above = top - text * 0.65;
  const box = (x, y, width, height, colour) => {
    pen.fillStyle = colour;
    pen.fillRect(x, y, width, height);
  };

  box(middle - NEAR * point, above, 2 * NEAR * point, bottom - above, WHITE);
  for (const at of [-50, 50]) box(middle + at * point - 1, above, 2, bottom - above, LINE);
  box(middle - 1, above, 2, bottom - above, INK);
  box(left, bottom, right - left, 2, LINE);
  say("50 too low", middle - 50 * point, above - text * 0.6, { size: text, align: "center" });
  say("right", middle, above - text * 0.6, { size: names, name: true, align: "center" });
  say("50 too high", middle + 50 * point, above - text * 0.6, { size: text, align: "center" });
  const head = (words, x) =>
    words.forEach((part, i) =>
      say(part, x, above - text * 0.6 - (words.length - 1 - i) * line, { size: text, align: "right" }),
    );
  head(["off by, on", "average"], off);
  if (far) head(["more than", "10 off"], far);

  let y = top;
  bands.forEach(({ name, about, strips }, i) => {
    const height = heights[i] * strip,
      first = y + (height - strips.length * strip) / 2;
    box(left, y, right - left, 2, LINE);
    const words = about ? names * 0.75 + line : names * 0.75,
      start = strips.length > 1 ? first + strip / 2 + names * 0.35 : y + (height - words) / 2 + names * 0.75;
    say(name, left, start, { size: names, name: true });
    if (about) say(about, left, start + line, { size: text });
    strips.forEach(({ label, off: average, far: many, gaps, ours }, n) => {
      const upper = first + n * strip,
        centre = upper + strip / 2;
      if (label) say(label, from - text * 0.9, centre + text * 0.35, { size: text, align: "right" });
      pen.globalAlpha = 0.5;
      pen.fillStyle = ours ? OURS : INK;
      [...gaps]
        .sort((a, b) => a - b)
        .forEach((gap, at) => {
          pen.beginPath();
          pen.arc(
            middle + gap * point,
            upper + strip * 0.1 + dot + spread(at) * (strip * 0.8 - 2 * dot),
            dot,
            0,
            2 * Math.PI,
          );
          pen.fill();
        });
      pen.globalAlpha = 1;
      say(Math.round(average), off, centre + numbers * 0.35, { size: numbers, name: true, align: "right" });
      if (far) say(`${many} of 100`, far, centre + text * 0.35, { size: text, align: "right" });
    });
    y += height;
  });
}
