// The list of all hospitals that have a desk, for the desks of one region: see js/hospitals.js.

/**
 * :param desks: data/desks.json
 * :param origins: { region: origin }, as in tools/origins.mjs
 */
export const hospitalsFile = (desks, origins) => ({
  origins,
  hospitals: desks.map(({ code, name, town, region }) => [code, name, town, region]),
});
