import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  armsNextStepNotice,
  nextStepNoticeRevoked,
  oneButtonOf,
  showsNextStepNotice,
  type OneButtonView,
} from "@/task-screen/index.js";

/** The outcome of one composer send, as the steering parts read it. */
export interface ComposerSteeringSend {
  readonly requestedDelivery: "startNow" | "queue" | "guide" | undefined;
  readonly result: "sent" | "blocked" | "confirmationRequired" | "failed";
  /** The command that carries the message, when the send created one. */
  readonly commandId: string | null;
}

type QueueItemsOfSteering = Parameters<typeof nextStepNoticeRevoked>[0];

/**
 * The steering parts of the composer (ia-spec 4.1 T6, decision D3), offered only when the runtime
 * reads messages sent while a task works (`inputRouting.mode === "guide"`):
 *
 * - *Stop and send* in the send button's menu: the message is sent with the `startNow` delivery,
 *   which ends the current turn and starts the message in one command, so nothing can slip in
 *   between the stop and the send.
 * - "Will be read at the next step." after a message that the runtime accepted with the guide
 *   delivery while the task works, until the turn ends or the runtime moves the message to the
 *   queue.
 *
 * Without steering both are absent and today's queue behaviour and copy stay.
 */
export function useComposerSteering({
  steering,
  working,
  hasContent,
  canSend,
  sendNow,
  queueItems,
}: {
  steering: boolean;
  working: boolean;
  hasContent: boolean;
  canSend: boolean;
  /** Sends the composer's content with the `startNow` delivery. */
  sendNow: () => void;
  /** The session's queue, to read the lane the runtime admitted the message to. */
  queueItems?: QueueItemsOfSteering;
}): {
  readonly view: OneButtonView;
  readonly stopAndSend: () => void;
  /** Reports a finished send; only an accepted guide send while working arms the notice. */
  readonly noteSent: (send: ComposerSteeringSend) => void;
  readonly showNextStepNotice: boolean;
} {
  const view = useMemo(
    () => oneButtonOf({ hasContent, working, canSend, steering }),
    [hasContent, working, canSend, steering],
  );
  const [armed, setArmed] = useState<{ readonly commandId: string | null } | null>(null);
  const latest = useRef({ steering, working, sendNow });
  latest.current = { steering, working, sendNow };

  const stopAndSend = useCallback(() => {
    // Stop and send starts a new turn: a notice of the stopped turn must not stay over it.
    setArmed(null);
    latest.current.sendNow();
  }, []);

  useEffect(() => {
    if (!working) setArmed(null);
  }, [working]);

  const noteSent = useCallback((send: ComposerSteeringSend) => {
    if (send.requestedDelivery === "startNow") {
      setArmed(null);
      return;
    }
    if (
      armsNextStepNotice({
        steering: latest.current.steering,
        working: latest.current.working,
        requestedDelivery: send.requestedDelivery,
        result: send.result,
      })
    ) {
      setArmed({ commandId: send.commandId });
    }
  }, []);

  const revoked = armed !== null && nextStepNoticeRevoked(queueItems, armed.commandId);

  return {
    view,
    stopAndSend,
    noteSent,
    showNextStepNotice:
      !revoked && showsNextStepNotice({ sentWhileWorking: armed !== null, working, steering }),
  };
}
