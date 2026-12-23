import { access } from "node:fs/promises";
import path from "node:path";
import { toBase64Url } from "../lib/bytes.js";
import { fingerprint, makeKeys } from "../lib/keys.js";
import { PlainError } from "../lib/plain-error.js";
import { FORMAT } from "../lib/region.js";
import { jsonBytes, writeWhole } from "./files.mjs";
import { readOptions } from "./options.mjs";

export const HELP = `Makes a desk's keys.

  node desk.mjs keys --code NORTH --name "North Eye Clinic" --out north

  --code   a short code for the desk, letters and digits, unlike any other in the region
  --name   the name people know it by
  --out    a folder for the two files. It must not be a folder that gets published.

Writes desk.private.json, which never leaves the desk, and desk.public.json, which goes to
whoever makes the region's list.`;

export async function run(args) {
  const { values } = readOptions(args, {
    code: { needed: "a short code for this desk" },
    name: { needed: "the name of this desk" },
    out: { needed: "the folder to write the two files to" },
  });
  const { code, name, out } = values;
  if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(code)) {
    throw new PlainError(`"${code}" can't be a desk's code. Use letters, digits and hyphens: it becomes a folder name and part of a web address.`);
  }
  const privateFile = path.join(out, "desk.private.json");
  const exists = await access(privateFile).then(() => true, () => false);
  if (exists) {
    throw new PlainError(`${privateFile} is already there, and new keys would not fit anything published with it. Move it away first if you really want new ones.`);
  }

  const { agree, sign } = await makeKeys();
  const shared = { format: FORMAT, code, name, agree: agree.public, sign: sign.public };
  const secret = {
    format: FORMAT,
    keep: "Private. Never send, publish or commit this file. Whoever has it can uncover this desk's tables.",
    code,
    name,
    agree,
    sign,
    noise: toBase64Url(crypto.getRandomValues(new Uint8Array(32))),
    published: {},
  };
  await writeWhole(privateFile, jsonBytes(secret), { mode: 0o600 });
  await writeWhole(path.join(out, "desk.public.json"), jsonBytes(shared));

  console.log(`Made the keys of ${name} (${code}).

  ${privateFile}   keep it: it never leaves this desk
  ${path.join(out, "desk.public.json")}    send it to whoever makes the region's list

Fingerprint: ${await fingerprint(shared)}
Put it on your own website, if you like. Then anyone can check that the keys in the region's list
are really yours.`);
}
