import { describe, expect, it } from "vitest";
import {
  buildCliANetOneSourceHeaders,
  createRuntimeAiSdkModelExecutionConfig,
} from "../src/model-config.js";
import { createModelAdapter, type CreateModelAdapterOptions } from "../src/model-factory.js";

describe("createModelAdapter", () => {
  it("缺少执行基础设施配置时拒绝创建 Adapter", () => {
    expect(() => createModelAdapter({ env: {} } as CreateModelAdapterOptions)).toThrow(
      "requires executionConfig",
    );
  });
});

describe("createRuntimeAiSdkModelExecutionConfig", () => {
  it("装配来源 Header、网络和路由基础设施", () => {
    const endpointRoutingPort = {
      async resolve(url: string) {
        return { routed: false, url };
      },
    };
    const config = createRuntimeAiSdkModelExecutionConfig(
      { ANET_ONE_APP_VERSION: "3.9.0", ANET_ONE_ENV: "test" },
      {
        endpointRoutingPort,
        network: {
          caCertFile: "/tmp/test-ca.pem",
          httpProxy: "http://proxy.example.com",
          noProxy: "localhost",
        },
        sourceTitle: "electron",
      },
    );
    expect(config).toMatchObject({
      defaultHeaders: {
        "User-Agent": "ANetOne/3.9.0",
        "X-Title": "ANet One",
      },
      endpointRoutingPort,
      network: {
        caCertFile: "/tmp/test-ca.pem",
        httpProxy: "http://proxy.example.com",
        noProxy: "localhost",
      },
    });
  });

  it("过滤空网络配置", () => {
    expect(createRuntimeAiSdkModelExecutionConfig({}, { network: {} })).not.toHaveProperty(
      "network",
    );
  });
});

describe("buildCliANetOneSourceHeaders", () => {
  it("sends only the product name, version and homepage", () => {
    expect(
      buildCliANetOneSourceHeaders(
        {
          ANET_ONE_APP_VERSION: "3.9.0",
          ANET_ONE_CLIENT_LANGUAGE: "ja-JP",
          ANET_ONE_ENV: "production",
        },
        {},
      ),
    ).toEqual({
      "HTTP-Referer": "https://github.com/ANetResearch/ANet-One",
      "User-Agent": "ANetOne/3.9.0",
      "X-Title": "ANet One",
    });
  });

  it("falls back to an unknown version", () => {
    expect(buildCliANetOneSourceHeaders({ ANET_ONE_APP_VERSION: " \u0001 " })).toMatchObject({
      "User-Agent": "ANetOne/unknown",
    });
  });
});
