import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { ANET_ONE_AGENT_PROVIDER, encodeCustomModelValue } from "@anet-one/shared";
import { TID_CHAT_MODEL_SELECT_TRIGGER } from "@anet-one/shared/test-ids";
import { getE2EAppDataPaths } from "./desktop-app.js";
import { getUpstreamApiKey } from "./upstream-provider.js";
import { waitForSqliteTable } from "./e2e-sqlite-readiness.js";
import { resolveSeededReplayBaseUrl } from "./custom-openai-provider-store.js";
import {
  restartIntoWorkspacePreservingProfile as restartIntoWorkspacePreservingProfileFixture,
  restartIntoWorkspaceRestoringPreferences,
  type ModelProviderRestartOptions,
} from "./model-provider-restart-runtime.js";
import {
  seedPersonalProviderConfig,
  type PersonalProviderConfigSeed,
  type SeedReplayProviderModel,
} from "./model-provider-restart-config.js";

const paths = getE2EAppDataPaths();
async function currentComposerRecentKey(): Promise<string> {
  return browser.execute((workspacePath) => {
    // 首次草稿可能尚无导航缓存；直接读当前草稿 owner，不能用旧 workspace 键或猜测项目。
    const state = (
      window as Window & {
        __anetOneSessionStoreE2E?: {
          getState(): { workspaces: Record<string, { draftProjectId?: string | null }> };
        };
      }
    ).__anetOneSessionStoreE2E?.getState().workspaces[workspacePath];
    if (!state) throw new Error(`当前工作区草稿状态未就绪: ${workspacePath}`);
    return `anet-one-composer-recent:v2:${JSON.stringify(["desktop", "local", state.draftProjectId ?? null])}`;
  }, paths.workspace);
}

export { seedTurboAgentStartupModel } from "./model-provider-restart-runtime.js";

export async function seedReplayProvider(params: {
  apiFormat?: PersonalProviderConfigSeed["apiFormat"];
  apiKey?: string;
  baseURL?: string;
  enabled?: boolean;
  id: string;
  models: readonly SeedReplayProviderModel[];
  name: string;
  templateId?: string;
}) {
  const baseURL = params.baseURL ?? (await resolveSeededReplayBaseUrl());
  if (!baseURL) {
    throw new Error("没有可用 replay Base URL，无法 seed model provider restart case");
  }
  const provider: PersonalProviderConfigSeed = {
    id: params.id,
    label: params.name,
    ...(params.templateId ? { templateId: params.templateId } : {}),
    apiFormat: params.apiFormat ?? "openai-chat-completions",
    apiKey: params.apiKey ?? getUpstreamApiKey(),
    baseURL,
    enabled: params.enabled ?? true,
    models: params.models.map((input) =>
      typeof input === "string"
        ? { id: input }
        : {
            contextWindow: input.contextWindow,
            id: input.id,
            maxOutputTokens: input.maxOutputTokens ?? input.limit?.output,
            // 保留场景声明的档位，避免退回 disabled 后拒绝已保存的 high/max 偏好。
            reasoningLevel: input.reasoningLevel,
          },
    ),
  };
  await seedPersonalProviderConfig(paths.configFile, provider);
}

export async function seedPersistedModelSelection(params: {
  modelId: string;
  providerId: string;
  reasoningLevel: string;
}) {
  const key = await currentComposerRecentKey();
  await browser.execute(
    (recentKey, selection, appProvider) => {
      const previous = JSON.parse(window.localStorage.getItem(recentKey) ?? "{}");
      window.localStorage.setItem(
        recentKey,
        JSON.stringify({
          ...previous,
          modelSelection: {
            providerId: selection.providerId,
            modelId: selection.modelId,
            options: { reasoningLevel: selection.reasoningLevel },
          },
        }),
      );
      window.localStorage.setItem("anet-one-last-agent-provider", appProvider);
    },
    key,
    params,
    ANET_ONE_AGENT_PROVIDER,
  );
}

