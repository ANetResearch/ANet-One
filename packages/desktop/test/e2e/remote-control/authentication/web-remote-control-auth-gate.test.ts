import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { TID_TASK_SETTINGS_BUTTON } from "@anet-one/shared/test-ids";
import { pinE2ELocale, seedCredentials, waitForTestIdByDom } from "#e2e/helpers/desktop-app";

async function enterWorkspace() {
  await browser.waitUntil(
    async () => {
      if (await $('[data-testid="onboarding-page"]').isDisplayed()) await browser.keys("Escape");
      return $(`[data-testid="${TID_TASK_SETTINGS_BUTTON}"]`).isExisting();
    },
    { timeout: 60_000, timeoutMsg: "启动后未进入工作区" },
  );
}

async function openRemoteControlDialog(label: string) {
  // 设置按钮先于 workspace 恢复出现；必须等待目标入口可见，不能把启动中间态当作缺少门禁。
  await browser.waitUntil(
    async () => {
      for (const trigger of await $$(`button[aria-label="${label}"]`)) {
        if (await trigger.isDisplayed()) {
          await trigger.click();
          return true;
        }
      }
      return false;
    },
    { timeout: 20_000, timeoutMsg: `未出现远控入口：${label}` },
  );
}

// 远程控制已配置（产品配置的中继与手机网页地址指向本地 fixture），但本分发不提供中继配对凭据：
// 入口只说明无法配对，不提供登录，也不向中继发出 HTTP 或 WebSocket 请求。
describe("桌面远控配对门禁", () => {
  it("AUTH-08: 已配置中继时只说明无法配对，四种主题语言组合无HTTP或WS连接", async function () {
    this.timeout(180_000);
    const baseUrl = process.env.ANET_ONE_E2E_REMOTE_AUTH_GATE_URL;
    const artifactDir = process.env.ANET_ONE_E2E_ARTIFACT_DIR;
    if (!baseUrl || !artifactDir) throw new Error("缺少远控门禁 fixture 或产物目录");
    const endpoint = await browser.electron.execute(() => ({
      relay: process.env.ANET_ONE_REMOTE_RELAY_WS_URL,
      web: process.env.ANET_ONE_REMOTE_WEB_URL,
    }));
    expect(endpoint.relay).toBe(`${baseUrl.replace("http:", "ws:")}/api/v1/remote/ws2`);
    expect(endpoint.web).toBe(`${baseUrl}/remote/v4`);
    await enterWorkspace();
    for (const locale of ["zh-CN", "en-US"] as const) {
      for (const theme of ["anet-light", "anet-dark"] as const) {
        // 运行中只改 setting.json 不会覆盖浏览器已保存的语言；走真实语言操作后再验证刷新。
        await pinE2ELocale(locale);
        await browser.execute((value) => localStorage.setItem("anet-one-theme", value), theme);
        await browser.refresh();
        await enterWorkspace();
        expect(
          await browser.execute(
            (value) => document.documentElement.classList.contains(`theme-${value}`),
            theme,
          ),
        ).toBe(true);
        const label = locale === "zh-CN" ? "移动端远程控制" : "Mobile remote control";
        await openRemoteControlDialog(label);
        await waitForTestIdByDom("web-remote-control-auth-required");
        const card = $('[data-testid="web-remote-control-auth-required"]');
        expect(await card.getText()).toContain(
          locale === "zh-CN" ? "无法配对" : "Pairing is not available",
        );
        expect(await card.$("button").isExisting()).toBe(false);
        expect(await $('[data-testid="web-remote-control-copy-link-row"]').isExisting()).toBe(
          false,
        );
        expect(await $('[data-testid="web-remote-control-scan-card"] img').isExisting()).toBe(
          false,
        );
        expect(
          await browser.execute(() => {
            const bridge = (
              window as Window & {
                anetone?: { getWebRemoteControlStatus(): Promise<{ status: string }> };
              }
            ).anetone;
            if (!bridge) throw new Error("缺少 preload 远控平台接口");
            return bridge.getWebRemoteControlStatus();
          }),
        ).toEqual({
          status: "auth-required",
        });
        await $('[role="dialog"]').saveScreenshot(
          join(artifactDir, `pairing-unavailable-${locale}-${theme}.png`),
        );
        await browser.keys("Escape");
      }
    }
    const evidence: unknown = await (await fetch(`${baseUrl}/__e2e/status`)).json();
    expect(evidence).toEqual({ remoteHttp: 0, wsUpgrades: 0, oauthProviders: [] });
    await writeFile(
      join(artifactDir, "pairing-unavailable-network.json"),
      JSON.stringify(evidence, null, 2),
    );
  });

  it("AUTH-08: 存在缓存账号凭据时也不把它用作中继凭据", async function () {
    this.timeout(90_000);
    const baseUrl = process.env.ANET_ONE_E2E_REMOTE_AUTH_GATE_URL;
    const artifactDir = process.env.ANET_ONE_E2E_ARTIFACT_DIR;
    if (!baseUrl || !artifactDir) throw new Error("缺少远控门禁 fixture 或产物目录");
    await seedCredentials();
    await browser.refresh();
    await enterWorkspace();
    await pinE2ELocale("en-US");
    await openRemoteControlDialog("Mobile remote control");
    await waitForTestIdByDom("web-remote-control-auth-required");
    expect(await $('[data-testid="web-remote-control-auth-required"] button').isExisting()).toBe(
      false,
    );
    const evidence = (await (await fetch(`${baseUrl}/__e2e/status`)).json()) as {
      remoteHttp: number;
      wsUpgrades: number;
      oauthProviders: string[];
    };
    expect(evidence).toEqual({ remoteHttp: 0, wsUpgrades: 0, oauthProviders: [] });
    await browser.saveScreenshot(join(artifactDir, "pairing-unavailable-cached-account.png"));
    await writeFile(
      join(artifactDir, "pairing-unavailable-cached-account.json"),
      JSON.stringify(evidence, null, 2),
    );
  });
});
