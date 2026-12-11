import { describe, expect, it, vi } from "vitest";
import { anetOneWorkspaceUpdateModelIoRecordingResultSchema } from "@anet-one/shared";
import { updateModelIoRecording } from "../src/anet-one-protocol/model-io-recording.js";
import type { ANetOneProtocolAgentServerContext } from "../src/anet-one-protocol/server-types.js";
import { createFakeApp } from "./helpers/fake-anet-one-app.js";

const workspace = {
  workspacePath: "/workspace/app",
  workspaceKey: "/workspace/app",
};

describe("Model I/O recording switch", () => {
  it("applies the switch to resident apps and caches it for future apps", async () => {
    const setModelIoRecordingEnabled = vi.fn();
    const context = {
      appRuntimePreferences: {
        askUserQuestionAutoResolutionEnabled: true,
        modelIoRecordingEnabled: false,
      },
      sessions: new Map([
        [
          "sess_model_io",
          {
            app: createFakeApp(undefined, { setModelIoRecordingEnabled }),
          },
        ],
      ]),
    } as unknown as ANetOneProtocolAgentServerContext;

    const result = anetOneWorkspaceUpdateModelIoRecordingResultSchema.parse(
      await updateModelIoRecording(context, {
        workspace,
        recordingEnabled: true,
      }),
    );

    expect(result).toEqual({
      workspace,
      recordingEnabled: true,
      updatedSessionCount: 1,
    });
    expect(context.appRuntimePreferences.modelIoRecordingEnabled).toBe(true);
    expect(setModelIoRecordingEnabled).toHaveBeenCalledWith(true);
  });
});
