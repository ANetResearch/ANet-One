import { createServer, request as forwardRequest } from "node:http";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  TID_SETTINGS_SECTION_NAV,
  TID_TASK_SETTINGS_BUTTON,
  testId,
} from "@anet-one/shared/test-ids";
import {
  clearAppData,
  clickTestIdByDom,
  getE2EAppDataPaths,
  seedSettings,
} from "#e2e/helpers/desktop-app";
import { restartIntoWorkspace } from "#e2e/helpers/model-provider-restart";
import { prepareV4ConversationE2E } from "#e2e/helpers/v4-conversation";

describe("Builtin 下载失败时的供应商设置刷新", () => {
  after(async () => {
    await browser.electron.restoreAllMocks();
    await clearAppData();
  });

  it("BR117-F01：HTTP 下载失败后继续使用有效本地配置，设置刷新不回滚", async function () {
    this.timeout(180_000);
    const upstream = process.env.ANET_ONE_E2E_CODING_PLAN_MOCK_URL;
    if (!upstream) throw new Error("Missing isolated account control plane");
    const paths = getE2EAppDataPaths();
    let controlRequests = 0;
    let downloadRequests = 0;
    const server = createServer((request, response) => {
      const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
      if (path === "/api/v1/client/configs") {
        controlRequests++;
        response.writeHead(200, { "content-type": "application/json" });
        response.end(
          JSON.stringify({
            code: 0,
            data: {
              configs: { builtin_provider_config_json: `http://127.0.0.1:${port}/builtin.json` },
            },
          }),
        );
        return;
      }
      if (path === "/builtin.json") {
        downloadRequests++;
        response.writeHead(500).end();
        return;
      }
      // 仅替换远端配置响应；其余控制面请求仍走既有隔离 mock。
      const forwarded = forwardRequest(
        new URL(request.url ?? "/", upstream),
        {
          method: request.method,
          headers: { ...request.headers, host: new URL(upstream).host },
        },
        (result) => {
          response.writeHead(result.statusCode ?? 502, result.headers);
          result.pipe(response);
        },
      );
      forwarded.on("error", () => response.writeHead(502).end());
      request.pipe(forwarded);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing control port");
    const port = address.port;
    try {
      await prepareV4ConversationE2E({ skipProvider: true });
      await restartIntoWorkspace({
        afterElectronProcessExit: async () => {
          await seedSettings({ anetOneEndpointOrigin: `http://127.0.0.1:${port}` });
        },
      });
      await browser.waitUntil(() => controlRequests > 0, {
        timeout: 30_000,
        timeoutMsg: "正式下载器没有请求隔离控制面",
      });
      await clickTestIdByDom(TID_TASK_SETTINGS_BUTTON);
      await clickTestIdByDom(testId(TID_SETTINGS_SECTION_NAV, "modelProvider"));
      const logsBeforeRefresh = (await readRuntimeLogs(paths.appDataDir)).length;
      const refresh = $('button[aria-label="刷新"],button[aria-label="Refresh"]');
      await refresh.waitForClickable({ timeout: 15_000 });
      await refresh.click();
      // 等待真实刷新 RPC 成功；只看界面加载态会遗漏远端失败导致的整体回滚。
      await browser.waitUntil(
        async () => {
          const logs = (await readRuntimeLogs(paths.appDataDir)).slice(logsBeforeRefresh);
          return (
            logs.includes("Builtin 远端更新失败，继续使用本地配置") &&
            logs.includes("provider-settings.refresh OK")
          );
        },
        { timeout: 20_000, timeoutMsg: "远端更新失败仍导致业务刷新 RPC 失败" },
      );
      // HTTP 地址应真正发起下载；服务返回 500 后仍保留本地配置。
      expect(downloadRequests).toBeGreaterThan(0);
      const artifacts = join(
        process.env.ANET_ONE_E2E_ARTIFACT_DIR || join(process.cwd(), ".e2e-artifacts"),
        "builtin-refresh-failure",
      );
      await mkdir(artifacts, { recursive: true });
      await browser.saveScreenshot(join(artifacts, "settings-after-refresh-failure.png"));
      await writeFile(
        join(artifacts, "assertions.json"),
        JSON.stringify({ controlRequests, downloadRequests }, null, 2),
      );
    } finally {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});

async function readRuntimeLogs(configDir: string): Promise<string> {
  const dir = process.env.ANET_ONE_E2E_RUNTIME_LOG_DIR?.trim() || join(configDir, "logs");
  const files = await readdir(dir).catch(() => []);
  return (
    await Promise.all(
      files
        .filter((name) => name.endsWith(".log"))
        .map((name) => readFile(join(dir, name), "utf8")),
    )
  ).join("\n");
}
