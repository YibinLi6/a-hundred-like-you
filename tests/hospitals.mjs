// The hospitals' websites at addresses of their own, all on this computer: http://desk-rrf.localhost:8130 and 255 more.
// Chrome finds every name below localhost here. One server plays them all, with the script that Cloudflare would run.

import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import handOn from "../tools/hand-on.js";
import { inRoot } from "../tools/files.mjs";
import { answerFrom } from "../tools/serve.mjs";

const DESKS = JSON.parse(await readFile(inRoot("data", "desks.json"), "utf8"));
const REGION_OF = new Map(DESKS.map(({ code, region }) => [code.toLowerCase(), region]));

/** :return: what the region's Worker answers to a Request */
const regionAt = (folder) => ({
  async fetch({ method, url }) {
    const { pathname, search } = new URL(url);
    const { status, headers, body } = await answerFrom(folder, { method, url: pathname + search });
    return new Response(method === "HEAD" ? null : body, { status, headers });
  },
});

/**
 * :param out: the folder that holds a folder for each web address. It may still be empty
 * :return: { hospital, origins, codes, silent, asked, close }. `hospital` belongs into the addresses for the build, `origins` has all
 *   256 of them. The codes in `silent` never answer. `asked` has every address that was asked for, and `byScript` those that
 *   Cloudflare would have started the script for
 */
export async function serveHospitals(out) {
  const silent = new Set(),
    asked = [],
    byScript = [];
  const answer = async ({ method, url, headers: { host } }) => {
    const code = /^desk-([^.]+)\.localhost(:|$)/.exec(host)?.[1];
    if (!REGION_OF.has(code)) return new Response("There is no such hospital.", { status: 404 });
    if (silent.has(code)) return null;
    asked.push(`http://${host}${url}`);
    const own = await answerFrom(path.join(out, `desk-${code}`), { method, url });
    if (own.status !== 404) return new Response(own.body, own);
    byScript.push(`http://${host}${url}`);
    return handOn.fetch(new Request(`http://${host}${url}`, { method }), {
      REGION: regionAt(path.join(out, `desks-${REGION_OF.get(code)}`)),
    });
  };
  const server = createServer(async (request, response) => {
    const reply = await answer(request);
    if (!reply) return; // the browser waits
    response.writeHead(reply.status, Object.fromEntries(reply.headers));
    response.end(Buffer.from(await reply.arrayBuffer()));
  });
  await new Promise((resolve) => server.listen(0, "localhost", resolve));
  const { port } = server.address();
  return {
    hospital: `http://desk-{code}.localhost:${port}`,
    origins: [...REGION_OF.keys()].map((code) => `http://desk-${code}.localhost:${port}`),
    codes: [...REGION_OF.keys()],
    silent,
    asked,
    byScript,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
      }),
  };
}
