import { useState } from "react";
import { ADVANCED_FEATURE_NAMES, type AdvancedFeatureName } from "@anet-one/shared";
import type { AdvancedFeatures } from "@/advanced-features/contract.js";
import { HiddenPageNotice } from "@/advanced-features/ui/HiddenPageNotice.js";
import { Switch } from "@/components/ui/switch.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";

/** Search ids of the four rows; the same ids outline a switch when a hidden page was asked for. */
export const ADVANCED_FEATURE_SEARCH_IDS = {
  codingTools: "advanced.codingTools",
  agentDetails: "advanced.agentDetails",
  automationDetails: "advanced.automationDetails",
  connections: "advanced.connections",
} as const satisfies Record<AdvancedFeatureName, string>;

/**
 * Settings > Advanced features (ia-spec 2.10.1): four switches that show tools for coding and
 * expert work. Pages they hide keep their settings in effect. Only this computer's desktop window
 * changes them; elsewhere the switches are read-only with one line that says so. `reveal` names the
 * hidden page that a Settings intent or a search hit asked for; the page then shows "Turn on
 * {switch} to show {page}." and outlines that switch for 2 s (through the search target).
 */
export function AdvancedFeaturesSection({
  features,
  loading = false,
  readOnly = false,
  reveal = null,
  onChange,
}: {
  readonly features: AdvancedFeatures;
  readonly loading?: boolean;
  readonly readOnly?: boolean;
  readonly reveal?: { readonly switchName: AdvancedFeatureName; readonly pageTitle: string } | null;
  readonly onChange: (next: AdvancedFeatures) => Promise<void>;
}) {
  const { intl } = useANetOneIntl();
  const [saving, setSaving] = useState<AdvancedFeatureName | null>(null);
  const change = async (name: AdvancedFeatureName, value: boolean) => {
    setSaving(name);
    try {
      await onChange({ ...features, [name]: value });
    } catch (error) {
      logger.warn("[advanced-features] saving a switch failed", {
        name,
        error: error instanceof Error ? error.message : String(error),
      });
      toast(intl.formatMessage({ id: "advanced.saveError" }));
    } finally {
      setSaving(null);
    }
  };
  return (
    <div className="space-y-4" data-testid="advanced-features-section">
      <p className="max-w-2xl text-ui-base text-foreground-subtle">
        {intl.formatMessage({ id: "advanced.intro" })}
      </p>
      {/* The line goes once the switch it names is on: the page is then listed again. */}
      {reveal && !features[reveal.switchName] ? (
        <HiddenPageNotice
          switchTitle={intl.formatMessage({ id: ADVANCED_FEATURE_SEARCH_IDS[reveal.switchName] })}
          pageTitle={reveal.pageTitle}
        />
      ) : null}
      {readOnly ? (
        <p
          role="status"
          data-testid="advanced-features-read-only"
          className="text-ui-sm text-foreground-subtle"
        >
          {intl.formatMessage({ id: "advanced.readOnlyRemote" })}
        </p>
      ) : null}
      <SettingsGroupCard>
        {ADVANCED_FEATURE_NAMES.map((name) => {
          const titleId = ADVANCED_FEATURE_SEARCH_IDS[name];
          const label = intl.formatMessage({ id: titleId });
          return (
            <SettingsRow
              key={name}
              searchId={titleId}
              label={label}
              description={intl.formatMessage({ id: `${titleId}.description` })}
              descriptionShown
              control={
                <Switch
                  aria-label={label}
                  data-testid={`advanced-features-switch-${name}`}
                  checked={features[name]}
                  disabled={readOnly || loading || saving !== null}
                  onCheckedChange={(value) => void change(name, value)}
                />
              }
            />
          );
        })}
      </SettingsGroupCard>
    </div>
  );
}
