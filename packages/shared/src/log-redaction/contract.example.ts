import { isTokenCountKeyName, sanitizeSensitiveLogChunk } from "./contract.js";

// 计数键白名单逐个列出：用量计数是计数键，refreshTokens 这类凭据名不是。
export const tokenCountKeyExample: readonly boolean[] = [
  isTokenCountKeyName("usageInputTokens"),
  isTokenCountKeyName("refreshTokens"),
];

// 手动导出的日志脱敏：只删凭据，保留 message 和 URL 路径；缺 END 的私钥只删到本行末尾。
export const exportedLogExample: string = sanitizeSensitiveLogChunk(
  [
    JSON.stringify({ message: "GET https://api.example.com/v1/chat?access_token=abc", token: "x" }),
    // 使用 FAKE_SECRET 占位标记测试缺 END 的单行私钥头脱敏，避免触发开源私钥门禁。
    "-----BEGIN RSA PRIVATE KEY----- FAKE_SECRET truncated",
    "[2026-12-01 19:38:37.000] [info] next line kept",
  ].join("\n"),
);
