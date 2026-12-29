// Taking the sheet along: printed, or as plain words, through the phone's own menu or copied. What the
// visitor does with it is up to them. The page itself sends it nowhere.

import { el } from "../../ui/dom.js";
import { beside, inEnglish, t, together } from "../../ui/translate.js";

const joined = (parts, gap) => beside(...parts.filter(Boolean).flatMap((one, i) => (i > 0 ? [gap, one] : one)));

/** The sheet as plain text, in the order in which it is read. `says` is what saySheet() gave. */
function asText(says) {
  const goal = ({ title, quote, figure, closest, uncounted }) => [
    together(title, quote),
    closest,
    ...(figure
      ? [together(figure.of, figure.did), figure.change, figure.range, together(figure.from, figure.note)]
      : [uncounted]),
  ];
  const ask = ({ topic, ask: words, askEn, advice }) => [
    beside("- ", topic ? t`${topic}: ${words}` : words),
    words !== askEn && `  (${askEn})`,
    advice && beside("  ", advice),
  ];
  const { everyone } = says;
  return joined(
    [
      [says.title, t`${says.about}, ${says.date}`],
      [says.gist],
      ...says.goals.map(goal),
      everyone && [
        everyone.title,
        everyone.pain,
        together(
          everyone.some,
          t`${everyone.wrong.map(({ count, what }) => beside(t`${count}`, " ", what)).reduce((all, one) => t`${all}, ${one}`)}.`,
        ),
        everyone.aside,
      ],
      [says.toAsk, ...says.asks.flatMap(ask)],
      [...says.gone, says.forecast, says.source, says.sources, says.looked, says.made],
    ]
      .filter(Boolean)
      .map((part) => joined(part, "\n")),
    "\n\n",
  );
}

/** Phones have a menu of their own for this. On a computer it leads nowhere useful, so there the words are copied. */
const hasMenu = () => Boolean(navigator.share) && matchMedia("(pointer: coarse)").matches;

/** What stands below the buttons before anybody has pressed one. "Save" can sound as if it were we who keep it. */
export const atFirst = () => hasMenu() && t`We don't get a copy.`;

/**
 * The buttons that take the sheet along, the likeliest first.
 *
 * :param sheets: () => what saySheet() gave for the sheet as it stands, and the same in English if there is one
 * :param tell: (sentence) => says it below the buttons
 * :param write: makes the plain text of one of them
 */
export function waysToTake({ sheets, tell, write = asText }) {
  const words = () =>
    sheets()
      .map(write)
      .map((text, i) => (i > 0 ? inEnglish(text) : String(text)))
      .join("\n\n\n");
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
  return hasMenu()
    ? [button(t`Save or share it`, "", send), print(" line")]
    : [print(""), button(t`Copy the words`, " line", copy)];
}
