// Stands in for CiteGuard, another team's website that tells whether a study has been withdrawn. About the studies
// behind our cards it says what the real one said on 24 December 2026, in the shape of its answers.

import { neighbour } from "./neighbour.mjs";
import { read } from "./source.mjs";

/** How sites/main/neighbours.json has it. */
export const CITEGUARD = JSON.parse(read("sites/main/neighbours.json")).byCode.find(({ name }) => name === "CiteGuard");
export const { studies: RECORDED } = JSON.parse(read("tests/agents/fixtures/citeguard-studies.json"));
/** This stands wherever the real one has words of its own. None of them may ever get onto our page. */
export const THEIRS = "Cheap pills at pills.example";
/** For `about`: a study that it doesn't find. */
export const NOT_THERE = null;

/** Its answer about a study, with all the fields of the real one. `own` are those that are different. */
export function answerAbout(doi, own = {}) {
  const { works, bad } = RECORDED[doi] ?? { works: 30, bad: 0 };
  return {
    ok: true,
    paper: {
      openalexId: "https://openalex.org/W1",
      doi,
      doiUrl: `https://doi.org/${doi}`,
      title: THEIRS,
      year: 2014,
      authors: [THEIRS],
      venue: THEIRS,
      issn: null,
      citedByCount: 12,
      isRetracted: false,
      crossrefChecked: true,
      crossrefError: null,
      crossrefRetractionNotice: false,
      crossrefUpdates: [],
      matchedBy: "doi",
      titleMatchSimilarity: null,
      titleMatchWarning: null,
      openAccess: { isOa: false, url: null },
      referencesTotal: works,
      referencesScanned: works,
      referencesTruncated: false,
      referencesScanComplete: true,
      referencesScanError: null,
      retractedReferences: Array.from({ length: bad }, (_, i) => ({
        openalexId: `https://openalex.org/W${i + 2}`,
        doi: `10.1/${i}`,
        title: THEIRS,
        year: 2014,
        citedByCount: 3,
      })),
      sources: ["https://api.openalex.org", "https://api.crossref.org"],
      checkedAt: new Date().toISOString(),
      verdict: THEIRS,
      severity: "success",
      score: 100,
      reasons: [THEIRS],
      ...own,
    },
  };
}

/**
 * The website, for putOnline() in web.mjs and openIn() in neighbour.mjs.
 *
 * :param about: { "a DOI": what is different in its answer }, or NOT_THERE
 * :param wait: how many milliseconds it takes over each study
 */
export function citeGuard({ about = {}, wait = 0 } = {}) {
  const known = Object.fromEntries(
    [...new Set([...Object.keys(RECORDED), ...Object.keys(about)])]
      .filter((doi) => about[doi] !== NOT_THERE)
      .map((doi) => [doi.toLowerCase(), answerAbout(doi, about[doi])]),
  );
  return neighbour({
    url: CITEGUARD.url,
    change: () => ({
      "bridge/bridge-actions.js": `const KNOWN = ${JSON.stringify(known)};
export const registerActions = ({ register }) => register({
  name: "${CITEGUARD.action}", description: "Looks up a study", effect: "read", availability: "bridge", callerOrigins: ["*"],
  inputSchema: { type: "object", properties: { query: { type: "string", minLength: 3, maxLength: 240 } }, required: ["query"], additionalProperties: false },
  execute: async ({ query }) => {
    await new Promise((resolve) => setTimeout(resolve, ${wait}));
    return KNOWN[query.toLowerCase()] ?? { ok: false, reason: ${JSON.stringify(THEIRS)} };
  },
});
`,
    }),
  });
}
