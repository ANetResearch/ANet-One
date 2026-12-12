import { useId, type ReactNode } from "react";
import { InfoHint, TitleWithHint } from "@/components/InfoHint.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Switch } from "@/components/ui/switch.js";

/**
 * Form rows of the Routing tab: a switch, a number, a choice, and a titled group of rows. A row's
 * explanation is an (i) hint after its label, outside the <label>, so that the hint never toggles
 * the control.
 */

function FieldLabel({
  htmlFor,
  label,
  description,
}: {
  htmlFor: string;
  label: string;
  description: string | undefined;
}) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Label htmlFor={htmlFor} className="min-w-0 text-ui-base font-normal text-foreground">
        {label}
      </Label>
      {description ? <InfoHint>{description}</InfoHint> : null}
    </span>
  );
}

export function SwitchRow({
  label,
  description,
  checked,
  disabled,
  onChange,
  testId,
}: {
  label: string;
  description?: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
  testId?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <FieldLabel htmlFor={id} label={label} description={description} />
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        data-testid={testId}
      />
    </div>
  );
}

export function NumberField({
  label,
  description,
  value,
  min,
  max,
  disabled,
  onChange,
  testId,
}: {
  label: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (value: number) => void;
  testId?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <FieldLabel htmlFor={id} label={label} description={description} />
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={Number.isFinite(value) ? value : ""}
        disabled={disabled}
        className="w-28 tabular-nums"
        onChange={(event) => onChange(Number.parseInt(event.target.value, 10))}
        data-testid={testId}
      />
    </div>
  );
}

export function ChoiceField<T extends string>({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { readonly value: T; readonly label: string }[];
  disabled: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-ui-xs text-foreground-subtle">{label}</span>
      <Select value={value} onValueChange={(next) => onChange(next as T)} disabled={disabled}>
        <SelectTrigger className="w-full min-w-0" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function Group({
  title,
  description,
  children,
  testId,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <Card data-testid={testId}>
      <CardHeader>
        <CardTitle>
          <TitleWithHint hint={description}>{title}</TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col divide-y divide-border">{children}</CardContent>
    </Card>
  );
}
