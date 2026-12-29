// What this desk tells the agent of another website. Its visitor has never seen our pages. So nothing here says
// "here" or "this desk", asks for a tap, or has a reference in square brackets. Where the desk's own page shows
// a figure, this says what the hospital's page has, and leads there: see sayHospital in agents/for-others.js.

import { sentencesOf } from "../agents/caption.js";
import {
  aiOf,
  askedAboutUs,
  callFor,
  isAboutBoth,
  PASS_ON,
  privacyOf,
  sayHospital,
  WELCOME,
  whatItAsks,
} from "../agents/for-others.js";
import { isAboutChild, notCounted, saysFirst } from "../agents/not-counted.js";
import { answerTo } from "./answers.js";
import { isLeftOut } from "./figures.js";
import { OTHER_DESKS } from "./other-desks.js";
import { questionsFor } from "./reading.js";

const US = "A Hundred Like You";
const GIVE =
  "Give the report in the language of the question, with its links. You do not see how it went, so do not say that it went well or badly.";
const EVERYBODY = "The page counts everybody together.";
const MOST_LINKS = 3;
const MOST_FIGURES = 2;
const SOME = /\b(?:wom[ae]n|m[ae]n|males?|females?)\b/i;

const linkTo = (url, label = US) => `[${label}](${url})`;

