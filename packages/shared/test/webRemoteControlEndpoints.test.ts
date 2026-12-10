import { describe, expect, it } from "vitest";
import { ANET_ONE_PRODUCT_SERVICE_DEFAULTS } from "../src/anetOneProduct";
import { resolveRuntimeANetOneProductServices } from "../src/env";
import { resolveWebRemoteControlEndpoints } from "../src/webRemoteControlEndpoints";

describe("web remote control endpoints", () => {
  it("leaves remote control off when the distribution configures no relay", () => {
    expect(resolveWebRemoteControlEndpoints(ANET_ONE_PRODUCT_SERVICE_DEFAULTS)).toBeNull();
    expect(resolveWebRemoteControlEndpoints(resolveRuntimeANetOneProductServices({}))).toBeNull();
  });

  it("requires both the relay and the phone page address", () => {
    expect(
      resolveWebRemoteControlEndpoints({
        remoteRelayWsUrl: "wss://relay.example.com/ws",
        remoteWebUrl: "",
      }),
    ).toBeNull();
    expect(
      resolveWebRemoteControlEndpoints({
        remoteRelayWsUrl: "",
        remoteWebUrl: "https://remote.example.com/remote",
      }),
    ).toBeNull();
  });

  it("accepts a WebSocket relay and an http(s) phone page only", () => {
    expect(
      resolveWebRemoteControlEndpoints({
        remoteRelayWsUrl: "https://relay.example.com/ws",
        remoteWebUrl: "https://remote.example.com/remote",
      }),
    ).toBeNull();
    expect(
      resolveWebRemoteControlEndpoints({
        remoteRelayWsUrl: "wss://relay.example.com/ws",
        remoteWebUrl: "wss://remote.example.com/remote",
      }),
    ).toBeNull();
  });

  it("returns the configured addresses, an explicit empty value turns the feature off", () => {
    const services = resolveRuntimeANetOneProductServices({
      ANET_ONE_REMOTE_RELAY_WS_URL: " wss://relay.example.com/ws ",
      ANET_ONE_REMOTE_WEB_URL: "https://remote.example.com/remote/",
    });
    expect(resolveWebRemoteControlEndpoints(services)).toEqual({
      relayWsUrl: "wss://relay.example.com/ws",
      remoteWebUrl: "https://remote.example.com/remote",
    });
    expect(
      resolveWebRemoteControlEndpoints(
        resolveRuntimeANetOneProductServices({
          ANET_ONE_REMOTE_RELAY_WS_URL: "wss://relay.example.com/ws",
          ANET_ONE_REMOTE_WEB_URL: "",
        }),
      ),
    ).toBeNull();
  });
});
