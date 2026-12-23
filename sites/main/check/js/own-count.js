// Experiment 3. The reader's own copies of the four files are counted on their computer and compared,
// number by number, with what the desks' hidden tables add up to.

import { sayRegion } from "../../count/say.js";
import { layoutOf } from "../../kit/lib/layout.js";
import { trustedScriptUrl } from "../../runtime/trusted-types.js";
import { el, fill, list, number } from "../../ui/dom.js";
import { Cells } from "./cells.js";
import { Cloth } from "./cloth.js";
import { capital } from "./words.js";

/** The files our numbers come from, in the order of the questions. */
const FILES = ["knee", "hip"].flatMap((joint) => ["2022/23", "2023/24"].map((year) => ({ joint, year })));
/** They have up to 6 MB. Something much larger is not one of them, and could fill the memory. */
const LARGEST = 25e6;
/** Where NHS England lists all the years, for when our own list of addresses doesn't load. */
const PUBLISHER = "https://digital.nhs.uk/data-and-information/publications/statistical/patient-reported-outcome-measures-proms";
/** More differences than this are not listed one by one. */
const MOST_TO_LIST = 12;
const total = (results, what) => results.reduce((sum, result) => sum + result[what], 0);

export class OwnCount {
  #parts;
  #count;
  #sources; // the four files: { joint, year } and, if our list could be loaded, { url, bytes, sha256 }
  #cloth;
  #worker;
  #run = 0;
  #started;
  #pending = [];
  #wrong = []; // sentences about files that can't be used
  #files = new Map(); // "knee 2022/23" > what the worker said about it
  #results = new Map(); // question id > how the comparison went

