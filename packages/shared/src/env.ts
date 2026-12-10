import { resolveANetOneProductServices, type ANetOneProductServices } from "./anetOneProduct.js";
import type { ANetOneRuntimeEnv } from "./runtimeEnv.js";

export type ANetOneEnv = "test" | "production";
/** 安装包身份：决定应用名、app id、Electron 数据目录与更新策略；与后端环境 `ANetOneEnv` 是两个轴。 */
export type ANetOneProductFlavor = "production" | "preview";
export type ArmsRumEnv = "local" | "prod";

// 非构建环境（如 e2e 测试的 mocha）下 define 不存在，用 typeof 检查 + fallback 避免 ReferenceError
declare const __ANET_ONE_ENV__: string;
declare const __ANET_ONE_PRODUCT_FLAVOR__: string;
declare const __ANET_ONE_AUTO_UPDATE_ENABLED__: boolean;
declare const __ANET_ONE_RELEASE_FEED_URL__: string;
declare const __ANET_ONE_PRODUCT_SERVICE_ENV_JSON__: string;

export function normalizeANetOneEnv(value: string | undefined): ANetOneEnv {
  return value?.trim().toLowerCase() === "production" ? "production" : "test";
}

export const ANET_ONE_ENV = normalizeANetOneEnv(
  typeof __ANET_ONE_ENV__ !== "undefined" ? __ANET_ONE_ENV__ : undefined,
);

/**
 * 身份缺省跟随后端环境（test → preview，production → production）。
 * 桌面构建通过 `ANET_ONE_PREVIEW_IDENTITY=1` 显式注入 preview，得到连接生产后端的 Preview 包；
 * 未注入 define 的 bundle（web、CLI、测试）沿用旧的单轴语义。
 */
export function normalizeANetOneProductFlavor(
  value: string | undefined,
  anetOneEnv: ANetOneEnv,
): ANetOneProductFlavor {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "production" || normalized === "preview") {
    return normalized;
  }
  return anetOneEnv === "production" ? "production" : "preview";
}

export const ANET_ONE_PRODUCT_FLAVOR = normalizeANetOneProductFlavor(
  typeof __ANET_ONE_PRODUCT_FLAVOR__ !== "undefined" ? __ANET_ONE_PRODUCT_FLAVOR__ : undefined,
  ANET_ONE_ENV,
);
export const ANET_ONE_APP_VERSION_ENV = "ANET_ONE_APP_VERSION" as const;
export const ANET_ONE_BUILD_COMMIT_ID_ENV = "ANET_ONE_BUILD_COMMIT_ID" as const;
/**
 * Desktop 启动 Agent 子进程时写入的当前界面语言（BCP-47），供 Agent 模型请求的 X-Client-Language。
 * Agent 进程 Intl 只代表系统语言（Dock 启动无 LANG 时回退 en-US），所以由 Host 在 spawn 时显式下发；
 * 规则见 apps/anet-one-cli/docs/design/v2/model/README.md。
 */
export const ANET_ONE_CLIENT_LANGUAGE_ENV = "ANET_ONE_CLIENT_LANGUAGE" as const;

// ── 运行时环境变量（不经过编译打包，启动时从 process.env 读取） ──
// 启用调试模式，值为 inspect-brk 的端口号，如 ANET_ONE_DEBUG=9230
export const RUNTIME_ANET_ONE_DEBUG =
  typeof process !== "undefined" ? process.env.ANET_ONE_DEBUG : undefined;

// ── 构建期可选能力（见 docs/desktop/build-time-optional-capabilities.md），未注入时一律关闭 ──
/** 桌面自动更新是否启用。 */
export const ANET_ONE_AUTO_UPDATE_ENABLED: boolean =
  typeof __ANET_ONE_AUTO_UPDATE_ENABLED__ !== "undefined" ? __ANET_ONE_AUTO_UPDATE_ENABLED__ : false;
/** 桌面更新的发布源（产品配置 releaseFeedUrl，构建期写入）；为空时不检查更新。 */
export const ANET_ONE_RELEASE_FEED_URL: string =
  typeof __ANET_ONE_RELEASE_FEED_URL__ !== "undefined" ? __ANET_ONE_RELEASE_FEED_URL__ : "";

function parseBuildProductServiceEnv(json: string | undefined): Readonly<Record<string, string>> {
  if (!json) return {};
  try {
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.freeze(
      Object.fromEntries(
        Object.entries(parsed).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      ),
    );
  } catch {
    return {};
  }
}

/**
 * 构建期写入的在线服务地址，键为 ANET_ONE_PRODUCT_SERVICE_ENV 中的环境变量名；构建时未设置的服务不出现。
 * 打包后的应用没有构建环境，这些值就是它的缺省地址。
 */
export const ANET_ONE_BUILD_PRODUCT_SERVICE_ENV: Readonly<Record<string, string>> =
  parseBuildProductServiceEnv(
    typeof __ANET_ONE_PRODUCT_SERVICE_ENV_JSON__ !== "undefined"
      ? __ANET_ONE_PRODUCT_SERVICE_ENV_JSON__
      : undefined,
  );

/**
 * 运行时的在线服务地址：进程环境变量优先，其次是构建期写入的值，都没有时为空（对应功能关闭）。
 * 环境变量显式设为空字符串时，即使构建期写入了地址，该服务也关闭。
 */
export function resolveRuntimeANetOneProductServices(
  env: Record<string, string | undefined> = {},
): ANetOneProductServices {
  const merged: Record<string, string> = { ...ANET_ONE_BUILD_PRODUCT_SERVICE_ENV };
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === "string") merged[key] = value;
  }
  return resolveANetOneProductServices(merged);
}

/** 将本地运行态与编译期 ANET_ONE_ENV 映射为 ARMS 控制台识别的上报环境标签 */
export function mapANetOneEnvToArmsRumEnv(runtimeEnv: ANetOneRuntimeEnv): ArmsRumEnv {
  return runtimeEnv !== "development" && ANET_ONE_ENV === "production" ? "prod" : "local";
}
