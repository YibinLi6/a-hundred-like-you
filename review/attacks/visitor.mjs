// Who notices that something is wrong, and what a visitor of our page sees then.
//
//   node review/attacks/visitor.mjs
//
// Our page adds up the hidden tables with shared/count/count.js. Here it does that with a small copy of our
// website: one region, the ten hospitals of the other attacks, and an epoch.json that names the files by their
// hash. Then something goes wrong in seven ways. "verify" is what somebody hears who checks the region with the
// kit, and "page" is what the visitor gets who had answered 4, "could do none of it", before the operation.

import { cpSync, writeFileSync } from "node:fs";
import { ofHundred } from "../../kit/lib/answer.js";
import { fromTableFile, sha256, toTableFile } from "../../kit/lib/bytes.js";
import { cellAt, layoutOf } from "../../kit/lib/layout.js";
import { FORMAT } from "../../kit/lib/region.js";
import { Count } from "../../shared/count/count.js";
import { minus, Region, sum, tenHospitals } from "./region.mjs";

const region = new Region(),
  ten = tenHospitals(),
  one = ten.at(-1),
  [question] = region.catalogue.questions,
  WORST_OFF = "4";
const layout = layoutOf(region.catalogue, question),
  bundleFile = `bundles/${question.id}.bin`;

/** What the page tells the visitor. `named` is the folder that epoch.json was made for, `served` the one that comes. */
async function page(named, served = named) {
  const { id, name, noise, epoch, catalogue, bundles, desks } = region.json(named, "region.json"),
    hospitals = JSON.stringify(desks.map(({ code }) => ({ code, region: id })));
  const main = {
    "/epoch.json": JSON.stringify({
      format: FORMAT,
      catalogue,
      desks: await sha256(Buffer.from(hospitals)),
      regions: [
        {
          id,
          name,
          noise,
          epoch,
          origin: "http://region.test",
          desks: desks.length,
          sha256: await sha256(region.read(named, "region.json")),
          bundles: Object.fromEntries(Object.entries(bundles).map(([entry, { bin }]) => [entry, bin])),
        },
      ],
    }),
    "/desks.json": hospitals,
    "/catalogue/catalogue.json": region.read(named, "catalogue.json"),
  };
  const fetch = async (address) => {
    const { hostname, pathname } = new URL(address);
    if (hostname === "main.test") return new Response(main[pathname]);
    return served === null ? new Response("", { status: 404 }) : new Response(region.read(served, pathname.slice(1)));
  };
  const count = await Count.open({ base: "http://main.test/", fetch });
  await count.table(question.id);
  const {
    steps: [likeThem],
    regions: {
      leftOut: [problem],
    },
  } = count.answer(question.id, { now: WORST_OFF });
  if (!problem)
    return `"${ofHundred(likeThem.can / likeThem.people)} of 100 were not held back any more", counted among ${likeThem.people} people like them. Nothing looks odd.`;
  return `The region is left out ("${problem.reason}"). ${problem.wrongDesks?.length ? `It names ${problem.wrongDesks.map(({ name: hospital }) => hospital).join(", ")}.` : "It names no hospital."}`;
}

const copy = (from, to) => {
  cpSync(region.at(from), region.at(to), { recursive: true });
  return to;
};

/** Thirty people more with a good answer, in one hospital's part of the bundle. That takes no key: the random numbers still cancel. */
function thirtyMore(site) {
  const bundle = fromTableFile(region.read(site, bundleFile)),
    group = layout.traits.map(({ bins }, i) => (i === 0 ? bins.indexOf(WORST_OFF) : 0));
  const place = region.json(site, "region.json").desks.findIndex(({ code }) => code === one.code);
  bundle[place * layout.size + cellAt(layout, group, layout.counted[0])] += 30;
  writeFileSync(region.at(site, bundleFile), toTableFile(bundle));
}

const tell = (what, verify, visitor) => console.log(`${what}\n   verify: ${verify}\n   page:   ${visitor}`);

await region.publish(
  "last",
  ten.map((hospital) => ({ ...hospital, lines: hospital.lines.slice(0, 120) })),
);
region.bundle("last");
await region.publish("this", ten);
region.bundle("this");
tell("Nothing is wrong.", region.verdict("site-this"), await page("site-this"));

copy("site-this", "site-lie");
const total = region.addUp("this", question.id),
  others = await region.others("this", one.code, question.id);
const wanted = total.map((people, cell) => {
  if (region.cell(question.id, cell).now !== WORST_OFF) return people;
  const start = cell - (cell % layout.levels.length);
  return cell - start === layout.counted[0] ? sum(total.slice(start, start + layout.levels.length)) : 0; // the same people, all with the best answer
});
await region.sign(
  "this",
  one.code,
  { [question.id]: await region.hide("this", one.code, question.id, minus(wanted, others)) },
  "site-lie",
);
region.bundle("this", "site-lie");
tell("1. One desk signs a false table.", region.verdict("site-lie"), await page("site-lie"));

copy("site-this", "site-rubbish");
await region.sign(
  "this",
  one.code,
  { [question.id]: crypto.getRandomValues(new Uint16Array(layout.size)) },
  "site-rubbish",
);
tell(
  "2. One desk signs random numbers.",
  `"bundle" already refuses: ${region.bundle("this", "site-rubbish").said.split("\n")[1].trim()}`,
  "It never gets this region.",
);

copy("site-this", "site-changed");
thirtyMore("site-changed");
tell(
  "3. The web host changes one hospital's table on the way.",
  region.verdict("site-changed"),
  await page("site-this", "site-changed"),
);

tell(
  "4. The web host goes on with last year's region.",
  region.verdict("site-last"),
  await page("site-this", "site-last"),
);
tell("5. The web host is down.", "It can't read anything.", await page("site-this", null));

copy("site-this", "site-main");
thirtyMore("site-main");
const list = region.json("site-main", "region.json");
list.bundles[question.id].bin = await sha256(region.read("site-main", bundleFile));
writeFileSync(region.at("site-main", "region.json"), JSON.stringify(list));
tell(
  "6. Whoever runs our websites changes the same table, and the hashes in epoch.json with it.",
  region.verdict("site-main"),
  await page("site-main"),
);

tell("7. All our websites together go back to last year.", region.verdict("site-last"), await page("site-last"));
