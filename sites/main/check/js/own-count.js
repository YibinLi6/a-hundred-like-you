// Experiment 3. The files from NHS England are counted on the reader's own computer and compared,
// number by number, with what the desks' hidden tables add up to. One press counts our copies of
// them. Whoever doesn't trust those gets any original from NHS England and gives it to the page: it
// takes the place of our copy, and the page says whether the two are the same.

import { sayRegion } from "../../count/say.js";
import { layoutOf } from "../../kit/lib/layout.js";
import { trustedScriptUrl } from "../../runtime/trusted-types.js";
import { el, fill, list, number } from "../../ui/dom.js";
import { inWords, isFew } from "../../ui/few.js";
import { Cells } from "./cells.js";
import { Cloth } from "./cloth.js";
import { relabel, works } from "./press.js";
import { capital, sayError, sayNobody } from "./words.js";
import { countAgain, sayBefore } from "./your-figure.js";

/** So many files are counted at the same time. With more, a phone could run out of memory. */
const WORKERS = 2;
/** A file so many times larger than the largest of ours is not one of them, and could fill the memory. */
const TOO_LARGE = 4;
/** A download that was cut short lacks a good part of the file. A changed answer moves a byte or two. */
const CUT_SHORT = 0.99;
/** More differences than this are not listed one by one. */
const MOST_TO_LIST = 12;
const total = (results, what) => results.reduce((sum, result) => sum + result[what], 0);
const megabytes = (bytes) => `${(bytes / 1e6).toFixed(1)}\u00a0MB`;
/** "knee 2022/23" */
const nameOf = ({ joint, year }) => `${joint} ${year}`;

export class OwnCount {
  #section;
  #parts;
  #count;
  #sources; // the files our numbers come from, as numbers.json lists them
  #seen; // the figure that the reader comes from, or null
  #cloth;
  #workers; // a promise of them
  #asked = 0; // how many files the workers were given
  #waiting = new Map(); // the file's number > who waits for what is in it
  #run = 0;
  #started;
  #busy = false;
  #isDone = false; // the button counts our copies first, and after that lets the reader choose a file
  #wrong = []; // sentences about files that can't be used
  #files = new Map(); // "knee 2022/23" > what a worker made of it, and whether it is the reader's own
  #results = new Map(); // question id > how the comparison went

