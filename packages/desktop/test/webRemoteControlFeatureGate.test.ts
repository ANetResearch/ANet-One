import { describe, expect, it } from "vitest";
import {
  resolveRuntimeANetOneProductServices,
  resolveWebRemoteControlEndpoints,
} from "@anet-one/shared";
import { createWebRemoteControlFeatureGate } from "../src/main/webRemoteControlFeatureGate";

// 与 Main 的装配一致：中继与手机网页地址都配置时才开启功能门。
function gateFor(env: Record<string, string | undefined>) {
  return createWebRemoteControlFeatureGate(
    resolveWebRemoteControlEndpoints(resolveRuntimeANetOneProductServices(env)) !== null,
  );
}

describe("web remote control feature gate", () => {
  it("stays closed when the distribution configures no relay", () => {
    const gate = gateFor({});
    expect(gate.isEnabled()).toBe(false);
    expect(() => gate.assertEnabled()).toThrow(/disabled/u);
  });

  it("opens only when both the relay and the phone page are configured", () => {
    expect(
      gateFor({ ANET_ONE_REMOTE_RELAY_WS_URL: "wss://relay.example.com/ws" }).isEnabled(),
    ).toBe(false);
    const gate = gateFor({
      ANET_ONE_REMOTE_RELAY_WS_URL: "wss://relay.example.com/ws",
      ANET_ONE_REMOTE_WEB_URL: "https://remote.example.com/remote",
    });
    expect(gate.isEnabled()).toBe(true);
    expect(() => gate.assertEnabled()).not.toThrow();
  });
});
