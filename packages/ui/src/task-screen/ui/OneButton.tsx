import { ArrowUp, ChevronDown, Square } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { OneButtonView } from "@/task-screen/contract.js";

/**
 * The menu of the composer's one button: *Stop and send*, present only while the task works, the
 * composer holds content and the runtime supports steering (`oneButtonOf`). Absent otherwise.
 */
export function OneButtonMenu({
  view,
  onStopAndSend,
  className,
}: {
  view: OneButtonView;
  onStopAndSend: () => void;
  className?: string;
}) {
  const { intl } = useANetOneIntl();
  if (!view.menu.includes("stop-and-send")) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className={cn("rounded-full text-foreground-subtle", className)}
          aria-label={intl.formatMessage({ id: "taskScreen.composer.more" })}
          data-testid="composer-send-menu"
        >
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="[app-region:no-drag]">
        <DropdownMenuItem onSelect={onStopAndSend} data-testid="composer-stop-and-send">
          <Square className="size-3.5 fill-current" aria-hidden="true" />
          {intl.formatMessage({ id: "taskScreen.composer.stopAndSend" })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * The one button at the end of a composer (T6): Send with content, Stop while the task works and
 * the composer is empty, otherwise a disabled Send; its menu holds *Stop and send* when offered.
 * For composers that do not draw their own send and stop controls.
 */
export function OneButton({
  view,
  pending = false,
  onSend,
  onStop,
  onStopAndSend,
}: {
  view: OneButtonView;
  pending?: boolean;
  onSend: () => void;
  onStop: () => void;
  onStopAndSend: () => void;
}) {
  const { intl } = useANetOneIntl();
  const stop = view.action === "stop";
  const label = intl.formatMessage({
    id: stop ? "taskScreen.composer.stop" : "taskScreen.composer.send",
  });
  return (
    <div className="flex shrink-0 items-center gap-0.5" data-testid="one-button">
      <OneButtonMenu view={view} onStopAndSend={onStopAndSend} />
      <Button
        type="button"
        size="icon-md"
        variant={stop ? "secondary" : "default"}
        className="rounded-full"
        disabled={pending || view.action === "send-disabled"}
        aria-label={label}
        title={label}
        data-action={view.action}
        onClick={stop ? onStop : onSend}
      >
        {stop ? (
          <Square className="size-4 fill-current" aria-hidden="true" />
        ) : (
          <ArrowUp className="size-4" aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}