  /**
   * :param section: the element of the experiment
   * :param count: a Count, for the sums of the hidden tables
   * :param published: the address, size and fingerprint of each file from numbers.json, if there
   */
  constructor(section, { count, published }) {
    this.#parts = Object.fromEntries(["status", "choose", "files", "sources", "cloth", "shades", "differences", "aloud"].map((name) => [name, section.querySelector(`[data-${name}]`)]));
    this.#count = count;
    this.#sources = FILES.map((file) => ({ ...file, ...published?.find(({ joint, year }) => joint === file.joint && year === file.year) }));
    const { choose, files, cloth } = this.#parts;
    this.#cloth = new Cloth(cloth, {
      questions: count.catalogue.questions.map((question) => ({ id: question.id, joint: question.joint, size: layoutOf(count.catalogue, question).size })),
      regions: count.regions,
      explain: (question, region) => this.#explain(question, region),
    });
    choose.addEventListener("click", () => files.click());
    files.addEventListener("change", () => { this.take([...files.files]); files.value = ""; });
    fill(this.#parts.shades, Cloth.legend());
    this.#catchDrops(section);
    this.#showSources();
    if (!published) this.#say("Our links to the four files can't be loaded right now. The count works without them. The files are for knees and hips, 2022/23 and 2023/24, and you find them ", el("a", { href: PUBLISHER, target: "_blank", rel: "noreferrer" }, "at NHS England"), ". Then choose them here.");
    choose.disabled = false;
  }

  /** Reads the files, counts them and compares. Whatever was given before stays, unless it is replaced. */
  async take(files) {
    if (files.length === 0) return;
    this.#run += 1;
    this.#started = performance.now();
    this.#pending = [];
    this.#wrong = [];
    this.#say("Reading the files on your computer.");
    // The hidden tables come in while the files are being read.
    for (const { id } of this.#count.catalogue.questions) this.#count.table(id);
    this.#worker ??= this.#startWorker();
    (await this.#worker).postMessage({ chosen: files, run: this.#run });
  }

  async #startWorker() {
    const worker = new Worker(trustedScriptUrl(new URL("records-worker.js", import.meta.url)), { type: "module" });
    worker.addEventListener("message", ({ data }) => this.#hear(data));
    worker.addEventListener("error", () => {
      this.#say("Something went wrong while counting. Load the page again, and close other tabs if your computer is short of memory.");
      this.#speak();
    });
    worker.postMessage({
      catalogue: this.#count.catalogue,
      regionOf: Object.fromEntries((await this.#count.desks()).map(({ code, region }) => [code, region])),
      files: FILES,
      largest: LARGEST,
    });
    return worker;
  }

  /** The reader can drop the files anywhere on the page. */
  #catchDrops(section) {
    const hasFiles = (event) => event.dataTransfer?.types.includes("Files");
    addEventListener("dragover", (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      section.classList.add("over");
    });
    addEventListener("dragleave", (event) => { if (!event.relatedTarget) section.classList.remove("over"); });
    addEventListener("drop", (event) => {
      section.classList.remove("over");
      if (!hasFiles(event)) return;
      event.preventDefault();
      section.scrollIntoView();
      this.take([...event.dataTransfer.files]);
    });
  }

  // --- What the worker says -------------------------------------------------------------------

  #hear(message) {
    if (message.run !== this.#run) return;
    if (message.wrong) this.#wrong.push(message.wrong);
    if (message.file) {
      this.#files.set(`${message.file.joint} ${message.file.year}`, message.file);
      this.#showSources();
    }
    if (message.question) this.#pending.push(this.#compare(message));
    if (message.done) Promise.all(this.#pending).then(() => message.run === this.#run && this.#finish());
  }

  async #compare({ question: id, years, counts }) {
    const { question, layout, regions } = await this.#count.table(id);
    const exact = years === FILES.filter(({ joint }) => joint === question.joint).length;
    const result = { question, layout, exact, compared: 0, equal: 0, different: [], out: regions.filter(({ ok }) => !ok) };
    for (const region of regions.filter(({ ok }) => ok)) {
      const own = counts[region.id];
      // With one year of two, a number can only be checked for not being larger than the sum.
      const wrong = own.flatMap((people, cell) => ((exact ? people === region.counts[cell] : people <= region.counts[cell]) ? [] : [cell]));
      result.compared += own.length;
      result.equal += own.length - wrong.length;
      result.different.push(...wrong.map((cell) => ({ region, cell, own: own[cell], theirs: region.counts[cell] })));
      this.#cloth.show(id, region.id, own, wrong);
    }
    this.#results.set(id, result);
    this.#say(`Counting on your computer. ${this.#results.size} of ${this.#count.catalogue.questions.length} questions are done.`);
  }

  // --- What there is to see ---------------------------------------------------------------------

  #say(...words) {
    fill(this.#parts.status, words);
  }

  /** Lets a screen reader say it as well. Not every step on the way, only how it ends. */
  #speak() {
    this.#parts.aloud.textContent = this.#parts.status.textContent;
  }

  #finish() {
    const seconds = ((performance.now() - this.#started) / 1000).toFixed(1);
    const results = [...this.#results.values()];
    const exact = results.filter((result) => result.exact);
    const half = results.filter((result) => !result.exact);
    const joints = (some) => [...new Set(some.map(({ question }) => question.joint))];
    const missing = FILES.filter(({ joint, year }) => !this.#files.has(`${joint} ${year}`));
    const words = [...this.#wrong];
    if (exact.length > 0) words.push(`Counted here in ${seconds} seconds, and compared with the sum of the desks' tables.`);
    if (half.length > 0) words.push(`Of the ${list(joints(half))}, only one year of two is here. So the numbers can't be equal yet, but none may be larger than ours.`);
    if (results.length > 0 && missing.length > 0) words.push(`Still missing: ${list(missing.map(({ joint, year }) => `${joint} ${year}`))}.`);
    const out = new Map(results.flatMap((result) => result.out).map((region) => [region.id, region]));
    words.push(...[...out.values()].map(sayRegion));
    this.#say(words.join(" "), " ", this.#sayTotal(exact.length > 0 ? exact : half, exact.length > 0));
    this.#speak();
    this.#cloth.finish();
    this.#showDifferences(results.flatMap(({ question, layout, different }) => different.map((one) => ({ question, layout, ...one }))));
    this.#parts.choose.textContent = "Choose files again";
  }

  /** The result in big letters: "54,900 compared, 54,900 equal." */
  #sayTotal(results, exact) {
    if (results.length === 0) return null;
    const [checked, right] = [total(results, "compared"), total(results, "equal")];
    const lines = exact ? [`${number(checked)} compared,`, `${number(right)} equal.`]
      : [`${number(checked)} checked,`, right === checked ? "none larger." : `${number(checked - right)} larger.`];
    return el("b", { class: "t-head" }, lines[0], " ", el("br"), lines[1]);
  }

  /** The four files: where to get them, and what became of the reader's copies. */
  #showSources() {
    fill(this.#parts.sources, this.#sources.map(({ joint, year, url, bytes, sha256 }) => {
      const own = this.#files.get(`${joint} ${year}`);
      const name = `${capital(joint)}, ${year}`;
      const changed = own && url && own.sha256 !== sha256;
      // A download that was cut short lacks a good part of the file. A changed answer moves a byte or two.
      const state = changed ? (own.bytes < 0.99 * bytes ? "shorter than published" : "not as published") : url && "as published";
      return el("li", { class: own && (changed ? "in changed" : "in") },
        el("h3", { class: "t-label" }, name),
        own ? el("p", {}, `${number(own.people)} operations`, state && el("br"), state)
          : url ? el("p", {}, el("a", { href: url, target: "_blank", rel: "noreferrer" }, "Download", el("span", { class: "ears" }, ` ${name}`)), ` ${(bytes / 1e6).toFixed(1)}\u00a0MB`)
            : el("p", {}, "not here yet"));
    }));
  }

  #showDifferences(different) {
    const { differences } = this.#parts;
    differences.hidden = different.length === 0;
    fill(differences, different.slice(0, MOST_TO_LIST).map(({ question, layout, region, cell, own, theirs }) => {
      const { kind, story } = new Cells(this.#count.catalogue, { question, layout }).tell(cell, own);
      return el("li", {}, el("b", {}, `${region.name}: ${number(own)} in your file, ${number(theirs)} in ours`), ` ${capital(kind)} ${story}`);
    }), different.length > MOST_TO_LIST && el("li", {}, `And ${number(different.length - MOST_TO_LIST)} more.`));
  }

  /** The words about one question in one region. */
  #explain({ id, size }, region) {
    const { name } = this.#count.catalogue.questions.find((question) => question.id === id);
    const result = this.#results.get(id);
    const line = `${name}: ${number(size)} numbers`;
    if (!result || result.out.some((out) => out.id === region.id)) return { big: region.name, lines: [`${line}, not compared yet.`] };
    const different = result.different.filter((one) => one.region.id === region.id).length;
    if (different > 0) return { big: region.name, lines: [`${line}, ${number(different)} of them different.`] };
    return { big: region.name, lines: [`${line}, ${result.exact ? "all equal" : "none too large"}.`] };
  }
}
