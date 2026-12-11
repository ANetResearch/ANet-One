import { describe, expect, it } from "vitest";
import {
  ANET_ONE_AGENT_RUNTIME_ID,
  ANET_ONE_AGENT_RUNTIME_ID_VALUES,
  LEGACY_ANET_ONE_AGENT_RUNTIME_ID,
  isANetOneAgentRuntimeId,
  normalizeANetOneAgentRuntimeId,
} from "../src/anet-one-agent-runtime-id";
import {
  ANET_ONE_AGENT_PROVIDER,
  anetOneAgentProviderInputSchema,
  legacyANetOneProviderSchema,
} from "../src/anet-one-agent-policy";
import { ANET_ONE_AGENT_RUNTIME } from "../src/anet-one-agent-runtime";
import { botCurrentOptionsSchema, botDraftOptionsSchema } from "../src/bots";
import { ANET_ONE_PROVIDERS } from "../src/providers";
import {
  ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS,
  isKnownRemoteResourcePackageId,
  normalizeRemoteResourcePackageId,
} from "../src/remoteResourcePackages";
import {
  anetOneTaskMetaSchema,
  anetOneTaskSessionBindingSchema,
  hostAgentProcessExitedResponseSchema,
  hostAgentProcessSpawnedResponseSchema,
} from "../src/validation";
import { appSettingsSchema } from "../src/validationAppSettings";

/* 内置 Agent 运行时标识改名：4.3.0 及更早写入旧标识的存量数据与旧载荷必须按当前运行时读取，
   新写入只用当前标识。每个读取入口：旧值进，与当前值相同的结果出。 */

const LEGACY = LEGACY_ANET_ONE_AGENT_RUNTIME_ID;

describe("运行时标识归一", () => {
  it("当前标识统一了 provider、资源目录与远端组件", () => {
    expect(ANET_ONE_AGENT_RUNTIME_ID).toBe("anet-one-agent");
    expect(ANET_ONE_AGENT_PROVIDER).toBe(ANET_ONE_AGENT_RUNTIME_ID);
    expect(ANET_ONE_PROVIDERS).toEqual([ANET_ONE_AGENT_RUNTIME_ID]);
    expect(ANET_ONE_AGENT_RUNTIME.bundledResourceDir).toBe(ANET_ONE_AGENT_RUNTIME_ID);
    expect(ACTIVE_REMOTE_RESOURCE_PACKAGE_IDS).toContain(ANET_ONE_AGENT_RUNTIME_ID);
    expect(ANET_ONE_AGENT_RUNTIME_ID_VALUES).toEqual([ANET_ONE_AGENT_RUNTIME_ID, LEGACY]);
  });

  it("旧标识映射为当前标识，其它取值原样返回", () => {
    expect(isANetOneAgentRuntimeId(LEGACY)).toBe(true);
    expect(isANetOneAgentRuntimeId(ANET_ONE_AGENT_RUNTIME_ID)).toBe(true);
    expect(isANetOneAgentRuntimeId("claude")).toBe(false);
    expect(isANetOneAgentRuntimeId(undefined)).toBe(false);
    expect(normalizeANetOneAgentRuntimeId(LEGACY)).toBe(ANET_ONE_AGENT_RUNTIME_ID);
    expect(normalizeANetOneAgentRuntimeId(ANET_ONE_AGENT_RUNTIME_ID)).toBe(
      ANET_ONE_AGENT_RUNTIME_ID,
    );
    expect(normalizeANetOneAgentRuntimeId("provider-a")).toBe("provider-a");
    expect(normalizeANetOneAgentRuntimeId(null)).toBeNull();
  });

  it("持久化/relay provider schema 接受新旧标识与已移除的第三方值", () => {
    for (const value of [ANET_ONE_AGENT_RUNTIME_ID, LEGACY, "claude", "codex"]) {
      expect(legacyANetOneProviderSchema.parse(value)).toBe(ANET_ONE_AGENT_RUNTIME_ID);
    }
    expect(legacyANetOneProviderSchema.safeParse("unknown").success).toBe(false);
    expect(anetOneAgentProviderInputSchema.parse(LEGACY)).toBe(ANET_ONE_AGENT_RUNTIME_ID);
    expect(anetOneAgentProviderInputSchema.safeParse("claude").success).toBe(false);
  });
});

