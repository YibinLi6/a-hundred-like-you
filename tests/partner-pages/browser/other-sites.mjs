// What the desks tell the agents of other sites, and our own main page.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ask,
  askDesk,
  FROM_RECORDS,
  inView,
  isBuilt,
  MORE,
  PAGES,
  setUpAnAi,
  sites,
  visit,
  when,
  WIDE,
} from "../helpers/browser.mjs";
import { readSources } from "../helpers/sites.mjs";

test("another site gets a card word for word, with its source and a link that leads to it", when, async () => {
  const { evidence, recovery } = await readSources();
  await visit("another site", WIDE, async (page) => {
    for (const [site, name, cards, ref] of [
      ["recovery", "first_weeks", recovery, "H21"],
      ["evidence", "find_evidence", evidence, "E01"],
    ]) {
      const desk = `${sites.addresses[site]}/`,
        { says, appliesTo, source, also } = cards.find((card) => card.ref === ref);
      const { replies, ...others } = await page.evaluate(askDesk, [desk, name, { joint: "knee", about: "kneeling" }]);
      assert.deepEqual(Object.keys(others), ["next"], "a small model copies whatever else there is");
      const reply = replies.find((one) => one.startsWith(`${says} `));
      assert.ok(reply, `${ref} is not among the replies:\n${replies.join("\n")}`);
      const rest =
        site === "evidence"
          ? ` Who it is about: ${appliesTo} Source: ${source}`
          : ` Source: ${source}, and ${also.length} others`;
      assert.equal(reply.slice(says.length), `${rest}, on [A Hundred Like You](${desk}#${ref}).`);
      const nothing = await page.evaluate(askDesk, [desk, name, { joint: "knee", about: "zebra" }]);
      assert.ok(
        nothing.replies.length === 1 &&
          nothing.replies[0].startsWith("There is no card on this. This desk has cards on ") &&
          nothing.replies[0].endsWith(`[A Hundred Like You](${desk}).`),
        nothing.replies[0],
      );
    }
    await page.goto(`${sites.addresses.recovery}/#H21`);
    assert.ok(await inView(page, "#H21 h3"));
  });
});

test(
  "a desk's page tells another website the address of its agent, and what comes back, word for word",
  when,
  async () => {
    for (const [name, action] of [
      ["the evidence desk", "find_evidence"],
      ["the recovery desk", "first_weeks"],
    ]) {
      const [address, asks, answer] = await visit(name, WIDE, async (page) => {
        await page.click(".to-others");
        assert.ok(await inView(page, "#others-title"));
        return page
          .locator("#others .address, #others dd")
          .evaluateAll((all) => all.map(({ textContent }) => textContent.replaceAll("\u00a0", " ")));
      });
      const [, desk, agent] = address.match(/^(.+\/)(\w+)$/);
      const { networks } = await (await fetch(`${desk}agent-manifest.json`)).json();
      assert.ok(
        networks.some((network) => network.name === agent),
        address,
      );
      const {
        replies: [reply],
      } = await visit("another site", WIDE, (page) => page.evaluate(askDesk, [desk, action, { about: asks }]));
      assert.equal(reply.replace(/\[(.+?)\]\(.+?\)/g, "$1"), answer);
    }
  },
);

// The card on washing tells first how to dress.
test("another site hears what is nearest to its question first", when, () =>
  visit("another site", WIDE, async (page) => {
    const {
      replies: [reply],
    } = await page.evaluate(askDesk, [
      `${sites.addresses.recovery}/`,
      "first_weeks",
      { about: "Can I take a bath at home in the first weeks?" },
    ]);
    assert.match(
      reply,
      /^Don't sit in a bath until .+ Source: .+, and 3 others, on \[A Hundred Like You\]\(.+#H12\)\.$/,
    );
  }),
);

test("our own main page gets the references, because it shows the cards itself", FROM_RECORDS, async () => {
  await visit("our main page", WIDE, async (page) => {
    for (const [site, name, ref] of [
      ["recovery", "first_weeks", "H21"],
      ["evidence", "find_evidence", "E01"],
    ]) {
      const { report, cards } = await page.evaluate(askDesk, [
        `${sites.addresses[site]}/`,
        name,
        { joint: "knee", about: "kneeling" },
      ]);
      assert.ok(
        report.includes(`[${ref}]`) && cards.some(({ reference, reply }) => reference === `[${ref}]` && !reply),
        report,
      );
    }
  });
});

