import { request } from "node:http";
import {
  localNetworkPermission,
  mapCore,
  mapCoreIdentity,
  mapKeychain,
  mapPermissions,
  type CoreIdentity,
  type CoreKeychain,
} from "./coreWire.js";
import {
  ANetLocalApiError,
  ANetLocalTransportError,
  createANetLocalClient,
} from "./localClient.js";
import type { ANetLocalPermission } from "./types.js";

export type { CoreIdentity, CoreKeychain };

/**
 * 本机核心的生命周期所需的少数请求（specs/anet-components.md「Local core」）：是否应答、版本与运行方式、
 * 系统权限、退出与登录项。ANet 组件服务（LaunchAgent、迁移）与 Main（退出 ANet One 时）经这里调用，
 * 线上形状仍只在 coreWire.ts 中。
 */

/** 生命周期的请求都很短：核心若在运行，本机套接字立即应答。 */
export const LOCAL_CORE_CONTROL_TIMEOUT_MS = 3_000;

export type LocalCoreProbe =
  | { readonly answering: false; readonly reason: "socket-missing" | "no-answer" }
  | {
      readonly answering: true;
      readonly version: string;
      readonly mode: "background" | "menubar" | null;
      /** 0.3.0 的应用包路径、可执行文件、进程号与签名；较早的核心各项为 null。 */
      readonly identity: CoreIdentity;
      /** 0.3.0 报告的权限；较早的核心只有本地网络（配对窗口中的判断）。 */
      readonly permissions: readonly ANetLocalPermission[];
      /** 0.3.0 的钥匙串状态（密钥是否已迁入钥匙串）；较早的核心为 null。 */
      readonly keychain: CoreKeychain | null;
    };

/**
 * GET /api/core（较早的核心为 GET /api/settings）与权限：核心是否应答、版本、运行方式、身份与权限。
 * 一律发送完整的 HTTP 请求并读完应答（只连接不发送会使 0.2.x 因 SIGPIPE 退出）。
 */
export async function probeLocalCore(
  socketPath: string,
  options: { readonly timeoutMs?: number } = {},
): Promise<LocalCoreProbe> {
  const client = createANetLocalClient({
    socketPath,
    timeoutMs: options.timeoutMs ?? LOCAL_CORE_CONTROL_TIMEOUT_MS,
    nodeTimeoutMs: options.timeoutMs ?? LOCAL_CORE_CONTROL_TIMEOUT_MS,
  });
  try {
    const wire = await client.core();
    const settings = wire?.app?.version ? null : await client.settings();
    const core = mapCore(wire, settings);
    const reply = wire ? await client.permissions().catch(() => null) : null;
    let permissions = reply ? mapPermissions(reply) : null;
    if (!permissions) {
      const devices = await client.devices().catch(() => null);
      permissions = localNetworkPermission(devices?.pairing?.localNetwork?.state);
    }
    return {
      answering: true,
      version: core.version,
      mode: core.mode,
      identity: mapCoreIdentity(wire),
      permissions,
      keychain: reply ? mapKeychain(reply) : null,
    };
  } catch (error) {
    if (error instanceof ANetLocalTransportError && error.reason === "socket-missing") {
      return { answering: false, reason: "socket-missing" };
    }
    return { answering: false, reason: "no-answer" };
  }
}

/**
 * 请核心退出（POST /api/app/quit）。核心释放端口、套接字与锁之后退出；返回核心是否接受了请求。
 * 不等待退出完成：调用方等待套接字消失。
 */
export async function requestLocalCoreQuit(
  socketPath: string,
  options: { readonly timeoutMs?: number } = {},
): Promise<boolean> {
  const client = createANetLocalClient({
    socketPath,
    timeoutMs: options.timeoutMs ?? LOCAL_CORE_CONTROL_TIMEOUT_MS,
  });
  try {
    await client.quit();
    return true;
  } catch (error) {
    // 核心在应答之前就关闭了连接：请求已送达。
    if (error instanceof ANetLocalTransportError && error.reason === "connection-failed") {
      return !/ENOENT|ECONNREFUSED/.test(error.message);
    }
    return false;
  }
}

