/**
 * Renders the 3D models to the pictures used around the site.
 *
 *   npx vite --port 5199          (in another terminal)
 *   PUPPETEER=<path to puppeteer-core> node scripts/render-stills.mjs
 *
 * Only needed after editing src/three/. Uses the installed Chrome, so nothing
 * is added to the project's dependencies.
 */
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import sharp from "sharp";

const puppeteer = createRequire(import.meta.url)(process.env.PUPPETEER ?? "puppeteer-core");
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  args: ["--enable-gpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
await page.goto("http://localhost:5199/studio.html");
await page.waitForFunction("window.ready && window.road");
await mkdir("public/img/models", { recursive: true });
const save = (url, file, fn = (s) => s) => fn(sharp(Buffer.from(url.split(",")[1], "base64"))).webp({ quality: 86, alphaQuality: 90 }).toFile(file);

for (const id of ["suv", "tractor", "excavator", "tipper", "bike", "tyre", "hatch", "crossover", "offroader", "dog", "report", "queue"])
  await save(await page.evaluate((i) => window.still(i, 1800, 1520, i === "report" ? -0.42 : -0.65, 0.3), id), `public/img/models/${id}.webp`, (s) => s.resize(900));
for (const id of ["suv", "tractor", "excavator", "tipper", "bike", "hatch"])
  await save(await page.evaluate((i) => window.still(i, 1600, 1200, -0.02, 0.06, "side"), id), `public/img/models/side-${id}.webp`, (s) => s.trim().resize(800));
await save(await page.evaluate(() => window.portrait(960, 1200)), "public/img/models/me.webp");
await save(await page.evaluate(() => window.road(0, 1920, 1080)), "public/img/road-wide.webp");
await save(await page.evaluate(() => window.road(0, 900, 1800)), "public/img/road-tall.webp");
await browser.close();
