/**
 * ANet One 的产品标识、链接与在线服务地址。
 *
 * 上游把产品名、主页、文档链接与各项在线服务的地址分散写在各处，并指向上游厂商的域名。
 * 本分发把它们集中在这里：链接指向本分发自己的页面；在线服务（配置下发、更新、分享、
 * 远程控制、插件市场等）的地址缺省为空。地址为空表示该功能关闭，不发出任何请求。
 * 自建服务时用环境变量填入地址（见 ANET_ONE_PRODUCT_SERVICE_ENV）。
 *
 * `config/product.json` 是给构建脚本（electron-builder、Gradle）读取的同内容副本，
 * 由 `packages/shared/test/anetOneProduct.test.ts` 保证两者一致。
 */

export const ANET_ONE_PRODUCT = {
  name: "ANet One",
  homepageUrl: "https://github.com/ANetResearch/ANet-One",
  releasesUrl: "https://github.com/ANetResearch/ANet-One/releases",
  docsUrl: "https://github.com/ANetResearch/ANet-One/blob/main/README.md",
  issuesUrl: "https://github.com/ANetResearch/ANet-One/issues",
  maintainerName: "Agent Network",
  maintainerEmail: "dev@anet.chat",
} as const;

/** 在线服务地址。空字符串（或空列表）表示未配置，对应功能关闭且不发请求。 */
export interface ANetOneProductServices {
  /** 客户端配置、场景与内置模型目录的下发服务。 */
  readonly configServiceUrl: string;
  /** 应用更新清单的地址。 */
  readonly releaseFeedUrl: string;
  /** 会话分享的 API 源与网页地址。 */
  readonly shareServiceOrigin: string;
  readonly shareWebUrl: string;
  /** 远程控制的中继（WebSocket）与网页地址。 */
  readonly remoteRelayWsUrl: string;
  readonly remoteWebUrl: string;
  /** 官方插件市场清单与插件图标的静态资源基址。 */
  readonly pluginMarketplaceUrl: string;
  readonly pluginAssetsBaseUrl: string;
  /** 预装工具的下载基址。 */
  readonly preinstalledToolsBaseUrl: string;
  /** SSH 远端服务端安装包的下载根地址，按顺序尝试。 */
  readonly remoteAssetReleaseRoots: readonly string[];
  /** 外部反馈表单。 */
  readonly feedbackFormUrl: string;
  /**
   * ANet 运营的模型服务（OpenAI 兼容，Chat Completions）的基址，例如 `https://models.example.com/v1`。
   * 配置后模型供应商预设列表的第一项为“ANet”，用户只需填写 API Key。
   */
  readonly modelServiceUrl: string;
  /** ANet 模型服务预设内置的模型 ID，按顺序展示；列表型取值以逗号分隔。 */
  readonly modelServiceModelIds: readonly string[];
}

export const ANET_ONE_PRODUCT_SERVICE_DEFAULTS: ANetOneProductServices = Object.freeze({
  configServiceUrl: "",
  releaseFeedUrl: "",
  shareServiceOrigin: "",
  shareWebUrl: "",
  remoteRelayWsUrl: "",
  remoteWebUrl: "",
  pluginMarketplaceUrl: "",
  pluginAssetsBaseUrl: "",
  preinstalledToolsBaseUrl: "",
  remoteAssetReleaseRoots: Object.freeze([]) as readonly string[],
  feedbackFormUrl: "",
  modelServiceUrl: "",
  modelServiceModelIds: Object.freeze([]) as readonly string[],
});

/** 各服务地址对应的环境变量；列表型取值以逗号分隔。 */
export const ANET_ONE_PRODUCT_SERVICE_ENV: Readonly<Record<keyof ANetOneProductServices, string>> =
  Object.freeze({
    configServiceUrl: "ANET_ONE_CONFIG_SERVICE_URL",
    releaseFeedUrl: "ANET_ONE_RELEASE_FEED_URL",
    shareServiceOrigin: "ANET_ONE_SHARE_SERVICE_ORIGIN",
    shareWebUrl: "ANET_ONE_SHARE_WEB_URL",
    remoteRelayWsUrl: "ANET_ONE_REMOTE_RELAY_WS_URL",
    remoteWebUrl: "ANET_ONE_REMOTE_WEB_URL",
    pluginMarketplaceUrl: "ANET_ONE_PLUGIN_MARKETPLACE_URL",
    pluginAssetsBaseUrl: "ANET_ONE_PLUGIN_ASSETS_BASE_URL",
    preinstalledToolsBaseUrl: "ANET_ONE_PREINSTALLED_TOOLS_BASE_URL",
    remoteAssetReleaseRoots: "ANET_ONE_REMOTE_ASSET_RELEASE_ROOTS",
    feedbackFormUrl: "ANET_ONE_FEEDBACK_FORM_URL",
    modelServiceUrl: "ANET_ONE_MODEL_SERVICE_URL",
    modelServiceModelIds: "ANET_ONE_MODEL_SERVICE_MODELS",
  });

