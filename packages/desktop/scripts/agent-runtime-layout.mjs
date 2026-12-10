// 内置 Agent 运行时在桌面安装包中的资源布局，供打包、预签名、暂存与校验脚本共用。
//
// - 暂存目录：packages/desktop/bundled-agents/<platform>-<arch>/<AGENT_RUNTIME_RESOURCE_DIR>
// - 安装包内：<Resources>/<AGENT_RUNTIME_RESOURCE_DIR>（electron-builder extraResources）
//
// 必须与 @anet-one/shared 的 ANET_ONE_AGENT_RUNTIME.bundledResourceDir 一致：运行时按后者解析
// resources 下的 Agent 入口，两者不一致时安装包里没有可用的 Agent。
// packages/desktop/test/agentRuntimeLayout.test.ts 校验两者一致，并校验 electron-builder 配置引用本常量。
import { resolve } from "node:path";

export const AGENT_RUNTIME_RESOURCE_DIR = "anet-one-agent";

/**
 * @param {string} desktopRoot packages/desktop 的绝对路径
 * @param {string} platformKey 形如 darwin-arm64
 * @returns {string} bundled-agents 下该平台的 Agent 运行时暂存目录
 */
export function resolveBundledAgentRuntimeDir(desktopRoot, platformKey) {
  return resolve(desktopRoot, "bundled-agents", platformKey, AGENT_RUNTIME_RESOURCE_DIR);
}
