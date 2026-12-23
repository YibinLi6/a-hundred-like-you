// What one hospital's desk can say about a question, for its page and for agents of any site.
// Its action ends with a report, so that on our own sites no model has to repeat it.

import { contentWords } from "../agents/quotes.js";

const NOT_ASKED = "Nobody was asked about this.";
/** To "Is this hospital any good?" The same words stand in agents/desk.hocon. */
export const NO_VERDICT = "That can't be told from these answers. A difference can also come from who is operated on here, and from who answered.";
/** Goes with every word about answers that were recorded wrongly. */
const RECORDS_ONLY = "This is about the records. It says nothing about care.";

async function readJson(url) {
  const reply = await fetch(url, { credentials: "omit" });
  if (!reply.ok) throw new Error("The desk's figures could not be loaded. Please reload the page.");
  return reply.json();
}

/**
 * Loads one desk: { code, name, statement, url, catalogue, figures }. To read a question it needs
 * `words`, too, the Words of its catalogue. They are larger than the rest, so a page adds them when
 * somebody asks something.
 *
 * :param base: the desk's folder, such as https://.../rrf/
 */
export async function openOutcome(base) {
  const [statement, own, catalogue] = await Promise.all([
    readJson(new URL("desk.json", base)), readJson(new URL("own.json", base)), readJson(new URL("../catalogue/catalogue.json", base)),
  ]);
  return { code: statement.code, name: statement.name, statement: statement.statement, url: base, catalogue, figures: own.figures };
}

// What a question about the hospital as a whole is made of: "How did it go for people here?"
const IN_GENERAL = new Set(contentWords(`
  how what which who when where why many much good well better best badly bad fine success successful overall general generally whole
  people patients person others everyone anyone women men things thing turn turned out going goes happen happened feel felt say said report reported
  operation operations operated surgery surgeries replacement replacements replaced joint joints knee knees hip hips hospital hospitals desk desks nhs trust
  result results outcome outcomes experience experiences figure figures data answer answers question questions tell show compare
  six months month year years later afterwards since after before about
`));

// Asking whether the hospital, its care or its surgeons are good. No figure here answers that.
const JUDGES = /\b(good|bad|better|best|worse|worst|safer?|safest|excellent|quality|reputation|recommend\w*|trustworthy|skilled|experienced|competent|rated|known for|(can|could|should|do) (i|we|you) trust|(would|should) (i|we|you) (go|choose|pick))\b/;
const THE_CARE = /\b(hospitals?|clinics?|surgeons?|doctors?|consultants?|nurses?|staff|care)\b/;
const HOW_IT_WENT = /\b(people|patients|results?)\b/;

/**
 * Whether a text asks how it went as a whole, because it is made of nothing but words for that.
 *
 * :param mayHave: (word) => whether another word may be in it, too
 */
export function isGeneral(text, { name }, mayHave = () => false) {
  const here = new Set(contentWords(name));
  return contentWords(text).every((word) => IN_GENERAL.has(word) || here.has(word) || mayHave(word));
}

function asksForVerdict(text) {
  const words = text.toLowerCase();
  return JUDGES.test(words) && THE_CARE.test(words) && !HOW_IT_WENT.test(words);
}

/** What to say when no question here comes close to a request. */
export const sayNone = (about) => (asksForVerdict(about) ? NO_VERDICT : NOT_ASKED);

/**
 * What a request is about: { ids, asked }. asked is false when nobody was asked about it, and
 * ids are then the closest questions there are. A verdict on the hospital has none that are close.
 *
 * :param desk: what openOutcome returned, with its words
 * :param joint: "knee", "hip" or undefined
 */
export function questionsFor(desk, about, joint = desk.words.jointIn(about) ?? undefined) {
  const { words, catalogue } = desk;
  const { asked, unasked } = words.readRequest(about, joint);
  const isOverall = !unasked.length && asked.every((id) => words.byId.get(id).kind === "overall");
  if (isOverall && asksForVerdict(about)) return { ids: [], asked: false };
  if (asked.length) return { ids: asked.slice(0, 2), asked: true };
  if (unasked.length) return { ids: unasked.flatMap(({ closest }) => closest).slice(0, 1), asked: false };
  const overall = catalogue.questions.filter(({ kind }) => kind === "overall");
  const ids = joint ? overall.filter((question) => question.joint === joint) : ["knee", "hip"].map((one) => overall.find((question) => question.joint === one));
  return { ids: ids.map(({ id }) => id), asked: isGeneral(about, desk) };
}

/** Whether a text asks about the people operated on here, as far as its words tell. */
export function asksAboutPeople(desk, text) {
  const { asked, unasked } = desk.words.readRequest(text, desk.words.jointIn(text) ?? undefined);
  return asked.length + unasked.length > 0 || (contentWords(text).length > 0 && questionsFor(desk, text).asked);
}