/** 地址是否已配置：非空，且是 http(s) 或 ws(s) 的绝对地址。 */
export function isEndpointConfigured(value: string | null | undefined): value is string {
  const trimmed = value?.trim();
  if (!trimmed) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return ["https:", "http:", "wss:", "ws:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

/** 取已配置的地址；未配置时抛出，供只能在功能开启后调用的代码使用。 */
export function requireConfiguredEndpoint(value: string | null | undefined, feature: string): string {
  if (!isEndpointConfigured(value)) {
    throw new Error(`${feature} is not configured in this distribution`);
  }
  return value.trim();
}

/** 缺省值叠加环境变量；空白值视为未设置。 */
export function resolveANetOneProductServices(
  env: Record<string, string | undefined> = {},
): ANetOneProductServices {
  const read = (key: keyof ANetOneProductServices): string | undefined => {
    const value = env[ANET_ONE_PRODUCT_SERVICE_ENV[key]]?.trim();
    return value ? value : undefined;
  };
  const roots = read("remoteAssetReleaseRoots");
  const modelIds = read("modelServiceModelIds");
  return Object.freeze({
    configServiceUrl: read("configServiceUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.configServiceUrl,
    releaseFeedUrl: read("releaseFeedUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.releaseFeedUrl,
    shareServiceOrigin:
      read("shareServiceOrigin") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.shareServiceOrigin,
    shareWebUrl: read("shareWebUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.shareWebUrl,
    remoteRelayWsUrl: read("remoteRelayWsUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.remoteRelayWsUrl,
    remoteWebUrl: read("remoteWebUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.remoteWebUrl,
    pluginMarketplaceUrl:
      read("pluginMarketplaceUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.pluginMarketplaceUrl,
    pluginAssetsBaseUrl:
      read("pluginAssetsBaseUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.pluginAssetsBaseUrl,
    preinstalledToolsBaseUrl:
      read("preinstalledToolsBaseUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.preinstalledToolsBaseUrl,
    remoteAssetReleaseRoots: roots
      ? Object.freeze(
          roots
            .split(",")
            .map((root) => root.trim())
            .filter(Boolean),
        )
      : ANET_ONE_PRODUCT_SERVICE_DEFAULTS.remoteAssetReleaseRoots,
    feedbackFormUrl: read("feedbackFormUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.feedbackFormUrl,
    modelServiceUrl: read("modelServiceUrl") ?? ANET_ONE_PRODUCT_SERVICE_DEFAULTS.modelServiceUrl,
    modelServiceModelIds: modelIds
      ? Object.freeze([
          ...new Set(
            modelIds
              .split(",")
              .map((modelId) => modelId.trim())
              .filter(Boolean),
          ),
        ])
      : ANET_ONE_PRODUCT_SERVICE_DEFAULTS.modelServiceModelIds,
  });
}

/**
 * 配置服务（configServiceUrl）下某个接口的地址。基址可以带路径前缀，接口路径接在其后。
 * 基址为空、不是 http(s) 绝对地址或带用户信息时返回 null，调用方据此不发请求。
 */
export function buildConfigServiceUrl(
  path: string,
  configServiceUrl: string | null | undefined,
): URL | null {
  const base = configServiceUrl?.trim();
  if (!base || !isEndpointConfigured(base)) {
    return null;
  }
  const url = new URL(base);
  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
    return null;
  }
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
  url.search = "";
  url.hash = "";
  return url;
}

/** 进程环境中可用的配置服务基址；未配置或不可用时返回空字符串。 */
export function resolveConfigServiceUrl(env: Record<string, string | undefined> = {}): string {
  const { configServiceUrl } = resolveANetOneProductServices(env);
  return buildConfigServiceUrl("/", configServiceUrl) ? configServiceUrl.trim() : "";
}

/**
 * 插件图标地址。图标基址未配置时返回 undefined，调用方按“没有图标”处理，
 * 不拼出指向第三方 CDN 的地址。
 */
export function buildPluginAssetUrl(
  relativePath: string,
  services: Pick<ANetOneProductServices, "pluginAssetsBaseUrl"> = ANET_ONE_PRODUCT_SERVICE_DEFAULTS,
): string | undefined {
  const base = services.pluginAssetsBaseUrl.trim();
  if (!base) {
    return undefined;
  }
  return `${base.replace(/\/+$/, "")}/${relativePath.replace(/^\/+/, "")}`;
}

/** 模型供应商预设：ANet 模型服务（仅在配置后出现）与 gravitex（随包内置目录提供）。 */
export const ANET_MODEL_SERVICE_TEMPLATE_ID = "anet" as const;
export const GRAVITEX_PROVIDER_TEMPLATE_ID = "gravitex" as const;

/** 模型供应商选择页首组的预设顺序；未出现在当前目录中的项不展示。 */
export const ANET_ONE_PROVIDER_PRESET_TEMPLATE_IDS: readonly string[] = Object.freeze([
  ANET_MODEL_SERVICE_TEMPLATE_ID,
  GRAVITEX_PROVIDER_TEMPLATE_ID,
]);

/** 已配置的 ANet 模型服务：规范化后的基址与内置模型 ID。 */
export interface ANetModelService {
  readonly baseUrl: string;
  readonly modelIds: readonly string[];
}

/**
 * ANet 模型服务是否开启，开启时返回规范化的基址（去掉末尾斜杠、查询与片段）。
 * 基址为空、不是 http(s) 绝对地址或带用户信息时返回 null：预设不出现，也不发出任何请求。
 */
export function resolveANetModelService(
  services: Pick<ANetOneProductServices, "modelServiceUrl" | "modelServiceModelIds">,
): ANetModelService | null {
  const base = services.modelServiceUrl.trim();
  if (!base || !isEndpointConfigured(base)) {
    return null;
  }
  const url = new URL(base);
  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
    return null;
  }
  url.search = "";
  url.hash = "";
  return Object.freeze({
    baseUrl: url.toString().replace(/\/+$/, ""),
    modelIds: services.modelServiceModelIds,
  });
}
