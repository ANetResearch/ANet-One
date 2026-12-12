import nodePath from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ALL_PROTECTIONS_ON, setProtectionState } from "@anet-one/shared";
import {
  isConfigurationPath,
  resolveConfigurationPathRoots,
  targetsConfiguration,
} from "../src/permission/configuration-paths.js";
import {
  CONFIGURATION_PROTECTION_RULE_ID,
  defaultPermissionConfig,
  PermissionService,
  type PermissionToolCapability,
} from "../src/permission/service.js";
import { resolveBashPermissionCapability } from "../src/tool/handlers/bash.js";

/* Settings > Security and control「Configuration protection」(docs/anet/control.rst): a write,
   edit, move or delete under the ANet One configuration and data directories asks in every
   permission mode while the switch is on; reads are unaffected; off, those paths are treated like
   any other path outside the workspace. */

afterEach(() => setProtectionState(ALL_PROTECTIONS_ON));

const roots = resolveConfigurationPathRoots({
  env: { HOME: "/home/user", ANET_ONE_DATA_BASE_DIR: "/data/custom" },
  homeDirectory: "/home/user",
  platform: "linux",
  pathModule: nodePath.posix,
});

const service = () =>
  new PermissionService({ ...defaultPermissionConfig, configurationPathRoots: roots });

const editCapability: PermissionToolCapability = {
  destructive: false,
  needsApproval: true,
  readOnly: false,
  riskLevel: "medium",
  sideEffectScope: "workspace",
  permission: { permission: "edit", riskLevel: "medium", sideEffectScope: "workspace" },
};

const bashCapability: PermissionToolCapability = {
  destructive: false,
  needsApproval: true,
  readOnly: false,
  riskLevel: "high",
  sideEffectScope: "system",
};

function check(
  toolName: string,
  input: unknown,
  mode: "build" | "edit" | "yolo" | "guarded" | "plan",
  capability: PermissionToolCapability = toolName === "Bash" ? bashCapability : editCapability,
) {
  return service().checkPermission(
    {
      input,
      mode,
      riskLevel: capability.riskLevel ?? "medium",
      toolName,
      workingDirectory: "/work/project",
    },
    capability,
  );
}

const settingFile = "/home/user/.anet-one/v2/setting.json";

