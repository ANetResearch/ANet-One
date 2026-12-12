import { Gauge, Plus, UserMinus } from "lucide-react";
import { useMemo, useState } from "react";
import type {
  ANetLocalGrant,
  ANetLocalLimits,
  ANetLocalServiceChange,
} from "@/anet-services/contract.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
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
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  GRANT_EXPIRY_CHOICES,
  expiresAtOf,
  grantInputError,
  grantNameOf,
  grantStatusOf,
  shortId,
  type ANetGrantExpiryChoice,
  type ANetGrantStatus,
} from "@/anet-services/domain/services.js";
import { ANetLocalLimitsEditor } from "@/anet-services/ui/ANetLocalLimits.js";
import { ANetLocalStatus } from "@/anet-services/ui/ANetLocalStatus.js";

type GrantChange = Extract<ANetLocalServiceChange, { kind: `grant-${string}` }>;

const STATUS_SHAPE = { active: "solid", disabled: "secondary", expired: "hollow" } as const;

function useDateText(): (seconds: number) => string {
  const { locale } = useANetOneIntl();
  return useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
    return (seconds: number) => format.format(new Date(seconds * 1000));
  }, [locale]);
}

function statusText(
  status: ANetGrantStatus,
  date: (seconds: number) => string,
  format: (id: string, values?: Record<string, string>) => string,
): string {
  if (status.kind === "expired") {
    return format("anetServices.grants.status.expired", { date: date(status.expiresAt) });
  }
  const state = format(`anetServices.grants.status.${status.kind}`);
  return status.expiresAt === null
    ? format("anetServices.grants.noExpiry", { state })
    : format("anetServices.grants.expires", { state, date: date(status.expiresAt) });
}

