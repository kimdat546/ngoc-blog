import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import nextEnv from "@next/env";
import { fetchPublished } from "../src/lib/published.mjs";

// One consistent snapshot for all three themes and all Next prerender workers.
// A failed fetch stops the build before it can replace any existing pages.
nextEnv.loadEnvConfig(process.cwd());
await mkdir(".local", { recursive: true });
const snapshot = await mkdtemp(".local/published-");
const expected = new Map();
for (const [kind, route] of [["blogPost", "post"], ["category", "category"]]) {
  const data = await fetchPublished(kind);
  expected.set(route, data.total);
  await writeFile(`${snapshot}/${kind}.json`, JSON.stringify(data), { mode: 0o600 });
  console.log(`Contentful: ${data.total} ${kind}`);
}

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const result = spawnSync(process.execPath, [next, "build", "--turbopack", ...process.argv.slice(2)], {
  env: { ...process.env, CONTENTFUL_BUILD_DIR: snapshot },
  stdio: "inherit",
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

// Fail closed if Next silently skipped an entire route or produced 404s.
const manifest = JSON.parse(await readFile(".next/prerender-manifest.json", "utf8"));
const paths = Object.keys(manifest.routes);
for (const theme of ["forest", "ladakh", "christmas"]) {
  for (const [route, count] of expected) {
    const rendered = paths.filter(path => path.startsWith(`/${theme}/${route}/`)).length;
    if (rendered !== count) throw new Error(`Incomplete ${theme}/${route}: ${rendered}/${count}`);
  }
}
