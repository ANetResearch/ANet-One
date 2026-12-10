import { describe, expect, it } from "vitest";
import { normalizePrintableHeaderValue } from "../src/runtime-platform-headers.js";

describe("normalizePrintableHeaderValue", () => {
  it("keeps printable ASCII values and drops empty or non-printable ones", () => {
    expect(normalizePrintableHeaderValue(" 4.2.0 ")).toBe("4.2.0");
    expect(normalizePrintableHeaderValue("")).toBeUndefined();
    expect(normalizePrintableHeaderValue("  ")).toBeUndefined();
    expect(normalizePrintableHeaderValue("4.2\u00010")).toBeUndefined();
    expect(normalizePrintableHeaderValue(undefined)).toBeUndefined();
  });
});
