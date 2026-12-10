import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ANET_ONE_BUILTIN_PROVIDER_CONFIG_FILE_ENV,
  ANET_ONE_PERSONAL_PROVIDER_CONFIG_FILE_ENV,
} from "@anet-one/provider-node";
import { createSharedANetOneCredentialStore } from "@anet-one/adapters/auth";
import {
  isBuiltinRemoteRefreshEnabled,
  startProcessProviderRegistryRuntime,
} from "../src/app/process-provider-registry-runtime.js";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { force: true, recursive: true })),
  );
});

// 内置模型目录与随包配置取 revision 较高者生效。只有配置了产品配置服务
// （ANET_ONE_CONFIG_SERVICE_URL）才从远端刷新；未配置时不发请求，随包目录即最终目录。
describe("内置模型目录的远端刷新", () => {
  it("默认关闭", () => {
    expect(isBuiltinRemoteRefreshEnabled({})).toBe(false);
    expect(isBuiltinRemoteRefreshEnabled({ ANET_ONE_CONFIG_SERVICE_URL: undefined })).toBe(false);
  });

  it("只有 http(s) 的配置服务地址才开启", () => {
    expect(
      isBuiltinRemoteRefreshEnabled({ ANET_ONE_CONFIG_SERVICE_URL: "https://control.example.test" }),
    ).toBe(true);
    expect(
      isBuiltinRemoteRefreshEnabled({ ANET_ONE_CONFIG_SERVICE_URL: " http://127.0.0.1:8080/base " }),
    ).toBe(true);
  });

  it("其他取值都不开启", () => {
    for (const value of [
      "",
      "   ",
      "1",
      "true",
      "control.example.test",
      "ftp://control.example.test",
      "wss://relay.example.test",
      "https://user:secret@control.example.test",
    ]) {
      expect(
        isBuiltinRemoteRefreshEnabled({ ANET_ONE_CONFIG_SERVICE_URL: value }),
        `${JSON.stringify(value)} 不应开启远端刷新`,
      ).toBe(false);
    }
  });

  it("厂商控制面地址不会开启刷新", () => {
    expect(
      isBuiltinRemoteRefreshEnabled({
        ANET_ONE_BASE_URL: "https://vendor.example.test",
        ANET_ONE_ENDPOINT_ORIGIN: "https://vendor.example.test",
      }),
    ).toBe(false);
  });

  it("未配置时 Standalone 运行时只用随包目录，不发出任何请求", async () => {
    const root = await mkdtemp(join(tmpdir(), "anet-one-builtin-refresh-gate-"));
    temporaryDirectories.push(root);
    const builtin = await readFile(
      new URL("../../../../../config/provider/anet-one-builtin.json", import.meta.url),
      "utf8",
    );
    const bundled = join(root, "bundled.json");
    const active = join(root, "active.json");
    await writeFile(bundled, builtin);
    await writeFile(active, builtin);
    const request = vi.fn(async () => new Response("{}"));
    const onBuiltinRefreshError = vi.fn();
    const runtime = await startProcessProviderRegistryRuntime(
      {
        [ANET_ONE_BUILTIN_PROVIDER_CONFIG_FILE_ENV]: active,
        [ANET_ONE_PERSONAL_PROVIDER_CONFIG_FILE_ENV]: join(root, "personal.json"),
        ANET_ONE_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE: bundled,
      },
      {
        standalone: {
          credentialStore: createSharedANetOneCredentialStore({
            env: { ANET_ONE_DATA_BASE_DIR: root },
          }),
          request,
          onBuiltinRefreshError,
          legacyCliUserConfigFilePath: join(root, "absent.json"),
        },
      },
    );
    try {
      expect(runtime.snapshot.config.anetOneBuiltinRevision).toMatch(/^anet-one-builtin:/);
      // 给后台检查一个调度周期；未配置时既没有请求，也没有刷新错误。
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(request).not.toHaveBeenCalled();
      expect(onBuiltinRefreshError).not.toHaveBeenCalled();
    } finally {
      runtime.dispose();
    }
  });
});
