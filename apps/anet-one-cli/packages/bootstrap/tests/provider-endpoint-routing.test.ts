import { describe, expect, it } from "vitest";
import {
  createDefaultProviderEndpointRoutingPort,
  resolveProcessProviderEndpointRoutingPort,
} from "../src/provider-endpoint-routing.js";

const logger = {
  child: () => logger,
  debug: () => undefined,
  error: () => undefined,
  info: () => undefined,
  warn: () => undefined,
} as never;

describe("provider endpoint routing", () => {
  it("passes every request address through unchanged", async () => {
    const port = resolveProcessProviderEndpointRoutingPort({ logger, network: {} as never });
    for (const url of [
      "https://open.bigmodel.cn/api/anthropic/v1/messages",
      "https://api.z.ai/api/anthropic/v1/messages?beta=true",
      "https://api.example.com/v1/chat/completions",
    ]) {
      await expect(port.resolve(url)).resolves.toEqual({ routed: false, url });
    }
  });

  it("uses one port for the process", () => {
    expect(createDefaultProviderEndpointRoutingPort({ workingDirectory: "/tmp" })).toBe(
      resolveProcessProviderEndpointRoutingPort({ logger, network: {} as never }),
    );
  });
});
