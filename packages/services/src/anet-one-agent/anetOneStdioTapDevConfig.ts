import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ANetOneStdioTapDevState } from "@anet-one/shared";
import { getAppConfigDir } from "#src/paths.js";
import { isEffectiveDevelopmentNodeEnv } from "#src/runtime-tools/nodeEnv.js";

interface ANetOneStdioTapStateFile {
  enabled?: boolean;
}

export function isANetOneStdioTapDevVisible(): boolean {
  return isEffectiveDevelopmentNodeEnv();
}

export function getANetOneStdioTapDevDir(): string {
  return join(getAppConfigDir(), "dev");
}

export function getANetOneStdioTapDevLogDir(): string {
  return join(getANetOneStdioTapDevDir(), "stdio-traffic");
}

export function getANetOneStdioTapDevStatePath(): string {
  return join(getANetOneStdioTapDevDir(), "anet-one-stdio-tap.json");
}

function readStateFile(path: string): ANetOneStdioTapStateFile {
  if (!existsSync(path)) {
    return {};
  }

  try {
    const parsed = JSON.parse(readFileSync(path, "utf-8")) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as ANetOneStdioTapStateFile) : {};
  } catch {
    return {};
  }
}

export function readANetOneStdioTapDevState(): ANetOneStdioTapDevState {
  const visible = isANetOneStdioTapDevVisible();
  const statePath = getANetOneStdioTapDevStatePath();
  const fileState = readStateFile(statePath);
  return {
    enabled: visible && fileState.enabled === true,
    visible,
    logDir: getANetOneStdioTapDevLogDir(),
    statePath,
  };
}

export function setANetOneStdioTapDevEnabled(enabled: boolean): ANetOneStdioTapDevState {
  const visible = isANetOneStdioTapDevVisible();
  const statePath = getANetOneStdioTapDevStatePath();
  mkdirSync(getANetOneStdioTapDevDir(), { recursive: true });
  writeFileSync(
    statePath,
    `${JSON.stringify(
      {
        // 开发态 stdio 抓包是高频原始协议帧，只能通过显式开关写旁路文件，避免误进生产日志。
        enabled: visible && enabled,
        updatedAt: new Date().toISOString(),
      },
      null,
      2,
    )}\n`,
  );
  return readANetOneStdioTapDevState();
}
