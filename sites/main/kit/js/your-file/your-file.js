// "Your own file": opens a CSV, asks what to count, and makes a catalogue and a desk from it.

import { calm, el, fill, number } from "../../../ui/dom.js";
import { FEWEST_PEOPLE, jsonText, ofHundred, parseCatalogue, PlainError, textOf } from "../kit.js";
import { Choices } from "./choices.js";
import { guess } from "./columns.js";
import { YourDesk } from "./desk.js";
import { Desks } from "./desks.js";
import { fileRow } from "./files.js";
import { answersFor, tableOf, wordsForTheFile } from "./table.js";
import { Theirs } from "./theirs.js";
import { Visits } from "./visits.js";

const LARGEST = 100_000_000; // bytes. Above that a browser tab may run out of room.
const WINDOWS = "The file is not saved as UTF-8, so we read it as Windows text. Please check letters such as é and ö.";

/**
 * :param part: the section
 * :param lock: refuses every request once a file is open
 * :param messy: the bytes of the sample file
 */
export function startYourFile(part, { lock, messy }) {
  const find = (name) => part.querySelector(`[data-${name}]`);
  const desks = new Desks(find("desks"), { still: calm() });
  const choices = new Choices(find("choices"), () => count()),
    theirs = new Theirs(find("choices"), () => count());
  const visits = new Visits(find("visits"), () => {
    try {
      showTable();
    } catch (error) {
      if (!(error instanceof PlainError)) throw error;
      return refuse(error.message);
    }
    choose(guess);
  });
  const picker = find("picker");
  let file, desk; // what is open, and whose it is
  let group = null; // the catalogue that the visitor's group has already, or null while they make one here
  let turn = 0; // a count that ends after a newer one began, or after a pause, is not shown

  find("choose").addEventListener("click", () => picker.click());
  find("another").addEventListener("click", () => picker.click());
  find("messy").addEventListener("click", () => {
    group = null; // the sample has columns of its own
    open("shoulder-clinic.csv", messy);
  });
  find("catalogue").addEventListener("click", () => {
    if (!group) return picker.click();
    group = null;
    choose(guess);
    find("group").focus({ preventScroll: true });
  });
  find("name").addEventListener("input", ({ target }) => {
    desk.rename(target.value);
    count();
  });
  picker.addEventListener("change", () => {
    take([...picker.files]); // a copy, because the next line empties the list
    picker.value = ""; // so that the same file can be chosen again
  });
  catchDrops(take);

  /** The visitor's own file, their group's catalogue, or both at once. */
  async function take(files) {
    if (files.length === 0) return;
    const [catalogues, own] = [true, false].map((wanted) =>
      files.filter(({ name }) => /\.json$/i.test(name) === wanted),
    );
    if (catalogues.length > 1 || own.length > 1)
      return refuse(
        "Please drop one file at a time, or your file together with your group's catalogue. Are before and after in two files? Copy one below the other first, with a column that says which is which.",
      );
    for (const chosen of [...catalogues, ...own]) {
      const { name } = chosen;
      if (chosen.size > LARGEST)
        return refuse(`${name} is too large for a web page. The kit itself can read it, on your own computer.`);
      await lock.close(); // before the first byte is read
      try {
        const bytes = new Uint8Array(await chosen.arrayBuffer());
        if (own.includes(chosen)) await open(name, bytes);
        else if (!openCatalogue(name, bytes, own.length > 0)) return;
      } catch (error) {
        if (error.name !== "NotReadableError" && error.name !== "NotFoundError") throw error;
        return refuse(`${name} can't be read. If it is a folder, open it and take the file inside.`);
      }
    }
  }

  /** :return: whether it is a catalogue. If not, the visitor hears why, and an open file stays open */
  function openCatalogue(name, bytes, isFileToCome) {
    const isOpen = part.classList.contains("is-open");
    try {
      const catalogue = parseCatalogue(new TextDecoder().decode(bytes).replace(/^\ufeff/, ""));
      group = { name, catalogue };
    } catch (error) {
      if (!(error instanceof PlainError)) throw error;
      const sentence = `${name} is no catalogue that the kit can use. ${error.message}`;
      if (isOpen) say(find("group"), sentence, true);
      else refuse(sentence);
      return false;
    }
    if (isFileToCome) return true;
    if (isOpen) choose();
    else say(find("problem"), `${name} is your group's catalogue. Now drop your own file here.`);
    return true;
  }

  function say(element, sentence, isWrong = false) {
    element.textContent = sentence;
    element.classList.toggle("wrong", isWrong);
    element.focus();
  }

  async function open(name, bytes) {
    find("leaves").removeAttribute("aria-live");
    await lock.close();
    try {
      const { text, isWindows } = textOf(bytes),
        table = tableOf(text);
      file = { name, rows: table.rows.length, isWindows };
      visits.open(table);
      showTable();
      desk ??= await YourDesk.open(find("name").value);
    } catch (error) {
      if (!(error instanceof PlainError)) throw error;
      return refuse(error.message);
    }
    part.classList.add("is-open");
    find("title").focus({ preventScroll: true });
    await choose(bytes === messy ? messyChoices : guess);
  }

  /** Says what was read. Rows of the same patient are together then, if the file has a row for each survey. */
  function showTable() {
    const { headings, rows, notes } = (file.table = visits.table),
      isLonger = rows.length < file.rows;
    fill(
      find("opened"),
      el("b", {}, file.name),
      ` ${number(rows.length)} people${isLonger ? ` in ${number(file.rows)} rows` : ""}, ${number(headings.length)} columns.`,
    );
    fill(
      find("notes"),
      [...(file.isWindows ? [WINDOWS] : []), ...notes].map((note) => el("li", {}, note)),
    );
  }

  /** Shows what to choose: with the group's catalogue, which columns it means. Without one, everything. */
  function choose(pick) {
    find("group").classList.remove("wrong");
    find("group").textContent = group
      ? `${group.name} is your group's catalogue. It stays the same for all of you.`
      : "Does your group have a catalogue already?";
    find("catalogue").textContent = group ? "Work without it" : "Open it";
    if (group) theirs.open(file.table, group.catalogue);
    else choices.open(file.table, pick);
    return count();
  }

  /** Says why a file can't be used, and waits for another one. */
  function refuse(sentence) {
    part.classList.remove("is-open");
    find("leaves").setAttribute("aria-live", "off"); // or whoever listens hears "Nothing yet." before they hear why
    pause("Nothing yet.");
    say(find("problem"), sentence, true);
  }

  async function count() {
    const mine = (turn += 1),
      chosen = group ? theirs : choices,
      { questions, words } = chosen;
    if (questions > 0)
      return pause(
        `${questions === 1 ? "One question about your file is" : `${number(questions)} questions about your file are`} still open. Answer ${questions === 1 ? "it" : "them"} first, or the figure may be wrong.`,
      );
    let catalogue, counted;
    try {
      ({ catalogue } = chosen);
      counted =
        catalogue &&
        (await desk.count(catalogue, file.table, {
          words,
          question: group ? chosen.question : catalogue.questions[0],
        }));
    } catch (error) {
      if (!(error instanceof PlainError)) throw error;
      if (mine === turn) pause(error.message);
      return;
    }
    if (mine !== turn) return;
    if (!counted) return pause("Choose what to count, and your table appears here.");
    const { hidden, everyone } = counted,
      tables = catalogue.questions.length;
    find("leaves").textContent =
      `${tables === 1 ? "One table with" : `${number(tables)} tables, one for each question. This one has`} ${number(hidden.length)} squares, each a count under a random number. Two more clinics, and it turns into an answer.`;
    desks.show(hidden);
    showOwn(everyone);
    showFiles(catalogue, words);
  }

  function pause(sentence) {
    turn += 1;
    find("leaves").textContent = sentence;
    desks.show(null);
    fill(find("mine"));
    fill(find("keep"));
    fill(find("give"));
  }

  function showOwn({ share, can, people }) {
    const few = people < FEWEST_PEOPLE;
    fill(
      find("mine"),
      el("p", { class: "t-title" }, few ? number(can) : `${ofHundred(share)} of 100`),
      el(
        "p",
        {},
        few
          ? `of ${number(people)} people gave an answer that counts. That is too few to say anything fair. It is what other clinics are for.`
          : `${number(can)} of ${number(people)} people gave an answer that counts. Only you see this.`,
      ),
    );
  }

  function showFiles(catalogue, words) {
    const files = desk.files(),
      own = wordsForTheFile(catalogue, file.table, words),
      hasWords = Object.values(own).some((said) => Object.keys(said).length > 0);
    fill(
      find("keep"),
      fileRow({
        name: "desk.private.json",
        about:
          "Your keys, for trying. Whoever has them can uncover your tables. For real use, let the kit make new ones on your own computer.",
        text: () => files.private,
      }),
      fileRow({
        name: "answers.csv",
        about:
          "What a desk needs of your file, and no more: the columns that count, in the words of the catalogue. Give the kit this one.",
        text: () => answersFor(catalogue, file.table, words),
        type: "text/csv",
      }),
      hasWords &&
        fileRow({
          name: "words.json",
          about:
            "What the words in your file mean, for next year. The kit takes it with --words, and then reads your file as it comes.",
          text: () => jsonText(own),
        }),
    );
    fill(
      find("give"),
      !group &&
        fileRow({
          name: "catalogue.json",
          about: "What to count, the same for all clinics.",
          text: () => jsonText(catalogue),
        }),
      fileRow({
        name: "desk.public.json",
        about: "Your public keys, for the list of clinics.",
        text: () => files.public,
      }),
    );
  }
}

/** The sample comes with choices, so that something happens at once. */
function messyChoices(columns) {
  const called = (name) => columns.find((column) => column.name === name);
  return {
    after: called("Put on a coat, after"),
    before: called("Put on a coat, before"),
    counted: ["slowly", "easily"],
    others: [called("Age")],
  };
}

/** A file can be dropped anywhere on the page. Without this, the browser would leave the page to show it. */
function catchDrops(take) {
  const hasFile = ({ dataTransfer }) => dataTransfer?.types.includes("Files");
  addEventListener("dragover", (event) => {
    if (!hasFile(event)) return;
    event.preventDefault();
    document.body.classList.add("dragging");
  });
  for (const done of ["dragleave", "drop"]) {
    addEventListener(done, ({ relatedTarget }) => {
      if (!relatedTarget) document.body.classList.remove("dragging");
    });
  }
  addEventListener("drop", (event) => {
    if (!hasFile(event)) return;
    event.preventDefault();
    take([...event.dataTransfer.files]);
  });
}
