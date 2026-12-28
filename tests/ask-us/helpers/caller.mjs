// Plays a visitor on another agentic site, in a real browser: types into the official chat,
// answers the card that asks first, and reads what comes back.

/** The official chat gives up after 90 seconds. Wait a little longer, so that it can say so itself. */
const PATIENCE = 100_000;

/**
 * Opens a caller's page and waits until its assistant is there.
 *
 * :param device: the window or the phone, as Playwright takes it
 * :param prepare: does something with the page before it is opened
 */
export async function openCaller(
  browser,
  address,
  { device = { viewport: { width: 1200, height: 1000 } }, prepare = () => {} } = {},
) {
  const context = await browser.newContext(device);
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await prepare(page);
  await page.goto(address);
  await page.waitForSelector("#ns-input:not([disabled])", { timeout: 30_000 });
  const close = async () => {
    await page.unrouteAll({ behavior: "ignoreErrors" }); // a chat can give up while a model still answers
    await context.close();
  };
  return { page, problems, close };
}

/**
 * Asks something and waits for the answer.
 *
 * :param consent: which button of the card to press: "allow" or "decline"
 * :param send: sends the text in another way than by typing it, such as with a button of the page
 * :return: { text, links, note, cards, seconds }. `text` is the assistant's answer as the visitor
 *   sees it, `note` our own words that went past every model, `cards` what the visitor was asked.
 */
export async function ask({ page }, text, { consent = "allow", patience = PATIENCE, send } = {}) {
  const known = await page.locator("#ns-msgs > *").count();
  const started = Date.now();
  if (send) await send();
  else {
    await page.fill("#ns-input", text);
    await page.press("#ns-input", "Enter");
  }
  const cards = [];
  for (;;) {
    const state = await page.waitForFunction(
      (from) => {
        const added = [...document.querySelectorAll("#ns-msgs > *")].slice(from);
        if (added.some((element) => element.querySelector(".ns-consent-actions button"))) return "card";
        return added.length > 1 && !document.querySelector("[data-turn-active=true]") ? "done" : null;
      },
      known,
      { timeout: patience, polling: 100 },
    );
    if ((await state.jsonValue()) === "done") break;
    const card = page.locator("#ns-msgs .ns-consent:has(.ns-consent-actions)").last();
    cards.push({
      title: await card.locator(".ns-consent-title").innerText(),
      request: await card
        .locator(".ns-consent-req")
        .innerText()
        .catch(() => ""),
    });
    await card.locator(`button[data-d="${consent}"]`).click();
  }
  const seconds = (Date.now() - started) / 1000;
  const answer = await page.evaluate((from) => {
    const added = [...document.querySelectorAll("#ns-msgs > *")]
      .slice(from)
      .filter((element) => element.matches(".ns-msg.bot:not(.ns-consent)"));
    const note = added.find((element) => element.matches(".ns-private-note"));
    const spoken = added.filter((element) => element !== note);
    return {
      text: spoken
        .map((element) => element.innerText)
        .join("\n")
        .trim(),
      links: spoken.flatMap((element) => [...element.querySelectorAll("a")].map((link) => link.href)),
      note: note?.querySelector(".ns-private-value")?.textContent ?? null,
    };
  }, known);
  return { ...answer, cards, seconds };
}

/**
 * Notes every model call of a page: who asked, what was sent and what came back. The runtime
 * doesn't ask for the number of tokens, and servers on this computer only tell when asked.
 */
export async function noteModelCalls({ page }, router) {
  const calls = [];
  await page.route(`${router}/chat/completions`, async (route) => {
    const body = route.request().postDataJSON();
    const response = await route.fetch({
      timeout: PATIENCE,
      postData: JSON.stringify({ ...body, stream_options: { include_usage: true } }),
    });
    const answer = await response.text();
    calls.push({
      system: body.messages[0].content,
      messages: body.messages.slice(1),
      tools: (body.tools || []).map((tool) => tool.function.name),
      ...readStream(answer),
    });
    await route.fulfill({ response, body: answer });
  });
  return calls;
}

function readStream(stream) {
  let text = "";
  let usage = null;
  const toolCalls = [];
  for (const line of stream.split("\n")) {
    if (!line.startsWith("data: ") || line.includes("[DONE]")) continue;
    const chunk = JSON.parse(line.slice(6));
    usage = chunk.usage ?? usage;
    const delta = chunk.choices?.[0]?.delta ?? {};
    text += delta.content ?? "";
    for (const { index = 0, function: call = {} } of delta.tool_calls ?? []) {
      toolCalls[index] ??= { name: "", arguments: "" };
      toolCalls[index].name += call.name ?? "";
      toolCalls[index].arguments += call.arguments ?? "";
    }
  }
  return { text, toolCalls, usage };
}
