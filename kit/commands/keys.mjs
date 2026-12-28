import { access } from "node:fs/promises";
import path from "node:path";
import { fingerprint } from "../lib/keys.js";
import { makeDesk } from "../lib/key-files.js";
import { PlainError } from "../lib/plain-error.js";
import { jsonBytes, writeWhole } from "./files.mjs";
import { readOptions } from "./options.mjs";

export const HELP = `Makes a desk's keys. Make new ones for every edition.

  node desk.mjs keys --code NORTH --name "North Eye Clinic" --out north

  --code   a short code for the desk, unlike any other in the region: letters from A to Z, digits
           and hyphens
  --name   the name people know it by
  --out    a new folder for the two files. It must not be a folder that gets published.

Writes desk.private.json, which never leaves the desk, and desk.public.json, which goes to
whoever makes the region's list.`;

export async function run(args) {
  const { values } = readOptions(args, {
    code: { needed: "a short code for this desk" },
    name: { needed: "the name of this desk" },
    out: { needed: "the folder to write the two files to" },
  });
  const { out } = values;
  const privateFile = path.join(out, "desk.private.json");
  const exists = await access(privateFile).then(
    () => true,
    () => false,
  );
  if (exists) {
    throw new PlainError(
      `${privateFile} is already there. If its edition is still being published, go on using it. For the next edition, make the new keys in another folder.`,
    );
  }

  const { secret, shared } = await makeDesk(values);
  await writeWhole(privateFile, jsonBytes(secret), { mode: 0o600 });
  await writeWhole(path.join(out, "desk.public.json"), jsonBytes(shared));

  console.log(`Made the keys of ${shared.name} (${shared.code}).

  ${privateFile}   keep it: it never leaves this desk
  ${path.join(out, "desk.public.json")}    send it to whoever makes the region's list

Fingerprint: ${await fingerprint(shared)}
Put it on your own website, if you like. Then anyone can check that the keys in the region's list
are really yours.`);
}
