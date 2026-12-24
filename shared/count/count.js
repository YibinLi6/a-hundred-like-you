// Counts people like the visitor from the hidden tables of all regions, in the visitor's browser.
//
// The arithmetic comes from the outcome desk kit. A site that counts has a copy of its library at
// /kit/lib/. In the project's folders the paths below lead there directly. On a site this file is
// at /count/count.js, and because an address can't climb above the site's root, "../../kit/lib/"
// ends up at /kit/lib/ all the same.

import { answerFrom, ofHundred } from "../../kit/lib/answer.js";
import { fromTableFile, partsOf, sha256, toText } from "../../kit/lib/bytes.js";
import { isAnswerBefore, leavesOut, questionOf } from "../../kit/lib/catalogue.js";
import { addUp, canBeCounts, toCounts } from "../../kit/lib/hide.js";
import { signatureFits } from "../../kit/lib/keys.js";
import { binsOf, layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { checkFigures, fewerThan } from "../../kit/lib/own-check.js";
import { PlainError } from "../../kit/lib/plain-error.js";
import { checkStatement, folderOf } from "../../kit/lib/region.js";
import { AGES, nameOf } from "./ages.js";
import { Edition, reasonOf, Unusable } from "./edition.js";

/** A region that has not answered after this many milliseconds is left out. */
const PATIENCE = 8000;

/** Figures move from one year to the next by more than chance alone explains. research/ranges.py found how much. */
const FROM_YEAR_TO_YEAR = 0.015;

/** A figure from answerFrom, with a range that is meant to hold for the people of another year, too. */
export const widened = (step) => (step.people > 0
  ? { ...step, low: Math.max(0, step.low - FROM_YEAR_TO_YEAR), high: Math.min(1, step.high + FROM_YEAR_TO_YEAR) }
  : step);

export class Count {
  #edition;
  #answers = new Map(); // hash of a region's tables for a question > promise of what the region answered
  #tables = new Map(); // question id > the table made of all regions that are in
  #files = new Map(); // hash of a file that epoch.json pins, such as desks.json > promise of what it says

  /**
   * :param base: the address of the main site, which has epoch.json and the catalogue
   * :param fetch: how to fetch a file, for tests and for the page that lets you change a table
   * :param patience: how long to wait for a region, in milliseconds
   */
  static async open({ base = "/", fetch = (...request) => globalThis.fetch(...request), patience = PATIENCE } = {}) {
    const count = new Count();
    count.#edition = await Edition.open({ base: new URL(base, globalThis.location?.href), fetch, patience });
    count.catalogue = count.#edition.catalogue;
    return count;
  }

  /** The regions, each { id, name, origin, desks, epoch }. `desks` says how many there are. */
  get regions() {
    return this.#regions.map(({ id, name, origin, desks, epoch }) => ({ id, name, origin, desks, epoch }));
  }

  get #regions() {
    return this.#edition.epoch.regions;
  }

  /**
   * Fetches a question's tables from all regions at once and adds them up.
   *
   * A region that can't be used is left out, and the others still count. Asking again tries only those
   * regions again. If we have put new tables online since the page was opened, it goes on with those.
   *
   * :param onRegion: called once for each region, as soon as it is in or given up:
   *   { id, name, desks, ok, people, noise } or { id, name, desks, ok, reason, wrongDesks, people: 0 }.
   *   `reason` is "late", "missing", "changed", or "nonsense" if it sent what it published and the
   *   random numbers in there don't cancel. `wrongDesks` lists { code, name }, if known.
   * :param again: false takes what is in already, so that nobody waits for a region that hangs. It asks
   *   only while no region is in
   * :return: { question, layout, counts, regions }, the last one with the counts of each region
   */
  async table(questionId, { onRegion = () => {}, again = true } = {}) {
    const known = this.#tables.get(questionId);
    if (!again && known?.regions.some(({ ok }) => ok)) {
      known.regions.forEach(({ counts, ...told }) => onRegion(told));
      return known;
    }
    const question = questionOf(this.catalogue, questionId);
    const layout = layoutOf(this.catalogue, question);
    const waiting = new Set(this.#regions.map(({ id }) => id));
    const tell = ({ counts, ...told }) => waiting.delete(told.id) && onRegion(told);

    const regions = await this.#edition.upToDate(() => Promise.all(this.#regions.map(async (region) => {
      const key = `${region.id} ${region.bundles[questionId]}`;
      if (!this.#answers.has(key)) this.#answers.set(key, this.#ask(region, questionId, layout.size));
      const answer = await this.#answers.get(key);
      if (!answer.ok) this.#answers.delete(key);
      if (answer.reason !== "changed") tell(answer); // tables that don't fit may be new ones
      return answer;
    })));
    regions.forEach(tell);

    const counts = new Array(layout.size).fill(0);
    for (const region of regions) region.counts?.forEach((people, cell) => { counts[cell] += people; });
    const table = { question, layout, counts, regions };
    this.#tables.set(questionId, table);
    return table;
  }

  /**
   * How it went for people like the visitor. Call `table` for the question first.
   *
   * :param about: what the visitor tapped, such as { now: "0", disability: "yes" }. It is used here
   *   and goes nowhere else.
   * :return: { everyone, steps, chosen, about, regions: { answered, asked, leftOut }, desks }
   */
  answer(questionId, about = {}) {
    const { layout, counts, regions } = this.#tableOf(questionId);
    const answered = regions.filter(({ ok }) => ok);
    const noise = Math.hypot(...answered.map((region) => region.noise)); // each region has its own, and they add up like this
    const { everyone, steps, chosen } = answerFrom(layout, counts, about, noise);
    return {
      everyone: widened(everyone),
      steps: steps.map(widened),
      chosen,
      about,
      regions: { answered: answered.length, asked: regions.length, leftOut: regions.filter(({ ok }) => !ok) },
      desks: answered.reduce((sum, { desks }) => sum + desks, 0),
    };
  }

  /**
   * How many people like the visitor got better: each one's answer after the operation, next to their
   * own answer before it. The group is the one that `answer` starts with. Call `table` first.
   *
   * It relies on our catalogue, which lists the answers from worst to best for every question that
   * has the answer before.
   *
   * :param about: as for `answer`. If it says how it is now, everyone in the group started there.
   * :return: { people, better, same, worse }, where `people` answered both times. It is null for a
   *   question whose tables don't hold the answer before. Nobody can tell there.
   */
  change(questionId, about = {}) {
    const { layout, counts } = this.#tableOf(questionId);
    const before = layout.traits.find(({ name }) => isAnswerBefore(this.catalogue.traits[name]));
    if (!before) return null;
    const { everyone, steps, chosen } = this.answer(questionId, about);
    const { match } = steps[chosen] ?? everyone;
    const sums = [0, 0, 0]; // worse, same, better
    for (const answer of match[before.name] ? [match[before.name]] : before.bins) {
      const from = layout.levels.indexOf(answer);
      if (from < 0) continue; // "?"
      levelsOf(layout, counts, { ...match, [before.name]: answer }).forEach((people, to) => { sums[Math.sign(to - from) + 1] += people; });
    }
    const [worse, same, better] = sums.map((people) => Math.max(0, people)); // noise can go below zero
    return { people: worse + same + better, better, same, worse };
  }

  /**
   * Where the people like the visitor are: how many of the group that `answer` starts with each region
   * has. Together they are exactly the `people` of that group. Call `table` first.
   *
   * :return: [{ id, name, desks, people }] in the order of the list of regions, without those left out
   */
  byRegion(questionId, about = {}) {
    const { layout, regions } = this.#tableOf(questionId);
    const { everyone, steps, chosen } = this.answer(questionId, about);
    const { match, levels } = steps[chosen] ?? everyone;
    return regions.filter(({ ok }) => ok).map(({ id, name, desks, counts }) => {
      const inRegion = levelsOf(layout, counts, match).filter((_, level) => levels[level] > 0); // noise can take a sum below zero, and then it counts as nobody
      return { id, name, desks, people: inRegion.reduce((sum, people) => sum + people, 0) };
    });
  }

  /**
   * How everyone is spread over the answers to one trait, such as who else could not kneel before.
   * People who did not answer it are not counted.
   *
   * :return: { people, bins: [{ value, people, of100 }] }
   */
  spread(questionId, trait) {
    const { layout, counts } = this.#tableOf(questionId);
    const values = layout.traits.find(({ name }) => name === trait)?.bins;
    if (!values) throw new PlainError(`The question "${questionId}" has no trait "${trait}".`);
    const inBin = binsOf(layout, counts, trait);
    const bins = values.map((value, i) => ({ value, people: Math.max(0, inBin[i]) })).filter(({ value }) => value !== "?"); // noise can go below zero
    const people = bins.reduce((sum, bin) => sum + bin.people, 0);
    return { people, bins: bins.map((bin) => ({ ...bin, of100: people > 0 ? ofHundred(bin.people / people) : 0 })) };
  }

  /**
   * What one hospital's desk says on its own, checked all the way from epoch.json to its signature.
   *
   * :return: { code, name, url, ok: true, figure } where figure is { people, of100, before? }. It is
   *   null if fewer than 30 people answered there, or, with `leftOut: true`, if the catalogue leaves
   *   this hospital's answers out. (A desk can also hold a figure back. Ours don't: the build looks.)
   *   In a region with noise a figure is blurred: { people, of100, giveOrTake }. Nobody may show one without
   *   its "give or take", and sayOwn has the words for that. Where one is missing there, `fewerThan` says how
   *   many people it can be, because it takes more than 30 to give one.
   *   When the desk can't be used: { ..., ok: false, reason: "late" | "missing" | "changed" }.
   */
  async own(code, questionId) {
    const question = questionOf(this.catalogue, questionId);
    return this.#edition.upToDate(async () => {
      const { name, url, region } = await this.#desk(code);
      const told = { code, name, url };
      if (leavesOut(question, code)) return { ...told, ok: true, figure: null, leftOut: true };
      try {
        const listed = await this.#entryOf(code, region);
        const statement = await this.#edition.json(new URL("desk.json", url), listed.sha256);
        if (!(await signatureFits(statement, listed.sign))) throw new Unusable("changed");
        await checkStatement(statement);
        const said = await this.#edition.json(new URL("own.json", url), statement.own);
        checkFigures(said, statement.noise);
        const figure = said.figures?.[questionId] ?? null;
        return { ...told, ok: true, figure, ...(!figure && statement.noise > 0 && { fewerThan: fewerThan(statement.noise) }) };
      } catch (error) {
        return { ...told, ok: false, reason: reasonOf(error) };
      }
    });
  }

  /**
   * What would be usual at one hospital, to say next to its own figure (see say-chance.js). No desk can
   * know what is usual elsewhere, so none signs this. We add it, and the region's list pins it.
   *
   * :return: { ok: true, figure } where figure is { usual, low, high, where, maybeTheForm? }. It is null
   *   if the desk has no figure for this question, or if the hospital is not compared with others. Then
   *   `notCompared` says why, in words for people. When the file can't be used: { ok: false, reason:
   *   "late" | "missing" | "changed" }, and nobody can say what would be usual there.
   */
  async usual(code, questionId) {
    questionOf(this.catalogue, questionId);
    return this.#edition.upToDate(async () => {
      const { url, region } = await this.#desk(code);
      try {
        const { extra } = await this.#entryOf(code, region);
        if (!extra?.["usual.json"]) throw new Unusable("missing");
        const { figures, notCompared } = JSON.parse(toText(await this.#edition.bytes(new URL("usual.json", url), extra["usual.json"])));
        return { ok: true, figure: figures[questionId] ?? null, ...(notCompared && { notCompared }) };
      } catch (error) {
        return { ok: false, reason: reasonOf(error) };
      }
    });
  }

  /**
   * How it went at each age, for the people of one step of an answer. The desks' tables don't hold age. So these are
   * not the desks' figures: our build counts them straight from the files of NHS England (tools/ages.mjs).
   *
   * :param match: what these people have in common, as the step says it, such as { now: "0", sex: "woman" }
   * :return: { ages, unknown }. `ages` has { id, people, can, share } for each of the four, and only the id where
   *   fewer than 100 people are of that age. Of `unknown` of 100 people the files don't tell the age
   */
  async ages(questionId, match = {}) {
    const question = questionOf(this.catalogue, questionId);
    const { groups, unknown } = await this.#pinned("ages", "The figures for each age");
    const found = groups[questionId]?.[nameOf(question, match)] ?? [];
    const ages = AGES.map(({ id }, i) => (found[i] ? { id, people: found[i][0], can: found[i][1], share: found[i][1] / found[i][0] } : { id }));
    return { ages, unknown: unknown[question.joint] };
  }

  /** All desks: { code, name, town, region, lat, lon, note?, url }. */
  async desks() {
    const list = await this.#pinned("desks", "The list of hospitals");
    const originOf = new Map(this.#regions.map(({ id, origin }) => [id, origin]));
    return list.map((desk) => ({ ...desk, url: `${originOf.get(desk.region)}/${folderOf(desk.code)}/` }));
  }

  /** What a file on the main site says that epoch.json pins under this name. `what` is how a message calls it. */
  async #pinned(name, what) {
    const { said, error } = await this.#edition.upToDate(async () => {
      const hash = this.#edition.epoch[name];
      if (!this.#files.has(hash)) this.#files.set(hash, this.#edition.bytes(this.#edition.at(`${name}.json`), hash).then((bytes) => JSON.parse(toText(bytes))));
      try {
        return { said: await this.#files.get(hash) };
      } catch (problem) {
        this.#files.delete(hash); // so that the next call tries again
        return { reason: reasonOf(problem), error: problem };
      }
    });
    if (error) throw new PlainError(`${what} can't be loaded. Check your connection and try again.`, { cause: error });
    return said;
  }

  async #desk(code) {
    const desk = (await this.desks()).find((entry) => entry.code === code);
    if (desk) return desk;
    throw new PlainError(`There is no desk with the code "${code}".`);
  }

  #tableOf(questionId) {
    const table = this.#tables.get(questionId);
    if (table) return table;
    throw new PlainError(`The tables for "${questionId}" are not in yet. Call table("${questionId}") and wait for it first.`);
  }

  /** One region's total for a question. Never throws: a region that can't be used says why. */
  async #ask(region, questionId, size) {
    const { id, name, desks, noise, bundles } = region;
    try {
      const bundle = await this.#edition.get(new URL(`bundles/${questionId}.bin`, `${region.origin}/`));
      if ((await sha256(bundle)) !== bundles[questionId]) {
        return { id, name, desks, ok: false, reason: "changed", wrongDesks: await this.#wrongDesks(region, questionId, bundle, size), people: 0 };
      }
      const counts = toCounts(addUp(partsOf(bundle, desks, size).map(fromTableFile)));
      if (!canBeCounts(counts, noise)) throw new Unusable("nonsense");
      return { id, name, desks, ok: true, people: counts.reduce((sum, people) => sum + people, 0), noise, counts };
    } catch (error) {
      return { id, name, desks, ok: false, reason: reasonOf(error), people: 0 };
    }
  }

  /** Whose part of a bundle is not what it published? Not knowing is fine: the region is out anyway. */
  async #wrongDesks(region, questionId, bundle, size) {
    try {
      const list = await this.#edition.listOf(region);
      const published = JSON.parse(toText(await this.#edition.bytes(new URL(`bundles/${questionId}.json`, `${region.origin}/`), list.bundles[questionId].json)));
      const found = await Promise.all(partsOf(bundle, list.desks.length, size).map(sha256));
      return list.desks.filter(({ code }, i) => found[i] !== published[code]).map(({ code, name }) => ({ code, name }));
    } catch {
      return [];
    }
  }

  /** What a region's list says about one of its desks. */
  async #entryOf(code, regionId) {
    const { desks } = await this.#edition.listOf(this.#regions.find(({ id }) => id === regionId));
    return desks.find((entry) => entry.code === code);
  }
}
