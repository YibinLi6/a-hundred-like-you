// Lets tests import the sites' code straight from the source tree.
//
// In a built site the shared folders sit next to the site's own: /js/visit.js imports
// "../agents/words.js". In the source tree they are in shared/. This hook looks there when
// the site has no such file of its own. Import this module first, then use import().

import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = new URL("../../../", import.meta.url);
const SHARED = ["agents", "catalogue", "count", "crowd", "guard", "ui"];

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && context.parentURL) {
      const wanted = new URL(specifier, context.parentURL);
      const inSite = /\/(?:sites\/[a-z]+|shared)\/([a-z]+)\/(.+)$/.exec(wanted.pathname);
      if (inSite && !existsSync(fileURLToPath(wanted))) {
        const [, folder, rest] = inSite;
        if (SHARED.includes(folder)) return next(new URL(`shared/${folder}/${rest}`, root).href, context);
        if (folder === "runtime") return next(new URL(`vendor/skills/agentify-website/runtime/${rest}`, root).href, context);
        if (folder === "kit") return next(new URL(`kit/${rest}`, root).href, context);
      }
    }
    return next(specifier, context);
  },
});

/** Imports a file of the project by its path from the root. */
export const load = (path) => import(new URL(path, root).href);

/** Reads a file of the project as text. */
export const read = (path) => readFileSync(new URL(path, root), "utf8");

export const catalogue = JSON.parse(read("shared/catalogue/catalogue.json"));
export const rootPath = fileURLToPath(root);
export const fileUrl = (path) => pathToFileURL(path).href;
