import { useState } from "react";
import type { ANetLocalLimits } from "@/anet-services/contract.js";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  LIMIT_FIELDS,
  limitsAreDefault,
  limitsDraftOf,
  parseLimitsDraft,
  sameLimits,
  type ANetLimitsDraft,
} from "@/anet-services/domain/services.js";

/**
 * 一组限频的编辑：四个非负整数，0 表示不限。草稿只在编辑期间存在；调用方以核心的值作 key，
 * 核心的值变化（本页保存后读回，或在别处改过）时草稿重置为核心的值。
 * 给出缺省值与 onReset 时，与缺省值不同的限频可以恢复为缺省值。
 * 计数方式的说明（anetServices.limits.hint）由调用方放在小标题旁的 (i) 中；这里只在输入不合规时显示错误。
 */
export function ANetLocalLimitsEditor({
  idPrefix,
  limits,
  busy,
  readOnly = false,
  onSave,
  saveLabel,
  defaults,
  onReset,
}: {
  idPrefix: string;
  limits: ANetLocalLimits;
  busy: boolean;
  /** 只读（手机远控）：输入框停用，保存与恢复缺省值不显示。 */
  readOnly?: boolean;
  onSave: (limits: ANetLocalLimits) => void;
  saveLabel?: string;
  defaults?: ANetLocalLimits | null;
  onReset?: () => void;
}) {
  const { intl } = useANetOneIntl();
  const [draft, setDraft] = useState<ANetLimitsDraft>(() => limitsDraftOf(limits));
  const parsed = parseLimitsDraft(draft);
  const invalid = "invalid" in parsed ? parsed.invalid : null;
  const changed = "limits" in parsed && !sameLimits(parsed.limits, limits);
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {LIMIT_FIELDS.map((field) => {
          const id = `${idPrefix}-${field}`;
          return (
            <div key={field} className="flex min-w-0 flex-col gap-1">
              <Label htmlFor={id} className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: `anetServices.limits.${field}` })}
              </Label>
              <Input
                id={id}
                data-testid={id}
                inputMode="numeric"
                value={draft[field]}
                aria-invalid={invalid === field || undefined}
                disabled={busy || readOnly}
                onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
              />
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-ui-xs text-foreground-subtle">
          {invalid ? intl.formatMessage({ id: "anetServices.limits.invalid" }) : null}
        </p>
        {readOnly ? null : (
          <div className="flex items-center gap-1">
            {onReset && !limitsAreDefault(limits, defaults) ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                data-testid={`${idPrefix}-reset`}
                onClick={onReset}
              >
                {intl.formatMessage({ id: "anetServices.limits.reset" })}
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy || !changed}
              data-testid={`${idPrefix}-save`}
              onClick={() => {
                if ("limits" in parsed) onSave(parsed.limits);
              }}
            >
              {saveLabel ?? intl.formatMessage({ id: "anetServices.limits.save" })}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
