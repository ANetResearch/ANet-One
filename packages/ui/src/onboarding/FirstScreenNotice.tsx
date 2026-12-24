import { useEffect, useState } from "react";
import { Smartphone, X } from "lucide-react";
import { isPairedDevice, requestANetPageOpen, useANetInboxService } from "@/anet-link/index.js";
import { Button } from "@/components/ui/button.js";
import { useModelSelectionServiceView } from "@/hooks/useModelSelectionView.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { readSafeLocalStorage, writeSafeLocalStorage } from "@/lib/browserEnvironment.js";
import { resolveProviderAvailabilityState } from "@/lib/modelProviderAvailability.js";
import { setPendingSettingsSectionIntent } from "@/lib/settingsNavigation.js";
import { logger } from "@/logger.js";
import { useOptionalProjectDirectory } from "@/project-sidebar/ProjectDirectoryProvider.js";
import { useOptionalTabStore } from "@/store/TabStoreProvider.js";

/** The pair hint stays dismissed on this computer once closed. */
export const PAIR_HINT_DISMISSED_STORAGE_KEY = "anet-one-first-screen-pair-hint-dismissed";

/** Windows has no ANet Inbox pairing for ANet Hi (ia-spec 2.11: macOS and Linux). */
function isWindowsUserAgent(): boolean {
  return typeof navigator !== "undefined" && /windows/i.test(navigator.userAgent);
}

/**
 * Whether the pair hint may show (pure, for the component and tests): a usable model service, a
 * desktop window on macOS or Linux with an Inbox, no task in this window's task list (2.11, row
 * "No tasks"), and the hint not dismissed. The Inbox must then report no paired device.
 */
export function pairHintEligible(input: {
  readonly hasUsableProvider: boolean;
  readonly desktopWindow: boolean;
  readonly windows: boolean;
  readonly inbox: boolean;
  /** null while the task list is being read, or outside a window with a task list. */
  readonly taskCount: number | null;
  readonly dismissed: boolean;
}): boolean {
  return (
    input.hasUsableProvider &&
    input.desktopWindow &&
    !input.windows &&
    input.inbox &&
    input.taskCount === 0 &&
    !input.dismissed
  );
}

/** The number of tasks in this window's task list; null while it is read or without one. */
function useTaskCount(): number | null {
  const directory = useOptionalProjectDirectory();
  if (!directory || directory.loading) return null;
  return directory.factTree.tasks.length;
}

/**
 * Lines of the New task screen at launch (ia-spec 2.11). Without a usable model service: the card
 * "Add a model service to start." with a button that opens Settings > Agents > Models. Otherwise,
 * with no task yet, in a desktop window on macOS or Linux whose Inbox has no paired device: one
 * dismissible line "Pair ANet Hi to answer requests from the phone." with *Pair a device*, which
 * opens the ANet page with Pair a device open (`requestANetPageOpen("pair")`, the destination of
 * `anet-one://anet/pair`). Nothing takes over the window; Needs you never does either.
 */
export function FirstScreenNotice() {
  const { intl } = useANetOneIntl();
  const services = useOptionalServices();
  const read = useModelSelectionServiceView(services?.modelSelectionService ?? null);
  const availability = resolveProviderAvailabilityState({
    modelSelectionView: read.state.status === "ready" ? read.state.view : null,
  });
  const openSettingsTab = useOptionalTabStore((state) => state.openSettingsTab);
  const pairHintShown = usePairHint(availability.hydrated && availability.hasUsableProvider);

  if (availability.hydrated && !availability.hasUsableProvider) {
    return (
      <div
        role="status"
        data-testid="first-screen-add-model-service"
        className="relative z-10 flex w-full max-w-md flex-col items-center gap-3 rounded-xl border border-border bg-card px-5 py-4 text-center"
      >
        <p className="text-ui-base text-foreground">
          {intl.formatMessage({ id: "taskScreen.addModelService" })}
        </p>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setPendingSettingsSectionIntent("modelProvider");
            openSettingsTab();
          }}
        >
          {intl.formatMessage({ id: "taskScreen.addModelServiceAction" })}
        </Button>
      </div>
    );
  }
  if (!pairHintShown.visible) return null;
  return (
    <div
      data-testid="first-screen-pair-hint"
      className="relative z-10 flex w-full max-w-xl items-center gap-2 rounded-lg px-3 py-2 text-ui-sm text-foreground-subtle"
    >
      <Smartphone className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span className="min-w-0 flex-1">{intl.formatMessage({ id: "taskScreen.pairHint" })}</span>
      <Button type="button" variant="link" size="sm" onClick={() => requestANetPageOpen("pair")}>
        {intl.formatMessage({ id: "taskScreen.pairHintAction" })}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={intl.formatMessage({ id: "taskScreen.dismiss" })}
        onClick={pairHintShown.dismiss}
      >
        <X className="size-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}

function usePairHint(enabled: boolean): { visible: boolean; dismiss: () => void } {
  const inbox = useANetInboxService();
  const taskCount = useTaskCount();
  const desktopWindow = typeof useOptionalPlatform()?.syncAppSettings === "function";
  const [dismissed, setDismissed] = useState(
    () => readSafeLocalStorage(PAIR_HINT_DISMISSED_STORAGE_KEY) === "1",
  );
  const [noDevices, setNoDevices] = useState(false);
  const eligible = pairHintEligible({
    hasUsableProvider: enabled,
    desktopWindow,
    windows: isWindowsUserAgent(),
    inbox: inbox !== null,
    taskCount,
    dismissed,
  });
  useEffect(() => {
    if (!eligible || !inbox) return undefined;
    let cancelled = false;
    void inbox.listDevices().then(
      (reply) => {
        // Only a paired phone or card counts (2.11): the list also holds the owner's other
        // computers and registrars.
        if (!cancelled) {
          setNoDevices(
            reply.state === "connected" && !reply.devices.some((device) => isPairedDevice(device)),
          );
        }
      },
      (error: unknown) => {
        logger.debug("[first-screen] reading paired devices failed", {
          error: error instanceof Error ? error.message : String(error),
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [eligible, inbox]);
  return {
    visible: eligible && noDevices,
    dismiss: () => {
      writeSafeLocalStorage(PAIR_HINT_DISMISSED_STORAGE_KEY, "1");
      setDismissed(true);
    },
  };
}
