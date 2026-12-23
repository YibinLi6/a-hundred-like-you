// "Ask a desk": a real call from this page to another site, through the official bridge. The visitor
// picks whom to ask and about what, and reads both messages word for word.

import { Count } from "../../../count/count.js";
import { sayOwn } from "../../../count/say.js";
import { calm, fill } from "../../../ui/dom.js";
import { codeLines } from "../code.js";
import { call } from "./call.js";
import { Clerks } from "./clerks.js";
import { Form } from "./form.js";
import { gist } from "./gist.js";
import { belowEntry, json } from "./json.js";

const inLines = (message) => codeLines(json(message), belowEntry);
const REFERENCE = /\[([A-Z0-9]+):([a-z0-9-]+)\]/;

/**
 * :param lock: once it is closed, this page can't call anyone any more
 * :param showDesk: called with the name and the address of the desk that is chosen
 */
export async function startAsk(part, { lock, showDesk }) {
  const find = (name) => part.querySelector(`[data-${name}]`);
  const home = new URL("../", location.href).href;
  const clerks = new Clerks(find("clerks"), { still: calm() });
  const count = await Count.open({ base: home });
  const form = new Form(find, { count, desks: await count.desks(), home, changed: prepare });
  let asked = 0; // how many times, so that a late reply to an old question is not shown

  function prepare() {
    asked += 1;
    const { desk, bridge } = form;
    if (desk) showDesk(desk.name, `${desk.url}desk`);
    fill(find("request"), inLines(form.request));
    find("from").textContent = `From ${location.host} to ${bridge.host}`;
    find("same").textContent = bridge.origin === location.origin
      ? "This page is part of the same site, but yours would ask the same way. What you write stays in your browser."
      : "Two different sites, and the browser keeps them apart. Yours would ask the same way.";
    fill(find("reply"));
    say("Nothing yet. Press Ask.");
    clerks.wait(!desk);
  }

  async function ask() {
    prepare();
    if (lock.isClosed) return say("You opened a file, so your browser lets this page call nobody any more.", "Load the page again, then ask.");
    if (!form.isReady()) return say("Please write a question first.");
    showReply();
    const turn = asked, { desk, bridge, request } = form;
    let reply, value;
    say("Asking.");
    clerks.read();
    try {
      value = await call({
        bridge, ...request,
        sent: (message) => turn === asked && fill(find("request"), inLines(message)),
        received: (message) => { reply = message; },
      });
    } catch {
      if (turn !== asked) return;
      clerks.wait(!desk);
      say(reply ? "The desk could not answer." : "No reply.", "The desk may be down, or you may be offline. Try again in a minute, or ask another one.");
    }
    if (turn !== asked) return;
    if (reply) fill(find("reply"), inLines(reply));
    if (!value) return;
    if (desk) await lookUp(value, turn);
    else {
      const { text, counted } = gist(value.reply);
      if (counted) clerks.answer();
      else clerks.wait(true);
      say(text, "The reply is made of finished sentences, so no AI has to work with the numbers.");
    }
  }

  /** A hospital's desk gives a reference. The number for it comes from the desk's signed files. */
  async function lookUp({ report }, turn) {
    const [, code, id] = report.match(REFERENCE);
    const { sentence, number } = sayOwn(count.catalogue.questions.find((question) => question.id === id), await count.own(code, id));
    if (turn !== asked) return;
    if (number) clerks.answer(number);
    say(sentence, "The desk sends a reference, never a number. This page looked the number up, checked the desk's signature, and put it in.");
  }

  /** While somebody writes, the same words stay as they are, so that no screen reader says them again. */
  function say(what, more = "") {
    if (find("answer").textContent !== what) find("answer").textContent = what;
    find("about-answer").textContent = more;
  }

  /** On a phone the reply is further down than the button. */
  function showReply() {
    const theirs = find("reply").parentElement;
    if (theirs.getBoundingClientRect().top > innerHeight / 2) theirs.scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
  }

  find("ask-now").addEventListener("click", ask);
  prepare();
}
