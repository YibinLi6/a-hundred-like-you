// What search engines ask a website for: robots.txt, and in sitemap.xml the pages they may list. Those are the pages that
// name an address as their own (heads.mjs).

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { exists, filesIn } from "./files.mjs";

const OWN = /<link rel="canonical" href="([^"]+)">/;

export const robotsFile = (origin) => `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`;

export const sitemapFile = (pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((page) => `  <url><loc>${page}</loc></url>\n`).join("")}</urlset>
`;

/** Writes both into a folder that will be served at `origin`, unless the site has its own. */
export async function listPages(folder, origin) {
  const pages = await Promise.all(
    (await filesIn(folder))
      .filter((file) => file.endsWith(".html"))
      .map(async (file) => (await readFile(path.join(folder, file), "utf8")).match(OWN)?.[1]),
  );
  const files = {
    "robots.txt": robotsFile(origin),
    "sitemap.xml": sitemapFile([...new Set(pages.filter(Boolean))].sort()),
  };
  for (const [name, text] of Object.entries(files))
    if (!(await exists(path.join(folder, name)))) await writeFile(path.join(folder, name), text);
}
