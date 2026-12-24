// Words that are kept in one file per language. Most have English at once. Another language is fetched
// when somebody writes in it, so that nobody loads ten of them. A file that doesn't come holds
// nothing up: whoever asked goes on with what is here.

const OTHERS = ["es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];
const PATIENCE = 3000; // ms to wait for a file

/** Lets the page draw, and hear a tap, before the next piece of work. A timer would do that late where nobody looks. */
export const breathe = () => new Promise((goOn) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); goOn(); };
  port2.postMessage(null);
});

export class LanguageFiles {
  #files;
  #load;
  #missing;
  #coming = new Map(); // code > a promise that ends when its file is here, or too late
  #tried = new Set();

  /**
   * english   the English words. Without them (undefined) they are fetched, too, whichever language is asked for:
   *           that is for words which only somebody needs who writes a message
   * load      fetches those of another language: (code) => import(`./claims/${code}.js`)
   * missing   says in the console what it means when a file didn't come: (code) => "…"
   */
  constructor(english, load, missing) {
    this.#files = new Map(english === undefined ? [] : [["en", english]]);
    this.#load = load;
    this.#missing = missing;
  }

  /** The words of a language, or undefined when they aren't here. */
  get(code) {
    return this.#files.get(code);
  }

  /** The languages that are here, always in the same order: ["en", "es"]. */
  get codes() {
    return ["en", ...OTHERS].filter((code) => this.#files.has(code));
  }

  /**
   * Those of these languages that are here. The others are fetched for the next time, but only
   * once: this is called for every piece of an answer that is being written.
   */
  among(codes) {
    const missing = codes.filter((code) => !this.#files.has(code) && !this.#tried.has(code));
    if (missing.length) this.learn(missing);
    return codes.filter((code) => this.#files.has(code));
  }

  /**
   * Fetches the words of these languages, or of all of them. It never fails, and it waits for a
   * slow file only once: when that comes after all, it is there for the next message.
   */
  async learn(codes = OTHERS) {
    const missing = ["en", ...OTHERS.filter((code) => codes.includes(code))].filter((code) => !this.#files.has(code));
    await Promise.all(missing.map((code) => this.#coming.get(code) ?? this.#fetch(code)));
  }

  #fetch(code) {
    this.#tried.add(code);
    let timer;
    const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("it took too long")), PATIENCE); });
    const file = this.#load(code).then(({ default: words }) => { this.#files.set(code, words); }, (error) => {
      this.#coming.delete(code); // so that the next message tries again
      throw error;
    });
    const coming = Promise.race([file, late])
      .catch((error) => console.warn(`${this.#missing(code)} ${error.message}`))
      .finally(() => clearTimeout(timer));
    this.#coming.set(code, coming);
    return coming;
  }
}
