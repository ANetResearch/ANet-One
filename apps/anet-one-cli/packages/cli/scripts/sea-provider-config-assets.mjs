import { loadBuiltinProviderConfig } from "../../../../../scripts/builtin-provider-config.mjs";

export const SEA_ANET_ONE_BUILTIN_PROVIDER_CONFIG_ASSET_KEY = "anet-one-provider/anet-one-builtin.json";

export const collectSeaProviderConfigAssets = async ({ root, env = process.env }) => {
  const { sourcePath } = await loadBuiltinProviderConfig({ root, env });
  return {
    [SEA_ANET_ONE_BUILTIN_PROVIDER_CONFIG_ASSET_KEY]: sourcePath,
  };
};
