import type { Event, IDisposable } from "@anet-one/rpc";
import type { ANetOneProtocolMessage } from "@anet-one/shared";

export type ANetOneProtocolTransportKind = "stdio" | "websocket" | "memory";

export interface ANetOneProtocolTransportClosedEvent {
  code?: number | null;
  signal?: NodeJS.Signals | null;
  reason?: string;
}

export interface ANetOneProtocolTransport extends IDisposable {
  readonly kind: ANetOneProtocolTransportKind;
  readonly onMessage: Event<ANetOneProtocolMessage>;
  readonly onClose: Event<ANetOneProtocolTransportClosedEvent>;
  send(message: ANetOneProtocolMessage): Promise<void>;
  disposeAndWait?(options?: { deadlineAtMs?: number }): Promise<void>;
}
