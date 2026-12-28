// The sixteen scenes: colours that can be read, words that are true, and a scene for every goal.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { POSES } from "../../shared/crowd/poses.js";
import { SCENES } from "../../shared/crowd/scenes.js";
import { between, bolder, tintsOf } from "../../shared/crowd/paint.js";
import { cast } from "../../shared/crowd/draw.js";
import { costume } from "../../shared/crowd/stage.js";

const catalogue = JSON.parse(await readFile(new URL("../../shared/catalogue/catalogue.json", import.meta.url), "utf8"));

function luminance(colour) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(colour.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

for (const [name, { ground, ink }] of Object.entries(SCENES)) {
  const ratio = contrast(ground, ink);
  test(`${name}: text on the ground has a contrast of ${ratio.toFixed(2)} to 1, at least 7`, () =>
    assert.ok(ratio >= 7));
}

/** The tones for the clothes of those in the shade, next to a light, a brown and a dark face. */
const clothes = ({ shade }) => shade.slice(0, 9).filter((_, i) => i % 3);

test("who does it stands out by lightness too, not only by hue", () => {
  for (const [name, scene] of Object.entries(SCENES))
    for (const tone of [scene.quiet, ...clothes(scene)]) {
      const clear = scene.wear.filter((colour) => contrast(colour, tone) >= 1.8);
      assert.ok(
        clear.length >= 2,
        `${name}: only ${clear.length} of the four clothes colours differ enough from ${tone} in the shade`,
      );
    }
});

/** In the garden most stay standing. Dark green on dark green nobody saw them, nor dark blue at night, so there they are lighter than the ground, and stand out more. */
const isLighter = (name) => ["kneel", "windows"].includes(name);

test("those in the shade can be told from the ground, and stay behind it", () => {
  for (const [name, scene] of Object.entries(SCENES)) {
    const { ground, quiet, shade } = scene,
      ratio = contrast(ground, quiet),
      least = isLighter(name) ? 1.4 : 1.15;
    assert.ok(ratio >= least && ratio < 2, `${name}: ${ratio.toFixed(2)}`);
    for (const tone of clothes(scene))
      assert.ok(
        luminance(tone) > luminance(ground) === isLighter(name) &&
          contrast(ground, tone) >= least &&
          contrast(ground, tone) < 2.75,
        `${name}: clothes ${contrast(ground, tone).toFixed(2)}`,
      );
    for (const hair of shade.slice(9))
      assert.ok(contrast(ground, hair) >= 1.1, `${name}: hair ${contrast(ground, hair).toFixed(2)}`);
  }
});

// Whoever is not counted is no less of a person: with weak eyes, too, one sees a face, and where it ends.
test("everybody for whom it did not go well has a face that stands out from their clothes by 3 to 1", () => {
  const all = Object.entries(SCENES).flatMap(([name, scene]) => [[name, scene], ...Object.entries(scene.own ?? {})]);
  assert.ok(all.length > 16);
  for (const [name, scene] of all)
    for (const [way, seen] of [
      [name, scene],
      [`${name}, with more contrast`, bolder(scene)],
    ]) {
      const faces = new Set();
      for (const one of cast()) {
        const who = costume(one, SCENES[name] ? name : "ease"),
          { skin, top, inner, trim, pattern, hat, bottom } = tintsOf(who, seen, "shade");
        faces.add(skin);
        for (const cloth of [top, inner, trim, pattern, hat, ...(who.top.kind === "sari" ? [bottom] : [])])
          assert.ok(
            contrast(skin, cloth) >= 3,
            `${way}: ${contrast(skin, cloth).toFixed(2)} between ${skin} and ${cloth}`,
          );
      }
      assert.equal(faces.size, 3, `${way}: light, brown and dark faces stay different`);
    }
});

test("those in the middle are lighter than the ground and than the clothes of the others, so nobody needs to see colours", () => {
  for (const [name, scene] of Object.entries(SCENES)) {
    const { ground, quiet, pale, wear } = scene;
    assert.ok(
      luminance(quiet) > luminance(ground) === isLighter(name) &&
        [ground, quiet, ...clothes(scene)].every((tone) => luminance(tone) < luminance(pale)),
      name,
    );
    if (name === "arrive") continue; // nobody is counted there
    assert.ok(
      contrast(pale, ground) >= 1.35,
      `${name}: ${contrast(pale, ground).toFixed(2)} between the light ones and the ground`,
    );
    assert.ok(
      contrast(pale, quiet) >= 1.6,
      `${name}: ${contrast(pale, quiet).toFixed(2)} between the light ones and the plain tone`,
    );
    for (const tone of clothes(scene))
      assert.ok(
        contrast(pale, tone) >= 1.8,
        `${name}: ${contrast(pale, tone).toFixed(2)} between the light ones and the clothes in the shade`,
      );
    assert.ok(
      wear.filter((colour) => contrast(colour, pale) >= 1.5).length >= 2,
      `${name}: too few clothes stand out from the light ones`,
    );
    const strong = bolder(scene);
    assert.equal(bolder(scene), strong);
    assert.deepEqual([strong.ground, strong.ink, strong.wear], [ground, scene.ink, wear]);
    for (const tone of ["quiet", "pale"])
      assert.ok(
        contrast(strong[tone], ground) > contrast(scene[tone], ground) * 1.1,
        `${name}: with more contrast "${tone}" is hardly stronger`,
      );
  }
});

test("whoever asks for more contrast can tell those from the ground for whom it did not go well", () => {
  for (const [name, scene] of Object.entries(SCENES)) {
    const { ground, quiet, line = quiet } = bolder(scene),
      ratio = contrast(line, ground);
    assert.ok(ratio >= 3, `${name}: ${ratio.toFixed(2)} to 1`);
  }
});

test("from one scene to the next all colours change together, and those in the shade never flare up", () => {
  const colours = (scene) =>
    [scene.ground, scene.quiet, ...scene.shade, ...scene.wear].map((colour) => colour.toLowerCase());
  for (const from of Object.values(SCENES))
    for (const to of Object.values(SCENES)) {
      assert.deepEqual(colours(between(from, to, 0)), colours(from));
      assert.deepEqual(colours(between(from, to, 1)), colours(to));
      for (const t of [0.2, 0.4, 0.6, 0.8]) {
        const { ground, quiet } = between(from, to, t),
          ratio = contrast(ground, quiet);
        assert.ok(ratio < 2, `${ground} and ${quiet}: ${ratio.toFixed(2)}`);
      }
    }
});

test("every goal in the catalogue has a scene, and every pose exists", () => {
  const wanted = new Set(
    JSON.stringify(catalogue)
      .match(/"scene":"[^"]+"/g)
      .map((found) => found.slice(9, -1)),
  );
  assert.ok(wanted.size > 10);
  for (const name of wanted) assert.ok(SCENES[name], `the catalogue asks for the scene "${name}"`);
  for (const [name, { can, partly, cannot, icon = [] }] of [
    ...Object.entries(SCENES),
    ...Object.values(SCENES).flatMap(({ own }) => Object.entries(own ?? {})),
  ]) {
    for (const joint of ["knee", "hip"]) {
      for (const pose of [
        can[joint] ?? can,
        partly[joint] ?? partly,
        cannot[joint] ?? cannot,
        icon.map((one) => one[joint] ?? one),
      ].flat())
        assert.ok(pose === "about" || POSES[pose], `${name}: no pose "${pose}"`);
      const first = icon.length ? (icon[1][joint] ?? icon[1]) : (cannot[joint] ?? cannot)[0];
      assert.notEqual(first, "about", `${name}: the icon of those who don't needs a pose of its own`);
    }
  }
});

test("each scene can be put into words", () => {
  for (const [name, { describe }] of Object.entries(SCENES)) {
    for (const n of [0, 1, 13, 99, 100]) {
      const said = describe(n);
      assert.match(said, /^A hundred /, name);
      assert.doesNotMatch(said, /[!–—]/, name);
      if (name !== "arrive") {
        assert.ok(said.includes(` ${n} `), `${name}: ${said}`);
        assert.ok(said.includes(` ${100 - n} `), `${name}: ${said}`);
      }
    }
  }
  assert.equal(SCENES.kneel.describe(13), "A hundred people. 13 are kneeling and gardening. 87 stay standing.");
  assert.equal(SCENES.kneel.describe(99), "A hundred people. 99 are kneeling and gardening. 1 stays standing.");
  assert.equal(
    SCENES.kneel.describe(12, 30),
    "A hundred people. 12 are kneeling and gardening. 30 more kneel with both hands on one knee. 58 stay standing.",
  );
  assert.equal(
    SCENES.stairs
      .describe(98, 1)
      .match(/\. 1 more (\S+)/)?.[1]
      .at(-1),
    "s",
    "one person holds, two hold",
  );
  for (const [name, { describe }] of [
    ...Object.entries(SCENES).filter(([name]) => name !== "arrive"),
    ...Object.values(SCENES).flatMap(({ own }) => Object.entries(own ?? {})),
  ]) {
    for (const [n, middle, more, rest] of [
      [12, 30, 30, 58],
      [1, 1, 1, 98],
      [0, 100, 100, 0],
      [60, 40, 40, 0],
      [80, 60, 20, 0],
    ]) {
      const said = describe(n, middle);
      assert.match(
        said,
        new RegExp(`^A hundred people\\. ${n} [^.]+\\. ${more} more [^.]+\\. ${rest} [^.]+\\.$`),
        name,
      );
      assert.doesNotMatch(said, /[!–—]/, name);
    }
    assert.equal(describe(12, 0), describe(12), name);
  }
});
