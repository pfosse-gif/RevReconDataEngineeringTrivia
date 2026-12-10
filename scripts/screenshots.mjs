import { chromium } from "playwright";
import fs from "node:fs";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
fs.mkdirSync("docs", { recursive: true });

const browser = await chromium.launch();
const hostContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const hostPage = await hostContext.newPage();
hostPage.on("pageerror", (error) => console.log("host error", error.message));

await hostPage.goto(base);
await hostPage.getByRole("button", { name: "Host the show" }).click();
await hostPage.waitForSelector(".code-words");
const room = new URL(hostPage.url()).pathname.split("/").pop();
console.log("room", room);

const crew = [
  ["Nia", "I can reverse a trailer into a tight spot"],
  ["Omar", "I once won a pie contest with pecan"],
  ["Priya", "I learn a city by its bakeries"],
];
const phones = [];
for (const [name, fact] of crew) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => console.log(name, error.message));
  await page.goto(`${base}/join/${room}`);
  await page.locator("#join-name").fill(name);
  await page.locator("#join-fact").fill(fact);
  await page.locator("[data-action=join]").click();
  await page.waitForSelector(".roster");
  phones.push(page);
}

await hostPage.waitForFunction(() => document.querySelectorAll(".roster .person-name").length >= 3);
await hostPage.evaluate(() => document.fonts.ready);
await phones[0].evaluate(() => document.fonts.ready);
await hostPage.screenshot({ path: "docs/host-lobby.png" });
await phones[0].screenshot({ path: "docs/player-lobby.png" });

await hostPage.locator("#tuner").evaluate((el) => {
  el.open = true;
});
for (const [id, count] of [
  ["sides", 1],
  ["warehouse", 4],
  ["facts", 3],
  ["claims", 1],
  ["lightning", 1],
]) {
  await hostPage.locator(`[data-round-id="${id}"] [data-field="count"]`).fill(String(count));
}
await hostPage.locator("[data-action=start]").click();
await hostPage.waitForSelector("[data-action=advance]");
let shotQuestion = false;
for (let step = 0; step < 8 && !shotQuestion; step += 1) {
  const phase = await hostPage.evaluate(() => document.body.dataset.phase);
  if (phase === "intro" || phase === "reveal") {
    await hostPage.locator("[data-action=advance]").click();
    await hostPage.waitForTimeout(200);
    continue;
  }
  if (phase === "question") {
    const trivia = await hostPage.locator(".letter").count();
    if (trivia) {
      await phones[0].waitForSelector(".choice, .author-wait");
      await hostPage.screenshot({ path: "docs/host-question.png" });
      await phones[0].screenshot({ path: "docs/player-question.png" });
      await hostPage.setViewportSize({ width: 1280, height: 720 });
      const overflow = await hostPage.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      console.log("720 overflow", overflow);
      await hostPage.setViewportSize({ width: 1440, height: 900 });
      shotQuestion = true;
      break;
    }
    for (const page of phones) {
      const button = page.locator("[data-action=pick]:not([disabled])");
      if (await button.count()) await button.first().click();
    }
    await hostPage.waitForFunction(() => document.body.dataset.phase === "reveal", null, { timeout: 8000 });
  }
}
if (!shotQuestion) throw new Error("never reached a trivia question");

for (let step = 0; step < 24; step += 1) {
  const phase = await hostPage.evaluate(() => document.body.dataset.phase);
  if (phase === "finale") break;
  if (phase === "question") {
    for (const page of phones) {
      const button = page.locator("[data-action=pick]:not([disabled])");
      if (await button.count()) await button.first().click();
    }
    await hostPage.waitForFunction(() => document.body.dataset.phase === "reveal", null, { timeout: 8000 });
    if (step === 0) {
      await hostPage.screenshot({ path: "docs/host-reveal.png" });
      await phones[0].screenshot({ path: "docs/player-reveal.png" });
    }
  }
  const advance = hostPage.locator("[data-action=advance]");
  if (await advance.count()) await advance.click();
  await hostPage.waitForTimeout(250);
}

const finalPhase = await hostPage.evaluate(() => document.body.dataset.phase);
console.log("final", finalPhase);
if (finalPhase !== "finale") {
  const toast = await hostPage.locator("#toast").textContent().catch(() => "");
  console.log("toast", toast);
}
await hostPage.screenshot({ path: "docs/host-finale.png" });
await phones[0].screenshot({ path: "docs/player-finale.png" });
await browser.close();
