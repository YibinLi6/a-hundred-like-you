// A bare page over Visit and Agents, for testing. It shows everything they know and has a
// button for everything they can do.

import { spentIn } from "../agents/spent.js";
import { Count } from "../count/count.js";
import { sayAnswer, sayOwn } from "../count/say.js";
import { VisitAgents } from "../js/agents.js";
import { Partners } from "../js/partners.js";
import { Visit } from "../js/visit.js";

const base = new URL("../", import.meta.url).href;
const $ = (id) => document.getElementById(id);
const el = (tag, content = "", more = {}) => {
  const node = Object.assign(document.createElement(tag), more);
  node.append(...[content].flat());
  return node;
};
const button = (label, action, pressed) => {
  const node = el("button", label, { type: "button" });
  node.addEventListener("click", action);
  if (pressed !== undefined) node.ariaPressed = String(pressed);
  return node;
};

const count = await Count.open({ base });
const partners = await Partners.open({ base, count });
const visit = new Visit({ catalogue: count.catalogue, count, partners });
const agents = new VisitAgents({ visit, base });
window.dev = { visit, agents, count, partners };

// --- The visit --------------------------------------------------------------------------

function drawVisit() {
  $("scene").textContent = `${visit.scene}, ${visit.joint || "joint not known"}`;
  $("goals").replaceChildren(
    ...visit.goals.map((goal) => {
      const { name } = visit.questions.get(goal.question) || {};
      const asked = name ? `${goal.question}: ${name}` : "Nobody was asked this. Closest: ";
      const closest = goal.closest.map((id) => button(id, () => visit.add(id, { from: goal.id })));
      return el("li", [
        `${goal.id} “${goal.quote ?? "tapped"}” > ${asked}`,
        ...closest,
        ` (${goal.state}, by ${goal.by}) `,
        button("Keep", () => visit.keep(goal.id), goal.state === "kept"),
        button("Not this", () => visit.drop(goal.id), goal.state === "dropped"),
      ]);
    }),
  );
  $("asks").replaceChildren(
    ...visit.toAsk().map(({ name, ask, answers, why }) => {
      const set = el("fieldset", [
        el("legend", ask),
        ...answers.map(({ value, label }) => button(label, () => visit.tap(name, value))),
        button("Skip this one", () => visit.skip(name)),
        el("small", ` ${why}`),
      ]);
      set.dataset.ask = name;
      return set;
    }),
  );
  $("cards").replaceChildren(
    ...visit.cards.map((card) =>
      el("li", `[${card.ref}] ${card.title}: ${card.says} (${card.limits || "no limits given"})`),
    ),
    ...visit.figures.map((figure) =>
      el("li", `[${figure.ref}] ${sayOwn(visit.questions.get(figure.question), figure).sentence}`),
    ),
  );
  $("sheet").replaceChildren(
    ...(visit.sheet?.questions || []).map(({ ask, askEn, source }) =>
      el("li", `${ask}${ask === askEn ? "" : ` (${askEn})`} [${source}]`),
    ),
  );
  $("hospital").value = visit.hospital?.code || "";
  drawAnswer();
}

function drawAnswer() {
  const question = visit.questions.get(visit.question);
  const shown = question && visit.shown(question.id);
  const kept = visit.goals.filter((goal) => goal.state === "kept" && goal.question);
  $("answer").replaceChildren(
    ...kept.map(({ question: id }) =>
      button(`Count ${id}`, () => {
        visit.go("answer", id);
        visit.answer(id);
      }),
    ),
  );
  if (!shown) return;
  const said = sayAnswer(question, shown.answer);
  $("answer").append(
    el("p", `${said.sentence} ${said.from} ${said.range} ${said.everyone}`),
    button("More people", () => visit.choose(question.id, 0)),
    button("Everyone", () => visit.choose(question.id, "everyone")),
  );
}

for (const desk of partners.hospitals())
  $("hospital").append(el("option", `${desk.name}, ${desk.town}`, { value: desk.code }));
$("hospital").addEventListener("change", ({ target }) => visit.setHospital(target.value || null));
visit.on("change", drawVisit);

// --- The agents ---------------------------------------------------------------------------

function drawCaption(parts) {
  $("caption").replaceChildren(
    ...parts.map((part) => {
      if (part.type === "text") return part.text;
      if (part.type === "number") return el("b", part.value, { title: part.ref });
      if (part.type === "card") return el("b", part.ref);
      if (part.type === "struck") return el("s", part.text, { title: part.why });
      return el("s", "", { title: `unknown: ${part.ref}` });
    }),
  );
}

function drawLog() {
  const { answers, sent, received, tokensIn, tokensOut, measured } = spentIn(agents.log);
  $("mode").textContent =
    agents.mode + (agents.keys.current ? `, ${agents.keys.current.name}, ${agents.keys.current.model}` : "");
  $("cost").textContent =
    `${answers} answers of an AI, ${sent} characters sent, ${received} received, ${tokensIn} + ${tokensOut} tokens${measured ? "" : " (estimated)"}`;
  $("log").replaceChildren(
    ...agents.log.map(({ kind, to, agent, what, size, ms, reply, failed }) => {
      const text =
        typeof what === "string"
          ? what
          : what
              .map(
                ({ role, content, tool_calls: calls }) =>
                  `${role}: ${content ?? ""}${calls ? JSON.stringify(calls.map((call) => call.function)) : ""}`,
              )
              .join("\n\n");
      return el(
        "li",
        el("details", [
          el(
            "summary",
            `${kind} ${agent || ""} to ${to}, ${size} characters${ms ? `, ${ms} ms` : ""}${failed ? `, failed: ${failed}` : ""}`,
          ),
          el("pre", text),
          el("pre", `Reply: ${JSON.stringify(reply, null, 1)}`),
        ]),
      );
    }),
  );
}

agents.askVisitor = ({ kind, site, request, signal }) =>
  new Promise((resolve) => {
    $("consent").hidden = false;
    $("request").textContent =
      kind === "hospital" ? "Choose the hospital below, then press Send it." : `To ${site?.name}: ${request}`;
    const done = (answer) => {
      $("consent").hidden = true;
      resolve(answer);
    };
    $("consent").onclick = ({ target }) => target.value && done(target.value);
    signal?.addEventListener("abort", () => done("decline"), { once: true });
  });

agents.on("step", ({ agent, action, site, state }) => {
  $("step").textContent = `${agent || action} (${site}): ${state}`;
});
for (const event of ["answered", "change", "partner-reply", "said"]) agents.on(event, drawLog);

$("ask").addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = $("say").value;
  $("say").value = "";
  const turn = await agents.send(text, { onCaption: drawCaption });
  if (turn.urgent)
    $("caption").append(
      " ",
      button("Go on", () => agents.goOn({ onCaption: drawCaption })),
    );
  drawLog();
});
$("stop").addEventListener("click", () => agents.stop());
$("again").addEventListener("click", () => location.reload());

$("ai").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await agents.keys.save({
      provider: $("provider").value,
      key: $("key").value,
      model: $("model").value,
      address: $("address").value,
    });
    $("key").value = "";
  } catch (error) {
    $("mode").textContent = error.message;
  }
});
$("forget").addEventListener("click", () => agents.keys.forget());

for (const { id, name } of await agents.keys.providers()) $("provider").append(el("option", name, { value: id }));
const { signIn } = await agents.start();
if (signIn) drawCaption([{ type: "text", text: signIn.message }]);
drawVisit();
drawLog();
document.body.dataset.ready = "yes";
