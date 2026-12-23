// A hospital's own page links here with "#hospital=rrf". What stands behind "#" never leaves the browser.
// We also take it out of the address at once, so that the browser's history doesn't keep it.

/** The code of the hospital whose page sent somebody here, or null. It can be any text at all. */
export const hospitalIn = (hash) => /^#?hospital=(.*)$/i.exec(hash)?.[1] ?? null;
