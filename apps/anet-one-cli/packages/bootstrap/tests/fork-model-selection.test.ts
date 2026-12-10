// 会话派生（分叉 / 编辑前分叉）的常驻 Selection 推导回归。
// 旧加速轮的分叉点消息记录的是已移除加速卡的单轮执行 Selection，不能当成会话选型继承给 child。
import { describe, expect, it } from "vitest";
import {
  cloneModelSelection,
  derivedSessionModelSelection,
  modelSelectionWithOptionFallback,
} from "../src/anet-one-protocol/fork-model-selection.js";

const LEGACY_HIGHSPEED_PROVIDER_IDS = [
  "account:alpha-highspeed-card",
  "account:beta-highspeed-card",
] as const;

const sessionSelection = {
  providerId: "custom-provider",
  modelId: "model-main",
  options: { reasoningLevel: "high" },
};

describe("派生会话的常驻 Selection", () => {
  it("分叉点是旧加速轮时退回父会话常驻 Selection，不继承加速 Provider", () => {
    for (const providerId of LEGACY_HIGHSPEED_PROVIDER_IDS) {
      const derived = derivedSessionModelSelection(
        { providerId, modelId: "model-fast", options: { reasoningLevel: "max" } },
        sessionSelection,
      );

      // 加速轮从未改写会话常驻 Selection，它就是用户的原模型。
      expect(derived).toEqual(sessionSelection);
      expect(derived).not.toBe(sessionSelection);
    }
  });

  it("父会话也没有常驻 Selection 时宁可留空，也不把加速 Provider 写进 child", () => {
    expect(
      derivedSessionModelSelection(
        { providerId: LEGACY_HIGHSPEED_PROVIDER_IDS[0], modelId: "model-fast" },
        undefined,
      ),
    ).toBeUndefined();
  });

  it("普通分叉点继承消息选型，缺失推理档位时回落会话档位", () => {
    expect(
      derivedSessionModelSelection(
        { providerId: "provider-a", modelId: "model-a", options: { reasoningLevel: "low" } },
        sessionSelection,
      ),
    ).toEqual({
      providerId: "provider-a",
      modelId: "model-a",
      options: { reasoningLevel: "low" },
    });
    expect(
      derivedSessionModelSelection(
        { providerId: "provider-a", modelId: "model-a" },
        sessionSelection,
      ),
    ).toEqual({
      providerId: "provider-a",
      modelId: "model-a",
      options: { reasoningLevel: "high" },
    });
  });

  it("分叉点消息没有选型事实时按会话常驻 Selection 派生", () => {
    expect(derivedSessionModelSelection(undefined, sessionSelection)).toEqual(sessionSelection);
    expect(derivedSessionModelSelection(undefined, undefined)).toBeUndefined();
  });
});

describe("Selection 复制原语", () => {
  it("cloneModelSelection 不与源共享 options 引用", () => {
    const cloned = cloneModelSelection(sessionSelection);
    expect(cloned).toEqual(sessionSelection);
    expect(cloned?.options).not.toBe(sessionSelection.options);
    expect(cloneModelSelection(undefined)).toBeUndefined();
  });

  it("modelSelectionWithOptionFallback 无回落值时保留请求的模型身份", () => {
    expect(modelSelectionWithOptionFallback({ providerId: "p", modelId: "m" }, undefined)).toEqual({
      providerId: "p",
      modelId: "m",
    });
  });
});
