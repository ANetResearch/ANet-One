import { describe, expect, it } from "vitest";
import { anetOneProtocolNotifications } from "../src/anet-one-protocol/index";
import { HostResponseTypes } from "../src/channels";
import {
  SERVER_REMOTE_PROTOCOL_VERSION,
  serverRemoteInfoOutputSchema,
  serverRemoteInfoSchema,
} from "../src/server-remote";
import { hostResponseMessageSchema } from "../src/validation";

/* Servers and agents of earlier versions may still send the retired resource telemetry facts. */

const RETIRED_CAPABILITIES = ["processResourceTelemetry", "remoteConversationTelemetry"] as const;

function serverInfo(capabilities: Record<string, unknown>) {
  return {
    serverId: "server-1",
    version: "4.5.1",
    protocolVersion: SERVER_REMOTE_PROTOCOL_VERSION,
    authRequired: false,
    workspaces: [],
    capabilities: { desktopContinuous: true, websocketRpc: true, ...capabilities },
  };
}

describe("retired telemetry capabilities", () => {
  it("reads server info from an earlier server and drops the retired flags", () => {
    const parsed = serverRemoteInfoSchema.parse(
      serverInfo({ processResourceTelemetry: true, remoteConversationTelemetry: true }),
    );

    expect(parsed.capabilities).toEqual({ desktopContinuous: true, websocketRpc: true });
  });

  it("does not let a server advertise the retired flags", () => {
    for (const flag of RETIRED_CAPABILITIES) {
      expect(serverRemoteInfoOutputSchema.safeParse(serverInfo({ [flag]: true })).success).toBe(
        false,
      );
    }
    expect(serverRemoteInfoOutputSchema.safeParse(serverInfo({})).success).toBe(true);
  });

  it("has no resource sample notifications or Host messages", () => {
    for (const method of [
      "process/resourceSample",
      "process/mcpResourceSamples",
      "process/toolExecResource",
    ]) {
      expect(Object.values(anetOneProtocolNotifications)).not.toContain(method);
    }
    for (const type of [
      "agent-resource-sample",
      "host-resource-sample",
      "mcp-resource-samples",
      "tool-exec-resource",
    ]) {
      expect(Object.values(HostResponseTypes)).not.toContain(type);
      expect(hostResponseMessageSchema.safeParse({ type, sample: {} }).success).toBe(false);
    }
  });
});
