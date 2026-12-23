// Taking the sheet along: printed, or as plain words, through the phone's own menu or copied. What the
// visitor does with it is up to them. The page itself sends it nowhere.

import { el } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";

/** The sheet as plain text, in the order in which it is read. */
export function asText(says) {
  const quoted = ({ quote, name }) => (quote ? t`“${quote}”` : name);
  const goal = (one) => [quoted(one), ...(one.figure ? [`${one.figure.of} ${one.figure.did}`, one.figure.change, one.figure.range, `${one.figure.from} ${one.figure.note}`.trim()] : [!one.asked && t`Nobody has counted this, so I am asking you.`])];
  const ask = ({ topic, ask: words, askEn, advice }) => [`- ${topic ? `${topic}: ` : ""}${words}`, words !== askEn && `  (${askEn})`, advice && `  ${advice}`];
  const { everyone } = says;
  return [
    [says.note, says.title, `${says.about}, ${says.date}`],
    [says.gist],
    ...says.goals.map(goal),
    everyone && [everyone.title, everyone.pain, `${t`What went wrong for some, of 100:`} ${everyone.wrong.map(({ count, what }) => `${count} ${what}`).join(", ")}.`],
    [t`What I want to ask`, ...says.asks.flatMap(ask)],
    [says.forecast, says.source, says.sources, says.made],
  ].filter(Boolean).map((part) => part.filter(Boolean).join("\n")).join("\n\n");
}

/** Phones have a menu of their own for this. On a computer it leads nowhere useful, so there the words are copied. */
const hasMenu = () => Boolean(navigator.share) && matchMedia("(pointer: coarse)").matches;

/**
 * The buttons that take the sheet along, the likeliest first.
 *
 * :param says: () => what saySheet() gave for the sheet as it stands
 * :param tell: (sentence) => says it below the buttons
 */
export function waysToTake({ says, tell }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText(says()));
      tell(t`The words are copied. Paste them where you want them.`);
    } catch {
      tell(t`This browser does not let us copy the words. You can print the page.`);
    }
  };
  const send = async () => {
    try {
      await navigator.share({ text: asText(says()) });
    } catch (error) {
      if (error.name !== "AbortError") await copy(); // AbortError: they closed the menu again
    }
  };
  const button = (words, look, onClick) => el("button", { class: `btn${look}`, type: "button", onClick }, words);
  const print = (look) => button(t`Print`, look, () => window.print());
  return hasMenu() ? [button(t`Send or save it`, "", send), print(" line")] : [print(""), button(t`Copy the words`, " line", copy)];
}
