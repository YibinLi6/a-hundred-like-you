// Shows the crowd with a control for everything it can do, as it is in shared/crowd right now:
//
//   node tests/crowd/demo.mjs          then open the address it prints
//   node tests/crowd/demo.mjs 8255     on another port
//
// It serves this page and shared/crowd, and nothing else of the project.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { inRoot, isStarted } from "../../tools/files.mjs";

/** Resolves with the server when it is ready. */
export const serveDemo = (port) =>
  new Promise((resolve, reject) => {
    const server = createServer(async ({ url }, reply) => {
      const script = /^\/crowd\/([a-z]+\.js)$/.exec(url)?.[1],
        file = script ? ["shared", "crowd", script] : url === "/" && ["tests", "crowd", "demo.html"];
      const content = file && (await readFile(inRoot(...file)).catch(() => null));
      if (!content)
        return reply.writeHead(404, { "content-type": "text/plain" }).end("Nothing here. The crowd is at /");
      reply
        .writeHead(200, {
          "content-type": `text/${script ? "javascript" : "html"}; charset=utf-8`,
          "cache-control": "no-store",
        })
        .end(content);
    });
    server.once("error", reject).listen(port, "localhost", () => resolve(server));
  });

if (isStarted(import.meta)) {
  const port = Number(process.argv[2]) || 8250;
  try {
    await serveDemo(port);
    console.log(`The crowd is at http://localhost:${port}/. Press Ctrl+C to stop.`);
  } catch (error) {
    console.error(
      error.code === "EADDRINUSE"
        ? `Port ${port} is in use. Choose another one, for example: node tests/crowd/demo.mjs ${port + 5}`
        : `The page can't be shown: ${error.message}`,
    );
    process.exitCode = 1;
  }
}
