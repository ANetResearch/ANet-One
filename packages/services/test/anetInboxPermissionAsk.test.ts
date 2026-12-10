import { describe, expect, it } from "vitest";
import {
  classifyToolCall,
  clipUtf8,
  permissionAskOf,
  permissionThreadOf,
  raiseRating,
} from "../src/anet-inbox/permissionAsk.js";

/* 权限请求到 Inbox 请求的映射（specs/anet-inbox-link.md「Permission bridge」）。
   评级用例逐条取自 Inbox 的 internal/risk/risk_test.go，详情格式取自 internal/hooks。 */

describe("tool call rating (Inbox internal/risk)", () => {
  const cases: Array<[string, Record<string, unknown>, number, string]> = [
    ["Bash", { command: "git status" }, 0, "read"],
    ["Bash", { command: "ls -la firmware" }, 0, "read"],
    ["Bash", { command: "make flash PORT=/dev/ttyUSB0" }, 1, "exec"],
    ["Bash", { command: "go test ./..." }, 1, "exec"],
    ["Bash", { command: "ls > out.txt" }, 1, "exec"],
    ["Bash", { command: "rm -rf build" }, 2, "delete"],
    ["Bash", { command: "git push origin main" }, 2, "send"],
    ["Bash", { command: "sudo apt install x" }, 2, "exec"],
    ["Bash", { command: "curl -X POST https://example.com -d @f" }, 2, "send"],
    ["Bash", { command: "cat ~/.ssh/id_ed25519" }, 2, "read"],
    ["Bash", { command: "npm publish" }, 2, "send"],
    ["Edit", { file_path: "/home/dev/project/main.go" }, 1, "write"],
    ["Write", { file_path: "/home/u/.ssh/config" }, 2, "write"],
    ["Write", { file_path: "/srv/app/.env" }, 2, "write"],
    ["Read", { file_path: "/srv/app/README.md" }, 0, "read"],
    ["Read", { file_path: "/srv/app/server.key" }, 2, "read"],
    ["mcp__slack__send_message", {}, 2, "send"],
    ["mcp__github__list_issues", {}, 1, "other"],
  ];
  it.each(cases)("%s %j is rated %i %s", (tool, input, risk, category) => {
    const rating = classifyToolCall(tool, input);
    expect({ risk: rating.risk, category: rating.category }).toEqual({ risk, category });
  });

  it("builds the one-line summary and reason of each tool family", () => {
    expect(classifyToolCall("Bash", { command: "  rm -rf\n  build " })).toEqual({
      risk: 2,
      category: "delete",
      summary: "Bash: rm -rf build",
      reason: "destructive, outbound or privileged command",
    });
    expect(classifyToolCall("Grep", { pattern: "TODO", path: "src" })).toMatchObject({
      risk: 0,
      summary: "Grep srcTODO",
    });
    expect(classifyToolCall("NotebookEdit", { notebook_path: "/w/a.ipynb" })).toMatchObject({
      risk: 1,
      summary: "NotebookEdit /w/a.ipynb",
    });
    expect(classifyToolCall("ApplyPatch", { patch: "..." })).toEqual({
      risk: 1,
      category: "other",
      summary: "ApplyPatch",
      reason: "",
    });
    expect(classifyToolCall("Bash", null)).toMatchObject({ risk: 1, summary: "Bash: " });
  });

  it("lets the agent's own rating raise the risk but never lower it", () => {
    const base = { risk: 1, category: "write", summary: "Edit a.c", reason: "" };
    expect(raiseRating(base, 2)).toEqual({ ...base, risk: 2, reason: "rated 2 by the agent" });
    expect(raiseRating({ ...base, risk: 2, reason: "x" }, 0).risk).toBe(2);
    expect(raiseRating(base, 3)).toEqual(base);
  });
});

describe("Inbox request body", () => {
  it("clips by UTF-8 bytes at a character boundary with an ellipsis", () => {
    expect(clipUtf8("abc", 3)).toBe("abc");
    expect(clipUtf8("abcdef", 5)).toBe("ab…");
    // 「设」占 3 字节：截断点落在字符中间时退到字符起点，结尾空白去掉。
    expect(clipUtf8("a 设备", 6)).toBe("a…");
    expect(clipUtf8("abcdef", 2)).toBe("");
  });

  it("names the thread after the workspace when that is a valid token", () => {
    expect(permissionThreadOf("/home/owner/firmware")).toBe("anet-one:firmware");
    expect(permissionThreadOf("/home/owner/my project")).toBe("anet-one");
    expect(permissionThreadOf("/home/owner/a-very-long-workspace-directory-name")).toBe("anet-one");
  });

  it("maps a permission request like the terminal agent hook does", () => {
    expect(
      permissionAskOf({
        toolName: "Bash",
        input: { command: "git push origin main", description: "Publish" },
        riskLevel: "medium",
        workspacePath: "/home/owner/firmware",
      }),
    ).toEqual({
      text: "Bash: git push origin main",
      thread: "anet-one:firmware",
      agent: "ANet One",
      risk: 2,
      category: "send",
      reason: "destructive, outbound or privileged command",
      detail:
        'cwd=/home/owner/firmware\n{"command":"git push origin main","description":"Publish"}',
      source: "anet-one",
    });
  });

  it("treats a critical runtime rating as high risk and keeps the body within contract limits", () => {
    const body = permissionAskOf({
      toolName: "Bash",
      input: { command: `echo ${"x".repeat(9000)}` },
      riskLevel: "critical",
      workspacePath: "/w",
    });
    expect(body.risk).toBe(2);
    expect(body.reason).toBe("rated 2 by the agent");
    expect(Buffer.byteLength(body.text, "utf8")).toBeLessThanOrEqual(4000);
    expect(body.text.endsWith("…")).toBe(true);
    expect(Buffer.byteLength(body.detail ?? "", "utf8")).toBeLessThanOrEqual(4096);
    expect(body.detail?.startsWith("cwd=/w\n")).toBe(true);
  });
});
