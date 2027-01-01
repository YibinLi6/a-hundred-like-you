// Counts people like the visitor from the hidden tables of all regions, in the visitor's browser.
//
// The arithmetic comes from the outcome desk kit. A site that counts has a copy of its library at
// /kit/lib/. In the project's folders the paths below lead there directly. On a site this file is
// at /count/count.js, and because an address can't climb above the site's root, "../../kit/lib/"
// ends up at /kit/lib/ all the same.

import { ofHundred } from "../../kit/lib/answer.js";
import { fromTableFile, partsOf, sha256, toText } from "../../kit/lib/bytes.js";
import { isAnswerBefore, leavesOut, questionOf } from "../../kit/lib/catalogue.js";
import { addUp, canBeCounts, toCounts } from "../../kit/lib/hide.js";
import { signatureFits } from "../../kit/lib/keys.js";
import { binsOf, layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { checkFigures, fewerThan } from "../../kit/lib/own-check.js";
import { PlainError } from "../../kit/lib/plain-error.js";
import { checkStatement, isSignedFor, parseFile, rosterHash } from "../../kit/lib/region.js";
import { AGES, nameOf } from "./ages.js";
import { Edition, reasonOf, Unusable } from "./edition.js";
import { answerOf, together } from "./regions.js";
import { folderAt, OwnTables, pause, SILENT, websiteOf } from "./websites.js";

export { widened } from "./regions.js";
export { originsOf } from "./websites.js";

/** A region that has not answered after this many milliseconds is left out. */
const PATIENCE = 8000;
/** So many milliseconds the hospitals' own websites have before the region's file is asked for as well. */
const HEAD_START = 400;
/** The same while the visitor still answers our questions: nobody waits for the tables then, so far-away websites count, too. */
const UNHURRIED = 1500;

export class Count {
  #edition;
  #headStart;
  #ownTables = null; // where the hospitals' websites have addresses of their own, and this Count asks them
  #byFile = new Set(); // what was added up from a region's file so far, and not from the websites of its hospitals
  #answers = new Map(); // hash of a region's tables for a question > promise of what the region answered
  #tables = new Map(); // question id > the table made of all regions that are in, and the epoch.json it comes from
  #files = new Map(); // hash of a file that epoch.json pins, such as desks.json > promise of what it says

  /**
   * :param base: the address of the main site, which has epoch.json and the catalogue
   * :param fetch: how to fetch a file, for tests and for the page that lets you change a table
   * :param patience: how long to wait for a region, in milliseconds
   * :param askEach: false takes one file for each region, and asks no hospital's website
   * :param headStart: for tests, another HEAD_START
   */
  static async open({
    base = "/",
    fetch = (...request) => globalThis.fetch(...request),
    patience = PATIENCE,
    askEach = true,
    headStart = HEAD_START,
  } = {}) {
    const count = new Count();
    count.#edition = await Edition.open({ base: new URL(base, globalThis.location?.href), fetch, patience });
    count.catalogue = count.#edition.catalogue;
    count.#headStart = headStart;
    if (askEach) count.#ownTables = new OwnTables(count.#edition);
    return count;
  }

  /**
   * The regions, each { id, name, origin, desks, epoch, websites? }. `desks` says how many there are, and `websites`
   * where: see websiteOf in websites.js.
   */
  get regions() {
    return this.#regions.map(({ id, name, origin, desks, epoch, websites }) => ({
      id,
      name,
      origin,
      desks,
      epoch,
      ...(websites && { websites }),
    }));
  }

  get #regions() {
    return this.#edition.epoch.regions;
  }

  /**
   * Whether every table that was added up came from the website of its hospital. A region whose file was faster
   * counts as soon as its websites have sent the same.
   */
  get isFromEach() {
    return this.#ownTables !== null && this.#byFile.size === 0 && this.#regions.every(({ websites }) => websites);
  }

  /**
   * Fetches a question's tables before anybody wants to see them, so that nobody waits for 256 websites then.
   * Nine files come fast enough without that.
   */
  ahead(questionId) {
    if (this.#ownTables && this.#regions.some((region) => this.#ownTables.canAsk(region)))
      this.table(questionId, { again: false, headStart: Math.max(UNHURRIED, this.#headStart) }).catch(() => {}); // it is said when somebody asks
  }

  /**
   * Fetches a question's tables from all regions at once and adds them up. They come from the website of each
   * hospital. Where those are slow or silent, the region's address has all of them once more in one file.
   *
   * A region that can't be used is left out, and the others still count. Asking again tries only those
   * regions again. If we have put new tables online since the page was opened, it goes on with those.
   *
   * :param onRegion: called once for each region, as soon as it is in or given up:
   *   { id, name, desks, ok, people, noise } or { id, name, desks, ok, reason, wrongDesks, people: 0 }.
   *   `reason` is "late", "missing", "changed", or "nonsense" if it sent what it published and the
   *   random numbers in there don't cancel. `wrongDesks` lists { code, name }, if known. Called again for
   *   a region that turns out otherwise: with the reason "apart", once all are here and its numbers don't
   *   fit theirs, or with what its new tables say.
   * :param again: false takes what is in already, so that nobody waits for a region that hangs. It asks
   *   only while no region is in
   * :param headStart: milliseconds that the hospitals' own websites have before the nine files are asked for, see `ahead`
   * :return: what `together` returns: { question, layout, counts, regions }
   */
  async table(questionId, { onRegion = () => {}, again = true, headStart = this.#headStart } = {}) {
    const { table: known, epoch } = this.#tables.get(questionId) ?? {};
    if (!again && epoch === this.#edition.epoch && known.regions.some(({ ok }) => ok)) {
      known.regions.forEach(({ counts, ...told }) => onRegion(told));
      return known;
    }
    const question = questionOf(this.catalogue, questionId);
    const layout = layoutOf(this.catalogue, question);
    const told = new Map(); // region id > what onRegion has heard of it
    const tell = ({ counts, ...now }) => {
      const what = JSON.stringify(now);
      if (told.get(now.id) === what) return;
      told.set(now.id, what);
      onRegion(now);
    };
    const regions = await this.#edition.upToDate(() =>
      Promise.all(
        this.#regions.map(async (region) => {
          const key = `${region.id} ${region.bundles[questionId]}`;
          if (!this.#answers.has(key)) this.#answers.set(key, this.#ask(region, questionId, layout.size, headStart));
          const answer = await this.#answers.get(key);
          if (!answer.ok) this.#answers.delete(key);
          if (answer.reason !== "changed") tell(answer); // tables that don't fit may be new ones
          return answer;
        }),
      ),
    );

    const table = together(question, layout, regions);
    table.regions.forEach(tell);
    this.#tables.set(questionId, { table, epoch: this.#edition.epoch });
    return table;
  }

  /**
   * How it went for people like the visitor. Call `table` for the question first.
   *
   * :param about: what the visitor tapped, such as { now: "0", disability: "yes" }. It is used here
   *   and goes nowhere else.
   * :return: what `answerOf` returns: { everyone, steps, chosen, about, regions, desks }
   */
  answer(questionId, about = {}) {
    return answerOf(this.#tableOf(questionId), about);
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
      levelsOf(layout, counts, { ...match, [before.name]: answer }).forEach((people, to) => {
        sums[Math.sign(to - from) + 1] += people;
      });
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
    return regions
      .filter(({ ok }) => ok)
      .map(({ id, name, desks, counts }) => {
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
    const bins = values
      .map((value, i) => ({ value, people: Math.max(0, inBin[i]) }))
      .filter(({ value }) => value !== "?"); // noise can go below zero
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
        const list = await this.#listOf(region),
          listed = list.desks.find((entry) => entry.code === code);
        const statement = parseFile(toText(await this.#ofDesk(code, region, "desk.json", listed.sha256)), "desk.json");
        if (!(await signatureFits(statement, listed.sign))) throw new Unusable("changed");
        await checkStatement(statement);
        if (!isSignedFor(statement, list, listed, await rosterHash(list))) throw new Unusable("changed");
        const said = parseFile(toText(await this.#ofDesk(code, region, "own.json", statement.own)), "own.json");
        checkFigures(said, statement.noise);
        const figure = said.figures?.[questionId] ?? null;
        return {
          ...told,
          ok: true,
          figure,
          ...(!figure && statement.noise > 0 && { fewerThan: fewerThan(statement.noise) }),
        };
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
      const { region } = await this.#desk(code);
      try {
        const { extra } = (await this.#listOf(region)).desks.find((entry) => entry.code === code);
        if (!extra?.["usual.json"]) throw new Unusable("missing");
        const { figures, notCompared } = JSON.parse(
          toText(await this.#ofDesk(code, region, "usual.json", extra["usual.json"])),
        );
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
    const ages = AGES.map(({ id }, i) =>
      found[i] ? { id, people: found[i][0], can: found[i][1], share: found[i][1] / found[i][0] } : { id },
    );
    return { ages, unknown: unknown[question.joint] };
  }

  /** All desks: { code, name, town, region, lat, lon, note?, url }. */
  async desks() {
    const list = await this.#pinned("desks", "The list of hospitals");
    const regions = new Map(this.#regions.map((region) => [region.id, region]));
    return list.map((desk) => ({ ...desk, url: websiteOf(regions.get(desk.region), desk.code) }));
  }

  /** What a file on the main site says that epoch.json pins under this name. `what` is how a message calls it. */
  async #pinned(name, what) {
    const { said, error } = await this.#edition.upToDate(async () => {
      const hash = this.#edition.epoch[name];
      if (!this.#files.has(hash))
        this.#files.set(
          hash,
          this.#edition.bytes(this.#edition.at(`${name}.json`), hash).then((bytes) => JSON.parse(toText(bytes))),
        );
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

  /** A file of a hospital's website. Where that is silent, or has another one, the copy at the region's address does. */
  async #ofDesk(code, regionId, file, hash) {
    const region = this.#regions.find(({ id }) => id === regionId),
      places = [...new Set([websiteOf(region, code), `${folderAt(region.origin, code)}/`])];
    const [own, copy] = places.map((place) => new URL(file, place));
    if (!copy) return this.#edition.bytes(own, hash);
    return this.#edition.bytes(own, hash, SILENT).catch(() => this.#edition.bytes(copy, hash));
  }

  async #desk(code) {
    const desk = (await this.desks()).find((entry) => entry.code === code);
    if (desk) return desk;
    throw new PlainError(`There is no desk with the code "${code}".`);
  }

  #tableOf(questionId) {
    const known = this.#tables.get(questionId);
    if (known) return known.table;
    throw new PlainError(
      `The tables for "${questionId}" are not in yet. Call table("${questionId}") and wait for it first.`,
    );
  }

  /**
   * One region's total for a question, from the websites of its hospitals or from its file, whichever can be used
   * first. The websites have a head start. Never throws: a region that can't be used says why.
   */
  async #ask(region, questionId, size, headStart) {
    const key = `${region.id} ${questionId}`,
      askFile = () => this.#askFile(region, questionId, size);
    if (!this.#ownTables?.canAsk(region)) {
      this.#byFile.add(key);
      return askFile();
    }
    const isTime = pause(headStart);
    if (!(await this.#ownTables.isQuick(region, questionId, headStart))) {
      const file = await askFile();
      if (file.ok) this.#byFile.add(key);
      return file.ok ? file : ((await this.#askEach(region, questionId, size)) ?? file);
    }
    const each = this.#askEach(region, questionId, size);
    const early = await Promise.race([each, isTime]);
    this.#byFile.delete(key);
    if (early) return early;
    const file = askFile(),
      first = await Promise.race([file, each.then((answer) => answer ?? file)]);
    const answer = first.ok ? first : ((await each) ?? first);
    if (answer.ok) {
      this.#byFile.add(key);
      each.then((same) => same && this.#byFile.delete(key));
    }
    return answer;
  }

  /** The total from the websites of all hospitals of a region. It is null when one is silent, or has another table than it published. */
  async #askEach(region, questionId, size) {
    try {
      const tables = await this.#ownTables.of(region, questionId);
      if ((await sha256(tables)) !== region.bundles[questionId]) return null;
      return this.#totalOf(region, tables, size);
    } catch {
      return null;
    }
  }

  /** The same from the region's file, which has the tables of all its hospitals. Never throws. */
  async #askFile(region, questionId, size) {
    const { id, name, desks, bundles } = region;
    try {
      const bundle = await this.#edition.get(new URL(`bundles/${questionId}.bin`, `${region.origin}/`));
      if ((await sha256(bundle)) !== bundles[questionId]) {
        return {
          id,
          name,
          desks,
          ok: false,
          reason: "changed",
          wrongDesks: await this.#wrongDesks(region, questionId, bundle, size),
          people: 0,
        };
      }
      return this.#totalOf(region, bundle, size);
    } catch (error) {
      return { id, name, desks, ok: false, reason: reasonOf(error), people: 0 };
    }
  }

  #totalOf({ id, name, desks, noise }, bundle, size) {
    const counts = toCounts(addUp(partsOf(bundle, desks, size).map(fromTableFile)));
    if (!canBeCounts(counts, noise)) throw new Unusable("nonsense");
    return { id, name, desks, ok: true, people: counts.reduce((sum, people) => sum + people, 0), noise, counts };
  }

  /** Whose part of a bundle is not what it published? Not knowing is fine: the region is out anyway. */
  async #wrongDesks(region, questionId, bundle, size) {
    try {
      const list = await this.#edition.listOf(region);
      const published = JSON.parse(
        toText(
          await this.#edition.bytes(
            new URL(`bundles/${questionId}.json`, `${region.origin}/`),
            list.bundles[questionId].json,
          ),
        ),
      );
      const found = await Promise.all(partsOf(bundle, list.desks.length, size).map(sha256));
      return list.desks.filter(({ code }, i) => found[i] !== published[code]).map(({ code, name }) => ({ code, name }));
    } catch {
      return [];
    }
  }

  #listOf(regionId) {
    return this.#edition.listOf(this.#regions.find(({ id }) => id === regionId));
  }
}
