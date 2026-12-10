import { z } from "zod";
import { modelSelectionSchema } from "@anet-one/shared/model-selection";
import {
  completeModelConfigDataSchema,
  modelConfigDataSchema,
} from "@anet-one/shared/model-config";
import {
  parsePersonalModelConfigRules,
  parsePersonalProviderConfigMap,
  extractManualModelConfig,
  manualModelConfigSchema,
  type ProviderApiType,
  type ProviderConfigLayerUpdate,
} from "@anet-one/provider";

const CURRENT_SCHEMA_VERSION = 2 as const;

type ProviderConfigFileMigration = (input: unknown) => unknown;

const migrations: ReadonlyMap<number, ProviderConfigFileMigration> = new Map([
  [1, migrateRemovedAccountProviders],
]);

const ACCOUNT_PROVIDER_ID_PREFIX = "account:";

export interface RemovedProviderTemplate {
  apiType: ProviderApiType;
  baseUrl: string;
  logoKey: string;
  /** 模板默认启用的模型；物化为个人模型成员，模型规则的默认启用照常生效。 */
  enabledModelIds: readonly string[];
}

/** schemaVersion 1 时内置的厂商模板；派生 Provider 迁移时按此补齐模板曾提供的字段。 */
const REMOVED_PROVIDER_TEMPLATES: Readonly<Record<string, RemovedProviderTemplate>> = {
  "zai-api": {
    apiType: "anthropic-messages",
    baseUrl: "https://api.z.ai/api/anthropic",
    logoKey: "zai",
    enabledModelIds: ["GLM-5.4", "GLM-5.3", "GLM-5.3-Flash"],
  },
  "bigmodel-api": {
    apiType: "anthropic-messages",
    baseUrl: "https://open.bigmodel.cn/api/anthropic",
    logoKey: "bigmodel",
    enabledModelIds: ["GLM-5.4", "GLM-5.3", "GLM-5.3-Flash"],
  },
  "zai-standard-api": {
    apiType: "openai-chat-completions",
    baseUrl: "https://api.z.ai/api/paas/v4",
    logoKey: "zai",
    enabledModelIds: ["GLM-5.4", "GLM-5.3", "GLM-5.3-Flash", "glm-5.3-flashx"],
  },
  "bigmodel-standard-api": {
    apiType: "openai-chat-completions",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    logoKey: "bigmodel",
    enabledModelIds: ["GLM-5.4", "GLM-5.3", "GLM-5.3-Flash"],
  },
};

/** 已下线模板派生 Provider 需要补齐的字段；旧配置导入与 schemaVersion 1 迁移共用这一份。 */
export function readRemovedProviderTemplate(
  templateId: string,
): RemovedProviderTemplate | undefined {
  return Object.hasOwn(REMOVED_PROVIDER_TEMPLATES, templateId)
    ? REMOVED_PROVIDER_TEMPLATES[templateId]
    : undefined;
}

const storedProviderConfigSchema = z
  .object({
    schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
    config: z
      .object({
        providerOrder: z.array(z.string().min(1)).optional(),
        providerConfigRules: z.unknown(),
        modelConfigRules: z.unknown(),
        defaultModelSelection: modelSelectionSchema.optional(),
      })
      .strict(),
  })
  .strict();

export class UnsupportedProviderConfigVersionError extends Error {
  readonly version: number | null;

  constructor(message: string, version: number | null) {
    super(message);
    this.name = "UnsupportedProviderConfigVersionError";
    this.version = version;
  }
}

