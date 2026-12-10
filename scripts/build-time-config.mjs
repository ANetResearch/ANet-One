import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

/**
 * 桌面构建期可选能力的唯一解析入口：自动更新、发布源与在线服务地址。
 * 优先级：构建进程环境变量 > config/private/build-defaults.json（仅内部仓库存在）> 关闭。
 * 规则见 docs/desktop/build-time-optional-capabilities.md。
 */
export const PRIVATE_BUILD_DEFAULTS_PATH = resolve(
  import.meta.dirname,
  "../config/private/build-defaults.json",
);

const ENABLED_VALUES = new Set(["1", "true", "yes"]);

/**
 * 构建期可写入的在线服务地址（产品配置，见 packages/shared/src/anetOneProduct.ts 的
 * ANET_ONE_PRODUCT_SERVICE_ENV）。为空的项不写入，打包后的应用对应功能关闭；
 * 运行时同名环境变量仍可覆盖。
 */
export const BUILD_TIME_PRODUCT_SERVICE_ENV_KEYS = Object.freeze([
  "ANET_ONE_SHARE_SERVICE_ORIGIN",
  "ANET_ONE_SHARE_WEB_URL",
  "ANET_ONE_REMOTE_RELAY_WS_URL",
  "ANET_ONE_REMOTE_WEB_URL",
]);

async function readPrivateDefaults(path) {
  try {
    const parsed = JSON.parse(await readFile(path, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`构建期私有默认配置必须是 JSON 对象：${path}`);
    }
    return parsed;
  } catch (error) {
    if (error?.code === "ENOENT") return {};
    throw error;
  }
}

function pickValue(env, defaults, key) {
  // 环境变量显式设置（包括空字符串）时优先，空字符串表示关闭该项能力
  if (typeof env[key] === "string") return env[key].trim();
  const value = defaults[key];
  return typeof value === "string" ? value.trim() : "";
}

export async function resolveBuildTimeConfig(
  env = process.env,
  { defaultsPath = PRIVATE_BUILD_DEFAULTS_PATH } = {},
) {
  const defaults = await readPrivateDefaults(defaultsPath);
  return {
    autoUpdateEnabled: ENABLED_VALUES.has(
      pickValue(env, defaults, "ANET_ONE_AUTO_UPDATE").toLowerCase(),
    ),
    // 发布源（产品配置 releaseFeedUrl）；为空时打包后的应用不检查更新。
    releaseFeedUrl: pickValue(env, defaults, "ANET_ONE_RELEASE_FEED_URL"),
    productServiceEnv: Object.fromEntries(
      BUILD_TIME_PRODUCT_SERVICE_ENV_KEYS.flatMap((key) => {
        const value = pickValue(env, defaults, key);
        return value ? [[key, value]] : [];
      }),
    ),
  };
}

export function createBuildTimeConfigDefines(config) {
  return {
    __ANET_ONE_AUTO_UPDATE_ENABLED__: JSON.stringify(config.autoUpdateEnabled),
    __ANET_ONE_RELEASE_FEED_URL__: JSON.stringify(config.releaseFeedUrl),
    // 以 JSON 字符串注入，避免依赖各打包器对对象字面量 define 的支持差异。
    __ANET_ONE_PRODUCT_SERVICE_ENV_JSON__: JSON.stringify(
      JSON.stringify(config.productServiceEnv ?? {}),
    ),
  };
}
