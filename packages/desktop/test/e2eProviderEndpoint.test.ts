import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getE2EProviderEndpointEnv,
  shouldUseProductionE2EProviderEndpoint,
} from "#e2e/helpers/e2e-provider-endpoint";

// 用例是否切控制面属于请求安全实现（开源版为空）；这里只验证公共 helper 原样委托。
const requestSecurityEnv = vi.hoisted(() => ({ current: {} as Record<string, string> }));
vi.mock("#e2e/helpers/request-security-edition/index", () => ({
  requestSecurityEndpointEnv: () => requestSecurityEnv.current,
}));

const ordinary = "conversation-session-v4-sendnow.test.ts";
const share = "conversation-session-share-ssh-artifact.test.ts";

afterEach(() => {
  requestSecurityEnv.current = {};
});

describe("E2E provider endpoint ownership", () => {
  it("用例的控制面覆盖原样来自请求安全实现", () => {
    expect(getE2EProviderEndpointEnv([ordinary], "deepseek", "replay")).toEqual({});
    expect(shouldUseProductionE2EProviderEndpoint([ordinary], "deepseek", "replay")).toBe(false);

    requestSecurityEnv.current = { ANET_ONE_BASE_URL: "https://config.example.com" };
    expect(getE2EProviderEndpointEnv([ordinary], "example-preset", "capture")).toEqual({
      ANET_ONE_BASE_URL: "https://config.example.com",
    });
    expect(shouldUseProductionE2EProviderEndpoint([ordinary], "example-preset", "capture")).toBe(
      true,
    );
  });

  it.each([{ specs: [] }, { specs: [share] }, { specs: [share, ordinary] }])(
    "任何用例组合都不获得请求安全实现之外的控制面例外：$specs",
    ({ specs }) => {
      expect(getE2EProviderEndpointEnv(specs, "deepseek", "replay")).toEqual({});
      expect(shouldUseProductionE2EProviderEndpoint(specs, "deepseek", "replay")).toBe(false);
    },
  );
});
