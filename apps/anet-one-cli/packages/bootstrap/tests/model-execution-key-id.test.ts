import { describe, expect, it } from "vitest";
import { anetOneSessionSendParamsSchema } from "@anet-one/shared";
import { createModelExecutionContext } from "../src/anet-one-protocol/model-execution.js";

describe("请求期 Key ID 执行上下文", () => {
  it("协议与冻结投影保留真实 ID，不将其加入模型 Header", async () => {
    const requestAuth = {
      apiKey: "request-key",
      apiKeyId: "real-key-id",
      accountScope: "a".repeat(64),
    };
    const execution = createModelExecutionContext(
      anetOneSessionSendParamsSchema.shape.modelExecution
        .unwrap()
        .parse({ selectionScope: "execution", requestAuth }),
    );
    const value = await execution.requestDependencies?.requestAuth?.source?.resolve({
      attempt: 1,
      providerId: "provider-a",
      modelId: "model-a",
    });
    expect(value).toEqual(requestAuth);
    expect(Object.isFrozen(value)).toBe(true);
  });
});
