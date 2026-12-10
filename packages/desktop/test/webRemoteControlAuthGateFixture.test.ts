import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { mapClientScenesToDraftSuggestedPromptItems } from "@/v4/draftSuggestedPromptItems.js";
import { prepareWebRemoteControlAuthGateFixture } from "#e2e/helpers/web-remote-control-auth-gate-fixture";
import { WEB_REMOTE_CONTROL_FIXTURE_CREDENTIALS } from "#e2e/helpers/web-remote-control-session-events-fixture";

it("keeps control-plane requests inside the auth-gate fixture and restores its environment", async () => {
  const root = await mkdtemp(join(tmpdir(), "remote-auth-fixture-"));
  const credentialsFile = join(root, "credentials.json");
  const settingsFile = join(root, "setting.json");
  const previous = process.env.ANET_ONE_BASE_URL;
  process.env.ANET_ONE_BASE_URL = "https://control.example.invalid";
  let close: (() => Promise<void>) | null = null;
  try {
    await writeFile(settingsFile, "{}");
    close = await prepareWebRemoteControlAuthGateFixture({
      specs: ["web-remote-control-auth-gate.test.ts"],
      credentialsFile,
      settingsFile,
      workspacePath: root,
    });
    expect(close).not.toBeNull();
    expect(process.env.ANET_ONE_BASE_URL).toBe(process.env.ANET_ONE_E2E_REMOTE_AUTH_GATE_URL);
    const scenes = await (
      await fetch(`${process.env.ANET_ONE_E2E_REMOTE_AUTH_GATE_URL}/api/v1/client/scenes`)
    ).json();
    expect(scenes.data).toEqual([]);
    expect(mapClientScenesToDraftSuggestedPromptItems(scenes.data)).toEqual([]);
    await close!();
    close = null;
    expect(process.env.ANET_ONE_BASE_URL).toBe("https://control.example.invalid");
  } finally {
    await close?.();
    if (previous === undefined) delete process.env.ANET_ONE_BASE_URL;
    else process.env.ANET_ONE_BASE_URL = previous;
    await rm(root, { recursive: true, force: true });
  }
});

it("seeds a last-enabled target that the startup-restore case does not reopen", async () => {
  const root = await mkdtemp(join(tmpdir(), "remote-startup-restore-fixture-"));
  const credentialsFile = join(root, "credentials.json");
  const settingsFile = join(root, "setting.json");
  const workspacePath = join(root, "ANetOneProject");
  let close: (() => Promise<void>) | null = null;
  try {
    await writeFile(settingsFile, "{}");
    close = await prepareWebRemoteControlAuthGateFixture({
      specs: ["web-remote-control-startup-restore.test.ts"],
      credentialsFile,
      settingsFile,
      workspacePath,
    });
    expect(close).not.toBeNull();
    const settings = JSON.parse(await readFile(settingsFile, "utf8"));
    expect(settings.webRemoteControlLastEnabledContext).toEqual({
      workspacePath: `${workspacePath}-previous`,
    });
    const credentials = JSON.parse(await readFile(credentialsFile, "utf8"));
    expect(credentials["oauth:active_provider"]).toBe(
      WEB_REMOTE_CONTROL_FIXTURE_CREDENTIALS["oauth:active_provider"],
    );
  } finally {
    await close?.();
    await rm(root, { recursive: true, force: true });
  }
});

it.each([
  "command-center-history-search.test.ts",
  "conversation-session-virtual-project-mobile.test.ts",
  "conversation-session-project-new-order-mobile.test.ts",
  "conversation-session-fork-cold-start-membership.test.ts",
  "conversation-session-composer-settlement.test.ts",
  "conversation-session-new-task-missing-root-mobile.test.ts",
  "conversation-session-draft-model-migration-mobile.test.ts",
  "conversation-session-web-remote-project-directory.test.ts",
  "conversation-session-remote-draft-prewarm.test.ts",
  "conversation-session-web-remote-unread.test.ts",
  "conversation-session-web-remote-terminal.test.ts",
  "conversation-session-workspace-mcp-trust.test.ts",
  "conversation-session-id-compatibility.test.ts",
  "conversation-session-status-panel-inline-layout.test.ts",
  "conversation-session-background-history-layout.test.ts",
  "conversation-session-r3-mobile-startup-restore.test.ts",
  "conversation-session-project-management.test.ts",
])(
  "provides %s with an isolated authenticated relay and the current Web frontend",
  async (spec) => {
    const root = await mkdtemp(join(tmpdir(), "remote-mobile-fixture-"));
    const credentialsFile = join(root, "credentials.json");
    const settingsFile = join(root, "setting.json");
    const previousUrl = process.env.ANET_ONE_REMOTE_WEB_URL;
    const previousForceColor = process.env.FORCE_COLOR;
    // wdio CLI 会给 worker 注入 FORCE_COLOR（非 TTY 为 "0"，TTY 为 "1"），fixture 必须在该环境下识别 Web 就绪。
    process.env.FORCE_COLOR = "0";
    let close: (() => Promise<void>) | null = null;
    try {
      await writeFile(settingsFile, "{}");
      close = await prepareWebRemoteControlAuthGateFixture({
        specs: [spec],
        credentialsFile,
        settingsFile,
        workspacePath: root,
        webUrl: "http://127.0.0.1:0/remote/v4",
      });
      expect(close).not.toBeNull();
      const webUrl = new URL(process.env.ANET_ONE_REMOTE_WEB_URL!);
      expect(webUrl.hostname).toBe("127.0.0.1");
      expect(Number(webUrl.port)).toBeGreaterThan(0);
      expect(webUrl.pathname).toBe("/remote/v4");
      const origin = process.env.ANET_ONE_E2E_REMOTE_AUTH_GATE_URL!;
      expect(new URL(origin).hostname).toBe("127.0.0.1");
      expect(process.env.ANET_ONE_BASE_URL).toBe(origin);
      const credentials = JSON.parse(await readFile(credentialsFile, "utf8"));
      expect(credentials["oauth:active_provider"]).toBe(
        WEB_REMOTE_CONTROL_FIXTURE_CREDENTIALS["oauth:active_provider"],
      );
      const token = await fetch(new URL("/api/v1/remote/token", origin), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${credentials.anetonejwttoken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role: "terminal" }),
      });
      expect(token.status).toBe(200);
      expect((await token.json()).data.token).toEqual(expect.any(String));
      const scenes = await (await fetch(new URL("/api/v1/client/scenes", origin))).json();
      expect(mapClientScenesToDraftSuggestedPromptItems(scenes.data)).toEqual([]);
      await close!();
      close = null;
      expect(process.env.ANET_ONE_REMOTE_WEB_URL).toBe(previousUrl);
      await expect(fetch(new URL("/api/v1/remote/device", origin))).rejects.toThrow();
    } finally {
      await close?.();
      if (previousForceColor === undefined) delete process.env.FORCE_COLOR;
      else process.env.FORCE_COLOR = previousForceColor;
      await rm(root, { recursive: true, force: true });
    }
  },
);
