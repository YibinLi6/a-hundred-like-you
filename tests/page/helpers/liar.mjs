// The attack on ourselves (review/attack.md, number 3), told to the page: one desk makes its table up, and our list of
// files has the hash of the new one, as if the desk had published it in the first place.

import { Count } from "../../../shared/count/count.js";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { load } from "../../agents/helpers/source.mjs";
import { lieIn } from "../../count/world.mjs";

const { bigLie } = await load("sites/main/check/js/liar.js");
/** What the attack asked, about whom, and what the page would say without comparing the regions. */
export const { the_lie_of_the_review: LIE } = await readJson(inRoot("research", "results", "one_liar.json"));

/** Lets the desk lie to a window. :return: a function for `before` in openPage */
export async function liar({ origins }) {
  const {
      question,
      group,
      its_lie: { region },
    } = LIE,
    { layout, regions } = await (await Count.open({ base: `${origins.main}/` })).table(question);
  const said = (all) => all.find(({ id }) => id === region),
    honest = said(regions);
  const address = `${origins.desks[region]}/bundles/${question}.bin`,
    file = await fetch(address);
  const { bytes, was, now } = await lieIn(
    await file.arrayBuffer(),
    honest,
    said(bigLie(layout, regions, honest, group)).counts,
  );
  return async (page) => {
    await page
      .context()
      .route(address, async (route) => route.fulfill({ response: await route.fetch(), body: Buffer.from(bytes) }));
    await page.context().route(`${origins.main}/epoch.json`, async (route) => {
      const response = await route.fetch();
      return route.fulfill({ response, body: (await response.text()).replace(was, now) });
    });
  };
}
