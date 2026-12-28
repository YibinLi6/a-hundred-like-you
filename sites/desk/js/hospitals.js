// The other hospitals, for somebody who asks this desk about one of them. Each has a desk of its own.
// hospitals.json is written by js/page/build/hospitals.mjs.

import { hospitalsIn, nameWords, shortName } from "../agents/hospital-names.js";

/**
 * Loads the list. It returns null when that fails, because the desk can do without.
 *
 * :param base: the folder of one desk
 * :return: { named(text) }, which gives the hospitals that a text can mean, as { code, name, url }. Those of
 *     the NHS come first, because somebody who names only a town mostly means the one that is not private
 */
export async function openHospitals(base) {
  try {
    const reply = await fetch(new URL("../hospitals.json", base), { credentials: "omit" });
    if (!reply.ok) throw new Error(`it answered ${reply.status}`);
    return namesOf(await reply.json());
  } catch (error) {
    console.warn(`The list of the other hospitals can't be read: ${error.message}`);
    return null;
  }
}

/** The same from the list itself: { origins: { region: origin }, hospitals: [[code, name, town, region]] }. */
export function namesOf({ origins, hospitals }) {
  const words = new Map(hospitals.map(([code, name, town]) => [code, nameWords({ name, town })]));
  const known = new Map(
    hospitals.map(([code, name, , region]) => [
      code,
      { code, name: shortName(name), url: `${origins[region]}/${code.toLowerCase()}/` },
    ]),
  );
  const ofTheNhs = (code) => Number(words.get(code).has("nhs"));
  return {
    named: (text) =>
      hospitalsIn(text, words)
        .sort((one, other) => ofTheNhs(other) - ofTheNhs(one))
        .map((code) => known.get(code)),
  };
}
