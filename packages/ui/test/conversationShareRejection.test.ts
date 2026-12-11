import { describe, expect, it } from "vitest";
import {
  classifyConversationShareError,
  conversationShareArtifactUploadDataSchema,
} from "@anet-one/shared";
import {
  conversationShareErrorRequiresChange,
  resolveConversationSharePublishErrorMessageId,
} from "@/lib/conversationShareError.js";

const upload = {
  artifact_id: "share-artifact-1",
  size_bytes: 8,
  sha256: "a".repeat(64),
  status: "uploaded",
} as const;

describe("conversation share rejections", () => {
  it("accepts an upload acknowledgement with or without extra service fields", () => {
    expect(conversationShareArtifactUploadDataSchema.parse(upload)).toEqual(upload);
    // 旧版本服务端多带的字段被忽略，不让上传失败。
    expect(
      conversationShareArtifactUploadDataSchema.parse({ ...upload, safety_status: "pending" }),
    ).toEqual(upload);
  });

  it("shows a refusal with a code the client does not know as a generic failure that can be retried", () => {
    const kind = classifyConversationShareError(422, 3216);
    expect(kind).toBe("unknown");
    expect(resolveConversationSharePublishErrorMessageId({ kind, status: 422, code: 3216 })).toBe(
      "conversationShare.publishFailed",
    );
    expect(conversationShareErrorRequiresChange(3216)).toBe(false);
  });

  it("does not treat any confirm answer as a state to wait for", () => {
    expect(classifyConversationShareError(409, 3215)).toBe("unknown");
    expect(classifyConversationShareError(503, 3217)).toBe("service_unavailable");
  });

  it("still requires a change after a structural or content rejection", () => {
    for (const code of [3205, 3207, 3208, 3209]) {
      expect(conversationShareErrorRequiresChange(code)).toBe(true);
    }
  });
});
