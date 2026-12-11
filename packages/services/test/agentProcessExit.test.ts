import { describe, expect, it } from "vitest";
import {
  classifyAgentProcessExitCause,
  redactAgentDiagnosticSecrets,
} from "../src/anet-one-agent/agentProcessExit.js";
import { createAgentStderrTail } from "../src/anet-one-agent/agentStderrCollector.js";

const NATIVE_OOM_EXIT_CODE = 3758096392; // 0xE0000008

describe("agent process exit cause", () => {
  it("classifies the Windows native allocation failure exit code as out of memory", () => {
    expect(classifyAgentProcessExitCause(NATIVE_OOM_EXIT_CODE)).toBe("native_out_of_memory");
    // 有符号 int32 形式的同一个 DWORD。
    expect(classifyAgentProcessExitCause(-536870904)).toBe("native_out_of_memory");
    for (const exitCode of [null, undefined, 0, 1, 137, 0xc0000005, 0x40010004]) {
      expect(classifyAgentProcessExitCause(exitCode)).toBeUndefined();
    }
  });
});

describe("agent stderr redaction", () => {
  it("removes bearer tokens, basic credentials, cookie segments and bare keys", () => {
    const lines = [
      "  Authorization: Bearer fake-bearer-value-0001",
      "  Proxy-Authorization: Basic fake-basic-value-0002",
      "  cookie: session=fake-cookie-a; refresh=fake-cookie-b",
      '{"headers":{"cookie":"sid=fake-cookie-c"},"code":"ECONNRESET"}',
      "password=fake-password-0003 token: 'fake-token-0004'",
      "key sk-fakeapikeyvalue000000000005 rejected",
    ];
    const redacted = lines.map(redactAgentDiagnosticSecrets).join("\n");
    for (const secret of [
      "fake-bearer-value-0001",
      "fake-basic-value-0002",
      "fake-cookie-a",
      "fake-cookie-b",
      "fake-cookie-c",
      "fake-password-0003",
      "fake-token-0004",
      "fakeapikeyvalue000000000005",
    ]) {
      expect(redacted).not.toContain(secret);
    }
    // 引号内的 cookie 只替换到闭合引号，同一行后面的错误码保留。
    expect(redacted).toContain('"code":"ECONNRESET"');
  });

  it("leaves already redacted text unchanged", () => {
    for (const line of [
      "  Authorization: Bearer fake-bearer-value-0005",
      "  cookie: a=fake-cookie-d; b=fake-cookie-e",
      "  'set-cookie': [ 'sid=fake-cookie-f; Path=/' ],",
    ]) {
      const once = redactAgentDiagnosticSecrets(line);
      expect(redactAgentDiagnosticSecrets(once)).toBe(once);
    }
  });

  it("redacts every stderr line kept for the local exit log", () => {
    const tail = createAgentStderrTail();
    tail.append("Error: request failed");
    tail.append("  Authorization: Bearer fake-bearer-value-0006");
    const snapshot = tail.snapshot();
    expect(snapshot.lineCount).toBe(2);
    expect(snapshot.tail.join("\n")).not.toContain("fake-bearer-value-0006");
  });
});
