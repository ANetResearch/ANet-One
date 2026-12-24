import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { cn } from "@/components/lib/utils.js";
import { Button } from "@/components/ui/button.js";

/** How long the owner holds *Hold to allow* before a high-risk request is allowed (ia-spec 1.2). */
export const HOLD_TO_ALLOW_MS = 600;

function isHoldKey(key: string): boolean {
  return key === " " || key === "Enter";
}

/**
 * *Hold to allow* (ia-spec 1.2, 2.4.1): a high-risk request is allowed only after the button is
 * held for 0.6 s with the pointer, or with Space or Enter held down. Releasing earlier, leaving the
 * button or losing focus cancels it; nothing is sent then. A neutral fill shows the progress; with
 * reduced motion the fill appears at once instead of growing.
 */
export function ANetHoldButton({
  label,
  disabled = false,
  onHeld,
  "data-testid": testId,
}: {
  label: string;
  disabled?: boolean;
  onHeld: () => void;
  "data-testid"?: string;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(onHeld);
  held.current = onHeld;

  const cancel = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    setHolding(false);
  }, []);

  const start = useCallback(() => {
    if (disabled || timer.current !== null) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      held.current();
    }, HOLD_TO_ALLOW_MS);
  }, [disabled]);

  useEffect(() => cancel, [cancel]);
  useEffect(() => {
    if (disabled) cancel();
  }, [cancel, disabled]);

  return (
    <Button
      type="button"
      size="lg"
      variant="default"
      disabled={disabled}
      data-testid={testId}
      data-holding={holding ? "true" : undefined}
      className="relative overflow-hidden select-none touch-none"
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0) return;
        start();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        if (!isHoldKey(event.key)) return;
        event.preventDefault();
        if (!event.repeat) start();
      }}
      onKeyUp={(event: KeyboardEvent<HTMLButtonElement>) => {
        if (!isHoldKey(event.key)) return;
        event.preventDefault();
        cancel();
      }}
      onBlur={cancel}
      // A click alone never allows: only the hold does.
      onClick={(event) => event.preventDefault()}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 origin-left bg-background/25 motion-reduce:transition-none",
          holding ? "scale-x-100 transition-transform" : "scale-x-0",
        )}
        // The fill follows the hold itself: its length and a constant pace, not a motion token.
        style={
          holding
            ? { transitionDuration: `${HOLD_TO_ALLOW_MS}ms`, transitionTimingFunction: "linear" }
            : undefined
        }
      />
      <span className="relative">{label}</span>
    </Button>
  );
}
