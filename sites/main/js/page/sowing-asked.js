// Asks Sow Clock when the visitor has typed what they want to sow, and the guide has offered it (../neighbours.js). The
// button is below its words, and a typed yes is as good as the tap. Then the guide says what the list has for the month.
// Whoever has gone on meanwhile isn't called back: it stands in the list of all that was said.

import { el } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { t } from "../../ui/translate.js";

/**
 * :param turn: the finished turn, with `sowing`
 * :param ways: the other buttons that belong to its words
 */
export function askGarden(page, { parts, sowing }, ways) {
  const {
    sowClock,
    places,
    voice: { agents, guide },
  } = page;
  const button = (words) =>
    el(
      "button",
      {
        class: "btn small",
        type: "button",
        onClick: () => {
          page.story.press(words);
          look();
          tell(t`Asking Sow Clock.`, () => sowClock.isAsked);
        },
      },
      words,
    );

  async function look() {
    const place = places.now,
      last = agents.transcript.at(-1);
    guide.working(t`Asking Sow Clock.`);
    const plants = await sowClock.ask(),
      text = agents.toldOfSowing(sowing);
    if (agents.busy || places.now !== place || agents.transcript.at(-1) !== last) return agents.note(text);
    guide.say(text, { whole: true, ways: [!plants && button(t`Ask once more`)] });
  }

  if (sowing.isAgreed) look();
  else guide.show(parts, { whole: true, ways: [button(t`Ask Sow Clock`), ways] });
}
