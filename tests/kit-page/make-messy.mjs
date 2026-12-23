// Makes the messy file that the page offers to people who have none at hand: an export from a shoulder
// clinic that does not exist, with everything that goes wrong in real exports. The same file each time.

const COAT = ["not at all", "only with help", "slowly", "easily"];
const NOTES = ["", "", "", "", "", "", "", "", "Came late; wants mornings", "Said \"much better\"", "Left-handed", "Call back\nin spring"];
const HEADINGS = ["No.", "Therapist", "Age", "Diabetes", "Put on a coat, before", "Put on a coat, after", "Pain, before", "Pain, after", "Note"];

export function messyFile() {
  const random = numbersFrom(20_261);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const step = (list, at) => list[Math.max(0, Math.min(list.length - 1, Math.round(at)))];
  const lines = [
    "Shoulder clinic, all patients of last year;;;;;;;;;;",
    "Made up. There is no such clinic, and there are no such people.;;;;;;;;;;",
    "",
    HEADINGS.map(quoted).join(";") + ";;",
  ];
  for (let number = 1; number <= 214; number += 1) {
    const age = Math.round(38 + 48 * (random() * 0.6 + random() * 0.4)), diabetes = random() < 0.14 ? "Yes" : "No";
    const before = random() * 2.6 - 0.3, gain = 1.6 - (age - 38) / 60 - (diabetes === "Yes" ? 0.6 : 0) + (random() - 0.5) * 2.4;
    const answered = random();
    const row = [
      number, pick(["Zoë", "Jörg", "Aminata", "André"]), age, pick([diabetes, diabetes, ` ${diabetes}`]),
      step(COAT, before), answered < 0.05 ? "" : answered < 0.09 ? "n/a" : step(COAT, before + gain),
      step([...Array(11).keys()], 7.5 - before * 1.2 + random() * 2), step([...Array(11).keys()], 6 - before - gain * 1.6 + random() * 2.4), pick(NOTES),
    ];
    lines.push(`${row.map(quoted).join(";")};;`);
    if (number === 57) lines.push("58;Zoë;66"); // a row that broke off
    if (number % 90 === 0) lines.push(";;;;;;;;;;");
  }
  return Buffer.from(`${lines.join("\r\n")}\r\n\r\n`, "latin1");
}

const quoted = (value) => (/[";,\n]/.test(String(value)) ? `"${String(value).replaceAll("\"", "\"\"")}"` : String(value));

/** Random numbers from 0 to 1 that are the same on every computer (mulberry32). */
function numbersFrom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}
