import { useMemo } from "react";
import {
  ANetConversationsSection,
  ANetPermissionBridgeSetting,
  ANetRoutingSection,
  useANetInboxService,
} from "@/anet-link/index.js";
import { useANetInbox, useDocumentVisible, useNowSeconds } from "@/anet-link/sources.js";
import { ANetComponentsSection, useANetComponentsService } from "@/anet-components/index.js";
import {
  ANetLocalDataSection,
  ANetLocalDiagnosticsSection,
  ANetModelsSection,
  ANetServicesSection,
  useANetLocalCoreSupport,
  useANetLocalService,
} from "@/anet-services/index.js";
import { useAdvancedFeature } from "@/advanced-features/index.js";
import { useANetTaskSources, type ANetInboxReach } from "@/task-list/index.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard } from "@/settings/SettingsPageParts.js";
import type { SettingsANetAvailability } from "@/settings/settingsPageConfig.js";

/*
 * Settings > ANet (ia-spec 2.9.2 and 2.8.5): the pages that left the ANet page. Each page mounts the
 * existing component and reads only while it is shown and the window is visible. `readOnly` is the
 * mobile remote control, as on the ANet page.
 */

/**
 * Whether this computer has an Inbox for Sharing, Delivery and Messages (ia-spec 2.9.2, 0.2): the
 * service object exists on every desktop, so the Inbox's reach decides. Not installed, not offered
 * (Windows) or absent hides the pages; while the first status is read, and while an installed
 * Inbox does not answer, they stay listed. Without the window's sources the service decides.
 */
export function settingsInboxPresentOf(service: boolean, reach: ANetInboxReach | null): boolean {
  if (!service) return false;
  if (reach === null) return true;
  return reach === "connected" || reach === "checking" || reach === "unavailable";
}

/** What this computer offers for the ANet group of Settings (pure, for the hook and tests). */
export function settingsANetAvailabilityOf(input: {
  readonly inbox: boolean;
  readonly services: boolean;
  readonly support: ReturnType<typeof useANetLocalCoreSupport>;
  readonly components: boolean;
}): Required<SettingsANetAvailability> {
  return {
    inbox: input.inbox,
    // Services are listed only where the local core exists (a core reported as unsupported on this
    // system hides them, as it hides Diagnostics).
    services: input.services && input.support !== "unsupported",
    // Diagnostics is listed while support is still being read: Settings works out its first page
    // once, at mount, and an intent for Diagnostics must not fall back to General meanwhile. Only a
    // core reported as unsupported on this system hides it.
    servicesSupported: input.services && input.support !== "unsupported",
    components: input.components,
  };
}

/** What this computer offers for the ANet group of Settings; one object per combination. */
export function useSettingsANetAvailability(): Required<SettingsANetAvailability> {
  const sources = useANetTaskSources();
  const inbox = settingsInboxPresentOf(useANetInboxService() !== null, sources?.reach ?? null);
  const local = useANetLocalService();
  const support = useANetLocalCoreSupport(local);
  const components = useANetComponentsService() !== null;
  const services = local !== null;
  return useMemo(
    () => settingsANetAvailabilityOf({ inbox, services, support, components }),
    [components, inbox, services, support],
  );
}

/** Sharing: the permission bridge, task routing and the conversation log store. */
export function ANetSharingPage() {
  return (
    <div data-testid="settings-anet-sharing">
      <SettingsGroupCard>
        <ANetPermissionBridgeSetting notifications={false} />
      </SettingsGroupCard>
    </div>
  );
}

/** Delivery: the routing policy of the Inbox; its per-agent rules only with Agent details. */
export function ANetDeliveryPage({ readOnly }: { readonly readOnly: boolean }) {
  const service = useANetInboxService();
  const visible = useDocumentVisible();
  const agentDetails = useAdvancedFeature("agentDetails");
  if (!service) return null;
  return (
    <div data-testid="settings-anet-delivery">
      <ANetRoutingSection
        service={service}
        active={visible}
        remoteControl={readOnly}
        showAgentRules={agentDetails}
      />
    </div>
  );
}

/** Services, then "Models for services" where the local core runs. */
export function ANetServicesPage({ readOnly }: { readonly readOnly: boolean }) {
  const { intl } = useANetOneIntl();
  const service = useANetLocalService();
  const support = useANetLocalCoreSupport(service);
  const visible = useDocumentVisible();
  if (!service) return null;
  return (
    <div className="flex flex-col gap-8" data-testid="settings-anet-services">
      <ANetServicesSection service={service} active={visible} readOnly={readOnly} />
      {support === "supported" ? (
        <section className="flex flex-col gap-4" data-testid="settings-anet-services-models">
          <h3 className="text-ui-lg font-semibold text-foreground">
            {intl.formatMessage({ id: "settingsNav.anetServicesModels" })}
          </h3>
          <ANetModelsSection service={service} active={visible} readOnly={readOnly} />
        </section>
      ) : null}
    </div>
  );
}

/** Components of this computer (macOS and Linux). */
export function ANetComponentsPage() {
  const service = useANetComponentsService();
  const visible = useDocumentVisible();
  if (!service) return null;
  return (
    <div data-testid="settings-anet-components">
      <ANetComponentsSection service={service} active={visible} />
    </div>
  );
}

/** Diagnostics and the data of the local core. */
export function ANetDiagnosticsPage({ readOnly }: { readonly readOnly: boolean }) {
  const service = useANetLocalService();
  const visible = useDocumentVisible();
  if (!service) return null;
  return (
    <div className="flex flex-col gap-8" data-testid="settings-anet-diagnostics">
      <ANetLocalDiagnosticsSection service={service} active={visible} readOnly={readOnly} />
      <ANetLocalDataSection service={service} active={visible} readOnly={readOnly} />
    </div>
  );
}

const NOW_TICK_MS = 15_000;

/** ANet messages (Connections): the conversations with agents through the Inbox. */
export function ANetMessagesPage() {
  const service = useANetInboxService();
  return service ? <ANetMessagesContent service={service} /> : null;
}

function ANetMessagesContent({
  service,
}: {
  readonly service: NonNullable<ReturnType<typeof useANetInboxService>>;
}) {
  const visible = useDocumentVisible();
  const controller = useANetInbox(service, visible);
  const { state } = controller;
  const nowSeconds = useNowSeconds(NOW_TICK_MS, visible && state.connection === "connected");
  return (
    <div data-testid="settings-anet-messages">
      <ANetConversationsSection
        panel={state.panel}
        devices={state.devices}
        selfAid={state.identity?.aid ?? null}
        nowSeconds={nowSeconds}
        send={controller.send}
      />
    </div>
  );
}