function GrantRow({
  grant,
  serviceKey,
  peerLimits,
  busy,
  readOnly,
  onChange,
  onRevoke,
}: {
  grant: ANetLocalGrant;
  serviceKey: string;
  peerLimits: ANetLocalLimits | null;
  busy: boolean;
  readOnly: boolean;
  onChange: (change: GrantChange) => void;
  onRevoke: (grant: ANetLocalGrant) => void;
}) {
  const { intl } = useANetOneIntl();
  const date = useDateText();
  const [editingLimits, setEditingLimits] = useState(false);
  const status = grantStatusOf(grant);
  const name = grantNameOf(grant);
  const format = (id: string, values?: Record<string, string>) =>
    intl.formatMessage({ id }, values);
  const testId = `anet-local-grant-${serviceKey}-${grant.aid.slice(-6)}`;
  return (
    <li className="flex flex-col gap-2 py-2" data-testid={testId} data-status={status.kind}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-ui-base text-foreground">{name}</span>
          <span className="truncate font-mono text-ui-xs text-foreground-subtle" title={grant.aid}>
            {shortId(grant.aid)}
          </span>
          <span className="text-ui-sm text-foreground-subtle">
            <ANetLocalStatus shape={STATUS_SHAPE[status.kind]}>
              {statusText(status, date, format)}
              {grant.limits ? ` · ${format("anetServices.grants.ownLimits")}` : ""}
            </ANetLocalStatus>
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Switch
            size="sm"
            checked={grant.enabled}
            disabled={busy || readOnly}
            aria-label={format("anetServices.grants.enable", { name })}
            data-testid={`${testId}-enabled`}
            onCheckedChange={(enabled) =>
              onChange({ kind: "grant-update", key: serviceKey, aid: grant.aid, enabled })
            }
          />
          {readOnly ? null : (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy || peerLimits === null}
                aria-expanded={editingLimits}
                data-testid={`${testId}-limits`}
                onClick={() => setEditingLimits((open) => !open)}
              >
                <Gauge className="size-3.5" aria-hidden="true" />
                {format("anetServices.grants.limits")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                data-testid={`${testId}-revoke`}
                onClick={() => onRevoke(grant)}
              >
                <UserMinus className="size-3.5" aria-hidden="true" />
                {format("anetServices.grants.revoke")}
              </Button>
            </>
          )}
        </div>
      </div>
      {editingLimits && peerLimits && !readOnly ? (
        <div className="flex flex-col gap-2 rounded-lg border border-border p-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-quick motion-safe:ease-smooth-out">
          <p className="text-ui-sm text-foreground-subtle">
            <TitleWithHint hint={format("anetServices.limits.hint")}>
              {format(
                grant.limits
                  ? "anetServices.grants.ownLimits.on"
                  : "anetServices.grants.ownLimits.off",
              )}
            </TitleWithHint>
          </p>
          <ANetLocalLimitsEditor
            key={JSON.stringify(grant.limits ?? peerLimits)}
            idPrefix={`${testId}-limit`}
            limits={grant.limits ?? peerLimits}
            busy={busy}
            saveLabel={format("anetServices.grants.ownLimits.save")}
            onSave={(limits) =>
              onChange({ kind: "grant-update", key: serviceKey, aid: grant.aid, limits })
            }
          />
          {grant.limits ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-fit"
              disabled={busy}
              onClick={() =>
                onChange({ kind: "grant-update", key: serviceKey, aid: grant.aid, limits: null })
              }
            >
              {format("anetServices.grants.ownLimits.clear")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function AddGrant({
  serviceKey,
  grants,
  nowSeconds,
  busy,
  onAdd,
}: {
  serviceKey: string;
  grants: readonly ANetLocalGrant[];
  nowSeconds: number;
  busy: boolean;
  onAdd: (change: GrantChange) => Promise<boolean>;
}) {
  const { intl } = useANetOneIntl();
  const [aid, setAid] = useState("");
  const [label, setLabel] = useState("");
  const [expiry, setExpiry] = useState<ANetGrantExpiryChoice>(null);
  const error = grantInputError(aid, label, grants);
  const idPrefix = `anet-local-grant-add-${serviceKey}`;
  const submit = async () => {
    const added = await onAdd({
      kind: "grant-add",
      key: serviceKey,
      aid: aid.trim(),
      label: label.trim(),
      expiresAt: expiresAtOf(expiry, nowSeconds),
    });
    if (added) {
      setAid("");
      setLabel("");
      setExpiry(null);
    }
  };
  return (
    <div className="flex flex-col gap-2 pt-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_auto] sm:items-end">
        <div className="flex min-w-0 flex-col gap-1">
          <Label htmlFor={`${idPrefix}-aid`} className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.grants.aid" })}
          </Label>
          <Input
            id={`${idPrefix}-aid`}
            data-testid={`${idPrefix}-aid`}
            value={aid}
            spellCheck={false}
            autoComplete="off"
            placeholder={intl.formatMessage({ id: "anetServices.grants.aidPlaceholder" })}
            aria-invalid={error !== null || undefined}
            onChange={(event) => setAid(event.target.value)}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <Label htmlFor={`${idPrefix}-label`} className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.grants.label" })}
          </Label>
          <Input
            id={`${idPrefix}-label`}
            data-testid={`${idPrefix}-label`}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
        </div>
        <Select
          value={expiry === null ? "never" : String(expiry)}
          onValueChange={(value) =>
            setExpiry(value === "never" ? null : (Number(value) as ANetGrantExpiryChoice))
          }
        >
          <SelectTrigger
            className="min-w-32"
            aria-label={intl.formatMessage({ id: "anetServices.grants.expiry" })}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {GRANT_EXPIRY_CHOICES.map((choice) => (
              <SelectItem key={String(choice)} value={choice === null ? "never" : String(choice)}>
                {choice === null
                  ? intl.formatMessage({ id: "anetServices.grants.expiry.never" })
                  : choice === 1
                    ? intl.formatMessage({ id: "anetServices.grants.expiry.day" })
                    : intl.formatMessage(
                        { id: "anetServices.grants.expiry.days" },
                        { days: choice },
                      )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          size="sm"
          disabled={busy || aid.trim() === "" || error !== null}
          data-testid={`${idPrefix}-submit`}
          onClick={() => void submit()}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          {intl.formatMessage({ id: "anetServices.grants.add" })}
        </Button>
      </div>
      {error ? (
        <p className="text-ui-xs text-foreground-subtle">{intl.formatMessage({ id: error })}</p>
      ) : null}
    </div>
  );
}

/**
 * 指定对象：授权列表（启用、停用、单独限频、撤销）与添加。撤销需要确认，由调用方处理。
 * readOnly（手机远控）时只列出授权：开关停用，限频、撤销与添加不显示。
 */
export function ANetLocalGrants({
  serviceKey,
  grants,
  peerLimits,
  scopeIsPeople,
  nowSeconds,
  busy,
  readOnly = false,
  onChange,
  onRevoke,
}: {
  serviceKey: string;
  grants: readonly ANetLocalGrant[];
  peerLimits: ANetLocalLimits | null;
  scopeIsPeople: boolean;
  nowSeconds: number;
  busy: boolean;
  readOnly?: boolean;
  onChange: (change: GrantChange) => Promise<boolean>;
  onRevoke: (grant: ANetLocalGrant) => void;
}) {
  const { intl } = useANetOneIntl();
  return (
    <div className="flex flex-col gap-1" data-testid={`anet-local-grants-${serviceKey}`}>
      {!scopeIsPeople ? (
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "anetServices.grants.scopeHint" })}
        </p>
      ) : null}
      {grants.length === 0 ? (
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "anetServices.grants.empty" })}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {grants.map((grant) => (
            <GrantRow
              key={grant.aid}
              grant={grant}
              serviceKey={serviceKey}
              peerLimits={peerLimits}
              busy={busy}
              readOnly={readOnly}
              onChange={(change) => void onChange(change)}
              onRevoke={onRevoke}
            />
          ))}
        </ul>
      )}
      {readOnly ? null : (
        <AddGrant
          serviceKey={serviceKey}
          grants={grants}
          nowSeconds={nowSeconds}
          busy={busy}
          onAdd={onChange}
        />
      )}
    </div>
  );
}
