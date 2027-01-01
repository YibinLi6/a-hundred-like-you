// The list of all hospitals that have a desk, for the desks of one region: see js/hospitals.js.

/**
 * :param desks: data/desks.json
 * :param origins: as in tools/origins.mjs
 */
export const hospitalsFile = (desks, { hospital, desks: origins }) => ({
  origins,
  ...(hospital && { at: hospital }),
  hospitals: desks.map(({ code, name, town, region }) => [code, name, town, region]),
});
