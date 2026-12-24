import { Check } from "lucide-react";
import { modeOptionIcons } from "@/onboarding/occupationOptions.js";
import { cn } from "@/components/lib/utils.js";
import type { FirstRunChoice } from "@/advanced-features/index.js";

interface ModeSelectorProps {
  mode: FirstRunChoice | null;
  saving: boolean;
  onSelect: (value: FirstRunChoice) => void;
  label: string;
  /** Resolves a message id (`firstRun.*`). */
  formatLabel: (id: string) => string;
}

/** Order of the first-run cards (ia-spec 2.11): Everyday first and preselected, then Coding. */
export const FIRST_RUN_CHOICES = [
  "everyday",
  "coding",
] as const satisfies readonly FirstRunChoice[];

/** 引导第一步的起始设置选择；从 OccupationOnboarding 抽出以控制文件行数。 */
export function OnboardingModeSelector({
  mode,
  saving,
  onSelect,
  label,
  formatLabel,
}: ModeSelectorProps) {
  return (
    <div className="mt-8 space-y-3" role="group" aria-label={label}>
      {FIRST_RUN_CHOICES.map((value) => {
        const Icon = modeOptionIcons[value === "everyday" ? "office" : "coding"];
        return (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            data-testid={`onboarding-choice-${value}`}
            disabled={saving}
            onClick={() => onSelect(value)}
            className={cn(
              "flex w-full items-start gap-4 rounded-xl border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
              mode === value
                ? "border-foreground/60 bg-card-selected dark:border-foreground/50"
                : "border-card-border bg-card hover:border-border-hover hover:bg-surface-hover dark:border-border/60 dark:bg-transparent dark:hover:bg-surface/60",
            )}
          >
            <Icon className="mt-0.5 size-5 shrink-0 text-foreground-subtle" strokeWidth={1.5} />
            <span className="min-w-0 flex-1">
              <span className="block text-ui-base font-medium">
                {formatLabel(`firstRun.${value}`)}
              </span>
              <span className="mt-2 block text-ui-sm leading-relaxed text-foreground-subtle">
                {formatLabel(`firstRun.${value}.description`)}
              </span>
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                mode === value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border",
              )}
            >
              {mode === value ? <Check className="size-3" /> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
