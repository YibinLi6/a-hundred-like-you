// Part 1: three clinics that must not share their answers.

import { calm, el, fill, number } from "../../../ui/dom.js";
import { ofHundred } from "../kit.js";
import { openPractice } from "./practice.js";
import { Readers } from "./readers.js";
import { Stage } from "./stage.js";

const CLINICS = [
  ["NORTH", "North"],
  ["SOUTH", "South"],
  ["WEST", "West"],
];
const LINES = 3; // of each file, the first one with the headings

/** Three fields of a line of a CSV file, and that there are more. A narrow room shows two of them (three.css). */
const beginning = (line) => {
  const [first, second, third] = line.match(/(?:"[^"]*"|[^,])*,/g);
  return [first, second, el("span", {}, third), "…"];
};

const SAY = [
  () => "One table from each clinic, hidden under random numbers. Press Publish and see one leave.",
  (name) => `This is all that ${name} Clinic publishes. On its own it says nothing.`,
  () => "Two tables, added up square by square. Still nothing to read.",
  () =>
    "All three are in. The random numbers cancel out, and the counts are left. A dot stands for fewer than 8 people.",
  () => "No clinic showed its rows or its counts to anyone. The answer is exact all the same.",
];

const load = async (file) => {
  const reply = await fetch(new URL(`../../example/${file}`, import.meta.url));
  if (!reply.ok) throw new Error(`The made-up file ${file} did not load. Please load the page again.`);
  return reply.text();
};

export async function startThree(part) {
  const find = (name) => part.querySelector(`[data-${name}]`);
  const [catalogue, ...files] = await Promise.all(
    ["catalogue.json", ...CLINICS.map(([code]) => `made-up-${code.toLowerCase()}.csv`)].map(load),
  );
  const clinics = CLINICS.map(([code, name], i) => ({ code, name, text: files[i] }));
  const open = () => openPractice({ catalogue: JSON.parse(catalogue), questionId: "read", clinics });
  const say = (words) => {
    find("status").textContent = words;
  };

  const doors = clinics.map(({ name }, i) =>
    el(
      "button",
      { class: "door", type: "button", onclick: () => publish(i) },
      "Publish",
      el("span", { class: "at" }, ` at ${name}`),
      el("span", { class: "ears" }, " Clinic"),
    ),
  );
  const rooms = clinics.map(({ name, text }, i) =>
    el(
      "li",
      { class: "room" },
      el("h3", { class: "t-label" }, `${name} Clinic`),
      el(
        "p",
        { class: "file" },
        text.split(/\r?\n/, LINES).map((line) => el("span", {}, beginning(line))),
      ),
      doors[i],
    ),
  );
  const tables = clinics.map(() => el("li", { class: "table" }));
  fill(find("rooms"), rooms);
  fill(find("tables"), tables);

  let practice = await open();
  const still = calm();
  const stage = new Stage(find("stage"), { doors, tables, total: find("total") }, practice.layout.size, { still });
  const readers = new Readers(find("readers"), { still });
  say(SAY[0]());

  async function publish(i) {
    const door = doors[i],
      { code, name } = clinics[i];
    if (door.getAttribute("aria-disabled")) return;
    door.setAttribute("aria-disabled", "true");
    door.firstChild.data = "";
    bringIntoView(door);
    const hidden = await practice.publish(code);
    const { published, isWhole } = practice,
      answer = practice.answer(),
      count = published.size;
    stage.publish(
      { clinic: i, hidden, sum: practice.sum(), last: isWhole },
      {
        left: () => {
          door.firstChild.data = "Published";
          if (count === 1) say(SAY[1](name));
        },
        added: () => {
          if (count > 1) say(SAY[count]());
        },
        clear: () => {
          say(SAY[4]());
          show(answer);
        },
      },
    );
  }

  /** On a small screen the page moves on until the sum is in sight, but never past the doors. */
  function bringIntoView(door) {
    const missing = find("total").getBoundingClientRect().bottom + 16 - innerHeight;
    const room = door.getBoundingClientRect().top - 16;
    if (missing > 0 && room > 0) scrollBy({ top: Math.min(missing, room), behavior: still ? "auto" : "smooth" });
  }

  function show(answer) {
    const reading = ofHundred(answer.share);
    find("number").textContent = reading;
    find("detail").textContent =
      `Easily or with a little difficulty, after the operation. That is ${number(answer.can)} of ${number(answer.people)} patients.`;
    find("aloud").textContent = `${reading} of 100 could read a newspaper.`;
    part.classList.add("is-done");
    readers.read(reading);
  }

  find("again").addEventListener("click", async () => {
    practice = await open();
    stage.clear();
    readers.read(0);
    find("number").textContent = "?";
    find("detail").textContent = find("aloud").textContent = "";
    part.classList.remove("is-done");
    for (const door of doors) {
      door.removeAttribute("aria-disabled");
      door.firstChild.data = "Publish";
    }
    say(SAY[0]());
    doors[0].focus();
  });
}
