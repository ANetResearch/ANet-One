# Usage Stats E2E Coverage Matrix

本矩阵追踪 Usage Stats E2E Case Catalog 中 App Usage 的行为合同。使用统计只展示应用本地用量；
`existing-partial` 只表示现有 spec 命中部分断言，不等于 case 已覆盖。

## 候选 spec 分组

| Spec abbreviation | Candidate path | Cases | Timing | Status |
| --- | --- | --- | --- | --- |
| `UA` | `test/e2e/usage-stats/application/usage-stats-app-usage.test.ts` | US-AU-01..05 | fast-text | formal-green |
| `remote-invariant` | existing desktop shared-host/attachment tests | US-CM-03 | deterministic architecture tests | green |

## 行为覆盖状态

| Area | Cases | UI automation | Runtime/service evidence | Formal | Coverage status |
| --- | --- | --- | --- | --- | --- |
| App Usage | US-AU-01..05 | 2 tests / 5 case IDs green | focused tests + SQLite fixture | formal | covered |
| Compatibility/invariants | US-CM-03 | — | shared-host/attachment 3 files / 20 tests green | mixed | representative-covered |

## 已验证运行证据

| Run ID | Result | Scope |
| --- | --- | --- |
| `usage-app-coverage-green-20260817` | 2/2 pass，renderer/main/host/CLI coverage 产物完整 | US-AU-01..05 |
| `remote-shared-host-invariant-20260817` | 3 files / 20 tests pass | D1：手机复用 Window Host、可信 `web-remote-replayable` attachment 与生命周期隔离 |
| `usage-app-formal-20260817` | 1 formal spec / 2 tests pass | 不带 manual-review 开关执行 US-AU-01..05，证明晋升后的默认正式入口 |

最终专项核心文件行覆盖率：`AppUsagePanel` 97.22%、`UsageHeatmap` 96.70%、`UsageHeatmapCells` 100%、
`UsageStatsErrorNotice` 80%。未把整个 UI Renderer 的 20% 左右全仓启动覆盖率误报为本分支专项覆盖率。

## Coverage 采集合同

1. 使用 `ANET_ONE_E2E_COVERAGE=1` 采集 renderer/main/host/CLI 四运行域，任一相关域为
   `incomplete` 时不得报告覆盖率完成。
2. 以 `origin/staging...HEAD` 的可执行变更为目标，docs、tests、类型声明和 `.gitignore` 不进入
   changed-code 分母。
3. 优先补齐用户可观察、高风险的 changed line/function/branch；不可稳定触达的纯防御分支记录原因，
   不为数字制造脆弱 GUI 操作。
4. 四域独立报告，不把 renderer 与 host/CLI 百分比相加。
5. 每轮保留 artifact run id、case pass/fail、四域完整性、相关变更文件的未命中列表。

## 用户剪枝确认

| Decision | Proposed answer | Status |
| --- | --- | --- |
| D1 Desktop 是否完整覆盖，手机 `/remote` 只验证 shared-host 不变量 | yes | answered 2026-08-17 |
| D3 日期/mapper 极端组合以 focused tests 为主，不复制成 GUI E2E | yes | answered 2026-08-17 |
| D4 viewport/theme/locale 各一条代表样本，不做全组合 | yes | answered 2026-08-17 |

用户已确认 D1、D3、D4。App Usage 于 2026-08-17 经用户确认人工 review 后晋升，
继续使用隔离 SQLite fixture，不依赖 provider replay。