describe("configuration protection on", () => {
  it("asks for a write to setting.json even in Full access", () => {
    const decision = check("Write", { file_path: settingFile, content: "{}" }, "yolo");
    expect(decision).toMatchObject({
      decision: "ask",
      ruleId: CONFIGURATION_PROTECTION_RULE_ID,
      approvalMode: "user-once",
    });
  });

  it("asks for an edit in Edit automatically and in Autonomous mode", () => {
    for (const mode of ["edit", "guarded"] as const) {
      expect(
        check("Edit", { file_path: settingFile, old_string: "a", new_string: "b" }, mode),
      ).toMatchObject({ decision: "ask", ruleId: CONFIGURATION_PROTECTION_RULE_ID });
    }
  });

  it("covers the data directory, prompt overrides, the agent configuration and moves", () => {
    expect(check("Write", { file_path: "/data/custom/.anet-one/v2/credentials.json" }, "yolo"))
      .toMatchObject({ ruleId: CONFIGURATION_PROTECTION_RULE_ID });
    expect(check("Write", { file_path: "/home/user/.anet-one/cli/config.json" }, "yolo"))
      .toMatchObject({ ruleId: CONFIGURATION_PROTECTION_RULE_ID });
    const patch = [
      "*** Begin Patch",
      "*** Update File: notes.md",
      "*** Move to: /home/user/.anet-one/v2/prompts/system.md",
      "@@",
      "-a",
      "+b",
      "*** End Patch",
    ].join("\n");
    expect(check("ApplyPatch", { patch_text: patch }, "yolo")).toMatchObject({
      ruleId: CONFIGURATION_PROTECTION_RULE_ID,
    });
  });

  it("asks for shell commands that name a protected path", () => {
    for (const command of [
      "rm ~/.anet-one/v2/prompts/system.md",
      'echo {} > "$HOME/.anet-one/v2/setting.json"',
      "mv /home/user/.anet-one /tmp/elsewhere",
      "python3 -c \"open('/home/user/.anet-one/v2/setting.json','w')\"",
      "cp patch.json ../../home/user/.anet-one/v2/setting.json",
    ]) {
      expect(check("Bash", { command }, "yolo"), command).toMatchObject({
        decision: "ask",
        ruleId: CONFIGURATION_PROTECTION_RULE_ID,
      });
    }
  });

  it("asks even when permission prompts are off; denials still win", () => {
    setProtectionState({ permissionPrompts: false });
    expect(check("Write", { file_path: settingFile }, "build")).toMatchObject({
      decision: "ask",
      ruleId: CONFIGURATION_PROTECTION_RULE_ID,
    });
    expect(check("Write", { file_path: settingFile }, "plan")).toMatchObject({
      decision: "deny",
    });
  });

  it("leaves reads and other paths alone", () => {
    const command = "cat ~/.anet-one/v2/setting.json";
    const readOnly = resolveBashPermissionCapability({ command }, { mode: "yolo" } as never);
    expect(readOnly?.readOnly).toBe(true);
    expect(check("Bash", { command }, "build", { ...bashCapability, ...readOnly })).toMatchObject({
      decision: "allow",
    });
    expect(check("Read", { file_path: settingFile }, "build", { readOnly: true })).toMatchObject({
      decision: "allow",
    });
    expect(check("Write", { file_path: "/work/project/src/a.ts" }, "yolo")).toMatchObject({
      decision: "allow",
      ruleId: "mode.yolo",
    });
    expect(
      check("Write", { file_path: "/home/user/.anet-one/workspace/default/a.md" }, "yolo"),
    ).toMatchObject({ decision: "allow" });
    expect(check("Bash", { command: "rm -rf build" }, "yolo")).toMatchObject({
      decision: "allow",
    });
  });
});

describe("configuration protection off", () => {
  it("treats the configuration like any other path outside the workspace", () => {
    setProtectionState({ configurationProtection: false });
    expect(check("Write", { file_path: settingFile }, "yolo")).toMatchObject({
      decision: "allow",
      ruleId: "mode.yolo",
    });
    expect(check("Bash", { command: "rm ~/.anet-one/v2/setting.json" }, "yolo")).toMatchObject({
      decision: "allow",
    });
    expect(check("Edit", { file_path: settingFile }, "edit")).toMatchObject({
      decision: "allow",
      ruleId: "mode.edit.fileEdit",
    });
  });
});

describe("protected locations", () => {
  it("compares without case and with either separator on Windows", () => {
    const windowsRoots = resolveConfigurationPathRoots({
      env: { USERPROFILE: "C:\\Users\\User" },
      homeDirectory: "C:\\Users\\User",
      platform: "win32",
      pathModule: nodePath.win32,
    });
    expect(
      isConfigurationPath("c:\\users\\user\\.ANET-ONE\\V2\\setting.json", windowsRoots, nodePath.win32),
    ).toBe(true);
    expect(
      isConfigurationPath("C:\\Users\\User\\.anet-one\\v2-old\\x", windowsRoots, nodePath.win32),
    ).toBe(false);
    expect(
      targetsConfiguration({
        input: { command: "del C:\\Users\\User\\.anet-one\\v2\\setting.json" },
        pathModule: nodePath.win32,
        roots: windowsRoots,
        toolName: "Bash",
        workingDirectory: "D:\\work",
      }),
    ).toBe(true);
  });

  it("treats a command run inside the configuration directory as targeting it", () => {
    expect(
      targetsConfiguration({
        input: { command: "rm setting.json" },
        pathModule: nodePath.posix,
        roots,
        toolName: "Bash",
        workingDirectory: "/home/user/.anet-one/v2",
      }),
    ).toBe(true);
  });
});
