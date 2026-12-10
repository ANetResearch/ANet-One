# Model Provider Restart E2E Cases

## Feature scope

本组 case 固定桌面端本地 `desktop-continuous` 下的模型选择恢复边界：App 重启后应恢复用户最后实际使用且仍可用的完整
Provider/Model/Reasoning Selection。

## State authority

```text
Provider Family Connection Selection
          |
          +-----------------------+
                                  |
Persisted Model Selection         |
├─ providerId                     |
├─ modelId                        |
└─ options.reasoningLevel         |
          +-----------------------+
                                  v
                 App 冷启动 -> Selection View
                                  |
                                  v
                       deferred draft -> 首发请求
```

- 测试通过 `seedPersistedModelSelection(...)` 一次写入完整元组；
- 禁止分两次写 model 和 reasoning，避免构造用户不可能产生的撕裂状态；
- Provider 与模型是否仍可用由正式 Resolver/Registry/Selection View 判断；
- Toolbar 只提供 UI 证据，实际首发请求仍负责证明执行身份。

## Accepted cases


| Catalog      | Case                                        | Setup                                                                    | Action                            | Assertions / evidence                              | Status   |
| ------------ | ------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------- | -------------------------------------------------- | -------- |
| I25 / MP-R01 | 重启保留可用 DeepSeek                       | 完整 persisted selection 指向可用 DeepSeek                               | 重启 App                          | toolbar、deferred draft、首发请求均为 DeepSeek     | covered  |
| I35 / MP-T01 | Turbo off 重启保持二态                      | 完整 persisted selection 为 Turbo/off                                    | 重启 App                          | toolbar/draft 为 Turbo；思考选项只有 off/enabled   | accepted |
| I36 / MP-T02 | Turbo enabled 重启并首发                    | 完整 persisted selection 为 Turbo/enabled                                | 重启并发送                        | toolbar/draft/request 均为 Turbo + enabled         | accepted |
| I37 / MP-T03 | Turbo 二态连续切换                          | Turbo deferred draft                                                     | off→enabled→off                   | 模型不横跳；选项始终为二态                         | accepted |
| I38 / MP-T04 | 隔离 workspace default 迟到回包             | Turbo deferred draft                                                     | 切换 reasoning 后等待异步配置同步 | draft 能力不被其它模型污染                         | accepted |
| I39 / MP-T05 | GLM-5.2 切 Turbo 原子更新能力               | 当前 GLM-5.2 三态草稿                                                    | 选择 Turbo                        | model 与 reasoning options 一次性收敛到 Turbo 二态 | accepted |
| I42 / MP-T06 | Turbo 切 GLM-5.2 丢弃源档位                 | 当前 Turbo/enabled                                                       | 选择 GLM-5.2                      | 使用目标模型默认档位，不继承 Turbo/enabled         | accepted |

## Fixture contract

- 每个请求使用稳定 marker；响应使用 case-local replay fixture；
- 重启使用真实 Electron reload，证明 main/host/renderer/Agent 与磁盘状态重新水合；
- 每个 case 至少断言 UI Selection 与真实 session/request 中的一层运行时证据；
- Desktop 继续使用 continuous 链路，本组不引入 mobile replayable 状态。
