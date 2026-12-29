// What the range beside a figure is called in studies, and a button for whoever wants to know what that word means. We
// don't explain it ourselves. The agent on Endpoint Primer does, another team's website that is there for such words.
// The question stands above the button, so the tap is a yes to exactly these words. What comes back opens like all that
// other websites send (found.js). That agent thinks with the AI of whoever asks it: without an AI there is no button.

import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { SPACE, t, together } from "../../ui/translate.js";
import { inWhichLanguage, whileAsking } from "./asking.js";
import { replyRef } from "./brought.js";
import { wordsOf } from "./letters.js";

const NAME = "Endpoint Primer";
/** Its question in neighbours.json, for whoever reads another language. */
const SAYS = t`What does “confidence interval” mean in medical research?`;

/** Draws it into `element`, which stays hidden as long as nobody can be asked. Returns what draws it anew, in the language of now. */
export async function inStudies(page, element) {
  const { agents, askHere } = page.voice;
  const partners = await page.partners(),
    primer = (await partners.neighbours()).find(({ name }) => name === NAME);
  if (!primer) return;
  const { id, request, site } = primer;
  const button = el("button", { class: "btn small", type: "button", dataset: { careful: "" }, onClick: go });
  const link = () => el("a", { href: primer.page, target: "_blank", rel: "noopener noreferrer" }, NAME);
  const answer = () =>
    agents.log.findLast(({ kind, what, reply, failed }) => kind === "partner" && what === request && reply && !failed);
  let isAsked = false,
    isSilent = false; // it was asked, and gave no answer

  async function go() {
    const known = answer();
    if (known) return page.show([replyRef(known)]);
    isAsked = true;
    draw();
    element.focus({ preventScroll: true }); // the button is gone
    tell(whileAsking([primer]), () => isAsked);
    const { stopped } = await askHere([id]);
    isAsked = false;
    isSilent = !stopped && !answer(); // the guide says so to whoever listens
    draw();
  }

  function draw() {
    const known = answer(),
      isAtButton = document.activeElement === button;
    element.hidden = !known && !isAsked && agents.mode === "none";
    button.disabled = agents.busy;
    fill(button, known ? t`See what came back` : isSilent ? t`Ask once more` : t`Ask ${NAME}`);
    fill(
      element,
      el(
        "p",
        {},
        together(
          t`In studies, a range like this is called a “confidence interval”.`,
          !known && t`${link()} explains words like that.`,
          !known && t`It belongs to another team in this challenge. We don't run it and haven't checked it.`,
        ),
      ),
      isSilent &&
        !isAsked &&
        el("p", { class: "silent" }, t`${link()} didn't answer just now. Its page may open all the same.`),
      isAsked && el("p", { class: "asking" }, whileAsking([primer]), t`.`),
      !known &&
        !isAsked &&
        el(
          "p",
          {},
          wordsOf({ request, says: SAYS }),
          SPACE,
          together(t`We send these words and nothing else.`, inWhichLanguage([site])),
        ),
      !isAsked && button,
    );
    if (isAtButton) button.focus({ preventScroll: true });
  }

  agents.on("change", ({ busy }) => {
    if (busy === undefined)
      draw(); // another AI, or none, or they have begun anew
    else button.disabled = busy;
  });
  agents.on("relay", draw);
  draw();
  return draw;
}
