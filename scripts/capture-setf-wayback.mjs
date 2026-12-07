import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../public/setf/site");
const START_URL = "https://web.archive.org/web/20260103080420/https://www.setf.com/";

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(START_URL, { waitUntil: "networkidle", timeout: 120_000 });
await page.waitForTimeout(2000);

const downloads = [
  { sel: ".logo__image", file: "setf-logo-header.svg" },
  { sel: ".footer-logo__image", file: "setf-logo-footer.svg" },
  { sel: ".hero img, [class*='hero'] img, picture img", file: "hero-first.jpg", first: true },
];

for (const d of downloads) {
  const el = d.first ? page.locator(d.sel).first() : page.locator(d.sel).first();
  if ((await el.count()) === 0) continue;
  const src = await el.getAttribute("src");
  if (!src) continue;
  const abs = src.startsWith("http")
    ? src
    : `https://web.archive.org${src.startsWith("/") ? "" : "/"}${src}`;
  const res = await page.request.get(abs);
  if (res.ok()) {
    await writeFile(join(OUT, d.file), Buffer.from(await res.body()));
    console.log("saved", d.file, abs);
  }
}

await page.screenshot({ path: join(OUT, "homepage-wayback.png"), fullPage: false });
const nav = await page
  .locator("nav.primary-nav")
  .innerHTML()
  .catch(() => "");
const footer = await page
  .locator("footer.footer")
  .innerHTML()
  .catch(() => "");
await writeFile(join(OUT, "primary-nav.html"), nav);
await writeFile(join(OUT, "footer-inner.html"), footer);
await browser.close();
