export {
  useAdvancedFeature,
  useAdvancedFeatures,
} from "@/advanced-features/useAdvancedFeatures.js";
export {
  automationRuleOf,
  CODING_ADVANCED_FEATURES,
  connectionsRuleOf,
  effectiveAdvancedFeatures,
  existingInstallationFeatures,
  migrateAdvancedFeatures,
  migrateSidebarView,
  provisionalAdvancedFeatures,
  resolveAdvancedFeatures,
} from "@/advanced-features/domain/migration.js";
export {
  ADVANCED_FEATURES_MIRROR_STORAGE_KEY,
  writeAdvancedFeaturesMirror,
} from "@/advanced-features/app/advancedFeaturesMirror.js";
export type {
  AdvancedFeatureName,
  AdvancedFeatures,
  AdvancedFeaturesMigrationInput,
  AutomationConfiguration,
  ConnectionsConfiguration,
  FirstRunChoice,
  SidebarViewPreference,
} from "@/advanced-features/contract.js";
