// "Your own file": opens a CSV, asks what to count, and makes a catalogue and a desk from it.

import { calm, el, fill, number } from "../../../ui/dom.js";
import { FEWEST_PEOPLE, jsonText, ofHundred, PlainError, textOf } from "../kit.js";
import { catalogueFrom } from "./catalogue.js";
import { Choices } from "./choices.js";
import { columnsOf, guess } from "./columns.js";
import { YourDesk } from "./desk.js";
import { Desks } from "./desks.js";
import { fileRow } from "./files.js";
import { tableOf } from "./table.js";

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
  const choices = new Choices(find("choices"), () => count());
  const picker = find("picker");
  let file, desk, catalogue; // what is open, whose it is, and what was made from it
  let turn = 0; // a count that ends after a newer one began, or after a pause, is not shown

  find("choose").addEventListener("click", () => picker.click());
  find("another").addEventListener("click", () => picker.click());
  find("messy").addEventListener("click", () => open("shoulder-clinic.csv", messy));
  find("name").addEventListener("input", ({ target }) => {
    desk.rename(target.value);
    count();
  });
  picker.addEventListener("change", () => {
    take([...picker.files]); // a copy, because the next line empties the list
    picker.value = ""; // so that the same file can be chosen again
  });
  catchDrops(take);

  async function take(files) {
    if (files.length === 0) return;
    if (files.length > 1) return refuse("Please drop one file at a time.");
    const [chosen] = files, { name } = chosen;
    if (chosen.size > LARGEST) return refuse(`${name} is too large for a web page. The kit itself can read it, on your own computer.`);
    await lock.close(); // before the first byte is read
    try {
      await open(name, new Uint8Array(await chosen.arrayBuffer()));
    } catch (error) {
      if (error.name !== "NotReadableError" && error.name !== "NotFoundError") throw error;
      refuse(`${name} can't be read. If it is a folder, open it and take the file inside.`);
    }
  }

  async function open(name, bytes) {
    await lock.close();
    try {
      const { text, isWindows } = textOf(bytes), table = tableOf(text), columns = columnsOf(table);
      file = { name, table, notes: [...(isWindows ? [WINDOWS] : []), ...table.notes] };
      desk ??= await YourDesk.open(find("name").value);
      fill(find("opened"), el("b", {}, name), ` ${number(table.rows.length)} people, ${number(columns.length)} columns.`);
      fill(find("notes"), file.notes.map((note) => el("li", {}, note)));
      choices.open(columns, bytes === messy ? messyChoices(columns) : guess(columns));
    } catch (error) {
      if (!(error instanceof PlainError)) throw error;
      return refuse(error.message);
    }
    part.classList.add("is-open");
    find("title").focus({ preventScroll: true });
    await count();
  }

  /** Says why a file can't be used, and waits for another one. */
  function refuse(sentence) {
    part.classList.remove("is-open");
    pause("Nothing yet.");
    find("problem").textContent = sentence;
    find("problem").classList.add("wrong");
    find("problem").focus();
  }

  async function count() {
    const mine = (turn += 1), { value } = choices;
    let counted;
    try {
      catalogue = value && catalogueFrom(value);
      counted = catalogue && await desk.count(catalogue, file.table);
    } catch (error) {
      if (!(error instanceof PlainError)) throw error;
      if (mine === turn) pause(error.message);
      return;
    }
    if (mine !== turn) return;
    if (!counted) return pause("Choose what to count, and your table appears here.");
    const { hidden, everyone } = counted;
    find("leaves").textContent = `One table with ${number(hidden.length)} squares, each a count under a random number. Two more clinics, and it turns into an answer.`;
    desks.show(hidden);
    showOwn(everyone);
    showFiles();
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
    fill(find("mine"),
      el("p", { class: "t-title" }, few ? number(can) : `${ofHundred(share)} of 100`),
      el("p", {}, few
        ? `of ${number(people)} people gave an answer that counts. That is too few to say anything fair. It is what other clinics are for.`
        : `${number(can)} of ${number(people)} people gave an answer that counts. Only you see this.`));
  }

  function showFiles() {
    const files = desk.files(), { tidy } = file.table;
    fill(find("keep"),
      fileRow({ name: "desk.private.json", about: "Your keys, for trying. Whoever has them can uncover your tables. For real use, let the kit make new ones on your own computer.", text: () => files.private }),
      tidy && fileRow({ name: "answers.csv", about: "Your file, put in order. The kit reads only plain CSV.", text: () => tidy, type: "text/csv" }));
    fill(find("give"),
      fileRow({ name: "catalogue.json", about: "What to count, the same for all clinics.", text: () => jsonText(catalogue) }),
      fileRow({ name: "desk.public.json", about: "Your public keys, for the list of clinics.", text: () => files.public }));
  }
}

/** The sample comes with choices, so that something happens at once. */
function messyChoices(columns) {
  const called = (name) => columns.find((column) => column.name === name);
  return { after: called("Put on a coat, after"), before: called("Put on a coat, before"), counted: ["slowly", "easily"], others: [called("Age")] };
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
    addEventListener(done, ({ relatedTarget }) => { if (!relatedTarget) document.body.classList.remove("dragging"); });
  }
  addEventListener("drop", (event) => {
    if (!hasFile(event)) return;
    event.preventDefault();
    take([...event.dataTransfer.files]);
  });
}
