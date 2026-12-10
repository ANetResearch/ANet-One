import { ANET_ONE_AGENT_RUNTIME_ID } from "./anet-one-agent-runtime-id.js";

export type ANetOneAgentBinaryKind = "native-binary";

export interface ANetOneAgentRuntimeDescriptor {
  binaryKind: ANetOneAgentBinaryKind;
  binaryEnvVar: string;
  bundledResourceDir: string;
  version: string;
  spawnArgs: string[];
  nativeConfigDir: string;
  nativeConfigFileName: string;
  missingBinaryMessage: string;
  resolveEntrySegments(platform: string): string[];
  /**
   * 桌面端把 agent 的 JS bundle（anet-one.cjs）打进 Agent 运行时资源目录（bundledResourceDir），
   * 由 app 内置的 Electron Node runtime（ELECTRON_RUN_AS_NODE）直接执行，避免再随包内置一份独立 Node 二进制。
   * 这里只放纯 JS 入口文件名，平台无关（与 resolveEntrySegments 的原生二进制路径平行）。
   */
  nodeBundleEntryFile: string;
  resolveNodeBundleSegments(): string[];
}

export function resolvePlatformBinaryName(binaryName: string, platform: string): string {
  return platform === "win32" ? `${binaryName}.exe` : binaryName;
}

export const ANET_ONE_AGENT_RUNTIME: ANetOneAgentRuntimeDescriptor = {
  binaryKind: "native-binary",
  binaryEnvVar: "ANET_ONE_AGENT_BINARY",
  // 打包资源目录 resources/anet-one-agent 与 bundled-agents/<platform>/anet-one-agent 都由此派生。
  bundledResourceDir: ANET_ONE_AGENT_RUNTIME_ID,
  version: "0.13.3",
  spawnArgs: ["app-server", "--stdio"],
  nativeConfigDir: ".anet-one/cli",
  nativeConfigFileName: "config.json",
  missingBinaryMessage:
    "[ANet One Agent] Agent 运行时 binary 未找到，请设置 ANET_ONE_AGENT_WORKDIR、ANET_ONE_AGENT_BINARY 或先准备 Agent 运行时资源",
  resolveEntrySegments: (platform) => [resolvePlatformBinaryName("anet-one-agent", platform)],
  nodeBundleEntryFile: "anet-one.cjs",
  resolveNodeBundleSegments() {
    return [this.nodeBundleEntryFile];
  },
};

export function getANetOneAgentRuntime(): ANetOneAgentRuntimeDescriptor {
  return ANET_ONE_AGENT_RUNTIME;
}
