// Counts people like the visitor from the hidden tables of all regions, in the visitor's browser.
//
// The arithmetic comes from the outcome desk kit. A site that counts has a copy of its library at
// /kit/lib/. In the project's folders the paths below lead there directly. On a site this file is
// at /count/count.js, and because an address can't climb above the site's root, "../../kit/lib/"
// ends up at /kit/lib/ all the same.

import { answerFrom, ofHundred } from "../../kit/lib/answer.js";
import { fromTableFile, partsOf, sha256, toText } from "../../kit/lib/bytes.js";
import { catalogueHash, isAnswerBefore, leavesOut, parseCatalogue, questionOf } from "../../kit/lib/catalogue.js";
import { addUp, canBeCounts, toCounts } from "../../kit/lib/hide.js";
import { signatureFits } from "../../kit/lib/keys.js";
import { binsOf, layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { checkFigures } from "../../kit/lib/own.js";
import { PlainError } from "../../kit/lib/plain-error.js";
import { checkEpoch, checkRegionFile, checkStatement, folderOf, parseFile } from "../../kit/lib/region.js";

/** A region that has not answered after this many milliseconds is left out. */
const PATIENCE = 8000;

export class Count {
  #fetch;
  #patience;
  #base;
  #epoch;
  #answers = new Map(); // question id > region id > promise of what that region answered
  #tables = new Map(); // question id > the table made of all regions that are in
  #lists = new Map(); // region id > promise of its list of desks
  #desks;

  /**
   * :param base: the address of the main site, which has epoch.json and the catalogue
   * :param fetch: how to fetch a file, for tests and for the page that lets you change a table
   * :param patience: how long to wait for a region, in milliseconds
   */
  static async open({ base = "/", fetch = (...request) => globalThis.fetch(...request), patience = PATIENCE } = {}) {
    const count = new Count();
    count.#fetch = fetch;
    count.#patience = patience;
    count.#base = new URL(base, globalThis.location?.href);
    try {
      const [epoch, catalogue] = await Promise.all([count.#read("epoch.json"), count.#read("catalogue/catalogue.json")]);
      count.#epoch = parseFile(toText(epoch), "epoch.json");
      await checkEpoch(count.#epoch);
      count.catalogue = parseCatalogue(toText(catalogue));
    } catch (error) {
      throw new PlainError("The list of desks can't be loaded, so nothing can be counted. Check your connection and load the page again.", { cause: error });
    }
    if ((await catalogueHash(count.catalogue)) !== count.#epoch.catalogue) {
      throw new PlainError("The list of questions doesn't fit the list of desks. The site may be changing right now. Load the page again in a minute.");
    }
    return count;
  }

  /** The regions, each { id, name, origin, desks, epoch }. `desks` says how many there are. */
  get regions() {
    return this.#epoch.regions.map(({ id, name, origin, desks, epoch }) => ({ id, name, origin, desks, epoch }));
  }

  /**
   * Fetches a question's tables from all regions at once and adds them up.
   *
   * A region that can't be used is left out, and the others still count. Asking again tries only those
   * regions again.
   *
   * :param onRegion: called for each region as soon as it is in or given up:
   *   { id, name, desks, ok, people, noise } or { id, name, desks, ok, reason, wrongDesks, people: 0 }.
   *   `reason` is "late", "missing", "changed", or "nonsense" if it sent what it published and the
   *   random numbers in there don't cancel. `wrongDesks` lists { code, name }, if known.
   * :return: { question, layout, counts, regions }, the last one with the counts of each region
   */
  async table(questionId, { onRegion = () => {} } = {}) {
    const question = questionOf(this.catalogue, questionId);
    const layout = layoutOf(this.catalogue, question);
    if (!this.#answers.has(questionId)) this.#answers.set(questionId, new Map());
    const known = this.#answers.get(questionId);

    const regions = await Promise.all(this.#epoch.regions.map(async (region) => {
      if (!known.has(region.id)) known.set(region.id, this.#ask(region, questionId, layout.size));
      const answer = await known.get(region.id);
      if (!answer.ok) known.delete(region.id);
      const { counts, ...told } = answer;
      onRegion(told);
      return answer;
    }));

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
    return {
      ...answerFrom(layout, counts, about, noise),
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
   *   this hospital's answers out. When the desk can't be used: { ..., ok: false, reason: "late" |
   *   "missing" | "changed" }.
   */
  async own(code, questionId) {
    const question = questionOf(this.catalogue, questionId);
    const { name, url, region } = await this.#desk(code);
    const told = { code, name, url };
    if (leavesOut(question, code)) return { ...told, ok: true, figure: null, leftOut: true };
    try {
      const listed = await this.#entryOf(code, region);
      const statement = await this.#pinnedFile(new URL("desk.json", url), listed.sha256);
      if (!(await signatureFits(statement, listed.sign))) throw new Unusable("changed");
      await checkStatement(statement);
      const { figures } = await this.#pinnedFile(new URL("own.json", url), statement.own);
      checkFigures(figures);
      return { ...told, ok: true, figure: figures?.[questionId] ?? null };
    } catch (error) {
      return { ...told, ok: false, reason: reasonOf(error) };
    }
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
    const { url, region } = await this.#desk(code);
    try {
      const { extra } = await this.#entryOf(code, region);
      if (!extra?.["usual.json"]) throw new Unusable("missing");
      const { figures, notCompared } = JSON.parse(toText(await this.#pinned(new URL("usual.json", url), extra["usual.json"])));
      return { ok: true, figure: figures[questionId] ?? null, ...(notCompared && { notCompared }) };
    } catch (error) {
      return { ok: false, reason: reasonOf(error) };
    }
  }

  /** All desks: { code, name, town, region, lat, lon, note?, url }. */
  async desks() {
    this.#desks ??= this.#read("desks.json").then(async (bytes) => {
      if ((await sha256(bytes)) !== this.#epoch.desks) throw new Unusable("changed");
      return JSON.parse(toText(bytes));
    }).catch((error) => {
      this.#desks = undefined; // so that the next call tries again
      throw new PlainError("The list of hospitals can't be loaded. Check your connection and try again.", { cause: error });
    });
    const originOf = new Map(this.#epoch.regions.map(({ id, origin }) => [id, origin]));
    return (await this.#desks).map((desk) => ({ ...desk, url: `${originOf.get(desk.region)}/${folderOf(desk.code)}/` }));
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
      const bundle = await this.#get(new URL(`bundles/${questionId}.bin`, `${region.origin}/`));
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
      const list = await this.#listOf(region);
      const published = JSON.parse(toText(await this.#pinned(new URL(`bundles/${questionId}.json`, `${region.origin}/`), list.bundles[questionId].json)));
      const found = await Promise.all(partsOf(bundle, list.desks.length, size).map(sha256));
      return list.desks.filter(({ code }, i) => found[i] !== published[code]).map(({ code, name }) => ({ code, name }));
    } catch {
      return [];
    }
  }

  /** A region's list of desks. It is fetched once, unless that fails. */
  #listOf({ id, origin, sha256: hash }) {
    const load = async () => {
      const list = await this.#pinnedFile(new URL("region.json", `${origin}/`), hash);
      await checkRegionFile(list);
      return list;
    };
    if (!this.#lists.has(id)) this.#lists.set(id, load().catch((error) => { this.#lists.delete(id); throw error; }));
    return this.#lists.get(id);
  }

  /** What a region's list says about one of its desks. */
  async #entryOf(code, regionId) {
    const { desks } = await this.#listOf(this.#epoch.regions.find(({ id }) => id === regionId));
    return desks.find((entry) => entry.code === code);
  }

  async #pinnedFile(url, hash) {
    return parseFile(toText(await this.#pinned(url, hash)), url.pathname);
  }

  /** Fetches a file that must be exactly the one that was published. */
  async #pinned(url, hash) {
    const bytes = await this.#get(url);
    if ((await sha256(bytes)) !== hash) throw new Unusable("changed");
    return bytes;
  }

  #read(file) {
    return this.#get(new URL(file, this.#base));
  }

  /** Fetches a file within the time allowed. */
  async #get(url) {
    const stop = new AbortController();
    let timer;
    const tooLate = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Unusable("late"));
        stop.abort();
      }, this.#patience);
    });
    const file = async () => {
      const response = await this.#fetch(url.href, { signal: stop.signal, credentials: "omit", referrerPolicy: "no-referrer" });
      if (!response.ok) throw new Unusable("missing");
      return new Uint8Array(await response.arrayBuffer());
    };
    try {
      return await Promise.race([file(), tooLate]);
    } finally {
      clearTimeout(timer);
    }
  }
}

/** A file that is late, missing or changed, or numbers that make no sense. */
class Unusable extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

/** A network error has no reason of its own. A file that can't be read at all counts as changed. */
function reasonOf(error) {
  if (error instanceof Unusable) return error.reason;
  return error instanceof PlainError ? "changed" : "missing";
}
