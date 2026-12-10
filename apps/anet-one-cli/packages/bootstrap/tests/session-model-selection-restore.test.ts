// 会话常驻 Selection 的恢复回归。
// 旧版分叉把分叉点的加速卡选型写进 child 的 runtime/model_selection entry；加速卡已移除，
// 这类会话恢复后会常驻在不存在的 `account:*-highspeed-card` 上，UI 模型选择器一片空白。
import { describe, expect, it } from "vitest";
import {
  SESSION_ENTRY_MODEL_SELECTION,
  type SessionEntryInfo,
  type SessionId,
  type SessionStorePort,
} from "@anet-one/contracts";
import { readSessionModelSelection } from "../src/app/session-store.js";
import { createTestProviderRegistry } from "./helpers/registry-backed-test-app.js";

const SESSION_ID = "sess_restore" as SessionId;
const LEGACY_HIGHSPEED_PROVIDER_IDS = [
  "account:alpha-highspeed-card",
  "account:beta-highspeed-card",
] as const;

function storeWithEntryData(data: unknown): Pick<SessionStorePort, "sessionEntries"> {
  const entry = {
    id: `${SESSION_ID}:runtime-model-selection`,
    sessionID: SESSION_ID,
    type: SESSION_ENTRY_MODEL_SELECTION,
    time: { created: 1, updated: 1 },
    data,
  } as SessionEntryInfo;
  return { sessionEntries: async () => [entry] } as Pick<SessionStorePort, "sessionEntries">;
}

describe("恢复会话常驻 Selection", () => {
  it("丢弃持久化的旧加速卡选型，让会话回到未绑定", async () => {
    for (const providerId of LEGACY_HIGHSPEED_PROVIDER_IDS) {
      await expect(
        readSessionModelSelection(
          storeWithEntryData({
            providerId,
            modelId: "model-pro",
            options: { reasoningLevel: "max" },
          }),
          SESSION_ID,
        ),
      ).resolves.toBeUndefined();
    }
  });

  it("普通选型原样恢复", async () => {
    await expect(
      readSessionModelSelection(
        storeWithEntryData({
          providerId: "custom-provider",
          modelId: "model-pro",
          options: { reasoningLevel: "max" },
        }),
        SESSION_ID,
      ),
    ).resolves.toEqual({
      providerId: "custom-provider",
      modelId: "model-pro",
      options: { reasoningLevel: "max" },
    });
  });

  it("档位非法走模型身份兜底时同样过滤旧加速卡", async () => {
    // 兜底分支只捞 providerId/modelId，旧加速 Provider 不能借这条路径复活。
    await expect(
      readSessionModelSelection(
        storeWithEntryData({
          providerId: "account:beta-highspeed-card",
          modelId: "model-pro",
          options: { reasoningLevel: 3 },
        }),
        SESSION_ID,
      ),
    ).resolves.toBeUndefined();
    await expect(
      readSessionModelSelection(
        storeWithEntryData({
          providerId: "custom-provider",
          modelId: "model-pro",
          options: { reasoningLevel: 3 },
        }),
        SESSION_ID,
      ),
    ).resolves.toEqual({ providerId: "custom-provider", modelId: "model-pro" });
  });

  it("已下线账号 Provider 的选型原样恢复、不改写，Registry 判为模型不可用", async () => {
    // 迁移 0020 会把旧 Coding Plan 选择写成 account:*；账号 Provider 已下线，不再映射到任何
    // 现存 Provider，恢复后由 Registry 判为 provider-not-found，由用户重新选择模型。
    const stored = {
      providerId: "account:retired-coding-plan",
      modelId: "model-pro",
      options: { reasoningLevel: "max" },
    };
    const restored = await readSessionModelSelection(storeWithEntryData(stored), SESSION_ID);
    expect(restored).toEqual(stored);
    expect(
      createTestProviderRegistry([
        { providerId: "custom-provider", modelId: "model-pro" },
      ]).validateSelection(restored!),
    ).toEqual({ ok: false, code: "provider-not-found", providerId: stored.providerId });
  });

  it("没有 entry 时返回空", async () => {
    await expect(
      readSessionModelSelection({ sessionEntries: async () => [] }, SESSION_ID),
    ).resolves.toBeUndefined();
    await expect(readSessionModelSelection({}, SESSION_ID)).resolves.toBeUndefined();
  });
});
