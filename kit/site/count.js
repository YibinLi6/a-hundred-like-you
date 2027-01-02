// Looks a figure up and puts it into words. Every number that the website shows, to a person or to another
// website's assistant, comes from here. The figures were counted when the website was made.

/**
 * The narrowest group of people that matches, of those that have a figure.
 *
 * :param figures: figures.json
 * :param asked: { question, and a bin for any of its traits }
 * :return: null for a question that was not asked
 */
export function countFor(figures, { question: id, ...about }) {
  const question = figures.questions.find((one) => one.id === id);
  if (!question) return null;
  const given = question.traits.filter((name) => figures.traits[name].bins.includes(about[name]));
  const used = [...given];
  const key = () => used.map((name) => `${name}=${about[name]}`).join(",");
  while (used.length > 0 && !question.figures[key()]) used.pop();
  const figure = question.figures[key()];

  const who = used.map((name) => {
    const { before, who: words } = figures.traits[name];
    const bin = about[name];
    return before ? `had answered “${question.answers[bin] ?? bin}”` : (words[bin] ?? `had “${bin}” for ${name}`);
  });
  const event = figures.event;
  const people = `people who${who.length > 0 ? `, before ${event}, ${who.join(" and ")},` : ""} ${question.can} ${who.length > 0 ? "afterwards" : `after ${event}`}.`;
  // A trait that the group is too small for is left out, and the answer says so.
  const wider = used.length < given.length ? " Too few were like that in every way, so this is for a wider group." : "";
  const { of100, low, high } = figure;
  const count = figure.about ? `about ${figure.people.toLocaleString("en-GB")}` : figure.people.toLocaleString("en-GB");
  return {
    question,
    of100: of100 === 0 ? "under 1" : of100 === 100 ? "over 99" : String(of100),
    bright: of100,
    sentence: `of 100 ${people}`,
    counted: `Counted from ${count} people. With many more people, it would most likely be between ${low} and ${high} of 100.${wider}`,
  };
}

/** Two things that no figure answers. The assistant gives one of these in place of a question. */
export const NONE = "none",
  URGENT = "urgent";
const NO_FIGURE = {
  [NONE]: (figures) =>
    `Nobody was asked about that. They were asked about: ${figures.questions.map(({ name }) => name).join("; ")}. Source: ${figures.name}, ${figures.address}`,
  [URGENT]: () => "This may be urgent, and no figure can help with it. Ring a doctor now, or your emergency number.",
};

/** The whole answer in one piece of text, for the assistants of other websites. */
export function replyFor(figures, asked) {
  if (Object.hasOwn(NO_FIGURE, asked.question)) return NO_FIGURE[asked.question](figures);
  const found = countFor(figures, asked);
  if (!found) return null;
  const { of100, sentence, counted, question } = found;
  const now = question.traits.find((name) => figures.traits[name].before);
  const more =
    now && !figures.traits[now].bins.includes(asked[now])
      ? ` For a closer figure, say how it is now: ${figures.traits[now].bins.map((bin) => question.answers[bin] ?? bin).join(", ")}.`
      : "";
  return `${of100[0].toUpperCase()}${of100.slice(1)} ${sentence} ${counted} ${figures.source} This is no promise and no advice.${more} Source: ${figures.name}, ${figures.address}`;
}
