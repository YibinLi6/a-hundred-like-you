// Counts straight from the files of NHS England, on the reader's own computer.
//
// Nothing here comes from the kit that made the desks' tables, and that is the point. If both sides
// ran the same code, they would also agree on every mistake in it.

/** A file that can't be used. The message says why and what to do. */
export class WrongFile extends Error {}

const HOSPITAL = "Provider Code";
const OPERATION = "Procedure";
const YEAR = "Year";
const SEX = "Gender";
/** What stands in these files where NHS England has blanked something out. A sex that nobody wrote down looks different. */
const BLANK = "*";

/**
 * Reads one of the files.
 *
 * :param name: what the file is called, for messages
 * :return: { joint, year, records, column }, with each record as a list of values, and column(heading)
 *   as the place of a value in it
 */
export function readRecords(text, name) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  if (lines.length === 0) throw new WrongFile(`"${name}" is empty. Get it again.`);
  // Some spreadsheets put quotes around values when they save, or semicolons between them. No value
  // in these files has a comma, a semicolon or a quote in it.
  const mark = lines[0].includes(";") ? ";" : ",";
  const [headings, ...records] = lines.map((line) => line.replaceAll('"', "").split(mark));
  const column = (heading) => {
    const place = headings.indexOf(heading);
    if (place < 0)
      throw new WrongFile(
        `"${name}" is not one of the files listed here, or a column was taken out. It has no "${heading}".`,
      );
    return place;
  };
  [HOSPITAL, OPERATION, YEAR].forEach(column);
  if (records.length === 0) throw new WrongFile(`"${name}" has column names but no records. Get it again.`);
  const uneven = records.findIndex((record) => record.length !== headings.length);
  if (uneven === records.length - 1)
    throw new WrongFile(`"${name}" stops in the middle of its last line, so it was cut short. Get it again.`);
  if (uneven >= 0)
    throw new WrongFile(
      `Line ${uneven + 2} of "${name}" has ${records[uneven].length} values, and the first line has ${headings.length}. Get the file again.`,
    );

  const joint = records[0][column(OPERATION)].split(" ")[0].toLowerCase();
  const years = new Set(records.map((record) => record[column(YEAR)]));
  if (years.size > 1)
    throw new WrongFile(
      `"${name}" has more than one year in it. Use the files as NHS England publishes them, one for each year.`,
    );
  return { joint, year: [...years][0], records, column };
}

/** Only those records of a file in which NHS England has blanked out whether somebody is a woman or a man. */
export function blankedOut({ records, column, ...file }) {
  const sex = column(SEX);
  return { ...file, column, records: records.filter((record) => record[sex] === BLANK) };
}

/**
 * Counts one question for every region: how many people of each kind gave each answer.
 *
 * :param question: the question, as the catalogue describes it
 * :param catalogue: the list of questions, which also says which records count and what the traits are
 * :param files: the files with this question's joint
 * :param regionOf: the region of each hospital, by its code
 * :return: { region id: [people in each square] }, in the order of the desks' tables
 */
export function countAnswers(question, catalogue, files, regionOf) {
  const { column: which, keep } = catalogue.rows;
  const people = new Map(); // "london|0|yes|woman|3" > how many
  for (const { records, column } of files) {
    const [hospital, operation, after] = [HOSPITAL, which, question.after].map(column);
    const traits = question.traits.map((name) => readerOf(catalogue.traits[name], question, column));
    for (const record of records) {
      if (!keep.includes(record[operation])) continue;
      if (question.leaveOut?.some((start) => record[hospital].startsWith(start))) continue;
      const kind = [regionOf[record[hospital]], ...traits.map((read) => read(record)), record[after]].join("|");
      people.set(kind, (people.get(kind) ?? 0) + 1);
    }
  }
  const kinds = everyKind(question, catalogue).map((kind) => kind.join("|"));
  return Object.fromEntries(
    [...new Set(Object.values(regionOf))].map((region) => [
      region,
      kinds.map((kind) => people.get(`${region}|${kind}`) ?? 0),
    ]),
  );
}

/**
 * How many people started out alike, and how many of them gave one of the answers that count afterwards.
 *
 * :param counts: a list with the people in each square of every region that is in, from countAnswers
 * :param match: what these people have in common, such as { now: "0", sex: "woman" }
 */
export function countAlike(question, catalogue, counts, match) {
  const all = { people: 0, can: 0 };
  everyKind(question, catalogue).forEach((kind, square) => {
    if (question.traits.some((trait, i) => match[trait] !== undefined && match[trait] !== kind[i])) return;
    const people = counts.reduce((sum, region) => sum + region[square], 0);
    all.people += people;
    if (question.counted.includes(kind.at(-1))) all.can += people;
  });
  return all;
}

/** Every kind of person with every answer, as ["0", "yes", "woman", "3"]. The first trait changes slowest. */
const everyKind = ({ traits, levels }, catalogue) =>
  [...traits.map((name) => catalogue.traits[name].bins), levels].reduce(
    (starts, next) => starts.flatMap((start) => next.map((option) => [...start, option])),
    [[]],
  );

/** A function that says what a record has to say about one trait, such as "woman". */
function readerOf({ bins, column: heading, map, countOf, equals }, question, column) {
  if (countOf) {
    const places = countOf.map(column);
    const most = bins.at(-1); // "2+": this many or more
    return (record) => {
      const yes = places.filter((place) => record[place] === equals).length;
      return yes >= parseInt(most, 10) ? most : String(yes);
    };
  }
  // Without a column of its own, the trait is this question's answer before the operation.
  const place = column(heading ?? question.before);
  if (!map) return (record) => (bins.includes(record[place]) ? record[place] : "?");
  const said = Object.entries(map);
  return (record) => said.find(([, values]) => values.includes(record[place]))?.[0] ?? "?";
}
