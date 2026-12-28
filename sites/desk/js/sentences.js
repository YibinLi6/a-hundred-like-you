// What this desk says about itself, and about what its figures can't tell. Some of it stands in
// agents/desk.hocon, too, word for word, because an AI answers with it.

import { WHOSE_AI } from "../agents/about-us.js";

/** To "Is this hospital any good?" */
export const NO_VERDICT =
  "That can't be told from these answers. A difference can also come from who is operated on here, and from who answered.";
/** Goes with every word about answers that were recorded wrongly. */
export const RECORDS_ONLY = "This is about the records. It says nothing about care.";
/** Goes with every figure of a hospital in a region that agreed on noise. */
export const BLURRED = "This hospital blurs its figures a little, so that nobody can be picked out.";
export const NOT_ASKED = "Nobody was asked about that.";
export const ASK_YOUR_SURGEON = "Your surgeon can tell you the risk for someone with your health.";
export const ONLY_HERE = "This desk only knows how it went for people operated on here.";
/** To what no desk of ours knows, such as where to park, and to what is about another operation. */
export const NOTHING =
  "This desk is not the hospital. It only knows how it went for people who had a first new hip or knee there.";

/** By what a question about the desk is about: see Words.asksAboutThePage. */
export const aboutDesk = ({ name }) => ({
  ai: WHOSE_AI, // the desk's own page knows which AI is on there: see aboutItself in answers.js
  notOurs: "That is for you and your surgeon to decide. This desk only shows how it went for people operated on here.",
  page: `This desk shows how it went for people operated on at ${name}. Ask about one thing, such as kneeling or shopping.`,
  source:
    "People operated on here told the NHS how they were before a first new hip or knee, and again about six months after. NHS England publishes the answers without names, and this desk counts them.",
  owner: `This is an independent desk. Neither the NHS nor ${name} runs it, and neither has checked it. It sells nothing.`,
  guide:
    "I am a computer program, not a person and not a doctor. If an AI is set up here, it helps me read your words. The figures come from the records, never from an AI.",
  privacy:
    "What you type stays on this page, unless you set up an AI: then that AI reads it. Nothing goes to another website without your yes.",
});
