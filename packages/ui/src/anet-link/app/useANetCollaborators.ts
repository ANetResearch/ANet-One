import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ANetInboxGrant,
  ANetInboxGrantRequest,
  ANetInboxGrantResult,
  ANetInboxGrantRevokeResult,
  IANetInboxService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import type { ANetActionResult } from "@/anet-link/app/useANetInbox.js";

/** The grants are a local read of ANet Inbox, read again every 15 seconds while visible. */
const LIST_INTERVAL_MS = 15_000;

export type ANetCollaboratorsLoad =
  | { readonly kind: "loading" }
  | { readonly kind: "offline" }
  | { readonly kind: "unsupported" }
  | { readonly kind: "ready"; readonly grants: readonly ANetInboxGrant[] };

export interface ANetCollaboratorsController {
  readonly load: ANetCollaboratorsLoad;
  /** Expired and revoked grants are listed too. */
  readonly showAll: boolean;
  setShowAll(showAll: boolean): void;
  /** This computer's node AID and Inbox name, for the collaborator's side. */
  readonly ownAid: string | null;
  readonly ownName: string | null;
  /** The owner's devices, which need no grant. */
  readonly deviceAids: readonly string[];
  create(request: ANetInboxGrantRequest): Promise<ANetActionResult<ANetInboxGrantResult>>;
  revoke(id: string): Promise<ANetActionResult<ANetInboxGrantRevokeResult>>;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The Collaborators tab's state (specs/anet-inbox-link.md, "Collaborators"). Reads only while the
 * tab is visible; ANet One stores nothing. Grants are made and revoked only on this computer.
 */
export function useANetCollaborators(
  service: IANetInboxService,
  active: boolean,
): ANetCollaboratorsController {
  const [load, setLoad] = useState<ANetCollaboratorsLoad>({ kind: "loading" });
  const [showAll, setShowAll] = useState(false);
  const [identity, setIdentity] = useState<{ aid: string; name: string } | null>(null);
  const [deviceAids, setDeviceAids] = useState<readonly string[]>([]);
  const readFailing = useRef(false);

  const readList = useCallback(async () => {
    try {
      const reply = await service.listGrants({ all: showAll });
      readFailing.current = false;
      if (reply.state !== "connected") {
        setLoad({ kind: "offline" });
        return;
      }
      setLoad(reply.supported ? { kind: "ready", grants: reply.grants } : { kind: "unsupported" });
    } catch (error) {
      if (!readFailing.current) {
        logger.warn("[ANet] 读取协作授权失败，下次轮询重试", { error: errorText(error) });
      }
      readFailing.current = true;
    }
  }, [service, showAll]);

  useEffect(() => {
    if (!active) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      void readList().then(() => {
        if (!disposed) timer = setTimeout(run, LIST_INTERVAL_MS);
      });
    };
    run();
    void Promise.all([service.getStatus(), service.listDevices()])
      .then(([status, devices]) => {
        if (disposed) return;
        if (status.state === "connected") {
          setIdentity({ aid: status.inbox.aid, name: status.inbox.name });
        }
        if (devices.state === "connected") {
          setDeviceAids(devices.devices.map((device) => device.aid));
        }
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [active, readList, service]);

  const act = useCallback(
    async <T>(
      call: () => Promise<{ readonly state: string; readonly result?: T }>,
    ): Promise<ANetActionResult<T>> => {
      try {
        const reply = await call();
        if (reply.state !== "connected" || reply.result === undefined) return { kind: "offline" };
        await readList();
        return { kind: "done", result: reply.result };
      } catch (error) {
        logger.warn("[ANet] 协作授权操作失败", { error: errorText(error) });
        return { kind: "failed" };
      }
    },
    [readList],
  );

  return {
    load,
    showAll,
    setShowAll,
    ownAid: identity?.aid ?? null,
    ownName: identity?.name ?? null,
    deviceAids,
    create: (request) => act(() => service.createGrant(request)),
    revoke: (id) => act(() => service.revokeGrant({ id })),
  };
}
