// A visitor at a website with the guard, in a real browser, and a stand-in for the AI of its assistant. The stand-in
// is a small server on this computer: it calls a tool of the website, and then says what a test wants, true or not.

import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { setTimeout as wait } from "node:timers/promises";
import { inRoot } from "../../tools/files.mjs";
import { quiet } from "../programs.mjs";

const SERVE = inRoot("vendor", "skills", "agentify-website", "scripts", "serve_site.mjs");

/**
 * Starts the stand-in for the AI.
 *
 * :param tool: what it calls before its first answer: { name, arguments }
 * :param answers: what it says, one for each question
 * :param pause: milliseconds between two words of an answer
 * :return: { address, sent, close() }. `sent` fills with what went out, each with its time: { text, at }
 */
export async function openModel({ tool, answers, pause = 0 }) {
  const sent = [],
    left = [...answers];
  let isFirst = Boolean(tool);
  const server = createServer(async (request, response) => {
    response.setHeader("Access-Control-Allow-Origin", "*").setHeader("Access-Control-Allow-Headers", "*");
    if (request.method !== "POST") return response.end(JSON.stringify({ data: [] }));
    for await (const _ of request); // the question itself doesn't matter
    response.setHeader("Content-Type", "text/event-stream");
    const say = (delta, reason = null) =>
      response.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason: reason }] })}\n\n`);
    if (isFirst) {
      isFirst = false;
      say({
        role: "assistant",
        tool_calls: [
          {
            index: 0,
            id: "call-1",
            type: "function",
            function: { name: tool.name, arguments: JSON.stringify(tool.arguments ?? {}) },
          },
        ],
      });
      say({}, "tool_calls");
    } else {
      for (const text of (left.shift() ?? "I have nothing more to say.").match(/\s*\S+\s*/g)) {
        say({ content: text });
        sent.push({ text, at: Date.now() });
        if (pause) await wait(pause);
      }
      say({}, "stop");
    }
    return response.end("data: [DONE]\n\n");
  });
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const close = () =>
    new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    });
  return { address: `http://127.0.0.1:${server.address().port}/v1`, sent, close };
}

/** Serves a folder with the organisers' own script, as their instructions say. Returns { address, close() }. */
export async function serve(folder) {
  const server = spawn(process.execPath, [SERVE, folder, "--port", "0"], {
    env: quiet(),
    stdio: ["ignore", "pipe", "inherit"],
  });
  const address = await new Promise((resolve, reject) => {
    server.once("exit", () => reject(new Error(`${folder} could not be served.`)));
    server.stdout.on("data", (text) => {
      const [found] = /http:\S+/.exec(text) ?? [];
      if (found) resolve(found);
    });
  });
  return {
    address,
    close: () =>
      new Promise((resolve) => {
        server.once("exit", resolve);
        server.kill();
      }),
  };
}

/**
 * Opens a website and gives its assistant an AI, in the settings where a visitor would do it.
 *
 * :param model: from openModel()
 * :return: { page, problems, asked, close() }. `asked` has the path of every file that the page has loaded
 */
export async function openVisitor(browser, address, model) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 1000 } }),
    problems = [],
    asked = [];
  page.on("pageerror", ({ message }) => problems.push(message));
  page.on("request", (request) => {
    if (request.url().startsWith(address)) asked.push(new URL(request.url()).pathname);
  });
  await page.goto(address);
  await page.waitForSelector("#ns-key", { state: "attached" });
  await page.evaluate(() => {
    for (const part of document.querySelectorAll("#agent-app details")) part.open = true;
  });
  await page.fill("#ns-key", "a-key-that-only-a-test-has");
  await page.fill("#ns-router", model.address);
  asked.length = 0;
  await Promise.all([page.waitForEvent("load"), page.click("#ns-apply")]);
  await page.waitForSelector("#ns-input:not([disabled])");
  return { page, problems, asked, close: () => page.close() };
}
