import { chmod, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { isIsolatedE2EHomeDir } from "#e2e/helpers/e2e-runtime-paths";
import { type WebRemoteControlStatus } from "@anet-one/shared";
import { TID_LOGIN_TRIGGER } from "@anet-one/shared/test-ids";
import { getE2EAppDataPaths } from "#e2e/helpers/desktop-app";

async function remoteStatus() {
  const serialized = await browser.execute(async () => {
    const bridge = (
      window as Window & { anetone?: { getWebRemoteControlStatus(): Promise<{ status: string }> } }
    ).anetone;
    if (!bridge) throw new Error("缺少 preload 远控接口");
    // WebDriver 把返回对象的 error 字段当成协议错误；序列化后再在测试端还原真实状态。
    return JSON.stringify(await bridge.getWebRemoteControlStatus());
  });
  return JSON.parse(serialized) as WebRemoteControlStatus;
}

describe("桌面远控设备身份保存", () => {
  it("AUTH-08: 新设备身份保存失败终止启动并清理设备，恢复设置后可手动重启", async function () {
    this.timeout(120_000);
    const origin = process.env.ANET_ONE_E2E_REMOTE_AUTH_GATE_URL;
    const artifacts = process.env.ANET_ONE_E2E_ARTIFACT_DIR;
    if (!origin || !artifacts) throw new Error("缺少会话事件 fixture");
    const openDialog = async () => {
      await browser.waitUntil(
        async () => {
          if (await $('[data-testid="onboarding-page"]').isDisplayed())
            await browser.keys("Escape");
          for (const trigger of await $$(
            'button[aria-label="Mobile remote control"], button[aria-label="移动端远程控制"]',
          )) {
            if (await trigger.isDisplayed()) {
              await trigger.click();
              return true;
            }
          }
          return false;
        },
        { timeout: 60_000, timeoutMsg: "未出现远控入口" },
      );
    };
    const devices = async () => {
      const response = await fetch(`${origin}/api/v1/remote/device`, {
        headers: { Authorization: "Bearer mock-token" },
      });
      return (await response.json()).data as Array<{ device_sid: string; online: boolean }>;
    };
    await browser.waitUntil(
      async () => {
        if (await $('[data-testid="onboarding-page"]').isDisplayed()) await browser.keys("Escape");
        return $(`[data-testid="${TID_LOGIN_TRIGGER}"]`).isExisting();
      },
      { timeout: 60_000 },
    );
    await browser.waitUntil(async () => (await remoteStatus()).status === "running", {
      timeout: 40_000,
    });
    await openDialog();
    const stop = $('[data-testid="web-remote-control-connection-card"] button');
    await stop.waitForEnabled({ timeout: 10_000 });
    await stop.click();
    await browser.waitUntil(async () => (await remoteStatus()).status === "idle");
    await browser.waitUntil(async () => (await devices()).every((device) => !device.online));
    for (const device of await devices()) {
      const deleted = await fetch(`${origin}/api/v1/remote/device/delete`, {
        method: "POST",
        headers: { Authorization: "Bearer mock-token", "Content-Type": "application/json" },
        body: JSON.stringify({ device_sid: device.device_sid }),
      });
      expect((await deleted.json()).code).toBe(0);
    }
    const before = await devices();
    const { appDataDir } = getE2EAppDataPaths();
    // 修复原因：子串 `.e2e-home-` 拒绝 Windows CI 默认的 `.e2e-home`，又会放行 `.e2e-home-` 开头的误配目录；
    // 改为按路径段判断，与共享隔离 HOME 守卫一致。
    if (!isIsolatedE2EHomeDir(appDataDir)) throw new Error("设置写入故障必须限制在隔离 HOME");
    const settingsFile = join(appDataDir, "setting.json");
    const settingsMode = (await stat(settingsFile)).mode & 0o777;
    const directoryMode = (await stat(appDataDir)).mode & 0o777;
    try {
      // 保留 endpoint/旧 SID 的真实读取，只禁止设置原子写入，确保新身份保存确实失败。
      await chmod(settingsFile, 0o444);
      await chmod(appDataDir, 0o555);
      await openDialog();
      await browser.waitUntil(async () => (await remoteStatus()).status === "error", {
        timeout: 5000,
        timeoutMsg: "身份保存失败未及时终止远控启动",
      });
      await browser.waitUntil(
        async () =>
          (await $('[data-testid="web-remote-control-connection-card"]').getText()).includes(
            "relay-unavailable",
          ),
        { timeout: 5000 },
      );
      expect(await $('[data-testid="web-remote-control-scan-card"] img').isExisting()).toBe(false);
      expect(await devices()).toEqual(before);
      await browser.pause(2500);
      expect(await devices()).toEqual(before);
      await browser.saveScreenshot(join(artifacts, "remote-device-save-failure.png"));
      await writeFile(
        join(artifacts, "remote-device-save-failure.json"),
        JSON.stringify({ status: await remoteStatus(), before, after: await devices() }, null, 2),
      );
    } finally {
      await chmod(appDataDir, directoryMode);
      await chmod(settingsFile, settingsMode);
      await browser.keys("Escape");
    }
    await openDialog();
    await browser.waitUntil(async () => (await remoteStatus()).status === "running", {
      timeout: 10_000,
      timeoutMsg: "恢复设置后手动开启远控未成功",
    });
    await browser.keys("Escape");
  });
});