describe("存量数据读取：旧值进，结果与当前值相同", () => {
  const meta = (provider: string) => ({
    taskId: "task-1",
    traceId: "trace-1",
    title: "Task",
    workspacePath: "/workspace",
    createdAt: 1,
    updatedAt: 2,
    mode: "default",
    provider,
  });

  it("tasks meta_json 与会话绑定（tasks-index、旧 session 文件）", () => {
    const current = anetOneTaskMetaSchema.parse(meta(ANET_ONE_AGENT_RUNTIME_ID));
    expect(anetOneTaskMetaSchema.parse(meta(LEGACY))).toEqual(current);
    expect(current.provider).toBe(ANET_ONE_AGENT_RUNTIME_ID);
    const binding = (provider: string) => ({
      provider,
      sessionId: "session-1",
      lastSyncedTurnIndex: -1,
      state: "ready",
    });
    expect(anetOneTaskSessionBindingSchema.parse(binding(LEGACY))).toEqual(
      anetOneTaskSessionBindingSchema.parse(binding(ANET_ONE_AGENT_RUNTIME_ID)),
    );
  });

  it("bot-state.json 草稿选项与 bot-config.json 的 cli 字段", () => {
    expect(botDraftOptionsSchema.parse({ provider: LEGACY, mode: "default" })).toEqual(
      botDraftOptionsSchema.parse({ provider: ANET_ONE_AGENT_RUNTIME_ID, mode: "default" }),
    );
    expect(botCurrentOptionsSchema.parse({ cli: LEGACY })).toEqual(
      botCurrentOptionsSchema.parse({ cli: ANET_ONE_AGENT_RUNTIME_ID }),
    );
  });

  it("setting.json：启用的内置 Agent 与远端 target 的资源包选择", () => {
    const settings = (agentId: string) => ({
      enabledBuiltinAgentCliProviders: [agentId],
      lastWorkspaceSession: [
        {
          kind: "remote",
          workspacePurpose: "project",
          workspacePath: "/srv/project",
          target: {
            kind: "ssh",
            host: "127.0.0.1",
            username: "dev",
            resourcePackages: { selectedPackageIds: ["server-bundle", "node-runtime", agentId] },
          },
          lastOpenedAt: 1,
          lastConnectionStatus: "connected",
        },
      ],
    });
    const legacy = appSettingsSchema.parse(settings(LEGACY));
    const current = appSettingsSchema.parse(settings(ANET_ONE_AGENT_RUNTIME_ID));
    expect(legacy.enabledBuiltinAgentCliProviders).toEqual([ANET_ONE_AGENT_RUNTIME_ID]);
    expect(legacy.enabledBuiltinAgentCliProviders).toEqual(current.enabledBuiltinAgentCliProviders);
    expect(legacy.lastWorkspaceSession).toHaveLength(1);
    expect(isKnownRemoteResourcePackageId(LEGACY)).toBe(true);
    expect(normalizeRemoteResourcePackageId(LEGACY)).toBe(ANET_ONE_AGENT_RUNTIME_ID);
    expect(normalizeRemoteResourcePackageId("node-pty")).toBe("node-pty");
    expect(isKnownRemoteResourcePackageId("unknown-package")).toBe(false);
  });

  it("Host 进程事件（滚动升级期间的旧 Host）", () => {
    const spawned = (provider: string) => ({
      type: "agent-process-spawned",
      pid: 42,
      provider,
      workspacePath: "/workspace",
      command: "node",
      args: [],
      startedAt: 1,
    });
    expect(hostAgentProcessSpawnedResponseSchema.parse(spawned(LEGACY))).toEqual(
      hostAgentProcessSpawnedResponseSchema.parse(spawned(ANET_ONE_AGENT_RUNTIME_ID)),
    );
    const exited = (provider: string) => ({
      type: "agent-process-exited",
      pid: 42,
      provider,
      workspacePath: "/workspace",
      exitCode: 0,
      signal: null,
      endedAt: 2,
      terminationKind: "expected",
      runtimeGeneration: 1,
      uptimeMs: 1,
      stderrLineCount: 0,
    });
    expect(hostAgentProcessExitedResponseSchema.parse(exited(LEGACY)).provider).toBe(
      ANET_ONE_AGENT_RUNTIME_ID,
    );
    // 旧 Host 附带的命令、退出码与 stderr 字段被忽略，只保留资源管理器需要的进程登记。
    expect(
      hostAgentProcessExitedResponseSchema.parse({
        ...exited(ANET_ONE_AGENT_RUNTIME_ID),
        stderrTail: ["Error: boom"],
      }),
    ).toEqual({
      type: "agent-process-exited",
      pid: 42,
      provider: ANET_ONE_AGENT_RUNTIME_ID,
      workspacePath: "/workspace",
    });
    expect(hostAgentProcessSpawnedResponseSchema.parse(spawned(ANET_ONE_AGENT_RUNTIME_ID))).toEqual(
      {
        type: "agent-process-spawned",
        pid: 42,
        provider: ANET_ONE_AGENT_RUNTIME_ID,
        workspacePath: "/workspace",
        startedAt: 1,
      },
    );
  });
});