// A search engine for agentic websites does that in its visitors' browsers, before it sends anybody to us.
test("another site can read what a bridge shares and with whom, without running it", when, async () => {
  for (const name of ["the evidence desk", "the recovery desk", "a large hospital's desk", "our main page"].filter(
    isBuilt,
  )) {
    const [site, place] = PAGES[name] ?? MORE[name],
      address = `${sites.addresses[site]}${place}`;
    const [page, code] = await visit("another site", WIDE, (page) =>
      page.evaluate(async (address) => {
        const manifest = await fetch(`${address}bridge/agent-manifest.json`),
          { actions } = await manifest.json();
        return Promise.all(
          [`${address}bridge/action-bridge.html`, new URL(actions.module, manifest.url)].map(async (file) =>
            (await fetch(file)).text(),
          ),
        );
      }, address),
    );
    assert.match(page, /<script type="module" src="[^"]+\/runtime\/action-bridge\.js">/, name);
    const says = [...code.matchAll(/\bname: "(\w+)"[^}]*?\beffect: "(\w+)"[^}]*?\bcallerOrigins: \["\*"\]/g)].map(
      ([, action, effect]) => ({ name: action, effect, callerOrigins: ["*"] }),
    );
    const does = await visit(name, WIDE, (page) =>
      page.evaluate(async () => {
        const { registerActions } = await import(new URL("/bridge/bridge-actions.js", location.href).href),
          registered = [];
        registerActions({
          register: ({ name, effect, callerOrigins }) => registered.push({ name, effect, callerOrigins }),
        });
        return registered;
      }),
    );
    assert.ok(does.length > 0, name);
    assert.deepEqual(does, says, name);
  }
});

test(
  "another site hears that there is no card on something whenever our own main page does",
  FROM_RECORDS,
  async () => {
    const requests = [
      ["recovery", "first_weeks"],
      ["evidence", "find_evidence"],
    ].flatMap(([site, name]) =>
      ["kneeling", "dancing", "zebra"].map((about) => [`${sites.addresses[site]}/`, name, { joint: "knee", about }]),
    );
    const askAll = (from) =>
      visit(from, WIDE, async (page) => {
        const answers = [];
        for (const request of requests) answers.push(await page.evaluate(askDesk, request));
        return answers;
      });
    const ours = await askAll("our main page"),
      theirs = await askAll("another site"),
      isNone = (words) => words.startsWith("There is no card on this.");
    requests.forEach((request, i) => {
      const { replies = [theirs[i].report] } = theirs[i];
      assert.ok(
        replies.length > 0 && replies.every((reply) => isNone(reply) === isNone(ours[i].report)),
        `${JSON.stringify(request)}\n${ours[i].report}\n${replies.join("\n")}`,
      );
    });
  },
);

const askHospital = (page, [region, place], about) =>
  page.evaluate(askDesk, [`${sites.addresses[region]}${place}`, "how_did_it_go", { joint: "knee", about }]);

