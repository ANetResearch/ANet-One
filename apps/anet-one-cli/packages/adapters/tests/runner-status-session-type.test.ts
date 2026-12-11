import { describe, expect, it } from "vitest";
import { resolveModelRequestSessionType } from "../src/model/runner-status.js";

describe("resolveModelRequestSessionType", () => {
  it.each(["main", "subagent", "side_chat", "other"] as const)(
    "keeps the explicit host type %s",
    (sessionType) => {
      expect(resolveModelRequestSessionType(sessionType)).toBe(sessionType);
    },
  );

  it("falls back to other when the caller sets no type", () => {
    expect(resolveModelRequestSessionType(undefined)).toBe("other");
  });

  it("falls back safely when an untyped caller provides an invalid value", () => {
    expect(resolveModelRequestSessionType("invalid" as never)).toBe("other");
  });
});
