/**
 * Loads setf.com in Playwright, downloads key images and dumps header/footer HTML snippets.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../public/setf/site");

async function download(page, url, dest) {
  try {
    const res = await page.request.get(url);
    if (!res.ok()) {
      console.warn("skip", res.status(), url);
      return false;
    }
    await writeFile(dest, Buffer.from(await res.body()));
    console.log("saved", dest);
    return true;
  } catch (e) {
    console.warn("fail", url, e.message);
    return false;
  }
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto("https://www.setf.com/", { waitUntil: "networkidle", timeout: 90_000 });
await mkdir(OUT, { recursive: true });

const data = await page.evaluate(() => {
  const abs = (u) => {
    try {
      return new URL(u, location.href).href;
    } catch {
      return null;
    }
  };
  const imgs = [...document.querySelectorAll("img")]
    .map((img) => ({
      src: abs(img.currentSrc || img.src),
      alt: img.alt || "",
      w: img.naturalWidth,
      h: img.naturalHeight,
    }))
    .filter((i) => i.src && !i.src.startsWith("data:"));

  const header =
    document.querySelector("header")?.outerHTML?.slice(0, 12000) ||
    document.querySelector('[class*="header"]')?.outerHTML?.slice(0, 12000) ||
    "";
  const footer =
    document.querySelector("footer")?.outerHTML?.slice(0, 16000) ||
    document.querySelector('[class*="footer"]')?.outerHTML?.slice(0, 16000) ||
    "";

  const styles = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .map((l) => abs(l.href))
    .filter(Boolean);

  const cssVars = getComputedStyle(document.documentElement).cssText;

  return { imgs, header, footer, styles, title: document.title };
});

await writeFile(join(OUT, "snapshot.json"), JSON.stringify(data, null, 2));
await writeFile(join(OUT, "header.html"), data.header || "<!-- no header -->");
await writeFile(join(OUT, "footer.html"), data.footer || "<!-- no footer -->");

let i = 0;
for (const img of data.imgs.slice(0, 40)) {
  const ext = img.src.includes(".png") ? "png" : img.src.includes(".svg") ? "svg" : "jpg";
  const name =
    `img-${i}-${img.alt.replace(/\W+/g, "_").slice(0, 30) || "asset"}.${ext}`.toLowerCase();
  await download(page, img.src, join(OUT, name));
  i++;
}

await page.screenshot({ path: join(OUT, "homepage-full.png"), fullPage: true });
await browser.close();
console.log("done", OUT);
