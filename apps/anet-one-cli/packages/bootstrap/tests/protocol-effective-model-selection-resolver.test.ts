import { describe, expect, it, vi } from "vitest";
import { resolveEffectiveModelSelection, type ModelSelection } from "@anet-one/provider";
import { createProtocolEffectiveModelSelectionResolver } from "../src/anet-one-protocol-entrypoint.js";

const PROVIDER = "custom-provider";

function model(modelId: string, values: string[]) {
  return { modelId, config: { optionSpecs: { reasoningLevel: { values } } } };
}

/** 用真实的 resolveEffectiveModelSelection 驱动 getView，只替换 Registry 快照。 */
function createFacade() {
  const registry = {
    revision: 1,
    providers: [
      {
        providerId: PROVIDER,
        config: { visibility: "visible" },
        models: [
          model("model-pro", ["low", "high", "max"]),
          model("model-flash", ["low", "high"]),
          model("no-levels", []),
        ],
      },
    ],
  };
  const getView = vi.fn(
    (_default?: ModelSelection, _revision?: number, input?: { selection: ModelSelection | null }) =>
      ({
        revision: registry.revision,
        providers: registry.providers,
        ...resolveEffectiveModelSelection({
          selection: input?.selection ?? null,
          registry: registry as never,
        }),
      }) as never,
  );
  return { getView };
}

describe("Agent 的模型解析能力（anet-one-protocol 入口注入）", () => {
  const flash = { providerId: PROVIDER, modelId: "model-flash" };

  it("不补档位：缺档位照旧回 reasoning-level-missing（用户已存的显式选择）", () => {
    const facade = createFacade();
    const resolve = createProtocolEffectiveModelSelectionResolver(facade);
    expect(resolve(flash)).toEqual({
      effectiveSelection: flash,
      selectionIssue: "reasoning-level-missing",
    });
    expect(facade.getView).toHaveBeenCalledTimes(1);
  });

  it("已带档位时不改档位", () => {
    const resolve = createProtocolEffectiveModelSelectionResolver(createFacade());
    const selection = { ...flash, options: { reasoningLevel: "low" } };
    expect(resolve(selection)).toEqual({
      effectiveSelection: selection,
      selectionIssue: undefined,
    });
  });

  it("模型不存在或没有可选档位：不伪造档位，问题原样返回", () => {
    const resolve = createProtocolEffectiveModelSelectionResolver(createFacade());
    expect(resolve({ providerId: PROVIDER, modelId: "missing" })).toEqual({
      effectiveSelection: null,
      selectionIssue: "model-not-found",
    });
    expect(resolve({ providerId: PROVIDER, modelId: "no-levels" }).selectionIssue).toBe(
      "reasoning-level-missing",
    );
  });
});
