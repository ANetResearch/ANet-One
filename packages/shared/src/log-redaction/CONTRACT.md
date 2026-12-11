# 日志脱敏契约

纯函数模块，不做 IO、不持有状态：

- `sanitizeSensitiveLogChunk(chunk)`：桌面端手动导出（`exportLogs.ts`）的日志脱敏，输入由完整行组成的文本块。
- `redactPrivateKeyBlocks(text, placeholder)`：私钥块删除。
- `isTokenCountKeyName(key)`：计数键白名单，判断键名是不是模型用量或预算的计数字段。桌面端手动导出
  （`exportLogs.ts`）和 CLI 写盘脱敏共用这一份，不在各处另写计数键规则。

不变量：

- 日志脱敏只删敏感键值、Bearer、令牌 query、连接串口令和私钥块，保留日志行、正文字段和 URL 路径，
  占位符 `***REDACTED***`。
- 私钥块有 END 删到 END，没有 END 只删到本行末尾，不能吞掉后面的文本。
- 计数键白名单逐个列出，不放行任意 `*tokens`；白名单里的键不算敏感键。
- 已解析 JSON 里敏感键下的布尔和 `null` 保留，其他值（包括数字口令）删除；文本里的 `key=value` 只按键名判断。
