// A desk, a region or an AI can take seconds to answer, and the visitor goes on meanwhile: to another
// hospital, to the other joint, to another place. So whatever changes the visit or the page after a wait
// asks first whether it still fits.

/**
 * Looks at something now. The function that comes back tells whether it is still the same.
 *
 *   const isStill = since(() => visit.hospital?.code);
 *   const figure = await partners.figure(...);
 *   if (!isStill()) return;
 *
 * :param look: returns what has to stay as it is, as plain data
 */
export function since(look) {
  const before = JSON.stringify(look());
  return () => JSON.stringify(look()) === before;
}