export function decodeProviderConfigFile(input: unknown): ProviderConfigLayerUpdate {
  let candidate = input;
  let version = readSchemaVersion(candidate);
  if (version === null) {
    throw new UnsupportedProviderConfigVersionError("Provider Config 缺少 schemaVersion", null);
  }
  if (version > CURRENT_SCHEMA_VERSION) {
    throw new UnsupportedProviderConfigVersionError(
      `Provider Config schemaVersion ${version} 高于当前支持的 ${CURRENT_SCHEMA_VERSION}`,
      version,
    );
  }
  while (version < CURRENT_SCHEMA_VERSION) {
    const migration = migrations.get(version);
    if (!migration) {
      throw new UnsupportedProviderConfigVersionError(
        `缺少 Provider Config schemaVersion ${version} 到 ${version + 1} 的迁移器`,
        version,
      );
    }
    candidate = migration(candidate);
    const nextVersion = requireSchemaVersion(candidate);
    if (nextVersion !== version + 1) {
      throw new Error(
        `Provider Config 迁移器必须从 schemaVersion ${version} 迁移到 ${version + 1}`,
      );
    }
    version = nextVersion;
  }
  const parsed = storedProviderConfigSchema.parse(candidate);
  return Object.freeze({
    providers: parsePersonalProviderConfigMap(parsed.config.providerConfigRules),
    models: parsePersonalModelConfigRules(
      normalizeLegacyManualRules(parsed.config.modelConfigRules),
    ),
    providerOrder: parsed.config.providerOrder,
    ...(parsed.config.defaultModelSelection === undefined
      ? {}
      : { defaultModelSelection: parsed.config.defaultModelSelection }),
  });
}

const legacyCompleteManualSchema = completeModelConfigDataSchema.extend({
  enabled: modelConfigDataSchema.shape.enabled,
});

// 旧编辑器曾把 MFJS 当作手动必填项；隐藏后仅在文件边界识别旧合法形状，
// 提取现行可编辑字段，避免整个个人配置加载失败或继续冻结系统能力。
const legacyEditableManualSchema = manualModelConfigSchema.extend({
  properties: manualModelConfigSchema.shape.properties.extend({
    requiresMfjsToolSchema:
      completeModelConfigDataSchema.shape.properties.shape.requiresMfjsToolSchema,
  }),
});

function normalizeLegacyManualRules(input: unknown): unknown {
  if (!isRecord(input) || !Array.isArray(input.manualProviderModelRules)) return input;
  return {
    ...input,
    manualProviderModelRules: input.manualProviderModelRules.map((rule: unknown) => {
      if (!isRecord(rule) || manualModelConfigSchema.safeParse(rule.config).success) return rule;
      // 仅识别旧完整形状，不把未知/损坏配置通过删字段伪装成成功；公共写入入口仍严格拒绝隐藏叶子。
      const legacy = z
        .union([legacyCompleteManualSchema, legacyEditableManualSchema])
        .safeParse(rule.config);
      return legacy.success ? { ...rule, config: extractManualModelConfig(legacy.data) } : rule;
    }),
  };
}

/**
 * schemaVersion 1 → 2：内置账号 Provider 与厂商模板下线。
 *   - 删除 `account:` Provider 的个人规则、模型规则、排序项，以及指向它的默认选择；
 *   - 厂商专用 Key 类型改为普通 API Key，Key 与接口地址保持不变；
 *   - 厂商模板派生的 Provider 改为自定义 Provider，补齐模板曾提供的接口、图标与默认启用模型；
 *   - 账号分组归入个人分组，账号鉴权从个人规则中移除。
 * 形状不符的部分原样保留，由随后的严格解析按原有规则处理；迁移本身不抛错。
 */
function migrateRemovedAccountProviders(input: unknown): unknown {
  if (!isRecord(input)) return input;
  if (!isRecord(input.config)) return { ...input, schemaVersion: 2 };
  const config = input.config;
  const next: Record<string, unknown> = { ...config };
  const providerRules = readArray(config.providerConfigRules, "providerRules");
  const modelRules = isRecord(config.modelConfigRules) ? config.modelConfigRules : undefined;
  const smartModelRules = readArray(modelRules, "providerModelRules")?.filter(
    (rule) => !isAccountProviderRule(rule),
  );
  const manualModelRules = readArray(modelRules, "manualProviderModelRules")?.filter(
    (rule) => !isAccountProviderRule(rule),
  );
  if (providerRules) {
    next.providerConfigRules = {
      ...(config.providerConfigRules as Record<string, unknown>),
      providerRules: providerRules
        .filter((rule) => !isAccountProviderRule(rule))
        .map((rule) =>
          migrateProviderRule(
            materializeTemplateRule(rule, [
              ...(smartModelRules ?? []),
              ...(manualModelRules ?? []),
            ]),
          ),
        ),
    };
  }
  if (modelRules) {
    next.modelConfigRules = {
      ...modelRules,
      ...(smartModelRules ? { providerModelRules: smartModelRules } : {}),
      ...(manualModelRules ? { manualProviderModelRules: manualModelRules } : {}),
    };
  }
  if (Array.isArray(config.providerOrder)) {
    next.providerOrder = config.providerOrder.filter(
      (providerId) => !isAccountProviderId(providerId),
    );
  }
  if (
    isRecord(config.defaultModelSelection) &&
    isAccountProviderId(config.defaultModelSelection.providerId)
  ) {
    delete next.defaultModelSelection;
  }
  return { ...input, schemaVersion: 2, config: next };
}

