import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ANET_MODEL_SERVICE_TEMPLATE_ID,
  ANET_ONE_PROVIDER_PRESET_TEMPLATE_IDS,
  ANET_ONE_PRODUCT,
  ANET_ONE_PRODUCT_SERVICE_DEFAULTS,
  ANET_ONE_PRODUCT_SERVICE_ENV,
  buildConfigServiceUrl,
  buildPluginAssetUrl,
  isEndpointConfigured,
  requireConfiguredEndpoint,
  GRAVITEX_PROVIDER_TEMPLATE_ID,
  resolveANetModelService,
  resolveANetOneProductServices,
  resolveConfigServiceUrl,
} from "../src/anetOneProduct";

describe("ANet One product module", () => {
  it("leaves every online service unconfigured by default", () => {
    for (const [key, value] of Object.entries(ANET_ONE_PRODUCT_SERVICE_DEFAULTS)) {
      expect(Array.isArray(value) ? value.length : value, key).toEqual(Array.isArray(value) ? 0 : "");
    }
    expect(resolveANetOneProductServices({})).toEqual(ANET_ONE_PRODUCT_SERVICE_DEFAULTS);
  });

  it("names an environment variable for every service", () => {
    expect(Object.keys(ANET_ONE_PRODUCT_SERVICE_ENV).sort()).toEqual(
      Object.keys(ANET_ONE_PRODUCT_SERVICE_DEFAULTS).sort(),
    );
  });

  it("takes configured addresses from the environment and ignores blank values", () => {
    const services = resolveANetOneProductServices({
      ANET_ONE_CONFIG_SERVICE_URL: " https://control.example.com ",
      ANET_ONE_RELEASE_FEED_URL: "   ",
      ANET_ONE_REMOTE_ASSET_RELEASE_ROOTS: "https://a.example.com/r, ,https://b.example.com/r",
    });
    expect(services.configServiceUrl).toBe("https://control.example.com");
    expect(services.releaseFeedUrl).toBe("");
    expect(services.remoteAssetReleaseRoots).toEqual([
      "https://a.example.com/r",
      "https://b.example.com/r",
    ]);
  });

  it("treats only absolute http(s) and ws(s) addresses as configured", () => {
    expect(isEndpointConfigured("")).toBe(false);
    expect(isEndpointConfigured("   ")).toBe(false);
    expect(isEndpointConfigured(undefined)).toBe(false);
    expect(isEndpointConfigured("control.example.com")).toBe(false);
    expect(isEndpointConfigured("file:///tmp/feed.json")).toBe(false);
    expect(isEndpointConfigured("https://control.example.com")).toBe(true);
    expect(isEndpointConfigured("wss://relay.example.com/ws")).toBe(true);
    expect(() => requireConfiguredEndpoint("", "Update feed")).toThrow(/not configured/);
    expect(requireConfiguredEndpoint(" https://feed.example.com ", "Update feed")).toBe(
      "https://feed.example.com",
    );
  });

  it("builds no config service address unless an http(s) base is configured", () => {
    expect(buildConfigServiceUrl("/api/v1/client/configs", "")).toBeNull();
    expect(buildConfigServiceUrl("/api/v1/client/configs", "   ")).toBeNull();
    expect(buildConfigServiceUrl("/api/v1/client/configs", undefined)).toBeNull();
    expect(buildConfigServiceUrl("/api/v1/client/configs", "control.example.com")).toBeNull();
    expect(buildConfigServiceUrl("/api/v1/client/configs", "wss://relay.example.com")).toBeNull();
    expect(
      buildConfigServiceUrl("/api/v1/client/configs", "https://user:secret@control.example.com"),
    ).toBeNull();
    expect(resolveConfigServiceUrl({})).toBe("");
    expect(resolveConfigServiceUrl({ ANET_ONE_CONFIG_SERVICE_URL: "ftp://control.example.com" })).toBe(
      "",
    );
  });

  it("keeps the configured base path and drops its query", () => {
    expect(
      buildConfigServiceUrl("/api/v1/client/configs", "https://control.example.com")?.toString(),
    ).toBe("https://control.example.com/api/v1/client/configs");
    expect(
      buildConfigServiceUrl("api/v1/client/scenes", " https://example.com/anet/?x=1#y ")?.toString(),
    ).toBe("https://example.com/anet/api/v1/client/scenes");
    expect(
      resolveConfigServiceUrl({ ANET_ONE_CONFIG_SERVICE_URL: " http://127.0.0.1:8080/base " }),
    ).toBe("http://127.0.0.1:8080/base");
  });

  it("builds no plugin icon address without an asset host", () => {
    expect(buildPluginAssetUrl("icons/a.png")).toBeUndefined();
    expect(
      buildPluginAssetUrl("/icons/a.png", { pluginAssetsBaseUrl: "https://assets.example.com/" }),
    ).toBe("https://assets.example.com/icons/a.png");
  });

  it("leaves the ANet model service off unless an http(s) base is configured", () => {
    expect(resolveANetModelService(resolveANetOneProductServices({}))).toBeNull();
    for (const value of [
      "   ",
      "models.example.com/v1",
      "wss://models.example.com/v1",
      "https://user:secret@models.example.com/v1",
    ]) {
      expect(
        resolveANetModelService(resolveANetOneProductServices({ ANET_ONE_MODEL_SERVICE_URL: value })),
        value,
      ).toBeNull();
    }
    // 只有模型列表、没有基址时同样关闭。
    expect(
      resolveANetModelService(
        resolveANetOneProductServices({ ANET_ONE_MODEL_SERVICE_MODELS: "model-a" }),
      ),
    ).toBeNull();
  });

  it("normalises the configured ANet model service and its model list", () => {
    const services = resolveANetOneProductServices({
      ANET_ONE_MODEL_SERVICE_URL: " https://models.example.com/v1/?x=1#y ",
      ANET_ONE_MODEL_SERVICE_MODELS: "model-a, ,model-b,model-a",
    });
    expect(services.modelServiceModelIds).toEqual(["model-a", "model-b"]);
    expect(resolveANetModelService(services)).toEqual({
      baseUrl: "https://models.example.com/v1",
      modelIds: ["model-a", "model-b"],
    });
    expect(
      resolveANetModelService(
        resolveANetOneProductServices({ ANET_ONE_MODEL_SERVICE_URL: "http://127.0.0.1:8080" }),
      ),
    ).toEqual({ baseUrl: "http://127.0.0.1:8080", modelIds: [] });
  });

  it("lists the ANet preset before gravitex", () => {
    expect(ANET_ONE_PROVIDER_PRESET_TEMPLATE_IDS).toEqual([
      ANET_MODEL_SERVICE_TEMPLATE_ID,
      GRAVITEX_PROVIDER_TEMPLATE_ID,
    ]);
  });

  it("keeps config/product.json equal to the product identity", () => {
    const json = JSON.parse(
      readFileSync(resolve(import.meta.dirname, "../../../config/product.json"), "utf8"),
    );
    expect(json).toEqual({ ...ANET_ONE_PRODUCT });
  });
});
