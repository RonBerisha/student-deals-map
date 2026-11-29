// Verifies ADR-017 on a build made with VERCEL_ENV=production: no prerendered page (HTML or
// RSC payload) may contain demo businesses. Run after `VERCEL_ENV=production next build`.
// Exit code 1 lists the offending files.

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const OUTPUT_DIR = ".next/server/app";
const PRERENDER_FILES = /\.(html|rsc|meta|body)$/;

// Names and the placeholder domain of the demo data in lib/mock/data.ts.
const DEMO_MARKERS = ["Kafe Fakulteti", "Çajtore Lëkura", "Palestra Forca", "example.com/"];

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (PRERENDER_FILES.test(entry.name)) yield path;
  }
}

const leaks = [];
let checked = 0;
for await (const file of walk(OUTPUT_DIR)) {
  checked += 1;
  const content = await readFile(file, "utf8");
  for (const marker of DEMO_MARKERS) {
    if (content.includes(marker)) leaks.push(`${file}: "${marker}"`);
  }
}

if (checked === 0) {
  console.error(`No prerendered files found in ${OUTPUT_DIR}; build first.`);
  process.exit(1);
}
if (leaks.length > 0) {
  console.error(`Demo data found in production prerender output (ADR-017):\n${leaks.join("\n")}`);
  process.exit(1);
}
console.log(`Production gate OK: ${checked} prerendered files, no demo data.`);
