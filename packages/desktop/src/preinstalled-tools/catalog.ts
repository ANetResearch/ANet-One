import { readFile } from "node:fs/promises";
import {
  resolvePreinstalledToolsCatalog,
  type PreinstalledToolConfiguration,
} from "@anet-one/shared/preinstalled-tools";
import { resolveRuntimeANetOneProductServices } from "@anet-one/shared";
import preinstalledToolCatalog from "@desktop/preinstalled-tools/catalog.json" with { type: "json" };

declare const __ANET_ONE_PREINSTALL_TEST_BUILD__: boolean;

const PREINSTALLED_TOOLS_CDN_BASE_URL_ENV = "ANET_ONE_PREINSTALLED_TOOLS_CDN_BASE_URL";

/**
 * 下载基址：设置了覆盖变量就按书写顺序使用候选；否则使用产品配置 preinstalledToolsBaseUrl
 * （ANET_ONE_PREINSTALLED_TOOLS_BASE_URL）。都没有时为空列表，所有工具没有下载目标。
 */
function resolvePreinstalledToolsCdnBaseUrls(): string[] {
  const override = process.env[PREINSTALLED_TOOLS_CDN_BASE_URL_ENV]
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (override?.length) return override;
  const configured = resolveRuntimeANetOneProductServices(process.env).preinstalledToolsBaseUrl.trim();
  return configured ? [configured] : [];
}

/**
 * Main 只装配构建配置；Host 无需等待本次读取或工具初始化。
 * 返回 null 表示清单不可用：工具归属未知，预装进程不得按 catalog 回收任何入口或目录。
 * 修复原因：此前任何装配失败都在 Main 变成空列表，预装进程把它当作全部工具移出 catalog，
 * 撤销入口并删除已安装资源（含 Python 附加区）。
 */
export async function loadPreinstalledToolsCatalog(logger: {
  error(...args: unknown[]): void;
}): Promise<PreinstalledToolConfiguration[] | null> {
  try {
    const catalog: unknown =
      __ANET_ONE_PREINSTALL_TEST_BUILD__ && process.env.ANET_ONE_E2E_PREINSTALLED_TOOLS_CATALOG
        ? JSON.parse(await readFile(process.env.ANET_ONE_E2E_PREINSTALLED_TOOLS_CATALOG, "utf8"))
        : preinstalledToolCatalog;
    const downloadBaseUrls = resolvePreinstalledToolsCdnBaseUrls();
    const { tools, downloadBaseUrlsError } = resolvePreinstalledToolsCatalog(
      catalog,
      process.platform,
      process.arch,
      downloadBaseUrls,
    );
    // 未配置下载基址是正常状态（工具没有目标），只有配置了无效地址才记录错误。
    if (downloadBaseUrlsError && downloadBaseUrls.length > 0)
      logger.error(
        `[preinstalled-tools] invalid ${PREINSTALLED_TOOLS_CDN_BASE_URL_ENV}; all tools have no target`,
        downloadBaseUrlsError,
      );
    return tools;
  } catch (error) {
    logger.error("[preinstalled-tools] invalid static target configuration", error);
    return null;
  }
}
