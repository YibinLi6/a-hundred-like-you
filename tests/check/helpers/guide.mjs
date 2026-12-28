// The agents of the main page as they are, with a stand-in for the AI runtime underneath. So a test
// can play the AI, or a partner desk, and see what the real code makes of it.

/**
 * Takes the place of shared/agents/engine.js. It hands out what the engine is given (see SiteEngine
 * there), and asks "the AI" once for each message. The AI answers globalThis.fromTheAi.
 */
const ENGINE = `
export class SiteEngine {
  history = [];
  constructor(options, page) { this.page = globalThis.givenToTheEngine = page; }
  async loadTop() { this.top = { manifest: {} }; }
  async runTurn(words) {
    const spans = new Map([["guide", { agent: "guide", network: "hundred", origin: location.origin, isTopFrontMan: true }]]);
    const chat = async () => ({ content: globalThis.fromTheAi, toolCalls: [], finishReason: "stop", usage: null, model: "test" });
    const messages = [{ role: "system", content: "You are the guide." }, { role: "user", content: words }];
    const { content } = await this.page.call({ baseUrl: "http://ai.test/v1", trace: { spans }, chat }, { model: "test", parentSpan: "guide", messages, tools: [] }, { isTop: true });
    return { text: content };
  }
}`;

const useStandIn = (page) =>
  page.route("**/agents/engine.js", (route) => route.fulfill({ contentType: "text/javascript", body: ENGINE }));

/**
 * What the guide of the main page is told when the evidence desk gives these answers.
 *
 * :param page: a window with a page of the main site
 * :param desk: the address of the evidence desk
 * :param answers: a list of texts
 * :return: a list of texts
 */
export async function toldAbout(page, desk, answers) {
  await useStandIn(page);
  return page.evaluate(
    async ({ desk, answers }) => {
      const [{ Count }, { Partners }, { Visit }, { VisitAgents }] = await Promise.all(
        ["/count/count.js", "/js/partners.js", "/js/visit.js", "/js/agents.js"].map((path) => import(path)),
      );
      const base = `${location.origin}/`;
      const count = await Count.open({ base });
      const partners = await Partners.open({ base, count });
      const told = [];
      for (const text of answers) {
        const visit = new Visit({ catalogue: count.catalogue, count, partners });
        await new VisitAgents({ visit, base }).start();
        told.push(
          (
            await globalThis.givenToTheEngine.partnerReply({
              url: `${desk}/evidence`,
              origin: desk,
              request: "What helps with kneeling?",
              text,
              error: null,
            })
          ).text,
        );
      }
      return told;
    },
    { desk, answers },
  );
}

/**
 * What a visitor of the main page reads when the AI says these things, right after the page has told
 * it the counted figure. The visitor is the woman of our example, with her answer on the screen.
 *
 * :param page: a window with a page of the main site
 * :param sayings: a list of texts
 * :return: a list of texts
 */
export async function shownFor(page, sayings) {
  await useStandIn(page);
  return page.evaluate(async (sayings) => {
    const [{ Count }, { Visit }, { VisitAgents }] = await Promise.all(
      ["/count/count.js", "/js/visit.js", "/js/agents.js"].map((path) => import(path)),
    );
    const base = `${location.origin}/`;
    const count = await Count.open({ base });
    const shown = [];
    for (const words of sayings) {
      const visit = new Visit({ catalogue: count.catalogue, count });
      visit.say("I want to kneel down again after a new knee.");
      visit.add("knee-kneel");
      for (const [name, value] of [
        ["now:knee-kneel", "0"],
        ["disability", "yes"],
        ["sex", "woman"],
      ])
        visit.tap(name, value);
      await visit.answer("knee-kneel");
      visit.go("answer", "knee-kneel");
      const agents = new VisitAgents({ visit, base });
      Object.defineProperty(agents, "mode", { value: "own" }); // as if she had set up an AI
      await agents.start();
      globalThis.fromTheAi = words;
      const question = "What does that mean?";
      visit.say(question);
      const { parts } = await agents.send(question);
      shown.push(parts.map((part) => part.text ?? String(part.value ?? `[${part.ref}]`)).join(""));
    }
    return shown;
  }, sayings);
}
