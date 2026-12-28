// What one hospital's desk knows, and its one action, for its page and for agents of any site.

/** Reads one of the desk's files. */
export async function readJson(url) {
  const reply = await fetch(url, { credentials: "omit" });
  if (!reply.ok) throw new Error("The desk's figures could not be loaded. Please reload the page.");
  return reply.json();
}

/**
 * Loads one desk: { code, name, statement, url, catalogue, figures }. To read a question it needs more:
 * see learn() in answering.js. That is larger than the rest, so a page adds it when somebody asks something.
 *
 * :param base: the desk's folder, such as https://.../rrf/
 */
export async function openOutcome(base) {
  const [statement, own, catalogue] = await Promise.all([
    readJson(new URL("desk.json", base)),
    readJson(new URL("own.json", base)),
    readJson(new URL("../catalogue/catalogue.json", base)),
  ]);
  return {
    code: statement.code,
    name: statement.name,
    statement: statement.statement,
    url: base,
    catalogue,
    figures: own.figures,
  };
}

/**
 * The desk's one action. What it returns, and why it never holds a number, stands in tell.js.
 *
 * :param outcome(): what openOutcome returns
 * :param found(answer): called with what answerTo in answers.js says to the question, for the desk's own page
 * :param share: true for the bridge, where any site may use it
 * :param sites: the addresses of our other sites, { main, evidence, recovery }, for the bridge
 */
export function outcomeAction({ outcome, found = () => {}, share = false, sites = {} }) {
  return {
    name: "how_did_it_go",
    description:
      "Finds the figure for a question about the people operated on at this hospital: how many could do something or had a problem, or how it went overall.",
    effect: "read",
    ...(share ? { availability: "bridge", callerOrigins: ["*"] } : {}),
    inputSchema: {
      type: "object",
      properties: {
        joint: { type: "string", enum: ["knee", "hip", "not said"], description: "knee, hip, or not said." },
        about: {
          type: "string",
          description: "The question as you got it, word for word.",
          maxLength: share ? 4000 : 300,
        }, // as many as our other sites take
      },
      required: ["about"],
      additionalProperties: false,
    },
    execute: async ({ joint, about }, { callerOrigin } = {}) => {
      const [desk, { learn, tell }] = await Promise.all([outcome(), import("./answering.js")]);
      await learn(desk);
      const whom = !share ? "page" : callerOrigin === sites.main ? "main" : "others";
      const { answer, reply } = await tell({ ...desk, joint: joint === "not said" ? undefined : joint }, about, {
        whom,
        sites,
      });
      found(answer);
      return reply;
    },
  };
}
