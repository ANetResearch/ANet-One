import type { ModelConfigRules, ProviderConfigMap, ProviderTemplateMap } from "./config/index.js";

export interface ProviderSource<TSnapshot> {
  read(): Promise<TSnapshot>;
  onDidChange(listener: (reason: string) => void): () => void;
}

export interface ProviderConfigSnapshot {
  readonly revision: string;
  readonly anetOneBuiltinRevision: string;
  readonly personalRevision: string;
  readonly anetOneBuiltinProviders: ProviderConfigMap;
  readonly anetOneBuiltinProviderTemplates: ProviderTemplateMap;
  readonly personalProviders: ProviderConfigMap;
  readonly anetOneBuiltinModelRules: ModelConfigRules;
  readonly personalModels: ModelConfigRules;
  readonly personalProviderOrder?: readonly string[];
}