  /**
   * :param section: the element of the experiment
   * :param count: a Count, for the sums of the hidden tables
   * :param sources: the files from numbers.json: { joint, year, url, bytes, sha256, copy: { address, bytes } }
   * :param seen: the figure that the reader saw last on the main page, from your-figure.js, or null
   */
  constructor(section, { count, sources, seen }) {
    this.#section = section;
    this.#parts = Object.fromEntries(
      ["status", "choose", "small", "files", "sources", "cloth", "shades", "known", "differences", "aloud"].map(
        (name) => [name, section.querySelector(`[data-${name}]`)],
      ),
    );
    this.#count = count;
    this.#sources = sources;
    this.#seen = seen;
    const { status, choose, small, files, cloth, shades, known } = this.#parts;
    this.#cloth = new Cloth(cloth, {
      questions: count.catalogue.questions.map((question) => ({
        id: question.id,
        joint: question.joint,
        size: layoutOf(count.catalogue, question).size,
      })),
      regions: count.regions,
      explain: (question, region) => this.#explain(question, region),
    });
    choose.addEventListener("click", () => {
      if (!this.#busy) this.#isDone ? files.click() : this.take([]);
    });
    files.addEventListener("change", () => {
      this.take([...files.files]);
      files.value = "";
    });
    fill(shades, Cloth.legend());
    if (seen) status.prepend(sayBefore(seen), " ");
    known.hidden = !seen;
    small.textContent = `Our copies, ${megabytes(
      total(
        sources.map(({ copy }) => copy),
        "bytes",
      ),
    )}.`;
    this.#catchDrops();
    this.#showSources();
    works(choose);
  }

  /**
   * Counts the reader's files, and our copies of all others that are not counted yet. Then it
   * compares. Whatever was counted before stays, unless it is replaced.
   */
  async take(files) {
    const run = (this.#run += 1);
    const isOver = () => run !== this.#run;
    this.#started = performance.now();
    this.#wrong = [];
    this.#setBusy(true);
    // On a phone the button is always in sight, but the words that say what comes of it may have been scrolled away.
    if (this.#parts.status.getBoundingClientRect().top < 0) this.#section.scrollIntoView();
    this.#say(
      files.length > 0 ? "Counting in your browser." : "Fetching our copies and counting them in your browser.",
    );
    // The hidden tables come in while the files are being counted.
    for (const { id } of this.#count.catalogue.questions) this.#count.table(id);
    try {
      await this.#countAll(files, isOver);
      if (isOver()) return;
      this.#finish();
    } catch (error) {
      if (isOver()) return;
      this.#say(sayError(error));
      this.#speak();
    }
    this.#setBusy(false);
  }

  async #countAll(files, isOver) {
    const given = await Promise.all(
      files.map(async (file) => this.#keep(await this.#ask({ file }), { own: true, isOver })),
    );
    if (isOver()) return;
    if (files.length === 0 || given.some(Boolean)) {
      const missing = this.#sources.filter((source) => !this.#files.has(nameOf(source)));
      await Promise.all(
        missing.map(async ({ copy }) => this.#keep(await this.#countCopy(copy.address), { own: false, isOver })),
      );
      if (isOver()) return;
      this.#isDone = true;
    }
    const joints = new Set([...this.#files.values()].map(({ joint }) => joint));
    await Promise.all(
      this.#count.catalogue.questions
        .filter(({ joint }) => joints.has(joint))
        .map((question) => this.#compare(question)),
    );
  }

  /** Takes in what a worker made of one file. Returns whether it can be used. */
  #keep({ wrong, ...file }, { own, isOver }) {
    if (isOver()) return false;
    if (wrong && own) this.#wrong.push(wrong);
    if (wrong || (!own && !this.#isLikeOurs(file))) return false; // a copy that arrives damaged is no copy
    this.#files.set(nameOf(file), { ...file, own });
    this.#showSources();
    // So far nothing can be compared, but there is something to see: the numbers grow with each file.
    for (const { id, joint } of this.#count.catalogue.questions) {
      if (joint === file.joint)
        for (const [region, counts] of Object.entries(this.#sumOf(id, joint))) this.#cloth.show(id, region, counts, []);
    }
    return true;
  }

  /**
   * What all files of one joint add up to for one question: { region id: [people in each square] }. With "blanked"
   * these are only the people whose sex was blanked out, and nobody for a question that doesn't ask for it.
   */
  #sumOf(question, joint, what = "counts") {
    const files = [...this.#files.values()].filter((file) => file.joint === joint).map((file) => file[what][question]);
    if (!files[0]) return {};
    return Object.fromEntries(
      Object.keys(files[0]).map((region) => [
        region,
        files[0][region].map((_, cell) => files.reduce((sum, file) => sum + file[region][cell], 0)),
      ]),
    );
  }

  // --- The workers ------------------------------------------------------------------------------

  /** One of our copies. The page fetches it, and not a worker, because experiment 6 lists all that the page asks for. */
  async #countCopy(address) {
    const copy = await fetch(address)
      .then((reply) => (reply.ok ? reply.arrayBuffer() : null))
      .catch(() => null);
    return copy ? this.#ask({ copy }) : { wrong: `${address} can't be loaded` };
  }

  /** Has one file counted, and waits for what comes out. */
  async #ask(request) {
    this.#workers ??= this.#startWorkers();
    const id = (this.#asked += 1);
    const workers = await this.#workers;
    return new Promise((resolve) => {
      this.#waiting.set(id, resolve);
      workers[id % WORKERS].postMessage({ id, ...request }, request.copy ? [request.copy] : []);
    });
  }

  /** The workers, once we know which region each hospital is in. If that can't be had now, the next press tries again. */
  async #startWorkers() {
    const desks = await this.#count.desks().catch((error) => {
      this.#workers = undefined;
      throw error;
    });
    const regionOf = Object.fromEntries(desks.map(({ code, region }) => [code, region]));
    return Array.from({ length: WORKERS }, () => this.#startWorker(regionOf));
  }

  #startWorker(regionOf) {
    const worker = new Worker(trustedScriptUrl(new URL("records-worker.js", import.meta.url)), { type: "module" });
    worker.addEventListener("message", ({ data: { id, ...answer } }) => {
      this.#waiting.get(id)(answer);
      this.#waiting.delete(id);
    });
    worker.addEventListener("error", () => {
      this.#say(
        "Something went wrong while counting. Load the page again, and close other tabs if your computer is short of memory.",
      );
      this.#speak();
    });
    worker.postMessage({
      catalogue: this.#count.catalogue,
      regionOf,
      files: this.#sources.map(({ joint, year }) => ({ joint, year })),
      largest: TOO_LARGE * Math.max(...this.#sources.map(({ bytes }) => bytes)),
    });
    return worker;
  }

  /** The reader can drop files anywhere on the page. */
  #catchDrops() {
    const section = this.#section;
    const hasFiles = (event) => event.dataTransfer?.types.includes("Files");
    addEventListener("dragover", (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      section.classList.add("over");
    });
    addEventListener("dragleave", (event) => {
      if (!event.relatedTarget) section.classList.remove("over");
    });
    addEventListener("drop", (event) => {
      section.classList.remove("over");
      if (!hasFiles(event)) return;
      event.preventDefault();
      section.scrollIntoView();
      this.take([...event.dataTransfer.files]);
    });
  }

  // --- The comparison ---------------------------------------------------------------------------

  /** The files of one joint that are not here. */
  #missing(joint) {
    return this.#sources.filter((source) => source.joint === joint && !this.#files.has(nameOf(source)));
  }

  async #compare({ id, joint }) {
    const { question, layout, regions } = await this.#count.table(id);
    const sums = this.#sumOf(id, joint);
    // As long as a year is missing, a number can only be checked for not being larger than the sum.
    const exact = this.#missing(joint).length === 0;
    const result = {
      question,
      layout,
      exact,
      compared: 0,
      equal: 0,
      different: [],
      out: regions.filter(({ ok }) => !ok),
    };
    for (const region of regions.filter(({ ok }) => ok)) {
      const own = sums[region.id];
      const wrong = own.flatMap((people, cell) =>
        (exact ? people === region.counts[cell] : people <= region.counts[cell]) ? [] : [cell],
      );
      result.compared += own.length;
      result.equal += own.length - wrong.length;
      result.different.push(...wrong.map((cell) => ({ region, cell, own: own[cell], theirs: region.counts[cell] })));
      this.#cloth.show(id, region.id, own, wrong);
    }
    this.#results.set(id, result);
  }

  // --- What there is to see ---------------------------------------------------------------------

  #say(...words) {
    fill(this.#parts.status, words);
  }

  /** Lets a screen reader say what can be read. Not every step on the way, only how it ends. */
  #speak() {
    this.#parts.aloud.textContent = this.#parts.status.innerText.replace(/\s+/g, " ");
  }

  /** While something is being counted, the button does nothing. It keeps the focus. */
  #setBusy(busy) {
    this.#busy = busy;
    const { choose, small } = this.#parts;
    choose.setAttribute("aria-disabled", busy);
    if (busy || !this.#isDone) return;
    relabel(choose, "Choose a file");
    small.textContent = `${this.#seen ? "An original, if you don't trust our copies. " : ""}It stays on this device.`;
  }

  #finish() {
    const seconds = ((performance.now() - this.#started) / 1000).toFixed(1);
    const results = [...this.#results.values()];
    const exact = results.filter((result) => result.exact);
    const isExact = exact.length > 0;
    const [compared, equal] = ["compared", "equal"].map((what) => total(isExact ? exact : results, what));
    const own = this.#sources.map((source) => this.#files.get(nameOf(source))).filter((file) => file?.own);
    const missing = this.#isDone ? this.#sources.filter((source) => !this.#files.has(nameOf(source))) : [];
    const again = this.#countAgain();

    const words = [...this.#wrong, ...(again?.words ?? []), ...this.#sayOwn(own)];
    if (missing.length > 0)
      words.push(
        `Our ${missing.length === 1 ? "copy" : "copies"} of ${list(missing.map(nameOf))} can't be loaded right now. Get the ${missing.length === 1 ? "original" : "originals"} from NHS England instead.`,
      );
    if (this.#seen && !again && results.length > 0)
      words.push("Until then, the figure you saw can't be counted again.");
    if (again && compared > 0)
      words.push(
        equal === compared
          ? `All ${number(compared)} sums of the desks agree, too.`
          : `Of ${number(compared)} sums of the desks, ${number(equal)} agree.`,
      );
    else if (isExact)
      words.push(
        `Counted in your browser in ${seconds} seconds${compared > 0 ? " and compared with the desks' tables" : ""}.`,
      );
    else if (compared > 0)
      words.push("As long as a year is missing, the numbers can't be equal, but none may be larger than ours.");
    words.push(...this.#sayOut(results, compared));
    if (own.length === 0 && !again && isExact && compared > 0) words.push(this.#invitation());
    if (results.length > 0 && compared === 0) this.#isDone = false; // the next press asks the regions again

    this.#say(
      this.#head(again?.head ?? this.#sayTotal(compared, equal, isExact)),
      " ",
      words.flatMap((some) => [some, " "]),
    );
    this.#speak();
    this.#cloth.finish();
    this.#showDifferences(
      results.flatMap(({ question, layout, different }) => different.map((one) => ({ question, layout, ...one }))),
    );
  }

  /** The figure that the reader comes from, out of the files alone. Null if they come from none, or if a file is missing for it. */
  #countAgain() {
    if (!this.#seen || this.#missing(this.#seen.question.joint).length > 0) return null;
    const { id, joint } = this.#seen.question;
    return countAgain(this.#seen, {
      catalogue: this.#count.catalogue,
      sums: this.#sumOf(id, joint),
      blanked: this.#sumOf(id, joint, "blanked"),
      regions: this.#count.regions,
    });
  }

  /** The regions that nothing could be compared with. */
  #sayOut(results, compared) {
    const out = [...new Map(results.flatMap((result) => result.out).map((region) => [region.id, region])).values()];
    return compared === 0 && out.length > 0
      ? [`Nothing could be compared with the desks' tables. ${sayNobody(out)}`]
      : out.map(sayRegion);
  }

  /** What the reader's own files are, compared with ours to the last byte. */
  #sayOwn(own) {
    const [same, others] = [true, false].map((like) => own.filter((file) => this.#isLikeOurs(file) === like));
    if (same.length === this.#sources.length) return ["All your files are the same as ours to the last byte."];
    const say = (files, how) =>
      files.length === 0
        ? []
        : [
            `Your ${files.length === 1 ? "file" : "files"} for ${list(files.map(nameOf))} ${files.length === 1 ? "is" : "are"} ${how}.`,
          ];
    return [...say(same, "the same as ours to the last byte"), ...say(others, "not the same as ours")];
  }

  #isLikeOurs(file) {
    return file.sha256 === this.#sources.find((source) => nameOf(source) === nameOf(file)).sha256;
  }

  /** After our copies: nobody has to trust them. */
  #invitation() {
    return [
      "Our copies could be wrong, though. Get any of the originals and ",
      el("span", { class: "by-mouse" }, "drop it on this page"),
      el("span", { class: "by-finger" }, "choose it here"),
      ".",
    ];
  }

  /** How many numbers were compared, and how many of them are equal. */
  #sayTotal(compared, equal, isExact) {
    if (compared === 0) return null;
    return isExact
      ? [`${number(compared)} compared,`, `${number(equal)} equal.`]
      : [`${number(compared)} checked,`, equal === compared ? "none larger." : `${number(compared - equal)} larger.`];
  }

  /** The result in big letters, on two short lines. */
  #head(lines) {
    return lines && el("b", { class: "t-head" }, el("span", {}, lines[0]), " ", el("span", {}, lines[1]));
  }

  /** The files, the knee on the left and the hip on the right: where the originals are, and what was counted. */
  #showSources() {
    const joints = [...new Set(this.#sources.map(({ joint }) => joint))];
    fill(
      this.#parts.sources,
      joints.map((joint) =>
        el(
          "ul",
          { "aria-label": `Files for the ${joint}` },
          this.#sources.filter((source) => source.joint === joint).map((source) => this.#tile(source)),
        ),
      ),
    );
  }

  #tile(source) {
    const { joint, year, url, bytes } = source;
    const file = this.#files.get(nameOf(source));
    const name = `${capital(joint)}, ${year}`;
    const like = file && this.#isLikeOurs(file);
    return el(
      "li",
      { class: file && (!file.own ? "ours" : like ? "yours" : "yours changed") },
      el("h3", { class: "t-label" }, name),
      file && el("p", {}, `${number(file.records)} records`),
      file?.own
        ? el(
            "p",
            {},
            like
              ? "yours, same as ours"
              : file.bytes < CUT_SHORT * bytes
                ? "yours, shorter than ours"
                : "yours, not the same",
          )
        : el(
            "p",
            {},
            el(
              "a",
              { href: url, target: "_blank", rel: "noreferrer" },
              "Original",
              el("span", { class: "ears" }, `, ${name}`),
            ),
            ` ${megabytes(bytes)}`,
          ),
    );
  }

  #showDifferences(different) {
    const { differences } = this.#parts;
    differences.hidden = different.length === 0;
    fill(
      differences,
      different.slice(0, MOST_TO_LIST).map(({ question, layout, region, cell, own, theirs }) => {
        const { kind, story } = new Cells(this.#count.catalogue, { question, layout }).tell(cell, own);
        return el("li", {}, el("b", {}, `${region.name}: ${sayBoth(own, theirs)}`), ` ${capital(kind)} ${story}`);
      }),
      different.length > MOST_TO_LIST && el("li", {}, `And ${number(different.length - MOST_TO_LIST)} more.`),
    );
  }

  /** The words about one question in one region. */
  #explain({ id, size }, region) {
    const { name } = this.#count.catalogue.questions.find((question) => question.id === id);
    const result = this.#results.get(id);
    const line = `${name}: ${number(size)} numbers`;
    if (!result || result.out.some((out) => out.id === region.id))
      return { big: region.name, lines: [`${line}, not compared yet.`] };
    const different = result.different.filter((one) => one.region.id === region.id).length;
    if (different > 0) return { big: region.name, lines: [`${line}, ${number(different)} of them different.`] };
    return { big: region.name, lines: [`${line}, ${result.exact ? "all equal" : "none too large"}.`] };
  }
}

/** One square that differs, in the files of the visitor and in ours. */
const sayBoth = (own, theirs) =>
  isFew(own) && isFew(theirs)
    ? `${inWords(own)} in your files and in ours, but not the same number`
    : `${inWords(own)} in your files, ${inWords(theirs)} in ours`;
