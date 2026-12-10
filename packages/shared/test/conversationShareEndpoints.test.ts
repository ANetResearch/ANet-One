import { describe, expect, it } from "vitest";
import { ANET_ONE_PRODUCT_SERVICE_DEFAULTS } from "../src/anetOneProduct";
import { resolveConversationShareEndpoints } from "../src/conversation-share";
import { resolveRuntimeANetOneProductServices } from "../src/env";

describe("conversation share endpoints", () => {
  it("leaves sharing off when the distribution configures no share service", () => {
    expect(resolveConversationShareEndpoints(ANET_ONE_PRODUCT_SERVICE_DEFAULTS)).toBeNull();
    expect(resolveConversationShareEndpoints(resolveRuntimeANetOneProductServices({}))).toBeNull();
  });

  it("requires both the service origin and the share page address", () => {
    expect(
      resolveConversationShareEndpoints({
        shareServiceOrigin: "https://share.example.com",
        shareWebUrl: "",
      }),
    ).toBeNull();
    expect(
      resolveConversationShareEndpoints({
        shareServiceOrigin: "",
        shareWebUrl: "https://share.example.com/cn/share",
      }),
    ).toBeNull();
  });

  it("accepts only absolute http(s) addresses", () => {
    expect(
      resolveConversationShareEndpoints({
        shareServiceOrigin: "wss://share.example.com",
        shareWebUrl: "https://share.example.com/cn/share",
      }),
    ).toBeNull();
    expect(
      resolveConversationShareEndpoints({
        shareServiceOrigin: "share.example.com",
        shareWebUrl: "https://share.example.com/cn/share",
      }),
    ).toBeNull();
  });

  it("derives the API base and the share page root from the configured addresses", () => {
    const services = resolveRuntimeANetOneProductServices({
      ANET_ONE_SHARE_SERVICE_ORIGIN: " https://share.example.com/ ",
      ANET_ONE_SHARE_WEB_URL: "https://share.example.com/cn/share/",
    });
    expect(resolveConversationShareEndpoints(services)).toEqual({
      apiBaseUrl: "https://share.example.com/api/v1",
      shareWebUrl: "https://share.example.com/cn/share",
    });
  });
});
