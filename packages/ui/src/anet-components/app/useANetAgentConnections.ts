import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ANetAgentConnectionPlan,
  ANetAgentConnectionRequest,
  ANetAgentConnections,
  IANetComponentsService,
} from "@/anet-components/contract.js";
import { logger } from "@/logger.js";

/** A planned change waiting for the owner's confirmation. */
export interface ANetAgentConnectionPending {
  readonly request: ANetAgentConnectionRequest;
  /** The change brings installed entries up to date. */
  readonly update: boolean;
  readonly plan: ANetAgentConnectionPlan;
  /** The files changed after the first preview; this is the new plan. */
  readonly replanned: boolean;
}

export interface ANetAgentConnectionsOutcome {
  readonly kind: "done" | "failed" | "unavailable" | "busy";
  readonly detail: string | null;
}

export interface ANetAgentConnectionsController {
  readonly connections: ANetAgentConnections | null;
  readonly loadError: string | null;
  readonly pending: ANetAgentConnectionPending | null;
  /** A preview or an application is running. */
  readonly working: boolean;
  /** The outcome of the last change while the section is open. */
  readonly outcome: ANetAgentConnectionsOutcome | null;
  readonly refresh: () => void;
  /** Plans a change and shows it for confirmation; changes nothing. */
  readonly propose: (request: ANetAgentConnectionRequest, update: boolean) => Promise<void>;
  readonly dismiss: () => void;
  /** Applies the change on display. */
  readonly confirm: () => Promise<void>;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The Agent connections card's state (specs/anet-components.md, "Agent connections"): read once
 * when the section becomes visible and after every change; nothing is polled. A change is always
 * previewed first, and applied only from the confirmation that shows the preview.
 */
export function useANetAgentConnections(
  service: IANetComponentsService,
  active: boolean,
): ANetAgentConnectionsController {
  const [connections, setConnections] = useState<ANetAgentConnections | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<ANetAgentConnectionPending | null>(null);
  const [working, setWorking] = useState(false);
  const [outcome, setOutcome] = useState<ANetAgentConnectionsOutcome | null>(null);
  const sequence = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const current = ++sequence.current;
    try {
      const next = await service.getAgentConnections();
      if (!mounted.current || current !== sequence.current) return;
      setConnections(next);
      setLoadError(null);
    } catch (error) {
      if (!mounted.current || current !== sequence.current) return;
      logger.warn("[anet-components] agent connections unavailable", { error: messageOf(error) });
      setLoadError(messageOf(error));
    }
  }, [service]);

  useEffect(() => {
    if (active) void load();
  }, [active, load]);

  const propose = useCallback(
    async (request: ANetAgentConnectionRequest, update: boolean) => {
      setWorking(true);
      setOutcome(null);
      try {
        const preview = await service.previewAgentConnection(request);
        if (!mounted.current) return;
        if (preview.outcome === "ready" && preview.plan) {
          setPending({ request, update, plan: preview.plan, replanned: false });
        } else {
          setOutcome({
            kind: preview.outcome === "unavailable" ? "unavailable" : "failed",
            detail: preview.detail,
          });
        }
      } catch (error) {
        if (mounted.current) setOutcome({ kind: "failed", detail: messageOf(error) });
      } finally {
        if (mounted.current) setWorking(false);
      }
    },
    [service],
  );

  const confirm = useCallback(async () => {
    const current = pending;
    if (!current) return;
    setWorking(true);
    try {
      const result = await service.applyAgentConnection({
        ...current.request,
        fingerprint: current.plan.fingerprint,
      });
      if (!mounted.current) return;
      sequence.current += 1;
      setConnections(result.connections);
      if (result.outcome === "changed" && result.plan) {
        setPending({ ...current, plan: result.plan, replanned: true });
        return;
      }
      setPending(null);
      setOutcome({
        kind: result.outcome === "changed" ? "failed" : result.outcome,
        detail: result.detail,
      });
    } catch (error) {
      if (!mounted.current) return;
      setPending(null);
      setOutcome({ kind: "failed", detail: messageOf(error) });
      void load();
    } finally {
      if (mounted.current) setWorking(false);
    }
  }, [load, pending, service]);

  return {
    connections,
    loadError,
    pending,
    working,
    outcome,
    refresh: () => void load(),
    propose,
    dismiss: () => setPending(null),
    confirm,
  };
}
