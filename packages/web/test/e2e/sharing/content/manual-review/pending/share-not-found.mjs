// SHARE-NF01：先启动 pnpm dev:web-share:mock，再运行本文件；仅使用开发态 fixture。
// 分享页不发送凭据、不提供登录：找不到的分享直接显示「找不到分享内容」，首页链接指向产品发布页。
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const baseUrl = process.env.SHARE_E2E_BASE_URL || "http://localhost:5173";
const productReleasesUrl = "https://github.com/ANetResearch/ANet-One/releases";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const locale of ["cn/share", "share"]) {
    for (const width of [320, 1280]) {
      for (const theme of ["anet-light", "anet-dark"]) {
        const context = await browser.newContext({ viewport: { width, height: 800 } });
        await context.addInitScript((value) => localStorage.setItem("anet-one-theme", value), theme);
        const page = await context.newPage();
        const chinese = locale === "cn/share";
        const home = page.getByRole("link", {
          name: chinese ? "回到首页" : "Back to home",
          exact: true,
        });
        for (const code of ["mock-not-found", "mock-private"]) {
          await page.goto(`${baseUrl}/${locale}/${code}`);
          await page
            .getByRole("heading", {
              name: chinese ? "找不到分享内容" : "Share not found",
              exact: true,
            })
            .waitFor();
          assert.equal(await page.locator("[data-share-login-provider]").count(), 0);
          await home.waitFor();
          assert.equal(await home.getAttribute("href"), productReleasesUrl);
          assert.equal(await home.getAttribute("target"), null);
          // 找不到的分享重发同一请求结果不变，不提供重试。
          assert.equal(
            await page.getByRole("button", { name: chinese ? "重试" : "Try again" }).count(),
            0,
          );
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
          );
        }
        await page.goto(`${baseUrl}/${locale}/mock-expired`);
        await page
          .getByRole("heading", { name: chinese ? "分享已过期" : "Share expired", exact: true })
          .waitFor();
        assert.equal(await home.count(), 0);
        await context.close();
        console.log(`PASS SHARE-NF01 ${locale} ${width} ${theme}`);
      }
    }
  }
} finally {
  await browser.close();
}
