// Taking the sheet along: printed, or as plain words, through the phone's own menu or copied. What the
// visitor does with it is up to them. The page itself sends it nowhere.

import { el } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";

/** The sheet as plain text, in the order in which it is read. `says` is what saySheet() gave. */
export function asText(says) {
  const goal = ({ title, quote, figure, uncounted }) => [`${title} ${quote ?? ""}`.trim(), ...(figure ? [`${figure.of} ${figure.did}`, figure.change, figure.range, `${figure.from} ${figure.note}`.trim()] : [uncounted])];
  const ask = ({ topic, ask: words, askEn, advice }) => [`- ${topic ? `${topic}: ` : ""}${words}`, words !== askEn && `  (${askEn})`, advice && `  ${advice}`];
  const { everyone } = says;
  return [
    [says.note, says.title, `${says.about}, ${says.date}`],
    [says.gist],
    ...says.goals.map(goal),
    everyone && [everyone.title, everyone.pain, `${everyone.some} ${everyone.wrong.map(({ count, what }) => `${count} ${what}`).join(", ")}.`],
    [says.toAsk, ...says.asks.flatMap(ask)],
    [says.forecast, says.source, says.sources, says.made],
  ].filter(Boolean).map((part) => part.filter(Boolean).join("\n")).join("\n\n");
}

/** Phones have a menu of their own for this. On a computer it leads nowhere useful, so there the words are copied. */
const hasMenu = () => Boolean(navigator.share) && matchMedia("(pointer: coarse)").matches;

/**
 * The buttons that take the sheet along, the likeliest first.
 *
 * :param sheets: () => what saySheet() gave for the sheet as it stands, and the same in English if there is one
 * :param tell: (sentence) => says it below the buttons
 */
export function waysToTake({ sheets, tell }) {
  const words = () => sheets().map(asText).join("\n\n\n");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(words());
      tell(t`The words are copied. Paste them where you want them.`);
    } catch {
      tell(t`This browser does not let us copy the words. You can print the page.`);
    }
  };
  const send = async () => {
    try {
      await navigator.share({ text: words() });
    } catch (error) {
      if (error.name !== "AbortError") await copy(); // AbortError: they closed the menu again
    }
  };
  const button = (name, look, onClick) => el("button", { class: `btn${look}`, type: "button", onClick }, name);
  const print = (look) => button(t`Print`, look, () => window.print());
  return hasMenu() ? [button(t`Send or save it`, "", send), print(" line")] : [print(""), button(t`Copy the words`, " line", copy)];
}