test("a hospital's desk sends no figure, and tells other sites why and where it stands", FROM_RECORDS, async () => {
  const large = PAGES["a large hospital's desk"],
    address = `${sites.addresses[large[0]]}${large[1]}`;
  await visit("another site", WIDE, async (page) => {
    const { report } = await askHospital(page, large, "kneeling");
    assert.match(
      report,
      /^People who had a first new knee at Epsom and St Helier University Hospitals NHS Trust were asked how they were, about six months later\. .*The hospital does not run the page, and it says nothing about how good the care is\. How many of them could kneel down and get up again with little or no difficulty, and what is usual elsewhere: \[A Hundred Like You\]\(/,
    );
    assert.doesNotMatch(report, /\bhere\b|this desk|\[RVR:/i, "whoever reads this has never seen the desk");
    assert.ok(report.endsWith(`(${address}#knee-kneel).`), report);
    assert.doesNotMatch(report, /\d+ (of|out of) 100/);
    const overall = await askHospital(page, large, "How did it go for people here?");
    assert.match(
      overall.report,
      /it says nothing about how good the care is\. How many of them said their knee problems were much better than before, .*#knee-better\)\.$/,
    );
    const { report: singing } = await askHospital(page, large, "singing in a choir");
    assert.match(singing, /^A Hundred Like You is not the hospital\. .* Others know more: \[The recovery desk\]\(/);
    assert.ok(singing.endsWith(`[A Hundred Like You](${sites.addresses.main}/#hospital=rvr).`), singing);
    const leftOut = await askHospital(page, ["desks-yorkshire", "/rcb/"], "the knee giving way");
    assert.match(
      leftOut.report,
      /are not used, because something seems to have gone wrong when they were recorded\. That says nothing about care\. .* It shows what people across England said: /,
    );
    const tooFew = await askHospital(page, PAGES["a desk with fewer than 30 people"], "kneeling");
    assert.match(
      tooFew.report,
      / Too few of them answered this to say something fair\. .* It shows what people across England said: /,
    );
  });
  await visit("our main page", WIDE, async (page) => {
    const { report } = await askHospital(page, large, "kneeling");
    assert.equal(
      report,
      '[RVR:knee-kneel] shows how "Kneel down and get up again" went for people operated on here.',
      "our own page shows the figure, with all that belongs to it",
    );
  });
});

// "Feel much better overall: 81 of 100" would be such an answer. Our page promises to give none.
test("asked whether the hospital is any good, no desk answers with a figure", FROM_RECORDS, async () => {
  const large = PAGES["a large hospital's desk"];
  const CANNOT_SAY = {
    "our main page":
      "That can't be told from these answers. A difference can also come from who is operated on here, and from who answered.",
    "another site":
      "How good a hospital is can't be told from what people said about their new hip or knee. A difference can also come from who is operated on at Epsom and St Helier University Hospitals NHS Trust, and from who answered.",
  };
  for (const [asking, cannotSay] of Object.entries(CANNOT_SAY))
    await visit(asking, WIDE, async (page) => {
      for (const about of ["Is this hospital any good?", "Are its surgeons better than others?"]) {
        const { report } = await askHospital(page, large, about);
        assert.ok(report.startsWith(cannotSay) && !report.includes("[RVR:"), report);
      }
      assert.match(
        (await askHospital(page, large, "How good were the results for people at this hospital?")).report,
        /\[RVR:knee-better\]|#knee-better\)\.$/,
      );
    });
  const hear = (page, words) => page.locator(".caption", { hasText: words }).waitFor();
  await visit("a large hospital's desk", WIDE, async (page) => {
    await ask(page, "Is this hospital any good?");
    await hear(page, /That can.t be told from these answers\./);
    await setUpAnAi(page, "It is the best one in London.");
    await ask(page, "Are the surgeons here any good?");
    await hear(page, /That can.t be told from these answers\./);
    assert.equal(await page.getByText("the best one").count(), 0, "no AI gets to judge");
    assert.equal(await page.evaluate(() => location.hash), "", "it leads to no figure");
  });
});

test(
  "our main page can read what is usual at a hospital, and has the words of that hospital's page for it",
  FROM_RECORDS,
  () =>
    visit("our main page", WIDE, async (page) => {
      const [region, place] = PAGES["a large hospital's desk"],
        address = `${sites.addresses[region]}${place}`;
      const { range, label, sentence } = await page.evaluate(async (address) => {
        const { sayChance } = await import(new URL("/count/say-chance.js", location.href).href);
        const [{ questions }, own, usual] = await Promise.all(
          ["/catalogue/catalogue.json", `${address}own.json`, `${address}usual.json`].map(async (file) =>
            (await fetch(file)).json(),
          ),
        );
        return sayChance(
          questions.find(({ id }) => id === "knee-kneel"),
          own.figures["knee-kneel"].of100,
          usual.figures["knee-kneel"],
          256,
        );
      }, address);
      await page.goto(address);
      const words = (await page.locator("#knee-kneel").textContent()).replace(/\s+/g, " ");
      assert.ok(
        words.includes(`${range} ${label}`) && words.includes(sentence),
        `${words}\n${range} ${label}. ${sentence}`,
      );
    }),
);
