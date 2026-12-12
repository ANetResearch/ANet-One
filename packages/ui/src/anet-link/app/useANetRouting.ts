import { useCallback, useEffect, useState } from "react";
import type {
  ANetInboxRouting,
  ANetInboxRoutingResult,
  IANetInboxService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import { routingChangeOf } from "@/anet-link/domain/routing.js";
import type { ANetActionResult } from "@/anet-link/app/useANetInbox.js";

export type ANetRoutingLoad =
  | { readonly kind: "loading" }
  | { readonly kind: "offline" }
  | { readonly kind: "unsupported" }
  | { readonly kind: "failed" }
  | { readonly kind: "ready"; readonly saved: ANetInboxRouting };

export interface ANetRoutingController {
  readonly load: ANetRoutingLoad;
  /** The owner's draft; equal to the saved policy until edited. */
  readonly draft: ANetInboxRouting | null;
  readonly saving: boolean;
  edit(update: (draft: ANetInboxRouting) => ANetInboxRouting): void;
  discard(): void;
  save(): Promise<ANetActionResult<ANetInboxRoutingResult>>;
  reset(): Promise<ANetActionResult<ANetInboxRoutingResult>>;
  reload(): void;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The Routing tab's state (specs/anet-inbox-link.md, "Routing tab"). The policy is read when the
 * tab becomes visible; the draft lives only while the page is open. Saving sends what changed as a
 * merge patch; the Inbox checks the whole policy and keeps it unchanged when it refuses.
 */
export function useANetRouting(service: IANetInboxService, active: boolean): ANetRoutingController {
  const [load, setLoad] = useState<ANetRoutingLoad>({ kind: "loading" });
  const [draft, setDraft] = useState<ANetInboxRouting | null>(null);
  const [saving, setSaving] = useState(false);
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    void (async () => {
      try {
        const reply = await service.getRouting();
        if (cancelled) return;
        if (reply.state !== "connected") {
          setLoad({ kind: "offline" });
          setDraft(null);
          return;
        }
        if (!reply.routing) {
          setLoad({ kind: "unsupported" });
          setDraft(null);
          return;
        }
        const saved = reply.routing;
        setLoad({ kind: "ready", saved });
        // An unsaved draft survives a re-read; a new tab visit starts from the saved policy.
        setDraft((current) => current ?? saved);
      } catch (error) {
        if (cancelled) return;
        logger.warn("[ANet] 读取路由策略失败", { error: errorText(error) });
        setLoad({ kind: "failed" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [active, generation, service]);

  const apply = useCallback(
    async (
      call: () => ReturnType<IANetInboxService["updateRouting"]>,
    ): Promise<ANetActionResult<ANetInboxRoutingResult>> => {
      setSaving(true);
      try {
        const reply = await call();
        if (reply.state !== "connected") {
          setLoad({ kind: "offline" });
          return { kind: "offline" };
        }
        const routing = reply.update.routing;
        if (reply.update.outcome === "saved" && routing) {
          setLoad({ kind: "ready", saved: routing });
          setDraft(routing);
        }
        return { kind: "done", result: reply.update };
      } catch (error) {
        logger.warn("[ANet] 保存路由策略失败", { error: errorText(error) });
        return { kind: "failed" };
      } finally {
        setSaving(false);
      }
    },
    [],
  );

  const saved = load.kind === "ready" ? load.saved : null;
  return {
    load,
    draft,
    saving,
    edit: (update) => setDraft((current) => (current ? update(current) : current)),
    discard: () => setDraft(saved),
    save: () =>
      saved && draft
        ? apply(() => service.updateRouting({ change: routingChangeOf(saved, draft) }))
        : Promise.resolve({ kind: "failed" as const }),
    reset: () => apply(() => service.resetRouting()),
    reload: () => {
      setDraft(null);
      setGeneration((value) => value + 1);
    },
  };
}