export async function readLastSelectedAgentConfig() {
  const key = await currentComposerRecentKey();
  return await browser.execute((recentKey) => {
    const raw = window.localStorage.getItem(recentKey);
    if (!raw) return null;
    const recent: unknown = JSON.parse(raw);
    // Recent 扩展为模型与权限并列保存；重启断言同时兼容旧的纯模型种子。
    const record = recent && typeof recent === "object" && !Array.isArray(recent) ? recent : null;
    const selection =
      record && "modelSelection" in record ? record.modelSelection : (record ?? recent);
    const candidate =
      selection && typeof selection === "object" && !Array.isArray(selection)
        ? (selection as {
            providerId?: unknown;
            modelId?: unknown;
            options?: { reasoningLevel?: unknown };
          })
        : null;
    if (
      !candidate ||
      typeof candidate.providerId !== "string" ||
      typeof candidate.modelId !== "string" ||
      candidate.providerId.length === 0 ||
      candidate.modelId.length === 0
    ) {
      return null;
    }
    return {
      schemaVersion: 1,
      model: `${candidate.providerId}/${candidate.modelId}`,
      thoughtLevel: candidate.options?.reasoningLevel ?? null,
    };
  }, key);
}

export async function seedGlobalAgentReasoningLevel(thoughtLevel: string) {
  const databasePath = join(paths.storageRoot, "cli", "db", "db.sqlite");
  // Bug 根因：workspace UI ready 不代表 Agent DB migration ready；直接打开 writable DB
  // 会在父目录尚未创建时报 unable to open，甚至可能抢先生成缺少 schema 的空库。
  await waitForSqliteTable(databasePath, "local_setting");
  const db = new DatabaseSync(databasePath);
  const now = Date.now();
  try {
    db.exec("pragma busy_timeout = 5000");
    // Bug 根因：同一 spec 内 Agent SQLite 会跨 case 保留上一条显式 thought，
    // 只 seed renderer localStorage 不能隔离跨模型默认值。这里固定 Agent 侧前置状态，
    // 避免上一条 case 的显式档位泄漏到下一条。
    db.prepare(`
      insert into local_setting (
        scope, scope_id, namespace, key, value, schema_version, time_created, time_updated
      ) values (?, ?, ?, ?, ?, ?, ?, ?)
      on conflict(scope, scope_id, namespace, key) do update set
        value = excluded.value,
        schema_version = excluded.schema_version,
        time_updated = excluded.time_updated
    `).run(
      "user",
      "default",
      "model",
      "reasoningLevel",
      JSON.stringify({ level: thoughtLevel }),
      1,
      now,
      now,
    );
  } finally {
    db.close();
  }
}

export async function restartIntoWorkspace(options: ModelProviderRestartOptions = {}) {
  await restartIntoWorkspaceRestoringPreferences(paths.workspace, options);
}

export async function restartIntoWorkspacePreservingProfile() {
  await restartIntoWorkspacePreservingProfileFixture(paths.workspace);
}

export async function waitForSelectedModel(providerId: string, modelId: string) {
  const expected = encodeCustomModelValue(providerId, modelId);
  const recentKey = await currentComposerRecentKey();
  let actual: string | null = null;
  let storedConfig: string | null = null;
  try {
    await browser.waitUntil(
      async () => {
        const snapshot = await browser.execute(
          (value, triggerTestId, key) => {
            const trigger = document.querySelector<HTMLElement>(`[data-testid="${triggerTestId}"]`);
            return {
              actual: trigger?.dataset.modelCurrentValue ?? null,
              matched: trigger?.dataset.modelCurrentValue === value,
              storedConfig: window.localStorage.getItem(key),
            };
          },
          expected,
          TID_CHAT_MODEL_SELECT_TRIGGER,
          recentKey,
        );
        actual = snapshot.actual;
        storedConfig = snapshot.storedConfig;
        return snapshot.matched;
      },
      {
        timeout: 30000,
        timeoutMsg: `toolbar 没有选择 ${expected}`,
      },
    );
  } catch (error) {
    throw new Error(
      `toolbar 没有选择 ${expected}，actual=${actual}，storedConfig=${storedConfig}`,
      { cause: error },
    );
  }
}
