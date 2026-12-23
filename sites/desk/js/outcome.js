// What one hospital's desk can say about a question, for its page and for agents of any site.
// Its action ends with a report, so that on our own sites no model has to repeat it.

import { contentWords } from "../agents/quotes.js";
import { Words } from "../agents/words.js";

const NOT_ASKED = "Nobody was asked about this.";
/** Goes with every word about answers that were recorded wrongly. */
const RECORDS_ONLY = "This is about the records. It says nothing about care.";

async function readJson(url) {
  const reply = await fetch(url, { credentials: "omit" });
  if (!reply.ok) throw new Error("The desk's figures could not be loaded. Please reload the page.");
  return reply.json();
}

/**
 * Loads one desk: { code, name, statement, url, catalogue, words, figures }.
 *
 * :param base: the desk's folder, such as https://.../rrf/
 */
export async function openOutcome(base) {
  const [statement, own, catalogue] = await Promise.all([
    readJson(new URL("desk.json", base)), readJson(new URL("own.json", base)), readJson(new URL("../catalogue/catalogue.json", base)),
  ]);
  return { code: statement.code, name: statement.name, statement: statement.statement, url: base, catalogue, words: new Words(catalogue), figures: own.figures };
}

// What a question about the hospital as a whole is made of: "How did it go for people here?"
const IN_GENERAL = new Set(contentWords(`
  how what which who when where why many much good well better best badly bad fine success successful overall general generally whole
  people patients person others everyone anyone women men things thing turn turned out going goes happen happened feel felt say said report reported
  operation operations operated surgery surgeries replacement replacements replaced joint joints knee knees hip hips hospital hospitals desk desks nhs trust
  result results outcome outcomes experience experiences figure figures data answer answers question questions tell show compare
  six months month year years later afterwards since after before about
`));

/**
 * What a request is about: { ids, asked }. asked is false when nobody was asked about it, and
 * ids are then the closest questions there are.
 *
 * :param outcome: what openOutcome returned
 * :param joint: "knee", "hip" or undefined
 */
export function questionsFor({ words, catalogue, name }, about, joint = words.jointIn(about) ?? undefined) {
  const { asked, unasked } = words.readRequest(about, joint);
  if (asked.length) return { ids: asked.slice(0, 2), asked: true };
  if (unasked.length) return { ids: unasked.flatMap(({ closest }) => closest).slice(0, 1), asked: false };
  const overall = catalogue.questions.filter(({ kind }) => kind === "overall");
  const ids = joint ? overall.filter((question) => question.joint === joint) : ["knee", "hip"].map((one) => overall.find((question) => question.joint === one));
  const here = new Set(contentWords(name));
  return { ids: ids.map(({ id }) => id), asked: contentWords(about).every((word) => IN_GENERAL.has(word) || here.has(word)) };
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
  owner: `This is an independent desk. Neither the NHS nor ${name} runs it, and neither has checked it.`,
  guide: "I am an AI, not a person and not a doctor. I look for the figures that fit your question.",
});

/**
 * The desk's one action. It gives references and never a number, because a hospital's figure must not
 * stand without what is usual and what chance can do. Our own pages fetch all of it, check it and show
 * it. Any other site is told where it stands.
 *
 * :param outcome(): what openOutcome returns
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
      const { code, name: hospital, url, words, figures } = desk;
      const { ids, asked } = questionsFor(desk, about, joint === "not said" ? undefined : joint);
      found(ids);
      if (!ids.length) return { found: false, report: NOT_ASKED };
      const isLeftOut = (id) => !figures[id] && (words.byId.get(id).leaveOut ?? []).some((start) => code.startsWith(start));
      const say = (id) => {
        const { name } = words.byId.get(id);
        if (figures[id]) return `[${code}:${id}] shows how "${name}" went for people operated on here.`;
        if (isLeftOut(id)) return `The answers to "${name}" from here are not used, because something seems to have gone wrong when they were recorded [${code}:${id}].`;
        return `Too few people operated on here answered "${name}" to say something fair [${code}:${id}].`;
      };
      const link = `${url}#${ids[0]}`;
      const where = `${ids.some((id) => figures[id]) ? "The figure is not sent, because it must not stand without what is usual and what chance can do. All of it" : "What people across England said"} is on the desk's page: [${hospital}, A Hundred Like You](${link}).`;
      return {
        found: true,
        report: [
          ...(asked ? [] : [NOT_ASKED, "The closest there is:"]), ...ids.map(say), ...(ids.some(isLeftOut) ? [RECORDS_ONLY] : []),
          ...(share && callerOrigin !== mainPage ? [where] : []),
        ].join(" "),
        ...(share ? { link } : {}),
        next: "Give the report in the language of the question. You do not see how it went, so do not say that it went well or badly.",
      };
    },
  };
}
