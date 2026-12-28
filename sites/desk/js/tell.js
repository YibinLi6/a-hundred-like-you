// What this desk tells an agent that asks it. It never sends a number, because a hospital's figure must
// not stand without what is usual and what chance can do. Our own pages get a reference, fetch all of
// that, check it and show it. Any other site is told where it stands: see tell-others.js.

import { WHY } from "./about-some.js";
import { answerTo } from "./answers.js";
import { isLeftOut, whyNone } from "./figures.js";
import { RECORDS_ONLY } from "./sentences.js";

const GIVE =
  "Give the report in the language of the question. You do not see how it went, so do not say that it went well or badly.";
const SAY = "Say this in the language of the question, and copy what stands in square brackets as it is:";
/** "Others know more:" stands in front of buttons, and our main page has ways of its own. */
const LEADS_ON = / [^.:]*:$/;
/** What stands for the list of six problems where there is room for two figures. */
const MOST_REPORTED = ["wound", "readmitted"];

/**
 * :param whom: who asks: "page", this desk's own page; "main", our main page; or "others"
 * :param sites: the addresses of our other sites: { main, evidence, recovery }
 * :return: { answer, reply }: what answerTo says, for the page, and what the agent gets
 */
export async function tell(desk, about, { whom, sites }) {
  if (whom === "others") return (await import("./tell-others.js")).tellOthers(desk, about, sites); // our own pages never need it
  const answer = await answerTo(desk, about);
  const { figure, rest, ask, shown, place } = answer;
  const figures = shown.length ? forUs(desk, shown) : [];
  const problems =
    whom === "main" && place?.endsWith("-worries")
      ? forUs(
          desk,
          MOST_REPORTED.map((name) => place.replace("worries", name)),
        )
      : [];
  const say = whom === "main" && !figures.length ? answer.say?.replace(LEADS_ON, "") : answer.say;
  const text = [say, ask && WHY, ...figures, ...problems, rest].filter(Boolean).join(" ");
  // A report is the last word. Where this is more than one figure, the guide of our own page has it.
  if (whom === "page" && (!figure || say || rest)) return { answer, reply: { found: false, next: `${SAY} ${text}` } };
  return {
    answer,
    reply: {
      found: shown.length > 0,
      report: text,
      ...(whom !== "page" && { link: `${desk.url}${shown.length ? `#${shown[0]}` : ""}` }),
      next: GIVE,
    },
  };
}

const withReference = ({ code }, id, sentence) => sentence.replace(/\.$/, ` [${code}:${id}].`);
const onRecords = (desk, ids) => (ids.some((id) => isLeftOut(desk, id)) ? [RECORDS_ONLY] : []);

/** Our own pages show the figure right next to these. */
function forUs(desk, ids) {
  const say = (id) =>
    `[${desk.code}:${id}] shows how "${desk.words.byId.get(id).name}" went for people operated on here.`;
  return [
    ...ids.map((id) => (desk.figures[id] ? say(id) : withReference(desk, id, whyNone(desk, id)))),
    ...onRecords(desk, ids),
  ];
}