/**
 * 独立应用的登录项：读取（0.3.0 的 GET /api/app/login-item，较早的为 GET /api/settings 的
 * launchAtLogin）。核心不报告时为 null。
 */
export async function readLocalCoreLoginItem(
  socketPath: string,
  options: { readonly timeoutMs?: number } = {},
): Promise<boolean | null> {
  const client = createANetLocalClient({
    socketPath,
    timeoutMs: options.timeoutMs ?? LOCAL_CORE_CONTROL_TIMEOUT_MS,
  });
  return client.loginItem();
}

/** 修改独立应用的登录项；返回读回的值（核心不报告时为 null）。拒绝以 ANetLocalApiError 抛出。 */
export async function writeLocalCoreLoginItem(
  socketPath: string,
  enabled: boolean,
  options: { readonly timeoutMs?: number } = {},
): Promise<boolean | null> {
  const client = createANetLocalClient({
    socketPath,
    timeoutMs: options.timeoutMs ?? LOCAL_CORE_CONTROL_TIMEOUT_MS,
  });
  return client.setLoginItem(enabled);
}

/** 迁移前后对照的状态：已配对的设备、服务设置与节点。 */
export interface LocalCoreSnapshot {
  /** 已配对设备的编号（排序）。 */
  readonly devices: readonly string[];
  /** 每项服务的键、是否启用、共享范围与引擎（按键排序）。 */
  readonly services: readonly string[];
  /** 节点的 AID 与是否在运行。 */
  readonly node: { readonly aid: string; readonly running: boolean } | null;
}

/**
 * 读取对照用的状态（GET /api/cards、GET /api/services、GET /api/node）。读不到的部分为空，不当作错误：
 * 对照只比较两次都读到的部分。
 */
export async function readLocalCoreSnapshot(
  socketPath: string,
  options: { readonly timeoutMs?: number } = {},
): Promise<LocalCoreSnapshot> {
  const timeoutMs = options.timeoutMs ?? LOCAL_CORE_CONTROL_TIMEOUT_MS;
  const client = createANetLocalClient({ socketPath, timeoutMs, nodeTimeoutMs: 15_000 });
  const [devices, services, node] = await Promise.all([
    client.devices().catch(() => null),
    client.services().catch(() => null),
    client.node().catch(() => null),
  ]);
  return {
    devices: (devices?.cards ?? [])
      .map((device) => device.id)
      .filter((id): id is string => typeof id === "string")
      .sort(),
    services: (services ?? [])
      .map((item) => `${item.key}:${item.enabled ? "on" : "off"}:${item.scope}:${item.engine}`)
      .sort(),
    node: node?.status
      ? { aid: node.status.aid ?? "", running: node.status.running === true }
      : null,
  };
}

/** 卡片网关的标准端口。 */
export const LOCAL_CORE_GATEWAY_PORT = 47300;

/**
 * 卡片网关是否仍在应答：向 127.0.0.1 上的端口发送完整的 GET /healthz 并读完应答（任何 HTTP 应答都表示
 * 端口仍被占用）。连接被拒绝表示端口已释放；接受了连接却不应答（超时）按仍被占用处理。
 */
export function localGatewayAnswering(
  options: { readonly port?: number; readonly timeoutMs?: number } = {},
): Promise<boolean> {
  return new Promise((resolve) => {
    const req = request(
      {
        host: "127.0.0.1",
        port: options.port ?? LOCAL_CORE_GATEWAY_PORT,
        path: "/healthz",
        method: "GET",
        headers: { Connection: "close" },
        timeout: options.timeoutMs ?? 1_000,
      },
      (res) => {
        res.resume();
        res.on("end", () => resolve(true));
        res.on("error", () => resolve(true));
      },
    );
    req.on("timeout", () => {
      req.destroy();
      resolve(true);
    });
    req.on("error", () => resolve(false));
    req.end();
  });
}

export { ANetLocalApiError };
