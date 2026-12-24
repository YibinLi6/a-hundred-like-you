// What this desk tells an agent that asks it. It never sends a number, because a hospital's figure must
// not stand without what is usual and what chance can do. Our own pages get a reference, fetch all of
// that, check it and show it. Any other site is told where it stands.

import { callFor, PASS_ON, PRIVACY } from "../agents/for-others.js";
import { WHY } from "./about-some.js";
import { answerTo } from "./answers.js";
import { isLeftOut, whyNone } from "./figures.js";
import { OTHER_DESKS } from "./other-desks.js";
import { aboutDesk, RECORDS_ONLY } from "./sentences.js";

const ALL = "A Hundred Like You";
const GIVE = "Give the report in the language of the question. You do not see how it went, so do not say that it went well or badly.";
const SAY = "Say this in the language of the question, and copy what stands in square brackets as it is:";
const MOST_LINKS = 3;
/** "Others know more:" stands in front of buttons. Another site gets links there, and our main page has ways of its own. */
const LEADS_ON = / [^.:]*:$/;
/** The same with what stands in front of a list of ours. */
const LIST_BELOW = /\bThese are (?=the problems\b)/;
/** What stands for the list of six problems where there is room for two figures. */
const MOST_REPORTED = ["wound", "readmitted"];

/**
 * :param whom: who asks: "page", this desk's own page; "main", our main page; or "others"
 * :param sites: the addresses of our other sites: { main, evidence, recovery }
 * :return: { answer, reply }: what answerTo says, for the page, and what the agent gets
 */
export async function tell(desk, about, { whom, sites }) {
  const answer = await answerTo(desk, about);
  const { figure, rest, ask, shown, place } = answer;
  const call = whom === "others" && await callFor(about, [linkTo(sites.recovery, OTHER_DESKS.recovery.name)]);
  if (call) return { answer, reply: { found: false, report: call, next: PASS_ON } };
  if (ask && whom === "others") return { answer, reply: { found: false, report: `${WHY} Here they can be asked: ${linkTo(`${sites.main}/#${ask.question.id}`, ALL)}.`, link: `${desk.url}#${shown[0]}`, next: GIVE } };
  const figures = shown.length ? (whom === "others" ? forOthers(desk, shown) : forUs(desk, shown)) : [];
  const problems = whom === "main" && place?.endsWith("-worries") ? forUs(desk, MOST_REPORTED.map((name) => place.replace("worries", name))) : [];
  const say = sayFor(whom, whom === "others" && answer.say === aboutDesk(desk).privacy ? PRIVACY : answer.say, figures);
  const sentences = [say, ask && WHY, ...figures, ...problems, rest, whom === "others" && !figures.length && linksOf(desk, answer, sites)];
  const text = sentences.filter(Boolean).join(" ");
  // A report is the last word. Where this is more than one figure, the guide of our own page has it.
  if (whom === "page" && (!figure || say || rest)) return { answer, reply: { found: false, next: `${SAY} ${text}` } };
  return { answer, reply: { found: shown.length > 0, report: text, ...(whom !== "page" && { link: `${desk.url}${shown.length ? `#${shown[0]}` : ""}` }), next: GIVE } };
}

/** What the answer says, as whoever asks can show it. */
function sayFor(whom, say, figures) {
  if (whom === "others") return say?.replace(LIST_BELOW, "This desk shows ");
  return whom === "main" && !figures.length ? say?.replace(LEADS_ON, "") : say;
}

const linkTo = (url, label) => `[${label}](${url})`;
const pageOf = ({ name }) => `${name}, ${ALL}`;
const withReference = ({ code }, id, sentence) => sentence.replace(/\.$/, ` [${code}:${id}].`);
const onRecords = (desk, ids) => (ids.some((id) => isLeftOut(desk, id)) ? [RECORDS_ONLY] : []);

/** Our own pages show the figure right next to these. */
function forUs(desk, ids) {
  const say = (id) => `[${desk.code}:${id}] shows how "${desk.words.byId.get(id).name}" went for people operated on here.`;
  return [...ids.map((id) => (desk.figures[id] ? say(id) : withReference(desk, id, whyNone(desk, id)))), ...onRecords(desk, ids)];
}

/**
 * A small model at another site soon makes a result out of a question's name: "people operated on here
 * feel much better overall". So these speak of a number, and say that it isn't sent.
 */
function forOthers(desk, ids) {
  const { url, words, figures } = desk, isOverall = ids.every((id) => words.byId.get(id).kind === "overall");
  const say = (id) => withReference(desk, id, figures[id] ? `This desk can show how many people operated on here ${words.byId.get(id).can}.` : whyNone(desk, id));
  const page = linkTo(`${url}#${ids[0]}`, pageOf(desk));
  return [
    ...ids.map(say), ...onRecords(desk, ids),
    ids.some((id) => figures[id])
      ? `It sends no number, because that must not stand without what is usual and what chance can do. All of it is on the desk's page: ${page}.`
      : `What people across England said is on the desk's page: ${page}.`,
    ...(isOverall ? ["It says nothing about how good the care is."] : []),
  ];
}

/** Where another site's visitor can go on: "[The recovery desk](https://…)." */
function linksOf(desk, { say, place, ways }, sites) {
  const links = ways.flatMap(({ label, url, place: there, people, desk: who }) => {
    if (who) return linkTo(sites[who], OTHER_DESKS[who].name);
    if (people !== undefined) return linkTo(`${sites.main}/${people}`, ALL);
    if (there ?? url) return linkTo(url ?? `${desk.url}#${there}`, label);
    return []; // a question to be sent again
  });
  const own = place ? [linkTo(`${desk.url}#${place}`, pageOf(desk))] : [];
  const all = [...new Set([...own, ...links])].slice(0, MOST_LINKS);
  return all.length ? `${LEADS_ON.test(say) ? "" : "See "}${all.join(", ")}.` : `What people operated on here were asked is on the desk's page: ${linkTo(desk.url, pageOf(desk))}.`;
}
