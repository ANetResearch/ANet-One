import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/** The width from which the panel sits beside the page (the `lg` breakpoint, 64rem). */
const WIDE_LAYOUT_QUERY = "(min-width: 64rem)";

function subscribeWide(onChange: () => void): () => void {
  const query =
    typeof window === "undefined" ? null : (window.matchMedia?.(WIDE_LAYOUT_QUERY) ?? null);
  if (!query) return () => {};
  query.addEventListener?.("change", onChange);
  return () => query.removeEventListener?.("change", onChange);
}

function currentWide(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia?.(WIDE_LAYOUT_QUERY).matches ?? true;
}

/** Whether the window is wide enough for the panel beside the page. */
function useWideLayout(): boolean {
  return useSyncExternalStore(subscribeWide, currentWide, () => true);
}

function PanelHeading({
  title,
  subtitle,
  onClose,
  Title,
}: {
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  Title: "h3" | typeof DialogPrimitive.Title;
}) {
  const { intl } = useANetOneIntl();
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Title className="truncate text-ui-lg font-semibold text-foreground">{title}</Title>
        {subtitle ? (
          <p className="text-ui-sm break-words text-foreground-subtle">{subtitle}</p>
        ) : null}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={intl.formatMessage({ id: "anetDetail.close" })}
        title={intl.formatMessage({ id: "anetDetail.close" })}
        onClick={onClose}
        data-testid="anet-detail-close"
      >
        <X className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

/**
 * The detail panel of the ANet page (ia-spec 2.8.2): 400 px at the right of the page; in the
 * narrow layout a full-window sheet that is a modal dialog (focus stays inside it, the page behind
 * is hidden from assistive technology). Escape or [x] closes it; focus moves into it on opening and
 * back to the row that opened it on closing.
 */
export function ANetDetailPanel({
  title,
  subtitle,
  onClose,
  children,
  testId,
}: {
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  testId: string;
}) {
  const wide = useWideLayout();
  const panel = useRef<HTMLElement | null>(null);
  const close = useRef(onClose);
  // The element that had focus when the panel opened: the row.
  const [opener] = useState<HTMLElement | null>(() =>
    typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null),
  );
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  // Focus goes back to the row when the panel closes, unless the owner moved it elsewhere.
  useEffect(() => {
    const element = panel.current;
    return () => {
      const focused = document.activeElement;
      const lost =
        focused === null ||
        focused === document.body ||
        !focused.isConnected ||
        (element?.contains(focused) ?? false);
      if (lost && opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener]);

  useEffect(() => {
    if (!wide) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // A dialog opened from the panel handles its own Escape.
      if (document.querySelector("[role='alertdialog'], [role='dialog']")) return;
      close.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [wide]);

  useEffect(() => {
    if (wide) panel.current?.focus({ preventScroll: true });
  }, [title, wide]);

  if (!wide) {
    return (
      <DialogPrimitive.Root
        open
        onOpenChange={(open) => {
          if (!open) close.current();
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            ref={(element) => {
              panel.current = element;
            }}
            aria-describedby={undefined}
            className="fixed inset-0 z-40 flex flex-col gap-4 overflow-y-auto bg-background p-4 outline-none [app-region:no-drag]"
            data-testid={testId}
            data-layout="sheet"
          >
            <PanelHeading
              title={title}
              subtitle={subtitle}
              onClose={onClose}
              Title={DialogPrimitive.Title}
            />
            {children}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  }

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      aria-label={title}
      className="sticky top-0 flex max-h-[calc(100vh-6rem)] w-[400px] shrink-0 flex-col gap-4 self-start overflow-y-auto rounded-lg border border-border bg-surface p-4 outline-none"
      data-testid={testId}
      data-layout="side"
    >
      <PanelHeading title={title} subtitle={subtitle} onClose={onClose} Title="h3" />
      {children}
    </aside>
  );
}

/** A block of the panel: a muted label and its content. */
export function ANetDetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-ui-sm text-foreground-subtle">{label}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-ui-base text-foreground">
        {children}
      </span>
    </div>
  );
}
