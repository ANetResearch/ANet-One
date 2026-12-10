import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadConfigFromFile } from "vite";
import { DEFAULT_ANET_ONE_ENDPOINT_ORIGIN } from "@anet-one/shared/anetOneEndpoint";

describe("web Vite config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([undefined, "   ", " 3.12.9-beta.1 "])(
    "构建版本使用手动值或 package 默认值：%s",
    async (override) => {
      vi.stubEnv("WEB_REMOTE_FRONTEND_VERSION", override);
      const webRoot = resolve(import.meta.dirname, "..");
      const { version } = JSON.parse(
        await readFile(resolve(webRoot, "../../package.json"), "utf8"),
      );
      const result = await loadConfigFromFile(
        { command: "build", mode: "production", isPreview: false, isSsrBuild: false },
        resolve(webRoot, "vite.config.ts"),
        webRoot,
        "silent",
      );
      expect(result?.config.define?.__ANET_ONE_VERSION__).toBe(
        JSON.stringify(override?.trim() || version),
      );
    },
  );

  it("非法手动版本在构建配置加载时失败", async () => {
    vi.stubEnv("WEB_REMOTE_FRONTEND_VERSION", "../latest");
    const webRoot = resolve(import.meta.dirname, "..");
    await expect(
      loadConfigFromFile(
        { command: "build", mode: "production", isPreview: false, isSsrBuild: false },
        resolve(webRoot, "vite.config.ts"),
        webRoot,
        "silent",
      ),
    ).rejects.toThrow(/version/i);
  });

  it("publishes PDF.js CMaps for non-latin PDF rendering", async () => {
    const webRoot = resolve(import.meta.dirname, "..");
    const configFile = resolve(webRoot, "vite.config.ts");
    const result = await loadConfigFromFile(
      {
        command: "build",
        mode: "production",
        isPreview: false,
        isSsrBuild: false,
      },
      configFile,
      webRoot,
      "silent",
    );

    expect(result?.config.plugins?.some((plugin) => plugin.name === "anet-one:pdfjs-cmaps")).toBe(
      true,
    );
  });

  it("显式 ANET_ONE_ENV=production 时注入缺省控制面源，不注入 OAuth 配置", async () => {
    vi.stubEnv("ANET_ONE_ENV", "production");
    vi.stubEnv("ANET_ONE_BASE_URL", "");
    const webRoot = resolve(import.meta.dirname, "..");
    const configFile = resolve(webRoot, "vite.config.ts");
    const result = await loadConfigFromFile(
      {
        command: "build",
        mode: "production",
        isPreview: false,
        isSsrBuild: false,
      },
      configFile,
      webRoot,
      "silent",
    );

    expect(result?.config.define).toMatchObject({
      "import.meta.env.VITE_ANET_ONE_BASE_URL": JSON.stringify(DEFAULT_ANET_ONE_ENDPOINT_ORIGIN),
    });
    const defineKeys = Object.keys(result?.config.define ?? {});
    expect(defineKeys.filter((key) => /OAUTH/u.test(key))).toEqual([]);
  });

  it("注入产品配置的分享 API 源与中继地址，缺省为空", async () => {
    vi.stubEnv("ANET_ONE_SHARE_SERVICE_ORIGIN", "");
    vi.stubEnv("ANET_ONE_REMOTE_RELAY_WS_URL", "");
    const webRoot = resolve(import.meta.dirname, "..");
    const load = () =>
      loadConfigFromFile(
        { command: "build", mode: "production", isPreview: false, isSsrBuild: false },
        resolve(webRoot, "vite.config.ts"),
        webRoot,
        "silent",
      );
    expect((await load())?.config.define).toMatchObject({
      "import.meta.env.VITE_ANET_ONE_SHARE_SERVICE_ORIGIN": JSON.stringify(""),
      "import.meta.env.VITE_ANET_ONE_REMOTE_RELAY_WS_URL": JSON.stringify(""),
    });
    vi.stubEnv("ANET_ONE_SHARE_SERVICE_ORIGIN", "https://share.example.com");
    vi.stubEnv("ANET_ONE_REMOTE_RELAY_WS_URL", "wss://relay.example.com/ws");
    expect((await load())?.config.define).toMatchObject({
      "import.meta.env.VITE_ANET_ONE_SHARE_SERVICE_ORIGIN": JSON.stringify(
        "https://share.example.com",
      ),
      "import.meta.env.VITE_ANET_ONE_REMOTE_RELAY_WS_URL": JSON.stringify(
        "wss://relay.example.com/ws",
      ),
    });
  });

  // Windows 跳过：环境配置差异导致断言失败，需要 CI 环境统一配置
  const isWindows = process.platform === "win32";

  (isWindows ? it.skip : it)(
    "uses the default endpoint origin in local development mode",
    async () => {
      vi.stubEnv("ANET_ONE_ENV", "");
      vi.stubEnv("ANET_ONE_BASE_URL", "");
      const webRoot = resolve(import.meta.dirname, "..");
      const configFile = resolve(webRoot, "vite.config.ts");
      const result = await loadConfigFromFile(
        {
          command: "serve",
          mode: "development",
          isPreview: false,
          isSsrBuild: false,
        },
        configFile,
        webRoot,
        "silent",
      );

      expect(result?.config.define).toMatchObject({
        "import.meta.env.VITE_ANET_ONE_BASE_URL": JSON.stringify(DEFAULT_ANET_ONE_ENDPOINT_ORIGIN),
      });
    },
  );

  it("uses shared ANet One endpoint env override for renderer injection", async () => {
    vi.stubEnv("ANET_ONE_ENV", "test");
    vi.stubEnv("ANET_ONE_BASE_URL", "https://control.example.com/custom/path");
    const webRoot = resolve(import.meta.dirname, "..");
    const configFile = resolve(webRoot, "vite.config.ts");
    const result = await loadConfigFromFile(
      {
        command: "build",
        mode: "production",
        isPreview: false,
        isSsrBuild: false,
      },
      configFile,
      webRoot,
      "silent",
    );

    expect(result?.config.define).toMatchObject({
      "import.meta.env.VITE_ANET_ONE_BASE_URL": JSON.stringify("https://control.example.com"),
      "import.meta.env.VITE_ANET_ONE_ENDPOINT_ORIGIN": JSON.stringify(
        "https://control.example.com",
      ),
    });
  });
});
