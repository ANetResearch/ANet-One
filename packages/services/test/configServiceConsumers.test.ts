import { parseClientConfigSnapshot, type ApiClient } from "@anet-one/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createClientConfigService } from "../src/client-config/clientConfigService.js";
import { createClientScenesService } from "../src/client-scenes/clientScenesService.js";

function createApiClient(body: unknown) {
  const request = vi.fn(
    async (_input: string | URL, _init?: RequestInit) =>
      new Response(JSON.stringify(body), { status: 200 }),
  );
  return { apiClient: { request } as unknown as ApiClient, request };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("配置服务的 Host 侧消费者", () => {
  it("client/configs：未配置时返回默认快照，不发请求", async () => {
    const { apiClient, request } = createApiClient({ code: 0, data: null });
    const service = createClientConfigService({
      apiClient,
      resolveRequestContext: () => ({
        configServiceUrl: "",
        appVersion: "4.2.0",
        platform: "linux-x64",
      }),
    });
    const snapshot = await service.getSnapshot();
    expect(snapshot).toEqual(parseClientConfigSnapshot({ code: 0, data: null }));
    expect(snapshot).toMatchObject({
      pluginStoreOrder: null,
      uiPluginRecommendations: [],
      zsrcUrl: null,
      draftModelMigration: null,
    });
    await expect(service.getSnapshot({ forceRefresh: true })).resolves.toMatchObject({
      zsrcUrl: null,
    });
    expect(request).not.toHaveBeenCalled();
  });

  it("client/configs：配置后请求基址下的同一路径，不带登录凭据", async () => {
    const { apiClient, request } = createApiClient({
      code: 0,
      data: { configs: { zsrc: { url: "https://security.example.test/report" } } },
    });
    const service = createClientConfigService({
      apiClient,
      resolveRequestContext: () => ({
        configServiceUrl: "https://control.example.test/base/",
        appVersion: "4.2.0",
        platform: "linux-x64",
      }),
    });
    await expect(service.getSnapshot()).resolves.toMatchObject({
      zsrcUrl: "https://security.example.test/report",
    });
    expect(request).toHaveBeenCalledTimes(1);
    const [input, init] = request.mock.calls[0]!;
    expect(String(input)).toBe(
      "https://control.example.test/base/api/v1/client/configs?app_version=4.2.0&platform=linux-x64",
    );
    expect(new Headers(init?.headers).get("authorization")).toBeNull();
  });

  it("client/scenes：未配置时返回空列表，不发请求", async () => {
    vi.stubEnv("ANET_ONE_CONFIG_SERVICE_URL", "");
    const { apiClient, request } = createApiClient({ code: 0, msg: "", data: [{ scene: "x" }] });
    await expect(createClientScenesService({ apiClient }).list()).resolves.toEqual({
      code: 0,
      msg: "",
      data: [],
    });
    expect(request).not.toHaveBeenCalled();
  });

  it("client/scenes：配置后请求基址下的同一路径", async () => {
    vi.stubEnv("ANET_ONE_CONFIG_SERVICE_URL", "https://control.example.test");
    const { apiClient, request } = createApiClient({ code: 0, msg: "", data: [] });
    await expect(createClientScenesService({ apiClient }).list()).resolves.toEqual({
      code: 0,
      msg: "",
      data: [],
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(String(request.mock.calls[0]![0])).toBe(
      "https://control.example.test/api/v1/client/scenes",
    );
  });
});
