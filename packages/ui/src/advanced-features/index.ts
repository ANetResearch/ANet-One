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
export { useUpdateAdvancedFeatures } from "@/advanced-features/useUpdateAdvancedFeatures.js";
export {
  codingToolsWriteOf,
  useSetCodingTools,
  type CodingToolsWrite,
} from "@/advanced-features/useSetCodingTools.js";
export {
  clearPendingCodingToolsChoice,
  readPendingCodingToolsChoice,
  setPendingCodingToolsChoice,
} from "@/advanced-features/app/codingToolsChoice.js";
export { CodingToolsMenuItem } from "@/advanced-features/ui/CodingToolsMenuItem.js";
export {
  registerCodingToolsToggle,
  runCodingToolsToggle,
} from "@/advanced-features/app/codingToolsToggle.js";
export {
  runAdvancedFeaturesMigration,
  type AdvancedFeaturesMigrationDeps,
  type AdvancedFeaturesMigrationResult,
} from "@/advanced-features/app/runAdvancedFeaturesMigration.js";
export {
  AdvancedFeaturesSection,
  ADVANCED_FEATURE_SEARCH_IDS,
} from "@/advanced-features/ui/AdvancedFeaturesSection.js";
export { NotificationsSection } from "@/advanced-features/ui/NotificationsSection.js";
export { HiddenPageNotice } from "@/advanced-features/ui/HiddenPageNotice.js";
