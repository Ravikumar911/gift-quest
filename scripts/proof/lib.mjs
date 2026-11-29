// Shared helpers for proof runs: a 412×915 Android Chrome page.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

export const PHONE = {
  viewport: { width: 412, height: 915 },
  deviceScaleFactor: 2.625,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
};

export async function phone() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
  });
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  page.on("pageerror", (e) => console.error("[pageerror]", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("[console]", m.text()));
  return { browser, context, page };
}

export function shotter(dir) {
  mkdirSync(dir, { recursive: true });
  return async (page, name, opts = {}) => {
    const path = `${dir}/${name}.png`;
    await page.screenshot({ path, fullPage: opts.fullPage ?? false });
    console.log("shot", path);
  };
}

export async function signIn(page, base, passcode) {
  await page.goto(base);
  await page.fill("#passcode", passcode);
  await page.click("button[type=submit]");
  await page.waitForSelector(".home");
}
