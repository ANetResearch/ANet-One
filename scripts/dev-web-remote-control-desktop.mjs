#!/usr/bin/env node
import { spawn } from "node:child_process";
import process from "node:process";

const DEFAULT_WEB_REMOTE_CONTROL_URL = "http://localhost:5173/remote/v4";

const pnpmCommand = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
// 手机网页地址缺省指向本地 Vite；中继地址没有缺省值，未提供 ANET_ONE_REMOTE_RELAY_WS_URL 时远程控制保持关闭。
const webRemoteControlUrl =
  process.env.ANET_ONE_REMOTE_WEB_URL?.trim() || DEFAULT_WEB_REMOTE_CONTROL_URL;
const relayWsUrl = process.env.ANET_ONE_REMOTE_RELAY_WS_URL?.trim() ?? "";

console.log(`[dev:web-remote-control] desktop ANET_ONE_REMOTE_WEB_URL=${webRemoteControlUrl}`);
if (!relayWsUrl) {
  console.log(
    "[dev:web-remote-control] ANET_ONE_REMOTE_RELAY_WS_URL is not set; remote control stays off",
  );
}

const child = spawn(pnpmCommand, ["--filter", "@anet-one/desktop", "dev:local-cli"], {
  stdio: "inherit",
  env: {
    ...process.env,
    ANET_ONE_REMOTE_WEB_URL: webRemoteControlUrl,
    ANET_ONE_REMOTE_RELAY_WS_URL: relayWsUrl,
  },
});

let signalForwarded = false;
const forwardSignal = (signal) => {
  if (signalForwarded) {
    return;
  }
  signalForwarded = true;
  child.kill(signal);
};

process.on("SIGINT", () => forwardSignal("SIGINT"));
process.on("SIGTERM", () => forwardSignal("SIGTERM"));

child.on("error", (error) => {
  console.error("[dev:web-remote-control] failed to start desktop dev process", error);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.exit(1);
  }
  process.exit(code ?? 0);
});
