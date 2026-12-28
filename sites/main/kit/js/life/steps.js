// "In real life": the seven steps from three files to one answer. Each shows its command and what it
// really printed (data/run.json, made by tests/kit-page/refresh.mjs), who does it, what they keep to
// themselves, what leaves, and what they can show of themselves.

import { calm, el, fill } from "../../../ui/dom.js";
import { codeLines } from "../code.js";
import { Crew } from "./crew.js";
import { belowColumn, piecesOf, whole } from "./terminal.js";

const STEPS = [
  {
    id: "keys",
    name: "Keys",
    who: "Each clinic",
    stays: "Every clinic makes its own keys, new ones each time. The private file must never leave its computer.",
    leaves: "The public file goes to whoever makes the list. An email will do.",
  },
  {
    id: "roster",
    name: "List",
    who: "One of you",
    stays: "One person joins the public files into a list. That takes no secret.",
    leaves: "The list and the catalogue go to every clinic.",
  },
  {
    id: "compare",
    name: "Compare",
    who: "All of you, on the phone",
    stays:
      "Each clinic looks at its counts and at the list. Every name in it has to be a real clinic. Nothing is published yet.",
    leaves: "Only the list number, read aloud. If all clinics have the same one, nobody has swapped a key.",
  },
  {
    id: "publish",
    name: "Publish",
    who: "Each clinic",
    stays: "Every clinic counts its own file and hides the counts. The file and the private keys stay.",
    leaves:
      "Hidden tables, signed. A clinic can also give one figure of its own for each question. With noise, it decides that alone. Without, all have to agree.",
    safe: "The kit lets a clinic show a figure about at least 30 people, with its likely range. Without noise, it holds the figure back if all or nearly all of them said the same. It never shows counts of small groups: whoever knows one of the people could find their other answers. So they stay in the hidden table.",
  },
  {
    id: "bundle",
    name: "Pack",
    who: "One of you",
    stays:
      "One person packs the folders of all clinics. That takes no secret. Once all fits, every clinic deletes its private file. If one is missing, ask it first whether it has published. If it has, nobody may start again without it.",
    leaves: "The whole region goes onto any web host.",
  },
  {
    id: "verify",
    name: "Check",
    who: "Anyone",
    stays: "Whoever doubts it can check it, with nothing but the public files.",
    leaves: "Nothing.",
  },
  {
    id: "combine",
    name: "Add up",
    who: "Anyone",
    stays: "Whoever wants an answer adds the tables up. A web page can do the same.",
    leaves: "Nothing. The answer was there for everyone.",
  },
];

/** :param run: what data/run.json holds: { step: { command, output, seconds } } */
export function startSteps(part, run) {
  const find = (name) => part.querySelector(`[data-${name}]`);
  const [, number] = run.roster.output.match(/^List number: (\S+ \S+)/m);
  const crew = new Crew(find("crew"), number, { still: calm() });
  const total = STEPS.reduce((sum, { id }) => sum + run[id].seconds, 0);
  find("time").textContent =
    `A desk is a folder of plain files on the web, one for each clinic. It takes seven short commands and a phone call. The commands took ${total.toFixed(1)} seconds on our computer. Your file and your questions take longer: an afternoon, we guess. No hospital has timed it yet.`;

  const tabs = STEPS.map(({ id, name }, i) =>
    el(
      "button",
      { type: "button", role: "tab", id: `step-${id}`, "aria-controls": "step", onclick: () => choose(i) },
      name,
    ),
  );
  fill(find("steps"), tabs);
  find("steps").addEventListener("keydown", (event) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const at =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? STEPS.length - 1
          : by && (tabs.indexOf(document.activeElement) + by + STEPS.length) % STEPS.length;
    if (at === undefined) return;
    event.preventDefault();
    choose(at);
    tabs[at].focus();
  });

  function choose(at) {
    const { id, who, stays, leaves, safe = "" } = STEPS[at],
      { command, output, seconds } = run[id];
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === at));
      tab.tabIndex = i === at ? 0 : -1;
    });
    find("step").setAttribute("aria-labelledby", `step-${id}`);
    find("stays").textContent = stays;
    fill(
      find("command"),
      piecesOf(command).flatMap((piece, i) => [i > 0 && " ", el("span", {}, piece)]),
    );
    fill(find("output"), codeLines(whole(output), belowColumn));
    find("seconds").textContent = `That took ${seconds} seconds.`;
    find("who").textContent = who;
    find("leaving").textContent = leaves;
    find("safe").textContent = safe;
    crew.show(id);
  }
  choose(0);
}
