import { afterEach, describe, expect, it } from "vitest";
import { SessionEventType, type SessionEvent } from "@anet-one/contracts";
import {
  ALL_RECORDS_OFF,
  anetOneWorkspaceUpdateRecordsResultSchema,
  isRecordEnabled,
  setRecordState,
} from "@anet-one/shared";
import { updateRecords } from "../src/anet-one-protocol/records.js";
import type { ANetOneProtocolAgentServerContext } from "../src/anet-one-protocol/server-types.js";
import { observeSessionDebug, readSessionDebug } from "../src/anet-one-protocol/session-debug.js";

/* workspace/updateRecords (docs/anet/control.rst, "Records on this computer"): the desktop that
   starts the agent sends the record switches; until then the agent records nothing. */

afterEach(() => setRecordState(ALL_RECORDS_OFF));

const workspace = { workspacePath: "/repo", workspaceKey: "/repo" };

function contextWith(record: { app: { sessionId: string } }) {
  return {
    sessions: new Map([[record.app.sessionId, record]]),
  } as unknown as ANetOneProtocolAgentServerContext;
}

function networkStatus(sessionId: string, requestId: string): SessionEvent {
  return {
    id: `evt_${requestId}`,
    type: SessionEventType.ModelNetworkStatus,
    sessionId,
    traceId: "trace_records",
    timestamp: new Date(1_000),
    payload: {
      type: "model_request_started",
      requestId,
      attempt: 1,
      maxAttempts: 1,
      providerId: "test",
      modelId: "model-a",
      transport: "sse",
      timestamp: new Date(1_000).toISOString(),
    },
  } as unknown as SessionEvent;
}

describe("workspace/updateRecords", () => {
  it("records nothing until the desktop sends the switches", () => {
    expect(isRecordEnabled("logFiles")).toBe(false);
    const record = { app: { sessionId: "sess_debug" } };
    observeSessionDebug(record, networkStatus("sess_debug", "req_1"));
    expect(readSessionDebug(record).networkEntries).toEqual([]);
  });

  it("applies the switches and answers with the state now in force", () => {
    const record = { app: { sessionId: "sess_debug" } };
    const result = anetOneWorkspaceUpdateRecordsResultSchema.parse(
      updateRecords(contextWith(record), {
        workspace,
        records: { logFiles: true, debugSnapshots: true },
      }),
    );
    expect(result.records).toEqual({ ...ALL_RECORDS_OFF, logFiles: true, debugSnapshots: true });
    expect(isRecordEnabled("logFiles")).toBe(true);
    expect(isRecordEnabled("usageRecords")).toBe(false);
  });

  it("drops the debug snapshots it holds when that switch is turned off", () => {
    const record = { app: { sessionId: "sess_debug" } };
    const context = contextWith(record);
    updateRecords(context, { workspace, records: { debugSnapshots: true } });
    observeSessionDebug(record, networkStatus("sess_debug", "req_1"));
    expect(readSessionDebug(record).networkEntries.length).toBeGreaterThan(0);

    updateRecords(context, { workspace, records: { debugSnapshots: false } });
    expect(readSessionDebug(record).networkEntries).toEqual([]);
    observeSessionDebug(record, networkStatus("sess_debug", "req_2"));
    expect(readSessionDebug(record).networkEntries).toEqual([]);
  });

  it("rejects malformed params without changing the state", () => {
    setRecordState({ usageRecords: true });
    const context = contextWith({ app: { sessionId: "s" } });
    expect(() => updateRecords(context, { workspace, records: "on" })).toThrow();
    expect(() => updateRecords(context, { records: ALL_RECORDS_OFF })).toThrow();
    expect(isRecordEnabled("usageRecords")).toBe(true);
  });
});