/** What the desk says about itself, by what a question about it is about (Words.asksAboutThePage). */
export const aboutDesk = ({ name }) => ({
  notOurs: "That is for you and your surgeon to decide. This desk only shows how it went for people operated on here.",
  page: `This desk shows how it went for people operated on at ${name}. Ask about one thing, such as kneeling or shopping.`,
  source: "People operated on here told the NHS how they were before a first new hip or knee, and again about six months after. NHS England publishes the answers without names, and this desk counts them.",
  owner: `This is an independent desk. Neither the NHS nor ${name} runs it, and neither has checked it. It sells nothing.`,
  guide: "I am an AI, not a person and not a doctor. I look for the figures that fit your question.",
});

/**
 * The desk's one action. It gives references and never a number, because a hospital's figure must not
 * stand without what is usual and what chance can do. Our own pages fetch all of it, check it and show
 * it. Any other site is told where it stands.
 *
 * :param outcome(): what openOutcome returns, with its words
 * :param found(questionIds): called with what was asked about, for the desk's own page
 * :param share: true for the bridge, where any site may use it
 * :param mainPage: the address of our own main page, for the bridge
 */
export function outcomeAction({ outcome, found = () => {}, share = false, mainPage }) {
  return {
    name: "how_did_it_go",
    description: "Finds the figure for a question about the people operated on at this hospital: how many could do something or had a problem, or how it went overall.",
    effect: "read",
    ...(share ? { availability: "bridge", callerOrigins: ["*"] } : {}),
    inputSchema: {
      type: "object",
      properties: {
        joint: { type: "string", enum: ["knee", "hip", "not said"], description: "knee, hip, or not said." },
        about: { type: "string", description: "The question as you got it, word for word.", maxLength: 300 },
      },
      required: ["about"],
      additionalProperties: false,
    },
    execute: async ({ joint, about }, { callerOrigin } = {}) => {
      const desk = await outcome();
      const { ids, asked } = questionsFor(desk, about, joint === "not said" ? undefined : joint);
      found(ids);
      if (!ids.length) return { found: false, report: sayNone(about) };
      const tell = share && callerOrigin !== mainPage ? tellOthers : tellOurs;
      const report = tell(desk, ids, asked).filter(Boolean).join(" ");
      // A report is the last word. Where nothing fits, the guide of our own page still has one.
      if (!asked && !share) return { found: false, next: `Say this in the language of the question, and copy what stands in square brackets as it is: ${report}` };
      return {
        found: true,
        report,
        ...(share ? { link: `${desk.url}#${ids[0]}` } : {}),
        next: "Give the report in the language of the question. You do not see how it went, so do not say that it went well or badly.",
      };
    },
  };
}

const CLOSEST = `${NOT_ASKED} The closest there is:`;

/** Sentences for our own pages, which show the figure right next to them. */
function tellOurs(desk, ids, asked) {
  const say = (id) => `[${desk.code}:${id}] shows how "${desk.words.byId.get(id).name}" went for people operated on here.`;
  return [!asked && CLOSEST, ...ids.map((id) => whyNone(desk, id) ?? say(id)), ids.some((id) => isLeftOut(desk, id)) && RECORDS_ONLY];
}

/**
 * Sentences for other sites. A small model there soon makes a result out of a question's name: "people
 * operated on here feel much better overall". So these speak of a number, and say that it isn't sent.
 */
function tellOthers(desk, ids, asked) {
  const { code, name, url, words, figures } = desk;
  const link = (address) => `[${name}, A Hundred Like You](${address})`, isOverall = ids.every((id) => words.byId.get(id).kind === "overall");
  if (!asked && isOverall) return [NOT_ASKED, `What people operated on here were asked is on the desk's page: ${link(url)}.`]; // Nothing comes close.
  const say = (id) => `This desk can show how many people operated on here ${words.byId.get(id).can} [${code}:${id}].`;
  return [
    !asked && CLOSEST, ...ids.map((id) => whyNone(desk, id) ?? say(id)), ids.some((id) => isLeftOut(desk, id)) && RECORDS_ONLY,
    ids.some((id) => figures[id])
      ? `It sends no number, because that must not stand without what is usual and what chance can do. All of it is on the desk's page: ${link(`${url}#${ids[0]}`)}.`
      : `What people across England said is on the desk's page: ${link(`${url}#${ids[0]}`)}.`,
    isOverall && "It says nothing about how good the care is.",
  ];
}

const isLeftOut = ({ code, words, figures }, id) => !figures[id] && (words.byId.get(id).leaveOut ?? []).some((start) => code.startsWith(start));

/** Why there is no figure for a question here, or null if there is one. */
function whyNone(desk, id) {
  const { name } = desk.words.byId.get(id);
  if (desk.figures[id]) return null;
  if (isLeftOut(desk, id)) return `The answers to "${name}" from here are not used, because something seems to have gone wrong when they were recorded [${desk.code}:${id}].`;
  return `The records hold too few answers to "${name}" from here to say something fair [${desk.code}:${id}].`;
}