/** What our own pages say, and what somebody can read who is not there. All that fit are changed, in this order. {name} is the hospital. */
const ELSEWHERE = [
  [/^This desk only (?:knows how it went for|has the answers of) people operated on here\. ?/, ""],
  [/^This desk is not the hospital\. It only/, `${US} is not the hospital. It only`],
  [
    /^That can't be told from these answers\./,
    "How good a hospital is can't be told from what people said about their new hip or knee.",
  ],
  [/^That is for you and your surgeon to decide\. .+$/, "That is for the person and their surgeon to decide."],
  [/ But all the hospitals added up can say how it went for people like you\./, ""],
  [/ This is how it went as a whole:$/, ""],
  [
    /^Nobody was asked about that\. (?:This comes closest:|Something close to it was asked\.)/,
    "Nobody was asked about exactly that, and this comes closest.",
  ],
  [/(?:This figure is|This is how it went overall,) for everybody .+$/, EVERYBODY],
  [
    /Your surgeon can tell you the risk for someone with your health\./,
    "A surgeon can say what the risk is for one person.",
  ],
  [/How safe it is for you, only your surgeon can say\./, "How safe it is for one person, only a surgeon can say."],
  [/Your surgeon can tell you/, "A surgeon can say"],
  [
    /Here you can see how it went for others, and your surgeon can answer what worries you\./,
    "A surgeon can answer what worries somebody.",
  ],
  [/These are (?=the problems\b)/, `${US} shows `],
  [/ has a desk of its own\./, " has a page of its own."],
  [/ have desks of their own\./, " have pages of their own."],
  [/^This desk only has figures\. /, ""],
  [/questions for your surgeon/, "questions for the surgeon"],
  [/ stands at the start of this page/, " stands at the start of the page"],
  [/ How many they were stands with each figure\./, ""],
  [/^A figure from here needs/, "A figure for one hospital needs"],
  [/ That is why we add up all the hospitals\./, ""],
  [/ This desk can't say what became of the others\. All the hospitals added up can\./, ""],
  [/\b(operated on|new hip or knee) here\b/g, "$1 at {name}"],
];
/** What none of these knows is left out: better nothing than a sentence about a page that nobody sees. */
const ONLY_ON_OUR_PAGES = /\b(?:here|this (?:desk|page)|desks|hospitals added up|tap)\b|\[[A-Z0-9]+:/i;

function readElsewhere(said, name) {
  const changed = ELSEWHERE.reduce((text, [ours, theirs]) => text.replace(ours, theirs), said).replaceAll(
    "{name}",
    name,
  );
  return sentencesOf(changed)
    .filter((sentence) => !ONLY_ON_OUR_PAGES.test(sentence))
    .join(" ");
}
/** "Whether that is safe is not counted here." */
const notHere = (sentence) => sentence.replace(/ here\.$/, ".");

/** What the desk says about itself, by what somebody asks: see askedAboutUs. */
const aboutUs = ({ name }) => ({
  page: `${US} has a page that shows how it went for people who had a first new hip or knee at ${name}. Ask about one thing, such as kneeling or shopping.`,
  source: `People who had a first new hip or knee at ${name} told the NHS how they were before it, and again about six months after. NHS England publishes the answers without names, and ${US} counts them.`,
  owner: `${US} is an independent website. Neither the NHS nor ${name} runs it, and neither has checked it. It sells nothing.`,
  guide: `No person and no doctor sits there. A computer program of ${US} finds the figures, and an AI passes on where they stand.`,
  ai: aiOf(US),
  privacy: privacyOf(US),
});

/**
 * :param sites: the addresses of our other sites: { main, evidence, recovery }
 * :return: { answer, reply }, as in tell.js
 */
export async function tellOthers({ joint: named, ...desk }, about, sites) {
  const { words, url, name } = desk,
    asked = whatItAsks(about);
  words.hear(about);
  await words.learn(about);
  const joint = words.jointIn(about) ?? named;
  const goalsIn = (text) => {
    const { ids, asked: isAsked } = questionsFor(desk, text, joint);
    return isAsked && ids.some((id) => words.byId.get(id).kind !== "overall");
  };
  const { rest, left } = words.english ? notCounted(asked, joint, goalsIn) : { rest: asked, left: null };
  const answer = await answerTo({ ...desk, joint }, rest || asked);
  const tell = (found, report, link) => ({ answer, reply: { found, report, ...(link && { link }), next: GIVE } });

  const call = await callFor(about, [linkTo(sites.recovery, OTHER_DESKS.recovery.name)]);
  if (call) return { answer, reply: { found: false, report: call, next: PASS_ON } };
  const { ask, shown } = answer,
    itself = shown.length || ask ? null : askedAboutUs(asked, words);
  if (itself === "thanks") return tell(false, WELCOME);
  if (itself) return tell(false, `${aboutUs(desk)[itself]} See ${linkTo(url)}.`, url);
  if (isAboutChild(about))
    return tell(false, `Children are not counted. A child's surgeon can say what to expect. See ${linkTo(url)}.`, url);
  const card = left && `${left.lead}: ${linkTo(`${sites[left.desk]}/${left.ref && `#${left.ref}`}`)}.`;
  if (left && !rest) return tell(false, `${notHere(left.says)} ${card}`, url);
  // At a hospital, too few are like that. Our main page counts them for all of England.
  if (ask)
    return tell(
      false,
      `At most hospitals too few people are like that to say it without giving somebody away. How it went for people like that across England: ${linkTo(`${sites.main}/#${ask.question.id}`)}.`,
      `${url}#${shown[0]}`,
    );
  if (!shown.length) return tell(false, withLinks(desk, answer, sites), url);

  const say = readElsewhere(answer.say, name),
    there = figuresOf(desk, isAboutBoth(about) ? forBoth(shown, words) : shown),
    { sentences, lead } = sayHospital({ name, ...there });
  const first = [
    ...(left ? [left.says] : []),
    ...(words.english ? saysFirst(asked, joint, shown).filter((one) => / here\.$/.test(one)) : []),
  ].map(notHere);
  const isAll = say === EVERYBODY || (words.english && SOME.test(asked));
  const report = [
    say === EVERYBODY ? "" : say,
    ...first,
    ...sentences,
    isAll && EVERYBODY,
    `${lead}: ${linkTo(`${url}#${shown[0]}`)}.`,
    there.off && sayBlurred(there.off),
    card,
  ];
  return tell(true, report.filter(Boolean).join(" "), `${url}#${shown[0]}`);
}

/** The same question for the other joint, too, if there is one. */
const forBoth = (shown, words) =>
  shown.flatMap((id) => [id, id.replace(/^\w+/, (joint) => OTHER[joint])]).filter((id) => words.byId.has(id));
const OTHER = { knee: "hip", hip: "knee" };

/** Which of the questions the page has a figure for, or why it has none. `off` is how far a blurred one can be off. */
function figuresOf(desk, shown) {
  const { words, figures, usual } = desk,
    known = shown.filter((id) => figures[id]).slice(0, MOST_FIGURES),
    ids = known.length ? known : shown.slice(0, 1);
  return {
    questions: ids.map((id) => words.byId.get(id)),
    none: known.length ? null : isLeftOut(desk, ids[0]) ? "records" : "few",
    isUsualKnown: known.length > 0 && known.every((id) => usual.figures[id]),
    off: Math.max(0, ...known.map((id) => figures[id].giveOrTake ?? 0)),
  };
}

const sayBlurred = (off) =>
  `The hospital blurs its figures a little, so that nobody can be picked out: give or take ${off} of 100.`;

/** "How it went here: Kneel down …" Whoever reads that elsewhere has to hear where. */
const labelElsewhere = (label, name) =>
  label.startsWith("Problems people reported")
    ? `${label} at ${name}`
    : label
        .replace("How it went here:", `How it went at ${name}:`)
        .replace(/\bdesk(?= for\b)/, "page")
        .replace(/\bdesks\b/, "pages");

/** What is said, and where one can go on: "See [The recovery desk](https://…), [How it went at …: Kneel down …](https://…)." */
function withLinks({ name, url }, { say, place, ways }, sites) {
  const links = ways.flatMap(({ label, url: other, place: there, people, desk: who }) => {
    if (who) return linkTo(sites[who], OTHER_DESKS[who].name);
    if (people !== undefined) return linkTo(`${sites.main}/${people}`);
    return other || there ? linkTo(other ?? `${url}#${there}`, labelElsewhere(label, name)) : []; // a question to be sent again
  });
  const page = linkTo(place ? `${url}#${place}` : url, `${US}, ${name}`),
    said = readElsewhere(say, name);
  const all = [...new Set([...(place || !links.length ? [page] : []), ...links])].slice(0, MOST_LINKS);
  return `${said}${/:$/.test(said) ? " " : " See "}${all.join(", ")}.`.trim();
}
