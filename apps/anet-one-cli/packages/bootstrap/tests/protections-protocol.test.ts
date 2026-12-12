import { afterEach, describe, expect, it } from "vitest";
import { ALL_PROTECTIONS_ON, isProtectionEnabled, setProtectionState } from "@anet-one/shared";
import { updateProtections } from "../src/anet-one-protocol/protections.js";

/* workspace/updateProtections (docs/anet/control.rst): the desktop that starts the agent sends the
   switches of Settings > Security and control; the agent keeps them for the whole process. */

afterEach(() => setProtectionState(ALL_PROTECTIONS_ON));

const workspace = { workspacePath: "/repo", workspaceKey: "/repo" };

describe("workspace/updateProtections", () => {
  it("keeps every protection on until the desktop sends the switches", () => {
    expect(isProtectionEnabled("permissionPrompts")).toBe(true);
  });

  it("applies the switches and answers with the state now in force", () => {
    const result = updateProtections({
      workspace,
      protections: { ...ALL_PROTECTIONS_ON, permissionPrompts: false },
    });
    expect(result.protections.permissionPrompts).toBe(false);
    expect(result.protections.secretRedaction).toBe(true);
    expect(isProtectionEnabled("permissionPrompts")).toBe(false);

    updateProtections({ workspace, protections: ALL_PROTECTIONS_ON });
    expect(isProtectionEnabled("permissionPrompts")).toBe(true);
  });

  it("treats a protection a desktop does not send as on", () => {
    const result = updateProtections({ workspace, protections: { repetitionGuard: false } });
    expect(result.protections.repetitionGuard).toBe(false);
    expect(result.protections.updateVerification).toBe(true);
  });

  it("rejects malformed params without changing the state", () => {
    setProtectionState({ secretRedaction: false });
    expect(() => updateProtections({ workspace, protections: "off" })).toThrow();
    expect(() => updateProtections({ protections: ALL_PROTECTIONS_ON })).toThrow();
    expect(isProtectionEnabled("secretRedaction")).toBe(false);
  });
});