function migrateProviderRule(rule: unknown): unknown {
  if (!isRecord(rule) || !isRecord(rule.config)) return rule;
  const config: Record<string, unknown> = { ...rule.config };
  if (config.group === "zai-family" || config.group === "bigmodel-family") {
    config.group = "standard-personal";
  }
  if (isRecord(config.access)) {
    if (config.access.type === "zhipu-coding-plan-api-key") {
      config.access = { ...config.access, type: "api-key" };
    } else if (config.access.type === "zhipu-account") {
      delete config.access;
    }
  }
  return { ...rule, config };
}

function materializeTemplateRule(rule: unknown, modelRules: readonly unknown[]): unknown {
  const template =
    isRecord(rule) && typeof rule.templateId === "string"
      ? readRemovedProviderTemplate(rule.templateId)
      : undefined;
  if (!isRecord(rule) || !template) return rule;
  const { templateId: _templateId, ...rest } = rule;
  const config = isRecord(rule.config) ? rule.config : {};
  const api = isRecord(config.api) ? withoutNullish(config.api) : {};
  const access = isRecord(config.access) ? config.access : { type: "api-key" };
  const personalModelIds = Array.isArray(config.personalModelIds) ? config.personalModelIds : [];
  // 模板默认停用、但用户在个人规则里启用过的模型同样保留为成员。
  const enabledByUser = modelRules.flatMap((modelRule) =>
    isRecord(modelRule) &&
    modelRule.providerId === rule.providerId &&
    isRecord(modelRule.config) &&
    modelRule.config.enabled === true
      ? [modelRule.modelId]
      : [],
  );
  return {
    ...rest,
    config: {
      ...config,
      logo: config.logo ?? { type: "builtin", key: template.logoKey },
      access,
      api: { type: template.apiType, baseUrl: template.baseUrl, ...api },
      personalModelIds: [
        ...new Set([...template.enabledModelIds, ...enabledByUser, ...personalModelIds]),
      ],
    },
  };
}

function isAccountProviderRule(rule: unknown): boolean {
  return isRecord(rule) && isAccountProviderId(rule.providerId);
}

function isAccountProviderId(providerId: unknown): boolean {
  return typeof providerId === "string" && providerId.startsWith(ACCOUNT_PROVIDER_ID_PREFIX);
}

function readArray(container: unknown, key: string): unknown[] | undefined {
  if (!isRecord(container)) return undefined;
  const value = container[key];
  return Array.isArray(value) ? value : undefined;
}

function withoutNullish(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value != null));
}

export function encodeProviderConfigFile(update: ProviderConfigLayerUpdate) {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    config: {
      ...(update.providerOrder === undefined ? {} : { providerOrder: update.providerOrder }),
      providerConfigRules: { providerRules: update.providers.toJSON() },
      modelConfigRules: update.models.toPersonalJSON(),
      ...(update.defaultModelSelection === undefined
        ? {}
        : { defaultModelSelection: update.defaultModelSelection }),
    },
  };
}

function readSchemaVersion(input: unknown): number | null {
  if (!isRecord(input) || !("schemaVersion" in input)) return null;
  const version = input.schemaVersion;
  if (!Number.isInteger(version) || (version as number) < 0) {
    throw new UnsupportedProviderConfigVersionError(
      "Provider Config schemaVersion 必须是非负整数",
      null,
    );
  }
  return version as number;
}

function requireSchemaVersion(input: unknown): number {
  const version = readSchemaVersion(input);
  if (version === null) {
    throw new UnsupportedProviderConfigVersionError(
      "Provider Config 迁移器必须产生版本化文件",
      null,
    );
  }
  return version;
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === "object" && input !== null && !Array.isArray(input);
}
